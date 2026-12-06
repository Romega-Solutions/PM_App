/**
 * Sign-up step 3 of 5: Photos (redesign, Dec 2026).
 * A grid of up to 6 photos; at least 3 to continue. Library or camera.
 * Upload, review and removal still go through useProfilePhotos.
 */
import type { UserType } from "@/src/features/auth/api/authApi";
import { AppText, Button, IconButton, Notice, SetupStep, color, radius, space } from "@/src/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Camera, ImagePlus, X } from "lucide-react-native";
import React, { useCallback, useEffect } from "react";
import { ActivityIndicator, Alert, Image, Platform, Pressable, StyleSheet, View } from "react-native";
import { useProfilePhotos } from "../hooks/useProfilePhotos";

const MIN_PHOTOS = 3;
const MAX_PHOTOS = 6;

export default function AccountProfilePhotosScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ userType?: string }>();
  const userType = params.userType as UserType;

  const { photos, loading, loadingInitial, error, pickFromGallery, takePhoto, uploadPhoto, removePhoto } =
    useProfilePhotos();

  useEffect(() => {
    if (userType !== "filipina" && userType !== "foreigner") {
      router.replace("/(auth)/signin");
    }
  }, [userType, router]);

  const onAdd = useCallback(async () => {
    const uri = await pickFromGallery();
    if (uri) await uploadPhoto(uri);
  }, [pickFromGallery, uploadPhoto]);

  const onTakePhoto = useCallback(async () => {
    const uri = await takePhoto();
    if (uri) await uploadPhoto(uri);
  }, [takePhoto, uploadPhoto]);

  const onRemove = useCallback(
    (uri: string) => {
      if (Platform.OS === "web") {
        if (typeof window === "undefined" || window.confirm("Remove this photo?")) void removePhoto(uri);
        return;
      }
      Alert.alert("Remove this photo?", undefined, [
        { text: "Keep", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => void removePhoto(uri) },
      ]);
    },
    [removePhoto],
  );

  const handleNext = () => {
    if (photos.length < MIN_PHOTOS) return;
    router.push({ pathname: "/(auth)/account-setup/preferences", params: { userType } });
  };

  if (userType !== "filipina" && userType !== "foreigner") return null;

  const busy = loading || loadingInitial;
  const canAdd = !busy && photos.length < MAX_PHOTOS;
  const needed = Math.max(0, MIN_PHOTOS - photos.length);
  const slots = Array.from({ length: MAX_PHOTOS }, (_, index) => photos[index] ?? null);

  return (
    <SetupStep
      step={3}
      title="Add photos"
      intro="Add at least 3 clear, recent photos of you."
      onBack={() => router.back()}
      actionLabel={needed > 0 ? `Add ${needed} more` : "Continue"}
      onAction={handleNext}
      actionDisabled={needed > 0 || busy}
      actionLoading={busy}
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
                onPress={() => onRemove(uri)}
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
              onPress={onAdd}
              disabled={!canAdd}
              accessibilityRole="button"
              accessibilityLabel="Add a photo from your library"
              style={({ pressed }) => [styles.slot, styles.empty, pressed && styles.emptyPressed]}
            >
              {busy && index === photos.length ? (
                <ActivityIndicator color={color.accent} accessibilityLabel="Uploading photo" />
              ) : (
                <ImagePlus size={24} color={color.textSecondary} />
              )}
            </Pressable>
          ),
        )}
      </View>

      <Button
        label="Take a photo"
        variant="secondary"
        icon={<Camera size={20} color={color.text} />}
        onPress={onTakePhoto}
        disabled={!canAdd}
      />

      {error ? <Notice text={error} /> : null}

      <AppText variant="small" tone="muted">
        No IDs, screenshots or group photos. Others see these once you're verified.
      </AppText>
    </SetupStep>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: space.sm },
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
});
