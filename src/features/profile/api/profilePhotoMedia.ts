import { supabase } from "@/src/config/supabase";

const PROFILE_PHOTOS_BUCKET = "profile-photos";
const PROFILE_PHOTO_SIGNED_URL_TTL_SECONDS = 60 * 60;
const PROFILE_PHOTO_PATH_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9]+-[a-z0-9-]+\.(?:jpg|png|webp|heic)$/i;

export function getProfilePhotoStoragePath(photoUrlOrPath: string): string | null {
  const normalized = photoUrlOrPath.trim();
  if (!normalized) return null;
  if (PROFILE_PHOTO_PATH_PATTERN.test(normalized)) return normalized;

  const marker = `/${PROFILE_PHOTOS_BUCKET}/`;
  const markerIndex = normalized.indexOf(marker);
  if (markerIndex === -1) return null;

  const path = decodeURIComponent(
    normalized.slice(markerIndex + marker.length).split("?")[0],
  ).replace(/^\/+/, "");

  return path.includes("..") || path.includes("\\") || !PROFILE_PHOTO_PATH_PATTERN.test(path)
    ? null
    : path;
}

export async function hydrateProfilePhotoUrls(photos?: string[] | null): Promise<string[]> {
  return Promise.all(
    (photos ?? []).map(async (photo) => {
      const normalized = photo.trim();
      if (!normalized || /^https?:\/\//i.test(normalized)) return normalized;
      const path = getProfilePhotoStoragePath(normalized);
      if (!path) return normalized;
      const { data, error } = await supabase.storage
        .from(PROFILE_PHOTOS_BUCKET)
        .createSignedUrl(path, PROFILE_PHOTO_SIGNED_URL_TTL_SECONDS);
      return error || !data?.signedUrl ? normalized : data.signedUrl;
    }),
  );
}
