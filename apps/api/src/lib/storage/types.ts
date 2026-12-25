import type { ImageStorage } from "../../generated/prisma/enums.js";

/** Logical folders. Each maps to a sub-folder on the provider (e.g. bachelornest/listings). */
export type ImageFolder = "listings" | "avatars" | "id-cards";

/** An image after processing: safe to store and publish (resized, metadata stripped). */
export interface ProcessedImage {
  buffer: Buffer;
  format: "webp";
  width: number;
  height: number;
  bytes: number;
}

/** What the database keeps about a stored image. */
export interface StoredImage {
  storage: ImageStorage;
  /** Public https link to the file. */
  url: string;
  /** Provider id, needed to delete the file later. */
  publicId: string;
  width: number;
  height: number;
  bytes: number;
}

export interface PutOptions {
  /**
   * Private files (ID cards) get no public link: `url` is empty and the bytes are only
   * reachable through readPrivate(), which the API serves after checking who is asking.
   */
  private?: boolean;
}

export interface StorageDriver {
  readonly name: ImageStorage;
  put(image: ProcessedImage, folder: ImageFolder, opts?: PutOptions): Promise<StoredImage>;
  remove(publicId: string, opts?: PutOptions): Promise<void>;
  readPrivate(publicId: string): Promise<Buffer>;
}
