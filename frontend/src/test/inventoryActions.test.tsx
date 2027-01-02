import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { Toaster } from "@/components/ui/toaster";
import { api } from "@/lib/api";
import { DEMO_ITEMS } from "@/lib/demoInventory";
import { preparePhotos } from "@/lib/photos";
import Index from "@/pages/Index";
import ItemDetail from "@/pages/ItemDetail";

const camera = DEMO_ITEMS[0];

function renderAt(path: string) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <AuthProvider>
          <Toaster />
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/item/:id" element={<ItemDetail />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  localStorage.setItem("accessToken", "token");
  localStorage.setItem("userEmail", "owner@example.com");
});

describe("loading", () => {
  it.each(["/", `/item/${camera.id}`])("shows a loading message at %s, not an empty result", async (path) => {
    let finish!: (items: unknown) => void;
    vi.spyOn(api, "get").mockReturnValue(new Promise((resolve) => (finish = resolve)));
    renderAt(path);

    expect(screen.getByText(/loading your items/i)).toBeInTheDocument();
    expect(screen.queryByText(/item not found|no items yet/i)).not.toBeInTheDocument();
    finish([camera]);
    expect(await screen.findByText(camera.name)).toBeInTheDocument();
  });

  it("offers a retry when loading fails", async () => {
    vi.spyOn(api, "get").mockRejectedValueOnce(new Error("Server is down")).mockResolvedValue([camera]);
    renderAt("/");
    expect(await screen.findByText("Server is down")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText(camera.name)).toBeInTheDocument();
  });
});

describe("deleting", () => {
  it("asks first, and cancelling keeps the item and stays on the list", async () => {
    vi.spyOn(api, "get").mockResolvedValue([camera]);
    const del = vi.spyOn(api, "del").mockResolvedValue({});
    renderAt("/");

    fireEvent.click(await screen.findByRole("button", { name: `Delete ${camera.name}` }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(del).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { level: 3, name: camera.name })).toBeInTheDocument();
  });

  it("returns to the list after deleting from the item page", async () => {
    vi.spyOn(api, "get").mockResolvedValueOnce([camera]).mockResolvedValue([]);
    const del = vi.spyOn(api, "del").mockResolvedValue({});
    renderAt(`/item/${camera.id}`);

    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete item" }));

    expect(await screen.findByText("No items yet")).toBeInTheDocument();
    expect(del).toHaveBeenCalledWith(`/items/${camera.id}`);
    expect(screen.getByText("Item deleted")).toBeInTheDocument();
  });

  it("keeps the item and shows the error when deleting fails", async () => {
    vi.spyOn(api, "get").mockResolvedValue([camera]);
    vi.spyOn(api, "del").mockRejectedValue(new Error("Server is down"));
    renderAt("/");

    fireEvent.click(await screen.findByRole("button", { name: `Delete ${camera.name}` }));
    fireEvent.click(await screen.findByRole("button", { name: "Delete item" }));

    expect(await screen.findByText("Server is down")).toBeInTheDocument();
    expect(screen.queryByText("Item deleted")).not.toBeInTheDocument();
  });
});

describe("editing", () => {
  it("sends the photos that were removed", async () => {
    vi.spyOn(api, "get").mockResolvedValue([camera]);
    const upload = vi.spyOn(api, "upload").mockResolvedValue({});
    renderAt(`/item/${camera.id}`);

    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    fireEvent.click(await screen.findByRole("button", { name: "Remove photo" }));
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(await screen.findByText("Item updated")).toBeInTheDocument();
    expect(upload.mock.calls[0][1].getAll("removePhotoIds")).toEqual([camera.photos[0].id]);
  });

  it("keeps the form open with the user's changes when saving fails", async () => {
    vi.spyOn(api, "get").mockResolvedValue([camera]);
    vi.spyOn(api, "upload").mockRejectedValue(new Error("Server is down"));
    renderAt(`/item/${camera.id}`);

    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    fireEvent.change(await screen.findByLabelText("Name *"), { target: { value: "New name" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(await screen.findByText("Server is down")).toBeInTheDocument();
    expect(screen.getByLabelText("Name *")).toHaveValue("New name");
    expect(screen.getByRole("button", { name: "Save Changes" })).toBeEnabled();
  });
});

describe("preparePhotos", () => {
  const photo = (bytes: number) => new File([new Uint8Array(bytes)], "photo.heic", { type: "image/heic" });

  it("sends small photos unchanged", async () => {
    const file = photo(1000);
    expect(await preparePhotos([file])).toEqual([file]);
  });

  it("explains when a large photo cannot be shrunk", async () => {
    await expect(preparePhotos([photo(5 * 1024 * 1024)])).rejects.toThrow(/too large to upload/);
  });

  it("limits the number of photos", async () => {
    await expect(preparePhotos(Array.from({ length: 11 }, () => photo(10)))).rejects.toThrow(/up to 10 photos/);
  });
});
