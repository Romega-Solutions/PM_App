/**
 * Edit profile (redesign, Dec 2026): photos, then a few fields, then Save.
 * Data hooks are unchanged (useProfile, useUpdateProfile, useUploadPhoto).
 */
import { useProfile } from "@/src/features/profile/hooks/userProfile";
import { useUpdateProfile } from "@/src/features/profile/hooks/useUpdateProfile";
import { useUploadPhoto } from "@/src/features/profile/hooks/useUploadPhoto";
import { useAuthStore } from "@/src/stores/authStore";
import { AppText, Button, Header, IconButton, Notice, Screen, TextField, color, radius, space } from "@/src/ui";
import { useRouter } from "expo-router";
import { ImagePlus, X } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";
import { getDemoProfileApiData, saveDemoProfileUpdates } from "../data/demoProfileStore";

const MAX_PHOTOS = 6;
const MIN_PHOTOS = 3; // the profile-completion trigger counts 3

export default function EditProfileScreen() {
  const router = useRouter();
  const isDemoMode = useAuthStore((state) => state.isDemoMode);

  const { profile, loading, refresh } = useProfile(!isDemoMode);
  const { updateProfile, updating, error: updateError } = useUpdateProfile();
  const { pickAndUploadPhoto, deletePhoto, uploading, error: photoError } = useUploadPhoto();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [city, setCity] = useState("");
  const [occupation, setOccupation] = useState("");
  const [education, setEducation] = useState("");
  const [nationality, setNationality] = useState("");
  const [fromAbroad, setFromAbroad] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const source = isDemoMode ? getDemoProfileApiData() : profile;
    if (!source) return;
    setFirstName(source.first_name || "");
    setLastName(source.last_name || "");
    setCity(source.location_name || "");
    setOccupation(source.occupation || "");
    setEducation(source.education || "");
    setNationality(source.nationality || "");
    setFromAbroad(source.user_type === "foreigner");
    setPhotos(source.photos || []);
  }, [isDemoMode, profile]);

  // Settings pages open only from Profile, so Back always returns there.
  const back = () => router.navigate("/profile");

  const addPhoto = async () => {
    setError(null);
    const result = await pickAndUploadPhoto(photos);
    if (result.success && result.url) {
      setPhotos((current) => [result.url!, ...current.filter((uri) => uri !== result.url)].slice(0, MAX_PHOTOS));
      if (!isDemoMode) refresh();
    }
  };

  const removePhoto = async (uri: string) => {
    setError(null);
    if (photos.length <= MIN_PHOTOS) {
      setError(`Keep at least ${MIN_PHOTOS} photos. Add a new one first.`);
      return;
    }
    const removed = await deletePhoto(uri, photos);
    if (removed) {
      setPhotos((current) => current.filter((photo) => photo !== uri));
      if (!isDemoMode) refresh();
    }
  };

  const handleSave = async () => {
    setError(null);
    if (!firstName.trim()) {
      setError("Add your first name.");
      return;
    }
    const trimmedNationality = nationality.replace(/\s+/g, " ").trim();
    if (fromAbroad && (trimmedNationality.length < 2 || trimmedNationality.length > 60)) {
      setError("Add your nationality, for example American.");
      return;
    }

    const changes = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      occupation: occupation.trim(),
      education: education.trim(),
      location_name: city.trim(),
      ...(fromAbroad ? { nationality: trimmedNationality } : {}),
    };

    if (isDemoMode) {
      saveDemoProfileUpdates(changes);
      back();
      return;
    }

    if (await updateProfile(changes)) back();
  };

  const header = <Header title="Edit profile" onBack={back} />;

  if (loading && !isDemoMode) {
    return (
      <Screen header={header}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={color.accent} accessibilityLabel="Loading your profile" />
        </View>
      </Screen>
    );
  }

  const shownError = error ?? photoError ?? updateError;
  const slots = Array.from({ length: MAX_PHOTOS }, (_, index) => photos[index] ?? null);

  return (
    <Screen
      scroll
      edges={["top", "bottom"]}
      header={header}
      footer={
        <Button label="Save" onPress={handleSave} loading={updating} disabled={updating || uploading} fullWidth />
      }
    >
      <View style={styles.grid}>
        {slots.map((uri, index) =>
          uri ? (
            <View key={uri} style={styles.slot}>
              <Image source={{ uri }} style={styles.photo} accessibilityLabel={`Your photo ${index + 1}`} />
              <IconButton
                filled
                label={`Remove photo ${index + 1}`}
                icon={<X size={18} color={color.onInverse} />}
                onPress={() => removePhoto(uri)}
                style={styles.remove}
              />
              {index === 0 ? (
                <View style={styles.mainTag}>
                  <AppText variant="caption">Main</AppText>
                </View>
              ) : null}
            </View>
          ) : (
            <Pressable
              key={`empty-${index}`}
              onPress={addPhoto}
              disabled={uploading}
              accessibilityRole="button"
              accessibilityLabel="Add a photo"
              style={({ pressed }) => [styles.slot, styles.empty, pressed && styles.emptyPressed]}
            >
              {uploading && index === photos.length ? (
                <ActivityIndicator color={color.accent} accessibilityLabel="Uploading photo" />
              ) : (
                <ImagePlus size={24} color={color.textSecondary} />
              )}
            </Pressable>
          ),
        )}
      </View>

      {shownError ? (
        <View style={styles.notice}>
          <Notice text={shownError} />
        </View>
      ) : null}

      <View style={styles.fields}>
        <TextField label="First name" value={firstName} onChangeText={setFirstName} autoCapitalize="words" />
        <TextField label="Last name" value={lastName} onChangeText={setLastName} autoCapitalize="words" />
        <TextField label="City" value={city} onChangeText={setCity} autoCapitalize="words" />
        {fromAbroad ? (
          <TextField
            label="Nationality"
            placeholder="e.g. American"
            value={nationality}
            onChangeText={setNationality}
            autoCapitalize="words"
            maxLength={60}
          />
        ) : null}
        <TextField label="Work" value={occupation} onChangeText={setOccupation} />
        <TextField label="Education" value={education} onChangeText={setEducation} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm, marginTop: space.sm },
  slot: {
    width: "31.5%",
    aspectRatio: 4 / 5,
    borderRadius: radius.md,
    overflow: "hidden",
    backgroundColor: color.surfaceHigh,
  },
  photo: { ...StyleSheet.absoluteFillObject, width: "100%", height: "100%" },
  remove: { position: "absolute", top: 2, right: 2 },
  mainTag: {
    position: "absolute",
    left: space.xs,
    bottom: space.xs,
    backgroundColor: color.highlight,
    borderRadius: radius.pill,
    paddingHorizontal: space.sm,
    paddingVertical: 2,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: color.lineStrong,
    backgroundColor: color.surface,
  },
  emptyPressed: { backgroundColor: color.surfaceHigh },
  notice: { marginTop: space.lg },
  fields: { gap: space.lg, marginTop: space.xl },
});
