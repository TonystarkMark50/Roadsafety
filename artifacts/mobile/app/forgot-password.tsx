import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

const BASE_URL = process.env.EXPO_PUBLIC_DOMAIN
  ? `https://${process.env.EXPO_PUBLIC_DOMAIN}`
  : "http://localhost";

export default function ForgotPasswordScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [devUrl, setDevUrl] = useState<string | null>(null);

  async function handleSubmit() {
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${BASE_URL}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }
      setSent(true);
      if (data.devResetUrl) setDevUrl(data.devResetUrl);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setError("Unable to reach the server. Please check your connection.");
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <Feather name="arrow-left" size={20} color={colors.mutedForeground} />
          <Text style={[styles.backText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Back to Sign In
          </Text>
        </TouchableOpacity>

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {sent ? (
            <View style={styles.successContainer}>
              <View style={[styles.successIcon, { backgroundColor: "#22c55e20" }]}>
                <Feather name="check-circle" size={30} color="#22c55e" />
              </View>
              <Text style={[styles.successTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
                Check your email
              </Text>
              <Text style={[styles.successText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                If an account exists for{" "}
                <Text style={{ color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>{email}</Text>
                , we've sent a reset link.
              </Text>

              {devUrl && (
                <View style={[styles.devBox, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" }]}>
                  <Text style={[styles.devLabel, { color: colors.primary, fontFamily: "Inter_600SemiBold" }]}>
                    DEV — Configure SMTP to send real emails:
                  </Text>
                  <TouchableOpacity onPress={() => Linking.openURL(devUrl)}>
                    <Text style={[styles.devLink, { color: colors.primary + "cc", fontFamily: "Inter_400Regular" }]}>
                      {devUrl}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity
                style={[styles.returnBtn, { backgroundColor: colors.primary + "15", borderColor: colors.primary + "30" }]}
                onPress={() => router.replace("/login")}
                activeOpacity={0.8}
              >
                <Text style={[styles.returnBtnText, { color: colors.primary, fontFamily: "Inter_600SemiBold" }]}>
                  Return to Sign In
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={[styles.iconBox, { backgroundColor: colors.primary + "18" }]}>
                <Feather name="mail" size={24} color={colors.primary} />
              </View>

              <Text style={[styles.title, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
                Forgot password?
              </Text>
              <Text style={[styles.subtitle, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                Enter your email and we'll send you a reset link.
              </Text>

              {error ? (
                <View style={[styles.errorBox, { backgroundColor: colors.destructive + "18" }]}>
                  <Feather name="alert-circle" size={14} color={colors.destructive} />
                  <Text style={[styles.errorText, { color: colors.destructive, fontFamily: "Inter_400Regular" }]}>
                    {error}
                  </Text>
                </View>
              ) : null}

              <View style={[styles.inputWrap, { backgroundColor: colors.muted, borderColor: colors.border }]}>
                <Feather name="mail" size={16} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.input, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}
                  placeholder="Email address"
                  placeholderTextColor={colors.mutedForeground}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                />
              </View>

              <TouchableOpacity
                style={[styles.btn, { backgroundColor: colors.primary }, loading && styles.btnDisabled]}
                onPress={handleSubmit}
                disabled={loading}
                activeOpacity={0.8}
              >
                {loading ? (
                  <ActivityIndicator color={colors.primaryForeground} size="small" />
                ) : (
                  <Text style={[styles.btnText, { color: colors.primaryForeground, fontFamily: "Inter_600SemiBold" }]}>
                    Send Reset Link
                  </Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { padding: 20, gap: 20 },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  backText: { fontSize: 14 },
  card: { borderRadius: 16, borderWidth: 1, padding: 24, gap: 14 },
  iconBox: { width: 52, height: 52, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 22 },
  subtitle: { fontSize: 14, lineHeight: 20 },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, borderRadius: 8 },
  errorText: { fontSize: 13, flex: 1 },
  inputWrap: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 14, paddingVertical: 12, borderRadius: 10, borderWidth: 1,
  },
  input: { flex: 1, fontSize: 15 },
  btn: { paddingVertical: 14, borderRadius: 10, alignItems: "center" },
  btnDisabled: { opacity: 0.6 },
  btnText: { fontSize: 15 },
  successContainer: { alignItems: "center", gap: 14 },
  successIcon: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center" },
  successTitle: { fontSize: 22 },
  successText: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  devBox: { borderWidth: 1, borderRadius: 10, padding: 12, gap: 6, width: "100%" },
  devLabel: { fontSize: 11 },
  devLink: { fontSize: 11, textDecorationLine: "underline" },
  returnBtn: { borderWidth: 1, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  returnBtnText: { fontSize: 14 },
});
