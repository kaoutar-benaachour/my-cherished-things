import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { prismaMock, resetPrismaMock } from "./helpers.js";

vi.mock("../src/lib/prisma.js", async () => ({ default: (await import("./helpers.js")).prismaMock }));
vi.mock("../src/services/storage.service.js", () => ({
  uploadFile: vi.fn(async (_buffer: Buffer, name: string) => ({ key: `photos/${name}`, url: `https://storage.test/${name}` })),
  deleteFile: vi.fn(async () => undefined),
}));

const { default: app } = await import("../src/app.js");
const { deleteFile, uploadFile } = await import("../src/services/storage.service.js");
const { signAccessToken } = await import("../src/services/auth.service.js");

const token = signAccessToken({ userId: "user-1", email: "owner@example.com" });
const auth = { Authorization: `Bearer ${token}` };
const item = { id: "item-1", name: "Film camera", category: "Collectibles", userId: "user-1", photos: [] };

beforeEach(() => {
  resetPrismaMock();
  vi.mocked(deleteFile).mockClear();
});

describe("authentication", () => {
  it("rejects requests without a token", async () => {
    const res = await request(app).get("/api/items");
    expect(res.status).toBe(401);
  });

  it("rejects an invalid token", async () => {
    const res = await request(app).get("/api/items").set("Authorization", "Bearer forged.token.value");
    expect(res.status).toBe(401);
  });
});

describe("GET /api/items", () => {
  it("only lists the signed-in user's items and applies search and category filters", async () => {
    prismaMock.item.findMany.mockResolvedValue([item]);
    const res = await request(app).get("/api/items?search=camera&category=Collectibles").set(auth);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    const { where } = prismaMock.item.findMany.mock.calls[0][0];
    expect(where.userId).toBe("user-1");
    expect(where.category).toBe("Collectibles");
    expect(where.OR).toHaveLength(3);
  });

  it("ignores a repeated search parameter instead of failing", async () => {
    prismaMock.item.findMany.mockResolvedValue([]);
    const res = await request(app).get("/api/items?search=a&search=b").set(auth);
    expect(res.status).toBe(200);
    expect(prismaMock.item.findMany.mock.calls[0][0].where.OR).toBeUndefined();
  });
});

describe("GET /api/items/:id", () => {
  it("returns 404 for an item that belongs to someone else", async () => {
    prismaMock.item.findFirst.mockResolvedValue(null);
    const res = await request(app).get("/api/items/other-users-item").set(auth);
    expect(res.status).toBe(404);
    expect(prismaMock.item.findFirst.mock.calls[0][0].where).toEqual({ id: "other-users-item", userId: "user-1" });
  });
});

describe("POST /api/items", () => {
  it("requires a name and a category", async () => {
    const res = await request(app).post("/api/items").set(auth).field("name", "No category");
    expect(res.status).toBe(400);
    expect(prismaMock.item.create).not.toHaveBeenCalled();
  });

  it("creates an item with its uploaded photo", async () => {
    prismaMock.item.create.mockResolvedValue({ ...item, photos: [{ id: "p1", url: "https://storage.test/camera.jpg" }] });

    const res = await request(app)
      .post("/api/items")
      .set(auth)
      .field("name", "Film camera")
      .field("category", "Collectibles")
      .field("articlePrice", "189.5")
      .attach("photos", Buffer.from("fake image"), { filename: "camera.jpg", contentType: "image/jpeg" });

    expect(res.status).toBe(201);
    expect(res.body.photos).toHaveLength(1);
    const { data } = prismaMock.item.create.mock.calls[0][0];
    expect(data).toMatchObject({ name: "Film camera", category: "Collectibles", articlePrice: 189.5, userId: "user-1" });
    expect(data.photos.create).toEqual([{ key: "photos/camera.jpg", url: "https://storage.test/camera.jpg" }]);
  });

  it("does not create the item when a photo upload fails", async () => {
    vi.mocked(uploadFile).mockRejectedValueOnce(new Error("storage is down"));
    vi.spyOn(console, "error").mockImplementationOnce(() => {});
    const res = await request(app)
      .post("/api/items")
      .set(auth)
      .field("name", "Film camera")
      .field("category", "Collectibles")
      .attach("photos", Buffer.from("fake image"), { filename: "camera.jpg", contentType: "image/jpeg" });
    expect(res.status).toBe(500);
    expect(prismaMock.item.create).not.toHaveBeenCalled();
  });

  it("rejects a file that is not an image with a 400", async () => {
    const res = await request(app)
      .post("/api/items")
      .set(auth)
      .field("name", "Notes")
      .field("category", "Other")
      .attach("photos", Buffer.from("plain text"), { filename: "notes.txt", contentType: "text/plain" });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Only image files are allowed");
  });
});

describe("PUT /api/items/:id", () => {
  it.each([[["p1"]], [["p1", "p2"]]])("removes the photos %j from the item", async (ids) => {
    prismaMock.item.findFirst.mockResolvedValue(item);
    prismaMock.item.update.mockResolvedValue(item);
    prismaMock.item.findUnique.mockResolvedValue(item);
    prismaMock.photo.findMany.mockResolvedValue(ids.map((id) => ({ id, key: `photos/${id}.jpg` })));

    const req = request(app).put("/api/items/item-1").set(auth).field("name", "Film camera");
    for (const id of ids) req.field("removePhotoIds", id);
    const res = await req;

    expect(res.status).toBe(200);
    expect(prismaMock.photo.findMany).toHaveBeenCalledWith({ where: { id: { in: ids }, itemId: "item-1" } });
    expect(prismaMock.photo.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ids } } });
    expect(deleteFile).toHaveBeenCalledTimes(ids.length);
  });

  it("leaves photos alone when none are marked for removal", async () => {
    prismaMock.item.findFirst.mockResolvedValue(item);
    prismaMock.item.update.mockResolvedValue(item);
    prismaMock.item.findUnique.mockResolvedValue(item);
    const res = await request(app).put("/api/items/item-1").set(auth).field("name", "Film camera");
    expect(res.status).toBe(200);
    expect(prismaMock.photo.deleteMany).not.toHaveBeenCalled();
  });
});

describe("DELETE /api/items/:id", () => {
  it("returns 404 when the item is not the user's", async () => {
    prismaMock.item.findFirst.mockResolvedValue(null);
    const res = await request(app).delete("/api/items/item-1").set(auth);
    expect(res.status).toBe(404);
    expect(prismaMock.item.delete).not.toHaveBeenCalled();
  });

  it("deletes the user's item", async () => {
    prismaMock.item.findFirst.mockResolvedValue({ ...item, photos: [{ id: "p1", key: "photos/camera.jpg" }] });
    prismaMock.item.delete.mockResolvedValue(item);
    const res = await request(app).delete("/api/items/item-1").set(auth);
    expect(res.status).toBe(200);
    expect(prismaMock.item.delete).toHaveBeenCalledWith({ where: { id: "item-1" } });
  });
});
