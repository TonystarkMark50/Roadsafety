import { Feather } from "@expo/vector-icons";
import {
  useGetReport,
  useUpvoteReport,
  useDownvoteReport,
  useGetReportTimeline,
} from "@workspace/api-client-react";
import { router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const STATUS_CONFIG: Record<string, { label: string; color: string; step: number; icon: keyof typeof Feather.glyphMap }> = {
  submitted:    { label: "Submitted",    color: "#7a8499", step: 0, icon: "send" },
  under_review: { label: "Under Review", color: "#f59e0b", step: 1, icon: "eye" },
  assigned:     { label: "Assigned",     color: "#4ba8f7", step: 2, icon: "user-check" },
  in_progress:  { label: "In Progress",  color: "#a855f7", step: 3, icon: "tool" },
  resolved:     { label: "Resolved",     color: "#22c55e", step: 4, icon: "check-circle" },
};

const SEVERITY_CONFIG: Record<string, { label: string; color: string }> = {
  low:      { label: "Low",      color: "#22c55e" },
  medium:   { label: "Medium",   color: "#f59e0b" },
  high:     { label: "High",     color: "#f97316" },
  critical: { label: "Critical", color: "#ef4444" },
};

function formatDate(str: string) {
  return new Date(str).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function formatDateShort(str: string) {
  return new Date(str).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
}

function formatCategory(cat: string) {
  return cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function communityScore(upvotes: number, downvotes: number): { label: string; color: string; pct: number } {
  const total = upvotes + downvotes;
  if (total === 0) return { label: "No votes yet", color: "#64748b", pct: 0 };
  const pct = Math.round((upvotes / total) * 100);
  if (pct >= 80) return { label: "Highly Confirmed", color: "#22c55e", pct };
  if (pct >= 50) return { label: "Confirmed", color: "#4ba8f7", pct };
  return { label: "Disputed", color: "#f97316", pct };
}

export default function ReportDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data: report, isLoading, refetch } = useGetReport(Number(id));
  const { data: timeline } = useGetReportTimeline(Number(id));
  const upvoteMutation   = useUpvoteReport();
  const downvoteMutation = useDownvoteReport();

  async function handleUpvote() {
    if (!report) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await upvoteMutation.mutateAsync({ id: report.id });
    refetch();
  }

  async function handleDownvote() {
    if (!report) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await downvoteMutation.mutateAsync({ id: report.id });
    refetch();
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background, flex: 1 }]}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!report) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background, flex: 1 }]}>
        <Feather name="alert-circle" size={32} color={colors.mutedForeground} />
        <Text style={[styles.errorText, { color: colors.mutedForeground }]}>Report not found</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: colors.primary }]}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const status   = STATUS_CONFIG[report.status] ?? { label: report.status, color: colors.mutedForeground, step: 0, icon: "circle" as const };
  const severity = SEVERITY_CONFIG[report.severity] ?? { label: report.severity, color: colors.mutedForeground };
  const steps    = Object.values(STATUS_CONFIG);
  const community = communityScore(report.upvotes, report.downvotes ?? 0);

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      {/* Nav header */}
      <View style={[styles.navHeader, { paddingTop: topPad + 8, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.foreground }]} numberOfLines={1}>
          {report.ticketId}
        </Text>
        {/* Community vote buttons */}
        <View style={styles.voteRow}>
          <TouchableOpacity
            style={[styles.voteBtn, { backgroundColor: colors.primary + "18" }]}
            onPress={handleUpvote}
            disabled={upvoteMutation.isPending}
          >
            <Feather name="thumbs-up" size={14} color={colors.primary} />
            <Text style={[styles.voteCount, { color: colors.primary }]}>{report.upvotes}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.voteBtn, { backgroundColor: "#ef444418" }]}
            onPress={handleDownvote}
            disabled={downvoteMutation.isPending}
          >
            <Feather name="thumbs-down" size={14} color="#ef4444" />
            <Text style={[styles.voteCount, { color: "#ef4444" }]}>{report.downvotes ?? 0}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: (Platform.OS === "web" ? 34 : insets.bottom) + 32 },
        ]}
      >
        {/* Header card */}
        <View style={[styles.headerCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.foreground }]}>{report.title}</Text>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, { backgroundColor: status.color + "20" }]}>
              <View style={[styles.dot, { backgroundColor: status.color }]} />
              <Text style={[styles.badgeText, { color: status.color }]}>{status.label}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: severity.color + "20" }]}>
              <Text style={[styles.badgeText, { color: severity.color }]}>{severity.label}</Text>
            </View>
            <View style={[styles.badge, { backgroundColor: colors.muted }]}>
              <Text style={[styles.badgeText, { color: colors.mutedForeground }]}>
                {formatCategory(report.category)}
              </Text>
            </View>
          </View>
        </View>

        {/* Community verification bar */}
        <View style={[styles.communityCard, { backgroundColor: colors.card, borderColor: community.color + "40" }]}>
          <View style={styles.communityHeader}>
            <Feather name="users" size={14} color={community.color} />
            <Text style={[styles.communityTitle, { color: community.color }]}>Community Verification</Text>
            <Text style={[styles.communityLabel, { color: community.color }]}>{community.label}</Text>
          </View>
          <View style={[styles.barTrack, { backgroundColor: colors.muted }]}>
            <View style={[styles.barFill, { width: `${community.pct}%` as any, backgroundColor: community.color }]} />
          </View>
          <View style={styles.communityFooter}>
            <Text style={[styles.communityCount, { color: colors.mutedForeground }]}>
              👍 {report.upvotes} confirmed
            </Text>
            <Text style={[styles.communityCount, { color: colors.mutedForeground }]}>
              👎 {report.downvotes ?? 0} disputed
            </Text>
          </View>
        </View>

        {/* Progress stepper */}
        <View style={[styles.progressCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Progress</Text>
          <View style={styles.progressSteps}>
            {steps.map((step, idx) => {
              const done   = idx <= status.step;
              const active = idx === status.step;
              return (
                <View key={step.label} style={styles.stepWrap}>
                  <View style={[styles.stepCircle, { backgroundColor: done ? step.color : colors.muted, borderColor: done ? step.color : colors.border }]}>
                    {done ? <Feather name="check" size={10} color="#fff" /> : null}
                  </View>
                  {idx < steps.length - 1 && (
                    <View style={[styles.stepLine, { backgroundColor: idx < status.step ? step.color : colors.border }]} />
                  )}
                  <Text style={[styles.stepLabel, { color: active ? step.color : done ? colors.mutedForeground : colors.border }]} numberOfLines={2}>
                    {step.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Live Timeline (Swiggy-style) */}
        {timeline && timeline.length > 0 && (
          <View style={[styles.timelineCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Activity Timeline</Text>
            {[...timeline].reverse().map((entry, idx) => {
              const cfg = STATUS_CONFIG[entry.status] ?? { color: colors.primary, icon: "clock" as const };
              const isFirst = idx === 0;
              return (
                <View key={entry.id} style={styles.timelineRow}>
                  {/* Spine */}
                  <View style={styles.timelineLeft}>
                    <View style={[styles.timelineDot, { backgroundColor: isFirst ? cfg.color : colors.muted, borderColor: cfg.color }]}>
                      <Feather name={cfg.icon as any} size={9} color={isFirst ? "#fff" : cfg.color} />
                    </View>
                    {idx < timeline.length - 1 && (
                      <View style={[styles.timelineSpine, { backgroundColor: colors.border }]} />
                    )}
                  </View>
                  <View style={styles.timelineContent}>
                    <Text style={[styles.timelineStatus, { color: isFirst ? cfg.color : colors.foreground }]}>
                      {entry.status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                    </Text>
                    {entry.note ? (
                      <Text style={[styles.timelineNote, { color: colors.mutedForeground }]}>{entry.note}</Text>
                    ) : null}
                    <Text style={[styles.timelineTime, { color: colors.mutedForeground }]}>
                      {entry.authorName ? `${entry.authorName} · ` : ""}{formatDateShort(entry.createdAt)}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Details */}
        <View style={[styles.detailCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Details</Text>
          <Text style={[styles.description, { color: colors.foreground }]}>{report.description}</Text>

          {[
            { icon: "map-pin" as const,      label: "Address",     value: report.address },
            { icon: "calendar" as const,     label: "Reported",    value: formatDate(report.createdAt) },
            report.userName  ? { icon: "user" as const,        label: "Reported By", value: report.userName } : null,
            report.assignedTo? { icon: "briefcase" as const,   label: "Assigned To", value: report.assignedTo } : null,
            report.resolvedAt? { icon: "check-circle" as const, label: "Resolved At", value: formatDate(report.resolvedAt) } : null,
          ]
            .filter(Boolean)
            .map((item) => item && (
              <View key={item.label} style={styles.detailRow}>
                <View style={[styles.detailIcon, { backgroundColor: colors.muted }]}>
                  <Feather name={item.icon} size={14} color={colors.primary} />
                </View>
                <View style={styles.detailContent}>
                  <Text style={[styles.detailLabel, { color: colors.mutedForeground }]}>{item.label}</Text>
                  <Text style={[styles.detailValue, { color: colors.foreground }]}>{item.value}</Text>
                </View>
              </View>
            ))}
        </View>

        {report.adminNote ? (
          <View style={[styles.noteCard, { backgroundColor: colors.primary + "12", borderColor: colors.primary + "30" }]}>
            <Feather name="message-circle" size={16} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.noteLabel, { color: colors.primary }]}>Authority Note</Text>
              <Text style={[styles.noteText, { color: colors.foreground }]}>{report.adminNote}</Text>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center", gap: 12 },
  errorText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  backLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  navHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1,
  },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  navTitle: { fontSize: 16, fontFamily: "Inter_700Bold", flex: 1, textAlign: "center" },
  voteRow: { flexDirection: "row", gap: 6 },
  voteBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20 },
  voteCount: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  container: { padding: 16, gap: 12 },
  headerCard: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 10 },
  title: { fontSize: 18, fontFamily: "Inter_700Bold", lineHeight: 24 },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  badge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  communityCard: {
    borderRadius: 14, borderWidth: 1, padding: 14, gap: 8,
  },
  communityHeader: { flexDirection: "row", alignItems: "center", gap: 6 },
  communityTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold", flex: 1 },
  communityLabel: { fontSize: 12, fontFamily: "Inter_700Bold" },
  barTrack: { height: 6, borderRadius: 3, overflow: "hidden" },
  barFill: { height: 6, borderRadius: 3 },
  communityFooter: { flexDirection: "row", justifyContent: "space-between" },
  communityCount: { fontSize: 12, fontFamily: "Inter_400Regular" },
  progressCard: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 14 },
  sectionLabel: { fontSize: 14, fontFamily: "Inter_700Bold" },
  progressSteps: { flexDirection: "row", alignItems: "flex-start" },
  stepWrap: { flex: 1, alignItems: "center", gap: 6 },
  stepCircle: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  stepLine: { position: "absolute", top: 11, left: "50%", right: "-50%", height: 2, zIndex: -1 },
  stepLabel: { fontSize: 9, fontFamily: "Inter_500Medium", textAlign: "center", lineHeight: 12 },
  timelineCard: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 4 },
  timelineRow: { flexDirection: "row", gap: 12, paddingVertical: 6 },
  timelineLeft: { alignItems: "center", width: 24 },
  timelineDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  timelineSpine: { width: 2, flex: 1, minHeight: 16, marginTop: 2 },
  timelineContent: { flex: 1, gap: 2, paddingBottom: 4 },
  timelineStatus: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  timelineNote: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  timelineTime: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  detailCard: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 12 },
  description: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  detailRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  detailIcon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center", marginTop: 2 },
  detailContent: { flex: 1 },
  detailLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  detailValue: { fontSize: 14, fontFamily: "Inter_500Medium", lineHeight: 20 },
  noteCard: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 12, borderWidth: 1, alignItems: "flex-start" },
  noteLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  noteText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
});
