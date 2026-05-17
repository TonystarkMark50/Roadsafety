import { BlurView } from "expo-blur";
import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/contexts/AuthContext";
import { useSidebar } from "@/contexts/SidebarContext";
import { useColors } from "@/hooks/useColors";

const SIDEBAR_WIDTH = Math.min(Dimensions.get("window").width * 0.78, 300);

type MenuItem = {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  route: string;
  accent?: string;
};

const MENU_ITEMS: MenuItem[] = [
  { label: "Home", icon: "home", route: "/(tabs)" },
  { label: "Reports", icon: "file-text", route: "/(tabs)/reports" },
  { label: "Live Map", icon: "map", route: "/(tabs)/map" },
  { label: "Emergency", icon: "alert-triangle", route: "/(tabs)/emergency", accent: "#ef4444" },
  { label: "Transparency", icon: "bar-chart-2", route: "/(tabs)/transparency" },
  { label: "Profile", icon: "user", route: "/(tabs)/profile" },
];

export function SidebarDrawer() {
  const { isOpen, closeSidebar } = useSidebar();
  const { user, logout } = useAuth();
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const slideAnim = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;
  const visibleRef = useRef(false);

  useEffect(() => {
    if (isOpen && !visibleRef.current) {
      visibleRef.current = true;
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 0,
          useNativeDriver: true,
          tension: 65,
          friction: 11,
        }),
        Animated.timing(overlayAnim, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (!isOpen && visibleRef.current) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -SIDEBAR_WIDTH,
          duration: 230,
          useNativeDriver: true,
        }),
        Animated.timing(overlayAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        visibleRef.current = false;
      });
    }
  }, [isOpen, slideAnim, overlayAnim]);

  if (!isOpen && !visibleRef.current) return null;

  async function handleNav(route: string) {
    closeSidebar();
    await Haptics.selectionAsync();
    setTimeout(() => router.push(route as never), 250);
  }

  async function handleLogout() {
    closeSidebar();
    await logout();
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  const initials = user?.name
    ? user.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()
    : "?";

  const roleColor: Record<string, string> = {
    admin: "#a855f7",
    authority: "#f97316",
    emergency: "#ef4444",
    citizen: "#22c55e",
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Overlay */}
      <Animated.View
        style={[styles.overlay, { opacity: overlayAnim }]}
        pointerEvents={isOpen ? "auto" : "none"}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={closeSidebar} />
      </Animated.View>

      {/* Sidebar panel */}
      <Animated.View
        style={[
          styles.sidebar,
          { width: SIDEBAR_WIDTH, transform: [{ translateX: slideAnim }] },
        ]}
      >
        {Platform.OS === "ios" ? (
          <BlurView intensity={80} tint="dark" style={StyleSheet.absoluteFill} />
        ) : (
          <View style={[StyleSheet.absoluteFill, styles.androidBg]} />
        )}

        <View style={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
          {/* Header */}
          <View style={styles.sidebarHeader}>
            <View style={styles.logoRow}>
              <View style={styles.logoIcon}>
                <Text style={styles.logoEmoji}>🛣️</Text>
              </View>
              <View>
                <Text style={styles.logoTitle}>RoadSoS AI</Text>
                <Text style={styles.logoSub}>Civic Safety Platform</Text>
              </View>
            </View>
            <TouchableOpacity onPress={closeSidebar} style={styles.closeBtn} activeOpacity={0.7}>
              <Feather name="x" size={20} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
          </View>

          {/* User card */}
          {user && (
            <View style={styles.userCard}>
              <View style={[styles.avatar, { backgroundColor: (roleColor[user.role] ?? "#4ba8f7") + "30" }]}>
                <Text style={[styles.avatarText, { color: roleColor[user.role] ?? "#4ba8f7" }]}>{initials}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.userName} numberOfLines={1}>{user.name}</Text>
                <Text style={styles.userEmail} numberOfLines={1}>{user.email}</Text>
                <View style={[styles.rolePill, { backgroundColor: (roleColor[user.role] ?? "#4ba8f7") + "22" }]}>
                  <Text style={[styles.roleText, { color: roleColor[user.role] ?? "#4ba8f7" }]}>
                    {user.role}
                  </Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.divider} />

          {/* Menu items */}
          <View style={styles.menuList}>
            {MENU_ITEMS.map((item) => (
              <TouchableOpacity
                key={item.label}
                style={styles.menuItem}
                onPress={() => handleNav(item.route)}
                activeOpacity={0.7}
              >
                <View style={[styles.menuIconWrap, { backgroundColor: (item.accent ?? "#4ba8f7") + "15" }]}>
                  <Feather name={item.icon} size={18} color={item.accent ?? "#4ba8f7"} />
                </View>
                <Text style={[styles.menuLabel, item.accent && { color: item.accent }]}>
                  {item.label}
                </Text>
                <Feather name="chevron-right" size={14} color="rgba(255,255,255,0.2)" />
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.spacer} />

          <View style={styles.divider} />

          {/* Bottom actions */}
          <TouchableOpacity style={styles.menuItem} onPress={() => handleNav("/(tabs)/profile")} activeOpacity={0.7}>
            <View style={[styles.menuIconWrap, { backgroundColor: "#6b7280" + "20" }]}>
              <Feather name="settings" size={18} color="#9ca3af" />
            </View>
            <Text style={styles.menuLabel}>Settings</Text>
            <Feather name="chevron-right" size={14} color="rgba(255,255,255,0.2)" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.8}>
            <Feather name="log-out" size={16} color="#ef4444" />
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  sidebar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    overflow: "hidden",
    borderRightWidth: 1,
    borderRightColor: "rgba(75,168,247,0.12)",
  },
  androidBg: {
    backgroundColor: "rgba(8,15,30,0.97)",
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    gap: 4,
  },
  sidebarHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "rgba(75,168,247,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  logoEmoji: { fontSize: 20 },
  logoTitle: {
    color: "#f0f4f8",
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  logoSub: {
    color: "rgba(255,255,255,0.4)",
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(75,168,247,0.06)",
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(75,168,247,0.1)",
    marginBottom: 4,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  userName: { color: "#f0f4f8", fontSize: 13, fontFamily: "Inter_600SemiBold" },
  userEmail: { color: "rgba(255,255,255,0.4)", fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  rolePill: {
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 4,
  },
  roleText: { fontSize: 10, fontFamily: "Inter_600SemiBold", textTransform: "capitalize" },
  divider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.06)",
    marginVertical: 8,
  },
  menuList: { gap: 2 },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  menuIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  menuLabel: {
    flex: 1,
    color: "rgba(240,244,248,0.88)",
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  spacer: { flex: 1 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: "rgba(239,68,68,0.08)",
    marginTop: 4,
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.15)",
  },
  logoutText: {
    color: "#ef4444",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
});
