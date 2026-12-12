// One member's full profile, read top to bottom (redesign, Dec 2026).
// The first photo carries name, age and city; the rest of the profile follows as you scroll.
import { BadgeCheck, MoreHorizontal } from "lucide-react-native";
import React from "react";
import { ImageSourcePropType, StyleSheet, View } from "react-native";
import { AppText, Chip, IconButton, PhotoFrame, color, space } from "@/src/ui";
import { formatRelationshipGoal } from "@/src/shared/utils/relationshipGoal";
import type { ProfileCardData } from "./ProfileCard";

const MAX_INTERESTS = 5;
const MAX_EXTRA_PHOTOS = 3;

type ProfileViewProps = {
  profile: ProfileCardData;
  onMore?: () => void; // opens the ⋯ menu (Report, Block); left out when previewing your own profile
};

function cityOnly(location: string): string {
  return location.split(",")[0]?.trim() || location;
}

function extraPhotos(profile: ProfileCardData): ImageSourcePropType[] {
  const gallery = profile.galleryImages ?? [];
  return gallery.filter((image) => image !== profile.image).slice(0, MAX_EXTRA_PHOTOS);
}

function detailRows(profile: ProfileCardData): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  if (profile.occupation) rows.push({ label: "Work", value: profile.occupation });
  if (profile.education) rows.push({ label: "Studied", value: profile.education });
  if (profile.languages?.length) rows.push({ label: "Speaks", value: profile.languages.join(", ") });
  if (profile.heightCm) rows.push({ label: "Height", value: `${profile.heightCm} cm` });
  return rows;
}

export function ProfileView({ profile, onMore }: ProfileViewProps) {
  const goal = formatRelationshipGoal(profile.relationshipGoal);
  const photos = extraPhotos(profile);
  const details = detailRows(profile);
  const interests = profile.interests.slice(0, MAX_INTERESTS);
  const hasBio = profile.bio && profile.bio !== "No bio yet";

  return (
    <View style={styles.wrap}>
      <PhotoFrame source={profile.image} alt={`${profile.name}'s main photo`}>
        <View style={styles.nameBar}>
          <View style={styles.nameCopy}>
            <View style={styles.nameRow}>
              <AppText variant="name" tone="onInverse" accessibilityRole="header">
                {`${profile.name}, ${profile.age}`}
              </AppText>
              {profile.verified ? (
                <BadgeCheck size={22} color={color.onInverse} accessibilityLabel="Verified" />
              ) : null}
            </View>
            <AppText tone="onInverse">
              {profile.nationality
                ? `${profile.nationality} · ${cityOnly(profile.location)}`
                : cityOnly(profile.location)}
            </AppText>
          </View>
          {onMore ? (
            <IconButton
              filled
              label={`More options for ${profile.name}`}
              icon={<MoreHorizontal size={22} color={color.onInverse} />}
              onPress={onMore}
            />
          ) : null}
        </View>
      </PhotoFrame>

      {goal ? (
        <View style={styles.block}>
          <AppText variant="smallStrong" tone="secondary">Looking for</AppText>
          <AppText variant="bodyStrong">{goal}</AppText>
        </View>
      ) : null}

      {hasBio ? (
        <View style={styles.block}>
          <AppText variant="smallStrong" tone="secondary">About</AppText>
          <AppText>{profile.bio}</AppText>
        </View>
      ) : null}

      {photos[0] ? <PhotoFrame source={photos[0]} alt={`Another photo of ${profile.name}`} style={styles.photo} /> : null}

      {interests.length ? (
        <View style={styles.block}>
          <AppText variant="smallStrong" tone="secondary">Interests</AppText>
          <View style={styles.chips}>
            {interests.map((interest) => (
              <Chip key={interest} label={interest} />
            ))}
          </View>
        </View>
      ) : null}

      {photos.slice(1).map((photo, index) => (
        <PhotoFrame key={index} source={photo} alt={`Another photo of ${profile.name}`} style={styles.photo} />
      ))}

      {details.length ? (
        <View style={styles.block}>
          {details.map((row) => (
            <View key={row.label} style={styles.detail}>
              <AppText variant="small" tone="secondary" style={styles.detailLabel}>
                {row.label}
              </AppText>
              <AppText variant="small" style={styles.detailValue}>
                {row.value}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.xxl },
  nameBar: { flexDirection: "row", alignItems: "flex-end", padding: space.lg, gap: space.sm },
  nameCopy: { flex: 1 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: space.sm },
  block: { gap: space.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
  photo: {},
  detail: {
    flexDirection: "row",
    paddingVertical: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.line,
  },
  detailLabel: { width: 88 },
  detailValue: { flex: 1 },
});
