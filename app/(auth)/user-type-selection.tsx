// "Who are you" is now the first question on the sign-up screen (redesign, Dec 2026).
// This route stays so older links and sign-in still land in the right place.
import { Redirect } from "expo-router";
import React from "react";

export default function UserTypeSelectionRedirect() {
  return <Redirect href="/(auth)/signup" />;
}
