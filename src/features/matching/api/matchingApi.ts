// src/features/matching/api/matchingApi.ts
import { supabase } from "@/src/config/supabase";
import {
  withSignedProfilePhotos,
  withSignedProfilePhotosList,
} from "@/src/features/profile/api/profilePhotoUrls";
import { Match, Profile, SwipeResult } from "../types";

const MATCHING_PROFILE_SELECT = `
  id,
  first_name,
  age,
  gender,
  user_type,
  photos,
  bio,
  country,
  city,
  height_cm,
  body_type,
  education,
  occupation,
  relationship_goal,
  languages,
  interests,
  looking_for_gender,
  age_preference_min,
  age_preference_max,
  distance_preference_km,
  is_verified,
  is_active,
  is_premium,
  created_at,
  last_active_at
`;

// Discover also reads nationality once 20261207120000_add_member_nationality.sql
// is applied. Until then the view has no such column, so the query falls back to
// the list above instead of failing.
const DISCOVER_PROFILE_SELECT = MATCHING_PROFILE_SELECT.replace("country,", "country,\n  nationality,");
const UNDEFINED_COLUMN = "42703";

const DISCOVERY_LOAD_ERROR =
  "Discovery could not load. Check your connection and try again.";
const MATCHES_LOAD_ERROR =
  "Matches could not load. Check your connection and try again.";
const LIKES_LOAD_ERROR =
  "Likes could not load. Check your connection and try again.";

/**
 * Calculate match score between current user and potential match
 * Returns score from 0-100
 */
export const calculateMatchScore = (
  currentUser: Partial<Profile>,
  candidate: Partial<Profile>,
): number => {
  let score = 0;

  // 1. RELATIONSHIP GOAL MATCH (25 points max)
  // "Marriage" is no longer offered; older stored values count as long-term.
  const goalOf = (goal?: string | null) => (goal === "marriage" ? "long-term" : goal);
  const userGoal = goalOf(currentUser.relationship_goal);
  const candidateGoal = goalOf(candidate.relationship_goal);
  if (userGoal && candidateGoal) {
    if (userGoal === candidateGoal) {
      score += 25; // Perfect match
    } else if (userGoal === "dating" || candidateGoal === "dating") {
      score += 10; // Open to different levels
    }
  }

  // 2. SHARED INTERESTS (20 points max)
  if (
    currentUser.interests &&
    candidate.interests &&
    currentUser.interests.length > 0 &&
    candidate.interests.length > 0
  ) {
    const candidateInterests = candidate.interests;
    const sharedInterests = currentUser.interests.filter((interest: string) =>
      candidateInterests.includes(interest),
    );
    const interestScore = Math.min(
      20,
      (sharedInterests.length / currentUser.interests.length) * 20,
    );
    score += interestScore;
  }

  // 3. SHARED LANGUAGES (15 points max)
  if (
    currentUser.languages &&
    candidate.languages &&
    currentUser.languages.length > 0 &&
    candidate.languages.length > 0
  ) {
    const candidateLanguages = candidate.languages;
    const sharedLanguages = currentUser.languages.filter((lang: string) =>
      candidateLanguages.includes(lang),
    );
    const languageScore = Math.min(
      15,
      (sharedLanguages.length /
        Math.max(currentUser.languages.length, candidate.languages.length)) *
        15,
    );
    score += languageScore;
  }

  // 4. LOCATION (15 points max)
  if (
    currentUser.city &&
    candidate.city &&
    currentUser.city === candidate.city
  ) {
    score += 15; // Same city
  } else if (
    currentUser.country &&
    candidate.country &&
    currentUser.country === candidate.country
  ) {
    score += 8; // Same country
  }

  // 5. AGE COMPATIBILITY (10 points max)
  if (currentUser.age && candidate.age) {
    const ageDiff = Math.abs(currentUser.age - candidate.age);
    if (ageDiff <= 3) {
      score += 10; // Very close age
    } else if (ageDiff <= 5) {
      score += 8;
    } else if (ageDiff <= 10) {
      score += 5;
    } else if (ageDiff <= 15) {
      score += 2;
    }
  }

  // 6. EDUCATION LEVEL (10 points max)
  if (currentUser.education && candidate.education) {
    const educationLevels = [
      "high-school",
      "some-college",
      "bachelors",
      "masters",
      "phd",
    ];
    const userLevel = educationLevels.indexOf(
      currentUser.education.toLowerCase(),
    );
    const candidateLevel = educationLevels.indexOf(
      candidate.education.toLowerCase(),
    );
    if (userLevel !== -1 && candidateLevel !== -1) {
      const levelDiff = Math.abs(userLevel - candidateLevel);
      if (levelDiff === 0) {
        score += 10; // Same level
      } else if (levelDiff === 1) {
        score += 7; // Adjacent level
      } else if (levelDiff === 2) {
        score += 4;
      }
    }
  }

  // 7. ACTIVITY SIGNAL (2 points max)
  // Verification is shown as a trust signal, not an automatic ranking boost.
  // Recently active users get priority.
  if (candidate.last_active_at) {
    const hoursSinceActive =
      (Date.now() - new Date(candidate.last_active_at).getTime()) /
      (1000 * 60 * 60);
    if (hoursSinceActive < 24) {
      score += 2; // Active within 24 hours
    } else if (hoursSinceActive < 72) {
      score += 1; // Active within 3 days
    }
  }

  return Math.round(score);
};

const validateSwipeIds = (
  fromUserId: string,
  toUserId: string,
  action: "like" | "pass",
): { fromUserId?: string; toUserId?: string; error?: string } => {
  const normalizedFromUserId = fromUserId.trim();
  const normalizedToUserId = toUserId.trim();

  if (!normalizedFromUserId || !normalizedToUserId) {
    return { error: `Choose a member to ${action}.` };
  }

  if (!isUuid(normalizedFromUserId) || !isUuid(normalizedToUserId)) {
    return {
      error: "This member could not be identified. Go back and try again.",
    };
  }

  if (normalizedFromUserId === normalizedToUserId) {
    return { error: `You cannot ${action} yourself.` };
  }

  return { fromUserId: normalizedFromUserId, toUserId: normalizedToUserId };
};

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

type LikeProfileRpcResult = {
  success?: boolean;
  is_match?: boolean;
  matched_profile?: Profile | null;
  error?: string | null;
};

type MatchingAction = "like" | "pass" | "undo";

export const MATCHING_ERRORS = {
  LIKE: "Like did not send. Check your connection and try again.",
  PASS: "Pass did not save. Check your connection and try again.",
  UNDO: "Undo did not complete. Check your connection and try again.",
  SUPERLIKE: "Super like did not send. Check your connection and try again.",
  RATE_LIMITED: "You are swiping too quickly. Wait a moment and try again.",
} as const;

const getCanonicalPairKey = (userA: string, userB: string): string =>
  [userA, userB].sort().join(":");

const getTimestampMs = (value?: string | null): number => {
  if (!value) return 0;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

const isRateLimitError = (error: unknown): boolean => {
  if (!error || typeof error !== "object") return false;
  const record = error as { code?: unknown; status?: unknown; message?: unknown };
  if (record.code === "PT429" || record.status === 429) return true;
  if (typeof record.message === "string") {
    const lower = record.message.toLowerCase();
    return lower.includes("too many") || lower.includes("rate_limited");
  }
  return false;
};

const getSafeMatchingActionError = (
  action: MatchingAction,
  error?: unknown,
): string => {
  if (isRateLimitError(error)) {
    return MATCHING_ERRORS.RATE_LIMITED;
  }

  if (action === "pass") {
    return MATCHING_ERRORS.PASS;
  }

  if (action === "undo") {
    return MATCHING_ERRORS.UNDO;
  }

  return MATCHING_ERRORS.LIKE;
};

const isReviewedLaunchDiscoveryProfile = (profile: {
  is_verified?: boolean | null;
  is_active?: boolean | null;
}) => profile.is_verified === true && profile.is_active === true;

/**
 * Fetch profiles for discovery based on user preferences
 * - Filters by opposite user_type (filipinas see foreigners, foreigners see filipinas)
 * - Filters by gender preference
 * - Filters by age preference
 * - Excludes already liked/passed profiles
 * - Only shows active profiles
 * - SMART MATCHING: Scores and ranks profiles by compatibility
 */
export const fetchDiscoverProfiles = async (
  userId: string,
  limit: number = 20,
): Promise<{ data: Profile[] | null; error: string | null }> => {
  try {
    // Get current user's profile to determine preferences
    const { data: currentUser, error: userError } = await supabase
      .from("profiles")
      .select(MATCHING_PROFILE_SELECT)
      .eq("id", userId)
      .single();

    if (userError || !currentUser) {
      return { data: null, error: DISCOVERY_LOAD_ERROR };
    }

    if (!isReviewedLaunchDiscoveryProfile(currentUser)) {
      return { data: [], error: null };
    }

    // Determine which user_type to show
    const targetUserType =
      currentUser.user_type === "filipina" ? "foreigner" : "filipina";

    // Get IDs of users already liked or passed
    const [{ data: likedUsers }, { data: passedUsers }] = await Promise.all([
      supabase.from("likes").select("to_user_id").eq("from_user_id", userId),
      supabase.from("passes").select("to_user_id").eq("from_user_id", userId),
    ]);

    const excludedIds = [
      ...(likedUsers?.map((l) => l.to_user_id) || []),
      ...(passedUsers?.map((p) => p.to_user_id) || []),
      userId, // Exclude self
    ];

    // Build query - fetch MORE profiles for better scoring
    const buildQuery = (columns: string) => {
      let query = supabase
        .from("discoverable_profiles")
        .select(columns)
        .eq("user_type", targetUserType)
        .eq("is_verified", true)
        .eq("is_active", true)
        .not("id", "in", `(${excludedIds.join(",")})`)
        .limit(limit * 3); // Fetch 3x to allow for better scoring

      // Filter by gender preference
      if (
        currentUser.looking_for_gender &&
        currentUser.looking_for_gender !== "both"
      ) {
        query = query.eq("gender", currentUser.looking_for_gender);
      }

      // Filter by age preference (hard filter)
      if (currentUser.age_preference_min) {
        query = query.gte("age", currentUser.age_preference_min);
      }
      if (currentUser.age_preference_max) {
        query = query.lte("age", currentUser.age_preference_max);
      }
      return query;
    };

    let result = await buildQuery(DISCOVER_PROFILE_SELECT);
    if (result.error?.code === UNDEFINED_COLUMN) {
      result = await buildQuery(MATCHING_PROFILE_SELECT);
    }
    const { error } = result;
    // The column list is built at runtime, so supabase-js can't infer the row type.
    const profiles = result.data as unknown as Profile[] | null;

    if (error) {
      return { data: null, error: DISCOVERY_LOAD_ERROR };
    }

    if (!profiles || profiles.length === 0) {
      return { data: [], error: null };
    }

    // Calculate match scores for each profile
    const scoredProfiles = profiles.map((profile) => ({
      ...profile,
      matchScore: calculateMatchScore(currentUser, profile),
    }));

    // Sort by match score (highest first)
    scoredProfiles.sort((a, b) => b.matchScore - a.matchScore);

    // Take top matches up to limit
    const topMatches = await withSignedProfilePhotosList(
      scoredProfiles.slice(0, limit),
    );

    return { data: topMatches, error: null };
  } catch {
    console.error("Error fetching discover profiles.");
    return { data: null, error: DISCOVERY_LOAD_ERROR };
  }
};

/**
 * Like a profile
 * - Saves the like to database
 * - Checks if it's a mutual like (match)
 * - Updates is_match field if mutual
 */
export const likeProfile = async (
  fromUserId: string,
  toUserId: string,
): Promise<SwipeResult> => {
  const validatedIds = validateSwipeIds(fromUserId, toUserId, "like");
  if (validatedIds.error || !validatedIds.toUserId) {
    return { success: false, error: validatedIds.error };
  }

  try {
    const { data, error } = await supabase.rpc("like_profile", {
      p_to_user_id: validatedIds.toUserId,
    });

    if (error) {
      return { success: false, error: getSafeMatchingActionError("like", error) };
    }

    const result = (
      Array.isArray(data) ? data[0] : data
    ) as LikeProfileRpcResult | null;

    if (!result?.success) {
      return {
        success: false,
        error: getSafeMatchingActionError("like"),
      };
    }

    return {
      success: true,
      isMatch: Boolean(result.is_match),
      matchedProfile: result.matched_profile
        ? await withSignedProfilePhotos(result.matched_profile)
        : undefined,
    };
  } catch {
    console.error("Error liking profile.");
    return { success: false, error: getSafeMatchingActionError("like") };
  }
};

/**
 * Pass on a profile
 * - Saves the pass to database
 * - User won't see this profile again
 */
export const passProfile = async (
  fromUserId: string,
  toUserId: string,
): Promise<{ success: boolean; error?: string }> => {
  const validatedIds = validateSwipeIds(fromUserId, toUserId, "pass");
  if (validatedIds.error || !validatedIds.toUserId) {
    return { success: false, error: validatedIds.error };
  }

  try {
    void fromUserId;

    const { error } = await supabase.rpc("pass_profile", {
      p_to_user_id: validatedIds.toUserId,
    });

    if (error) {
      return { success: false, error: getSafeMatchingActionError("pass", error) };
    }

    return { success: true };
  } catch {
    console.error("Error passing profile.");
    return { success: false, error: getSafeMatchingActionError("pass") };
  }
};

/**
 * Get all matches for a user
 * - Returns profiles where is_match = true
 * - Includes profile details
 */
export const getMatches = async (
  userId: string,
): Promise<{ data: Match[] | null; error: string | null }> => {
  try {
    // Get all likes where this user is involved and is_match = true
    const { data: likes, error: likesError } = await supabase
      .from("likes")
      .select("*")
      .eq("is_match", true)
      .or(`from_user_id.eq.${userId},to_user_id.eq.${userId}`)
      .order("matched_at", { ascending: false });

    if (likesError) {
      return { data: null, error: MATCHES_LOAD_ERROR };
    }

    if (!likes || likes.length === 0) {
      return { data: [], error: null };
    }

    // Mutual matches create two directional likes rows (A->B and B->A).
    // Collapse them into one canonical row per unordered user pair, keeping the
    // most recent timestamp so cards and keys stay unique.
    const canonicalLikesByPair = new Map<string, (typeof likes)[number]>();
    for (const like of likes) {
      const pairKey = getCanonicalPairKey(like.from_user_id, like.to_user_id);
      const existing = canonicalLikesByPair.get(pairKey);
      if (
        !existing ||
        getTimestampMs(like.matched_at || like.created_at) >
          getTimestampMs(existing.matched_at || existing.created_at)
      ) {
        canonicalLikesByPair.set(pairKey, like);
      }
    }
    const canonicalLikes = Array.from(canonicalLikesByPair.values());

    // Get the matched user IDs (the other person in each match)
    const matchedUserIds = Array.from(
      new Set(
        canonicalLikes.map((like) =>
          like.from_user_id === userId ? like.to_user_id : like.from_user_id,
        ),
      ),
    );

    // Fetch profiles for all matched users
    const { data: profiles, error: profilesError } = await supabase
      .from("discoverable_profiles")
      .select(MATCHING_PROFILE_SELECT)
      .in("id", matchedUserIds);

    if (profilesError) {
      return { data: null, error: MATCHES_LOAD_ERROR };
    }

    const signedProfiles = await withSignedProfilePhotosList(profiles);

    // Combine likes with profiles. If the profile is no longer discoverable
    // because of privacy/blocking/moderation state, omit it instead of
    // returning a broken or misleading match card.
    const seenProfileIds = new Set<string>();
    const matches: Match[] = canonicalLikes
      .flatMap((like) => {
        const matchedUserId =
          like.from_user_id === userId ? like.to_user_id : like.from_user_id;
        if (seenProfileIds.has(matchedUserId)) {
          return [];
        }
        const profile = signedProfiles.find((p) => p.id === matchedUserId);

        if (!profile) {
          return [];
        }

        seenProfileIds.add(matchedUserId);
        return [
          {
            id: like.id,
            profile,
            matched_at: like.matched_at || like.created_at,
            is_mutual: true,
          },
        ];
      })
      .sort(
        (left, right) =>
          getTimestampMs(right.matched_at) - getTimestampMs(left.matched_at),
      );

    return { data: matches, error: null };
  } catch {
    console.error("Error fetching matches.");
    return { data: null, error: MATCHES_LOAD_ERROR };
  }
};

/**
 * Get users who liked the current user (but not matched yet)
 * - Returns profiles of users who liked you
 * - Doesn't include mutual matches (those are in getMatches)
 */
export const getLikesReceived = async (
  userId: string,
): Promise<{ data: Profile[] | null; error: string | null }> => {
  try {
    const { data: likes, error: likesError } = await supabase
      .from("likes")
      .select("from_user_id")
      .eq("to_user_id", userId)
      .eq("is_match", false);

    if (likesError) {
      return { data: null, error: LIKES_LOAD_ERROR };
    }

    if (!likes || likes.length === 0) {
      return { data: [], error: null };
    }

    const userIds = likes.map((like) => like.from_user_id);

    const { data: profiles, error: profilesError } = await supabase
      .from("discoverable_profiles")
      .select(MATCHING_PROFILE_SELECT)
      .in("id", userIds);

    if (profilesError) {
      return { data: null, error: LIKES_LOAD_ERROR };
    }

    return { data: await withSignedProfilePhotosList(profiles), error: null };
  } catch {
    console.error("Error fetching received likes.");
    return { data: null, error: LIKES_LOAD_ERROR };
  }
};

/**
 * Super like a profile.
 * Currently uses the same hardened server-side match flow as a regular like.
 */
export const superLikeProfile = async (
  fromUserId: string,
  toUserId: string,
): Promise<SwipeResult> => {
  return await likeProfile(fromUserId, toUserId);
};

/**
 * Undo last swipe.
 */
export const undoLastSwipe = async (
  userId: string,
): Promise<{ success: boolean; error?: string }> => {
  if (!userId) {
    return { success: false, error: "Sign in before undoing a swipe." };
  }

  try {
    void userId;

    const { error } = await supabase.rpc("undo_last_swipe");

    if (error) {
      return { success: false, error: getSafeMatchingActionError("undo") };
    }

    return { success: true };
  } catch {
    console.error("Error undoing swipe.");
    return { success: false, error: getSafeMatchingActionError("undo") };
  }
};
