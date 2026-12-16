/**
 * Sign-up step 2 of 5: About you (redesign, Dec 2026).
 * First and last name, age and city. City is saved as a manual location, so the
 * separate location step is no longer part of sign-up.
 */
import { accountApi } from "@/src/features/account/api/accountApi";
import type { UserType } from "@/src/features/auth/api/authApi";
import { useSignupStore } from "@/src/stores/signupStore";
import { Notice, SetupStep, TextField } from "@/src/ui";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";

type FormState = {
  firstName: string;
  lastName: string;
  age: string;
  city: string;
  nationality: string; // members from abroad only
};

type FormErrors = Partial<Record<keyof FormState, string>>;

const SAVE_ERROR = "Your details didn't save. Check your connection and try again.";

function validateField(field: keyof FormState, value: string, userType?: UserType): string | undefined {
  const trimmed = value.trim();
  switch (field) {
    case "firstName":
    case "lastName":
      return trimmed.length < 2 ? "Enter at least 2 letters." : undefined;
    case "age": {
      const age = parseInt(trimmed, 10);
      if (Number.isNaN(age)) return "Enter your age in numbers.";
      if (age < 18) return "PinayMate is for adults 18 and older.";
      if (age > 70) return "Enter an age of 70 or younger.";
      return undefined;
    }
    case "city":
      return trimmed.length < 2 ? "Enter the city you live in." : undefined;
    case "nationality":
      if (userType !== "foreigner") return undefined;
      if (trimmed.length < 2) return "Enter your nationality.";
      return trimmed.length > 60 ? "Keep it to 60 characters." : undefined;
    default:
      return undefined;
  }
}

export default function AccountBasicInfoScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ userType?: string; firstName?: string }>();
  const { getSignupData, clearSignupData } = useSignupStore();
  const userType = params.userType as UserType;

  const [form, setForm] = useState<FormState>({
    firstName: params.firstName || "",
    lastName: "",
    age: "",
    city: "",
    nationality: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Prefill the first name from sign-up if the route didn't carry it
  useEffect(() => {
    if (params.firstName) return;
    const stored = getSignupData();
    if (stored?.firstName) setForm((current) => ({ ...current, firstName: stored.firstName }));
  }, [getSignupData, params.firstName]);

  useEffect(() => {
    if (userType !== "filipina" && userType !== "foreigner") {
      router.replace("/(auth)/signup");
    }
  }, [router, userType]);

  const setField = (field: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleBlur = (field: keyof FormState) => {
    const error = validateField(field, form[field], userType);
    if (error) setErrors((current) => ({ ...current, [field]: error }));
  };

  const handleNext = async () => {
    const next: FormErrors = {};
    (Object.keys(form) as (keyof FormState)[]).forEach((field) => {
      const error = validateField(field, form[field], userType);
      if (error) next[field] = error;
    });
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    setSaveError(null);
    try {
      const result = await accountApi.saveBasicInfo({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        age: parseInt(form.age, 10),
        userType,
      });
      if (!result?.ok) throw new Error("basic info");
      if (userType === "foreigner") await accountApi.saveNationality(form.nationality);

      await accountApi.saveLocation({
        locationType: "manual",
        locationName: form.city.trim(),
        coordinates: null,
        timestamp: new Date().toISOString(),
      });

      clearSignupData();
      router.push({ pathname: "/(auth)/account-setup/profile-photos", params: { userType } });
    } catch {
      console.error("Saving about-you details failed.");
      // Shown inline: Alert.alert does nothing on web.
      setSaveError(SAVE_ERROR);
    } finally {
      setLoading(false);
    }
  };

  if (userType !== "filipina" && userType !== "foreigner") return null;

  return (
    <SetupStep
      step={2}
      title="About you"
      intro="This is what people see first."
      actionLabel="Continue"
      onAction={handleNext}
      actionLoading={loading}
    >
      <TextField
        label="First name"
        value={form.firstName}
        onChangeText={(text) => setField("firstName", text)}
        onBlur={() => handleBlur("firstName")}
        autoCapitalize="words"
        autoComplete="given-name"
        error={errors.firstName}
      />
      <TextField
        label="Last name"
        hint="Only your first name is shown."
        value={form.lastName}
        onChangeText={(text) => setField("lastName", text)}
        onBlur={() => handleBlur("lastName")}
        autoCapitalize="words"
        autoComplete="family-name"
        error={errors.lastName}
      />
      <TextField
        label="Age"
        value={form.age}
        onChangeText={(text) => setField("age", text.replace(/[^0-9]/g, "").slice(0, 2))}
        onBlur={() => handleBlur("age")}
        keyboardType="number-pad"
        maxLength={2}
        error={errors.age}
      />
      <TextField
        label="City"
        placeholder="e.g. Cebu City"
        value={form.city}
        onChangeText={(text) => setField("city", text)}
        onBlur={() => handleBlur("city")}
        autoCapitalize="words"
        autoComplete="postal-address-locality"
        error={errors.city}
      />
      {userType === "foreigner" ? (
        <TextField
          label="Nationality"
          placeholder="e.g. American"
          hint="Shown on your profile next to your city."
          value={form.nationality}
          onChangeText={(text) => setField("nationality", text)}
          onBlur={() => handleBlur("nationality")}
          autoCapitalize="words"
          maxLength={60}
          error={errors.nationality}
        />
      ) : null}

      {saveError ? <Notice text={saveError} /> : null}
    </SetupStep>
  );
}
