import type { Prisma } from "@prisma/client";
import prisma from "../lib/prisma.js";
import { uploadFile, deleteFile } from "./storage.service.js";

interface CreateItemInput {
  name: string;
  category: string;
  location?: string;
  notes?: string;
  date?: string;
  clientCompany?: string;
  reference?: string;
  articlePrice?: number;
  clientCode?: string;
  clientPhone?: string;
}

export type UpdateItemInput = Partial<CreateItemInput>;

export async function listItems(
  userId: string,
  search?: string,
  category?: string
) {
  const where: Prisma.ItemWhereInput = { userId };

  if (category && category !== "All") {
    where.category = category;
  }

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { notes: { contains: search, mode: "insensitive" } },
      { location: { contains: search, mode: "insensitive" } },
    ];
  }

  return prisma.item.findMany({
    where,
    include: { photos: { select: { id: true, url: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getItem(id: string, userId: string) {
  return prisma.item.findFirst({
    where: { id, userId },
    include: { photos: { select: { id: true, url: true } } },
  });
}

export async function createItem(
  userId: string,
  data: CreateItemInput,
  files?: Express.Multer.File[]
) {
  // Upload first: if a photo fails, no item is created, so trying again
  // does not leave a duplicate.
  const photos = await Promise.all(
    (files ?? []).map((file) => uploadFile(file.buffer, file.originalname, file.mimetype))
  );

  return prisma.item.create({
    data: {
      name: data.name,
      category: data.category,
      location: data.location || "",
      notes: data.notes || "",
      date: data.date || "",
      clientCompany: data.clientCompany || "",
      reference: data.reference || "",
      articlePrice: data.articlePrice || 0,
      clientCode: data.clientCode || "",
      clientPhone: data.clientPhone || "",
      userId,
      photos: { create: photos },
    },
    include: { photos: { select: { id: true, url: true } } },
  });
}

export async function updateItem(
  id: string,
  userId: string,
  data: UpdateItemInput,
  files?: Express.Multer.File[],
  removePhotoIds: string[] = []
) {
  const existing = await prisma.item.findFirst({ where: { id, userId } });
  if (!existing) return null;

  const item = await prisma.item.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.category !== undefined && { category: data.category }),
      ...(data.location !== undefined && { location: data.location }),
      ...(data.notes !== undefined && { notes: data.notes }),
      ...(data.date !== undefined && { date: data.date }),
      ...(data.clientCompany !== undefined && { clientCompany: data.clientCompany }),
      ...(data.reference !== undefined && { reference: data.reference }),
      ...(data.articlePrice !== undefined && { articlePrice: data.articlePrice }),
      ...(data.clientCode !== undefined && { clientCode: data.clientCode }),
      ...(data.clientPhone !== undefined && { clientPhone: data.clientPhone }),
    },
  });

  if (files && files.length > 0) {
    const photoPromises = files.map(async (file) => {
      const { key, url } = await uploadFile(file.buffer, file.originalname, file.mimetype);
      return prisma.photo.create({
        data: { key, url, itemId: item.id },
      });
    });
    await Promise.all(photoPromises);
  }

  if (removePhotoIds.length > 0) {
    // Matching on itemId keeps other items' photos out of reach.
    const removed = await prisma.photo.findMany({ where: { id: { in: removePhotoIds }, itemId: id } });
    await prisma.photo.deleteMany({ where: { id: { in: removed.map((photo) => photo.id) } } });
    // The photos are already gone for the user, so a storage failure only
    // leaves an unused file behind. Log it instead of failing the update.
    const results = await Promise.allSettled(removed.map((photo) => deleteFile(photo.key)));
    for (const result of results) {
      if (result.status === "rejected") console.error("Could not delete photo file:", result.reason);
    }
  }

  return prisma.item.findUnique({
    where: { id: item.id },
    include: { photos: { select: { id: true, url: true } } },
  });
}

export async function deleteItem(id: string, userId: string) {
  const item = await prisma.item.findFirst({
    where: { id, userId },
    include: { photos: true },
  });
  if (!item) return false;

  // Delete photo files from storage
  for (const photo of item.photos) {
    await deleteFile(photo.key);
  }

  // Cascade delete handles photos in DB
  await prisma.item.delete({ where: { id } });
  return true;
}

export async function deletePhoto(photoId: string, itemId: string, userId: string) {
  const item = await prisma.item.findFirst({ where: { id: itemId, userId } });
  if (!item) return false;

  const photo = await prisma.photo.findFirst({ where: { id: photoId, itemId } });
  if (!photo) return false;

  await deleteFile(photo.key);
  await prisma.photo.delete({ where: { id: photoId } });
  return true;
}
