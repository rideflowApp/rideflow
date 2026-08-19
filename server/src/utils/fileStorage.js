import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const imageDirectory = path.resolve(currentDirectory, "..", "..", "..", "frontend", "public", "images");

export const storeImage = async (value, request) => {
  if (!value || typeof value !== "string" || !value.startsWith("data:")) return value || null;

  const match = value.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!match) throw new Error("Only JPEG, PNG, and WebP images are supported");

  const extension = match[1].split("/")[1].replace("jpeg", "jpg");
  await mkdir(imageDirectory, { recursive: true });
  const filename = `${randomUUID()}.${extension}`;
  await writeFile(path.join(imageDirectory, filename), Buffer.from(match[2], "base64"));

  return `${request.protocol}://${request.get("host")}/images/${filename}`;
};

export const storeImages = async (values, request) => {
  const entries = await Promise.all(
    Object.entries(values || {}).map(async ([key, value]) => [key, await storeImage(value, request)])
  );
  return Object.fromEntries(entries);
};
