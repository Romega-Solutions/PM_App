import { supabase } from "@/src/config/supabase";
import { decode } from "base64-arraybuffer";
import { randomUUID } from "expo-crypto";
import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";
import {
  PHOTO_UPLOAD_ERROR as PHOTO_RULE_ERROR,
  sanitizePhotoForUpload,
} from "@/src/services/privateImageUpload";
import {
  getProfilePhotoStoragePath,
  hydrateProfilePhotoUrls,
} from "./profilePhotoMedia";
export { getProfilePhotoStoragePath, hydrateProfilePhotoUrls } from "./profilePhotoMedia";

export interface ProfileData {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  age?: number;
  gender?: string;
  user_type?: string;
  occupation?: string;
  education?: string;
  location_name?: string;
  photos?: string[];
  is_verified?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface UpdateProfileData {
  first_name?: string;
  last_name?: string;
  age?: number;
  occupation?: string;
  education?: string;
  location_name?: string;
}

const PROFILE_UPDATE_FIELDS = [
  "first_name",
  "last_name",
  "age",
  "occupation",
  "education",
  "location_name",
] as const satisfies readonly (keyof UpdateProfileData)[];

type ProfileAction = "update" | "upload" | "photos" | "delete";
const MAX_PROFILE_PHOTOS = 6;
const PROFILE_PHOTOS_BUCKET = "profile-photos";
const USER_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getSafeProfileError(action: ProfileAction): string {
  if (action === "upload") {
    return "Photo upload failed. Check your connection and try again.";
  }

  if (action === "photos") {
    return "Profile photos did not save. Check your connection and try again.";
  }

  if (action === "delete") {
    return "Photo could not be removed. Check your connection and try again.";
  }

  return "Profile changes did not save. Check your connection and try again.";
}

function sanitizeProfileUpdates(
  updates: UpdateProfileData,
): Partial<UpdateProfileData> {
  const sanitized: Partial<UpdateProfileData> = {};

  for (const field of PROFILE_UPDATE_FIELDS) {
    if (updates[field] !== undefined) {
      sanitized[field] = updates[field] as never;
    }
  }

  return sanitized;
}

function assertUserScopedProfilePhotoPath(userId: string, extension: string) {
  if (!USER_ID_PATTERN.test(userId)) {
    throw new Error("Invalid profile photo owner");
  }

  return `${userId}/${Date.now()}-${randomUUID()}.${extension}`;
}

function normalizeUserScopedProfilePhotoUrls(
  photoUrls: string[],
  userId: string,
): string[] {
  if (!USER_ID_PATTERN.test(userId) || photoUrls.length > MAX_PROFILE_PHOTOS) {
    throw new Error("Invalid profile photo list");
  }

  const seenPaths = new Set<string>();
  const normalizedPhotoUrls: string[] = [];

  for (const photoUrl of photoUrls) {
    const normalizedPhotoUrl = photoUrl.trim();

    if (!normalizedPhotoUrl) {
      continue;
    }

    const filePath = getProfilePhotoStoragePath(normalizedPhotoUrl);

    if (!filePath || !filePath.startsWith(`${userId}/`)) {
      throw new Error("Invalid profile photo owner");
    }

    if (!seenPaths.has(filePath)) {
      seenPaths.add(filePath);
      const isLegacyPublicUrl = normalizedPhotoUrl.includes(
        `/object/public/${PROFILE_PHOTOS_BUCKET}/`,
      );
      normalizedPhotoUrls.push(isLegacyPublicUrl ? normalizedPhotoUrl : filePath);
    }
  }

  return normalizedPhotoUrls;
}

/**
 * Get current user's profile
 */
export async function getCurrentUserProfile(): Promise<ProfileData | null> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return null;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (error) {
      console.error("Error fetching profile.");
      return null;
    }

    return { ...data, photos: await hydrateProfilePhotoUrls(data.photos) };
  } catch {
    console.error("Failed to get user profile.");
    return null;
  }
}

/**
 * Update current user's profile
 */
export async function updateUserProfile(
  updates: UpdateProfileData,
): Promise<{ success: boolean; error?: string }> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: "Please sign in to update your profile." };
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        ...sanitizeProfileUpdates(updates),
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);

    if (error) {
      console.error("Error updating profile.");
      return { success: false, error: getSafeProfileError("update") };
    }

    return { success: true };
  } catch {
    console.error("Failed to update profile.");
    return { success: false, error: getSafeProfileError("update") };
  }
}

/**
 * Upload profile photo to Supabase Storage
 */
export async function uploadProfilePhoto(
  uri: string,
  userId: string,
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    if (!USER_ID_PATTERN.test(userId)) {
      return { success: false, error: getSafeProfileError("upload") };
    }

    const sanitized = await sanitizePhotoForUpload(uri);

    // Read file payload
    let fileBody: any;
    let webBlob: Blob | undefined;
    if (Platform.OS === "web") {
      const response = await fetch(sanitized.uri);
      if (!response.ok) {
        throw new Error("Profile photo file does not exist");
      }

      webBlob = await response.blob();
      fileBody = webBlob;
    } else {
      const base64 = await FileSystem.readAsStringAsync(sanitized.uri, {
        encoding: "base64",
      });
      fileBody = decode(base64);
    }

    // Generate unique filename
    const fileName = assertUserScopedProfilePhotoPath(userId, sanitized.extension);

    // Upload to Supabase Storage
    const { error } = await supabase.storage
      .from(PROFILE_PHOTOS_BUCKET)
      .upload(fileName, fileBody, {
        contentType: sanitized.contentType,
        upsert: true,
      });

    if (error) {
      console.error("Profile photo upload failed.");
      return { success: false, error: getSafeProfileError("upload") };
    }

    return { success: true, url: fileName };
  } catch (error) {
    console.error("Failed to upload photo.");
    return {
      success: false,
      error:
        error instanceof Error && error.message === PHOTO_RULE_ERROR
          ? PHOTO_RULE_ERROR
          : getSafeProfileError("upload"),
    };
  }
}

/**
 * Update user's photos array in profile
 */
export async function updateProfilePhotos(
  photoUrls: string[],
): Promise<{ success: boolean; error?: string }> {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { success: false, error: "Please sign in to update your photos." };
    }

    const normalizedPhotoUrls = normalizeUserScopedProfilePhotoUrls(
      photoUrls,
      user.id,
    );

    const { error } = await supabase
      .from("profiles")
      .update({
        photos: normalizedPhotoUrls,
        photos_completed: normalizedPhotoUrls.length > 0,
      })
      .eq("id", user.id);

    if (error) {
      console.error("Error updating photos.");
      return { success: false, error: getSafeProfileError("photos") };
    }

    return { success: true };
  } catch {
    console.error("Failed to update photos.");
    return { success: false, error: getSafeProfileError("photos") };
  }
}

/**
 * Delete profile photo from storage
 */
export async function deleteProfilePhoto(
  photoUrl: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const filePath = getProfilePhotoStoragePath(photoUrl);

    if (!filePath) {
      return { success: false, error: getSafeProfileError("delete") };
    }

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user?.id || !filePath.startsWith(`${user.id}/`)) {
      return { success: false, error: getSafeProfileError("delete") };
    }

    const { error } = await supabase.storage
      .from(PROFILE_PHOTOS_BUCKET)
      .remove([filePath]);

    if (error) {
      console.error("Error deleting photo.");
      return { success: false, error: getSafeProfileError("delete") };
    }

    return { success: true };
  } catch {
    console.error("Failed to delete photo.");
    return { success: false, error: getSafeProfileError("delete") };
  }
}
