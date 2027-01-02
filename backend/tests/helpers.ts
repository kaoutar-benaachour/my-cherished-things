import { vi } from "vitest";

// A stand-in for the Prisma client, so tests never touch a real database.
export const prismaMock = {
  $queryRaw: vi.fn(),
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  item: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  photo: {
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
};

export function resetPrismaMock() {
  for (const model of Object.values(prismaMock)) {
    if (typeof model === "function") {
      model.mockReset();
    } else {
      for (const fn of Object.values(model)) fn.mockReset();
    }
  }
}
