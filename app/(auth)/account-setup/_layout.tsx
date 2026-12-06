import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { color } from "@/src/ui";

export default function AccountSetupLayout() {
  return (
    <>
      <StatusBar style="dark" backgroundColor={color.bg} />
      <Stack
        screenOptions={{
          headerShown: false,
          gestureEnabled: true,
          fullScreenGestureEnabled: true,
          animation: "slide_from_right",
          contentStyle: { backgroundColor: color.bg },
        }}
      >
        <Stack.Screen
          name="basic-info"
          options={{
            title: "Basic Information",
          }}
        />
        <Stack.Screen
          name="profile-photos"
          options={{
            title: "Profile Photos",
          }}
        />
        <Stack.Screen
          name="location"
          options={{
            title: "Location",
          }}
        />
        <Stack.Screen
          name="preferences"
          options={{
            title: "Preferences",
          }}
        />
        <Stack.Screen
          name="verification-upload"
          options={{
            title: "Verification",
          }}
        />
        <Stack.Screen
          name="welcome-complete"
          options={{
            title: "Welcome",
          }}
        />
      </Stack>
    </>
  );
}
