import * as Google from "expo-auth-session/providers/google";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

WebBrowser.maybeCompleteAuthSession();

interface Props {
  onSuccess: (accessToken: string) => void;
  onError: (msg: string) => void;
  label?: string;
  disabled?: boolean;
}

export default function GoogleButton({ onSuccess, onError, label = "Continue with Google", disabled }: Props) {
  const clientId = process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID;
  const [busy, setBusy] = useState(false);

  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: clientId ?? "",
    scopes: ["openid", "profile", "email"],
  });

  useEffect(() => {
    if (!response) return;
    if (response.type === "success" && response.authentication?.accessToken) {
      onSuccess(response.authentication.accessToken);
    } else if (response.type === "error") {
      setBusy(false);
      onError(response.error?.message || "Google sign-in failed. Please try again.");
    } else if (response.type === "dismiss" || response.type === "cancel") {
      setBusy(false);
    }
  }, [response]);

  function handlePress() {
    if (!clientId) {
      onError("Google login is not configured yet. Contact the administrator to set it up.");
      return;
    }
    setBusy(true);
    promptAsync();
  }

  return (
    <TouchableOpacity
      style={[styles.button, (disabled || busy) && styles.disabled]}
      onPress={handlePress}
      disabled={disabled || busy}
      activeOpacity={0.85}
    >
      {busy ? (
        <ActivityIndicator size="small" color="#4285F4" />
      ) : (
        <>
          <MaterialCommunityIcons name="google" size={18} color="#4285F4" />
          <Text style={styles.text}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 13,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#d0d5dd",
    backgroundColor: "#ffffff",
  },
  disabled: { opacity: 0.6 },
  text: {
    fontSize: 14,
    fontWeight: "600",
    color: "#1a1a1a",
    fontFamily: "Inter_600SemiBold",
  },
});
