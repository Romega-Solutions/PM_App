import * as ImageManipulator from "expo-image-manipulator";
import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";

export const MAX_PHOTO_UPLOAD_BYTES = 10 * 1024 * 1024;
export const PHOTO_UPLOAD_ERROR =
  "Choose a JPEG, PNG, WebP, or HEIC photo smaller than 10 MB.";

const ACCEPTED_EXTENSIONS = new Set(["jpg", "jpeg", "png", "webp", "heic"]);
const ACCEPTED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

function extensionFromUri(uri: string): string | null {
  const cleanUri = uri.split("?")[0].split("#")[0];
  const extension = cleanUri.split(".").pop()?.toLowerCase();
  return extension && extension !== cleanUri ? extension : null;
}

async function inspectImage(uri: string): Promise<{ size: number; mimeType?: string }> {
  if (Platform.OS === "web") {
    const response = await fetch(uri);
    if (!response.ok) throw new Error(PHOTO_UPLOAD_ERROR);
    const blob = await response.blob();
    return { size: blob.size, mimeType: blob.type };
  }

  const info = await FileSystem.getInfoAsync(uri);
  if (!info.exists || typeof info.size !== "number") {
    throw new Error(PHOTO_UPLOAD_ERROR);
  }
  return { size: info.size };
}

export type SanitizedPhoto = {
  uri: string;
  extension: "jpg";
  contentType: "image/jpeg";
};

/** Re-encodes an accepted photo as JPEG, removing EXIF and GPS metadata. */
export async function sanitizePhotoForUpload(uri: string): Promise<SanitizedPhoto> {
  const normalizedUri = uri.trim();
  if (!normalizedUri) throw new Error(PHOTO_UPLOAD_ERROR);

  const original = await inspectImage(normalizedUri);
  const extension = extensionFromUri(normalizedUri);
  const mimeType = original.mimeType?.split(";")[0].toLowerCase();
  const accepted =
    (extension ? ACCEPTED_EXTENSIONS.has(extension) : false) ||
    (mimeType ? ACCEPTED_MIME_TYPES.has(mimeType) : false);

  if (!accepted || original.size <= 0 || original.size > MAX_PHOTO_UPLOAD_BYTES) {
    throw new Error(PHOTO_UPLOAD_ERROR);
  }

  const result = await ImageManipulator.manipulateAsync(normalizedUri, [], {
    compress: 0.9,
    format: ImageManipulator.SaveFormat.JPEG,
  });
  const sanitized = await inspectImage(result.uri);
  if (sanitized.size <= 0 || sanitized.size > MAX_PHOTO_UPLOAD_BYTES) {
    throw new Error(PHOTO_UPLOAD_ERROR);
  }

  return { uri: result.uri, extension: "jpg", contentType: "image/jpeg" };
}
