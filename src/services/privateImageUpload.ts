import * as ImageManipulator from "expo-image-manipulator";
import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";

export const MAX_PHOTO_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_OCR_IMAGE_BYTES = 1 * 1024 * 1024;
export const OCR_IMAGE_MAX_DIMENSION = 1600;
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

type ManipulatedPhoto = SanitizedPhoto & {
  width: number;
  height: number;
};

function resizeLongestSide(
  width: number,
  height: number,
  maxDimension: number,
) {
  if (Math.max(width, height) <= maxDimension) return [];
  return width >= height
    ? [{ resize: { width: maxDimension } }]
    : [{ resize: { height: maxDimension } }];
}

async function manipulateAsJpeg(
  uri: string,
  actions: ImageManipulator.Action[],
  compress: number,
): Promise<ManipulatedPhoto> {
  const result = await ImageManipulator.manipulateAsync(uri, actions, {
    compress,
    format: ImageManipulator.SaveFormat.JPEG,
  });

  return {
    uri: result.uri,
    width: result.width,
    height: result.height,
    extension: "jpg",
    contentType: "image/jpeg",
  };
}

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

  const result = await manipulateAsJpeg(normalizedUri, [], 0.9);
  const sanitized = await inspectImage(result.uri);
  if (sanitized.size <= 0 || sanitized.size > MAX_PHOTO_UPLOAD_BYTES) {
    throw new Error(PHOTO_UPLOAD_ERROR);
  }

  return { uri: result.uri, extension: "jpg", contentType: "image/jpeg" };
}

/** Produces a metadata-free JPEG small enough for the current OCR endpoint. */
export async function sanitizeVerificationPhotoForUpload(
  uri: string,
): Promise<SanitizedPhoto> {
  const base = await sanitizePhotoForUpload(uri);
  let current = await manipulateAsJpeg(base.uri, [], 0.8);

  const passes = [
    { maxDimension: OCR_IMAGE_MAX_DIMENSION, compress: 0.75 },
    { maxDimension: 1280, compress: 0.65 },
    { maxDimension: 1024, compress: 0.55 },
    { maxDimension: 800, compress: 0.45 },
  ];

  for (const pass of passes) {
    const actions = resizeLongestSide(
      current.width,
      current.height,
      pass.maxDimension,
    );
    current = await manipulateAsJpeg(current.uri, actions, pass.compress);
    const output = await inspectImage(current.uri);

    if (
      output.size > 0 &&
      output.size <= MAX_OCR_IMAGE_BYTES &&
      Math.max(current.width, current.height) <= OCR_IMAGE_MAX_DIMENSION
    ) {
      return {
        uri: current.uri,
        extension: "jpg",
        contentType: "image/jpeg",
      };
    }
  }

  throw new Error(
    "We could not prepare this ID photo for reading. Try a clearer, smaller photo.",
  );
}
