import { Request, Response } from "express";
import { AppError } from "../lib/errors.js";
import * as itemsService from "../services/items.service.js";
import { MAX_SEARCH_LENGTH, searchFiltersFromQuery, suggestItemFromPhoto } from "../services/ai.service.js";
import type { UpdateItemInput } from "../services/items.service.js";

const UPDATABLE_TEXT_FIELDS = [
  "name",
  "category",
  "location",
  "notes",
  "date",
  "clientCompany",
  "reference",
  "clientCode",
  "clientPhone",
] as const;

// Query parameters can be repeated (?search=a&search=b); only accept a single string.
function queryString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export async function list(req: Request, res: Response) {
  const items = await itemsService.listItems(
    req.user!.userId,
    queryString(req.query.search),
    queryString(req.query.category)
  );
  res.json(items);
}

export async function getOne(req: Request, res: Response) {
  const item = await itemsService.getItem(String(req.params.id), req.user!.userId);
  if (!item) {
    throw new AppError(404, "Item not found");
  }
  res.json(item);
}

export async function create(req: Request, res: Response) {
  const { name, category } = req.body;
  if (!name || !category) {
    throw new AppError(400, "Name and category are required");
  }

  const data = {
    name: req.body.name,
    category: req.body.category,
    location: req.body.location || "",
    notes: req.body.notes || "",
    date: req.body.date || "",
    clientCompany: req.body.clientCompany || "",
    reference: req.body.reference || "",
    articlePrice: parseFloat(req.body.articlePrice) || 0,
    clientCode: req.body.clientCode || "",
    clientPhone: req.body.clientPhone || "",
  };

  const files = req.files as Express.Multer.File[] | undefined;
  const item = await itemsService.createItem(req.user!.userId, data, files);
  res.status(201).json(item);
}

export async function update(req: Request, res: Response) {
  const data: UpdateItemInput = {};
  for (const field of UPDATABLE_TEXT_FIELDS) {
    if (req.body[field] !== undefined) {
      data[field] = req.body[field];
    }
  }
  if (req.body.articlePrice !== undefined) {
    data.articlePrice = parseFloat(req.body.articlePrice) || 0;
  }

  // Sent once per photo to remove: one value arrives as a string, several as an array.
  const removePhotoIds = [req.body.removePhotoIds ?? []]
    .flat()
    .filter((id): id is string => typeof id === "string");

  const files = req.files as Express.Multer.File[] | undefined;
  const item = await itemsService.updateItem(
    String(req.params.id),
    req.user!.userId,
    data,
    files,
    removePhotoIds
  );
  if (!item) {
    throw new AppError(404, "Item not found");
  }
  res.json(item);
}

export async function remove(req: Request, res: Response) {
  const deleted = await itemsService.deleteItem(String(req.params.id), req.user!.userId);
  if (!deleted) {
    throw new AppError(404, "Item not found");
  }
  res.json({ message: "Item deleted" });
}

export async function removePhoto(req: Request, res: Response) {
  const deleted = await itemsService.deletePhoto(
    String(req.params.photoId),
    String(req.params.id),
    req.user!.userId
  );
  if (!deleted) {
    throw new AppError(404, "Photo not found");
  }
  res.json({ message: "Photo deleted" });
}

export async function suggest(req: Request, res: Response) {
  if (!req.file) {
    throw new AppError(400, "Add a photo to get a suggestion");
  }
  const suggestion = await suggestItemFromPhoto(req.file.buffer, req.file.mimetype);
  res.json(suggestion);
}

export async function searchFilters(req: Request, res: Response) {
  const query = typeof req.body?.query === "string" ? req.body.query.trim() : "";
  if (!query) {
    throw new AppError(400, "Type what you are looking for");
  }
  if (query.length > MAX_SEARCH_LENGTH) {
    throw new AppError(400, `Keep the search under ${MAX_SEARCH_LENGTH} characters`);
  }
  const filters = await searchFiltersFromQuery(query);
  res.json({ filters });
}
