import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSSO, useAuth } from "@clerk/expo";

WebBrowser.maybeCompleteAuthSession();

interface Props {
  onSuccess: (clerkToken: string) => void;
  onError: (msg: string) => void;
  label?: string;
  disabled?: boolean;
}

export function useWarmUpBrowser() {
  useEffect(() => {
    if (Platform.OS !== "android") return;
    void WebBrowser.warmUpAsync();
    return () => { void WebBrowser.coolDownAsync(); };
  }, []);
}

export default function GoogleButton({ onSuccess, onError, label = "Continue with Google", disabled }: Props) {
  const { startSSOFlow } = useSSO();
  const { getToken } = useAuth();
  const [busy, setBusy] = useState(false);
  useWarmUpBrowser();

  async function handlePress() {
    setBusy(true);
    try {
      const { createdSessionId, setActive } = await startSSOFlow({
        strategy: "oauth_google",
        redirectUrl: AuthSession.makeRedirectUri(),
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        const token = await getToken();
        if (token) {
          onSuccess(token);
        } else {
          onError("Could not get authentication token. Please try again.");
        }
      }
    } catch (err: any) {
      const msg = err?.errors?.[0]?.longMessage || err?.message || "Google sign-in failed. Please try again.";
      onError(msg);
    } finally {
      setBusy(false);
    }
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
