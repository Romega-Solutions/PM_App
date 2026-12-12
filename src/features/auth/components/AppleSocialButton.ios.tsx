import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import React, { useState } from "react";
import { Alert, StyleSheet, View } from "react-native";
import { signInWithAppleIdentityToken } from "../api/socialAuth";

type Props = { mode: "signin" | "signup"; disabled?: boolean; onPress?: () => void };

export default function AppleSocialButton({ mode, disabled }: Props) {
  const [loading, setLoading] = useState(false);

  const handlePress = async () => {
    try {
      setLoading(true);
      const rawNonce = Crypto.randomUUID();
      const hashedNonce = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        rawNonce,
      );
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
        nonce: hashedNonce,
      });

      if (!credential.identityToken) {
        throw new Error("Apple did not return a valid identity token.");
      }

      await signInWithAppleIdentityToken({
        identityToken: credential.identityToken,
        nonce: rawNonce,
        firstName: credential.fullName?.givenName,
      });
    } catch (error) {
      const errorCode = (error as { code?: string })?.code;
      if (
        errorCode === "ERR_REQUEST_CANCELED" ||
        (error instanceof Error &&
          error.message.includes("ERR_REQUEST_CANCELED"))
      ) {
        return;
      }
      Alert.alert(
        "Apple sign-in unavailable",
        "Apple sign-in could not be completed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      pointerEvents={disabled || loading ? "none" : "auto"}
      style={[styles.wrapper, (disabled || loading) && styles.disabled]}
    >
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={
          mode === "signup"
            ? AppleAuthentication.AppleAuthenticationButtonType.SIGN_UP
            : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN
        }
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
        cornerRadius={10}
        style={styles.button}
        onPress={handlePress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { minHeight: 50 },
  button: { width: "100%", height: 50 },
  disabled: { opacity: 0.55 },
});
