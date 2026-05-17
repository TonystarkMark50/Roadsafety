import { Feather } from "@expo/vector-icons";
import { useListReports } from "@workspace/api-client-react";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ReportCard } from "@/components/ReportCard";
import { useColors } from "@/hooks/useColors";

type StatusFilter = "all" | "submitted" | "under_review" | "in_progress" | "resolved";
type CategoryFilter = "all" | "pothole" | "road_damage" | "accident" | "waterlogging" | "signal_failure" | "illegal_parking" | "congestion" | "other";

const STATUS_FILTERS: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "all" },
  { label: "Submitted", value: "submitted" },
  { label: "In Review", value: "under_review" },
  { label: "In Progress", value: "in_progress" },
  { label: "Resolved", value: "resolved" },
];

const CATEGORY_FILTERS: { label: string; value: CategoryFilter; icon: keyof typeof Feather.glyphMap }[] = [
  { label: "All", value: "all", icon: "grid" },
  { label: "Potholes", value: "pothole", icon: "alert-circle" },
  { label: "Road Damage", value: "road_damage", icon: "zap" },
  { label: "Accidents", value: "accident", icon: "truck" },
  { label: "Waterlogging", value: "waterlogging", icon: "droplet" },
  { label: "Signals", value: "signal_failure", icon: "radio" },
  { label: "Parking", value: "illegal_parking", icon: "slash" },
  { label: "Congestion", value: "congestion", icon: "activity" },
  { label: "Other", value: "other", icon: "more-horizontal" },
];

export default function ReportsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");

  const { data, isLoading, refetch } = useListReports({
    status: statusFilter,
    category: categoryFilter === "all" ? undefined : categoryFilter,
    limit: 50,
  });

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: colors.foreground }]}>Reports</Text>
          <TouchableOpacity
            style={[styles.newBtn, { backgroundColor: colors.primary }]}
            onPress={() => router.push("/report/new")}
            activeOpacity={0.8}
          >
            <Feather name="plus" size={16} color={colors.primaryForeground} />
            <Text style={[styles.newBtnText, { color: colors.primaryForeground }]}>New</Text>
          </TouchableOpacity>
        </View>

        {/* Status filter */}
        <FlatList
          data={STATUS_FILTERS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.value}
          contentContainerStyle={styles.filtersContent}
          renderItem={({ item }) => {
            const active = statusFilter === item.value;
            return (
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  { backgroundColor: active ? colors.primary : colors.muted, borderColor: active ? colors.primary : colors.border },
                ]}
                onPress={() => setStatusFilter(item.value)}
                activeOpacity={0.7}
              >
                <Text style={[styles.filterText, { color: active ? colors.primaryForeground : colors.mutedForeground }]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />

        {/* Department / category filter */}
        <FlatList
          data={CATEGORY_FILTERS}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(item) => item.value}
          contentContainerStyle={styles.filtersContent}
          renderItem={({ item }) => {
            const active = categoryFilter === item.value;
            return (
              <TouchableOpacity
                style={[
                  styles.categoryChip,
                  { backgroundColor: active ? colors.primary + "18" : "transparent", borderColor: active ? colors.primary : colors.border },
                ]}
                onPress={() => setCategoryFilter(item.value)}
                activeOpacity={0.7}
              >
                <Feather name={item.icon} size={12} color={active ? colors.primary : colors.mutedForeground} />
                <Text style={[styles.categoryText, { color: active ? colors.primary : colors.mutedForeground }]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {isLoading ? (
        <ActivityIndicator color={colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={data?.reports ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <ReportCard report={item} />}
          contentContainerStyle={[styles.listContent, { paddingBottom: bottomPad + 100 }]}
          scrollEnabled={!!(data?.reports?.length)}
          onRefresh={refetch}
          refreshing={false}
          ListEmptyComponent={
            <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="inbox" size={32} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No reports found</Text>
              <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
                {statusFilter === "all" && categoryFilter === "all"
                  ? "Be the first to report a road issue"
                  : "No reports match this filter"}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    gap: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  newBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  filtersContent: {
    gap: 8,
    paddingBottom: 2,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  categoryText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  loader: { marginTop: 40 },
  listContent: {
    padding: 16,
  },
  empty: {
    alignItems: "center",
    padding: 40,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    marginTop: 8,
  },
  emptySub: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
