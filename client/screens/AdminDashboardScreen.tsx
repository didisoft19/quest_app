import React from "react";
import { View, StyleSheet, Pressable, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { getApiUrl } from "@/lib/query-client";

interface AdminStats {
  totalUsers: number;
  totalListings: number;
  totalEvents: number;
  totalRegions: number;
  pendingVerification: number;
  featuredListings: number;
}

export default function AdminDashboardScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation();

  const { data: stats } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
    queryFn: async () => {
      const url = new URL("/api/admin/stats", getApiUrl());
      const res = await fetch(url);
      return res.json();
    },
  });

  const adminTools = [
    {
      id: "users",
      title: "Manage Users",
      description: "View and manage user accounts",
      icon: "users",
      color: Colors.light.link,
      screen: "AdminUsers",
    },
    {
      id: "content",
      title: "Manage Content",
      description: "Moderate listings and events",
      icon: "file-text",
      color: Colors.light.accent,
      screen: "AdminContent",
    },
    {
      id: "regions",
      title: "Manage Regions",
      description: "Add, edit, or disable regions",
      icon: "map",
      color: Colors.light.forest,
      screen: "AdminRegions",
    },
  ];

  const statCards = [
    { label: "Total Users", value: stats?.totalUsers || 0, icon: "users", color: Colors.light.link },
    { label: "Listings", value: stats?.totalListings || 0, icon: "map-pin", color: Colors.light.accent },
    { label: "Events", value: stats?.totalEvents || 0, icon: "calendar", color: Colors.light.forest },
    { label: "Regions", value: stats?.totalRegions || 0, icon: "globe", color: Colors.light.primary },
  ];

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg, paddingBottom: insets.bottom + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ThemedText type="h2" style={styles.sectionTitle}>
          Platform Overview
        </ThemedText>
        
        <View style={styles.statsGrid}>
          {statCards.map((stat) => (
            <Card key={stat.label} elevation={1} style={styles.statCard}>
              <View style={[styles.statIcon, { backgroundColor: stat.color + "20" }]}>
                <Feather name={stat.icon as any} size={20} color={stat.color} />
              </View>
              <ThemedText type="h2" style={{ color: stat.color }}>
                {stat.value}
              </ThemedText>
              <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                {stat.label}
              </ThemedText>
            </Card>
          ))}
        </View>

        {stats?.pendingVerification ? (
          <Card elevation={1} style={{ ...styles.alertCard, backgroundColor: Colors.light.accent + "15" }}>
            <Feather name="alert-circle" size={20} color={Colors.light.accent} />
            <View style={{ flex: 1 }}>
              <ThemedText type="body" style={{ fontWeight: "600" }}>
                {stats.pendingVerification} listings pending verification
              </ThemedText>
              <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                Review and verify new business listings
              </ThemedText>
            </View>
            <Feather name="chevron-right" size={20} color={theme.textSecondary} />
          </Card>
        ) : null}

        <ThemedText type="h2" style={styles.sectionTitle}>
          Admin Tools
        </ThemedText>

        <View style={styles.toolsContainer}>
          {adminTools.map((tool) => (
            <Pressable
              key={tool.id}
              onPress={() => (navigation as any).navigate(tool.screen)}
              style={({ pressed }) => [pressed && { opacity: 0.7 }]}
            >
              <Card elevation={1} style={styles.toolCard}>
                <View style={[styles.toolIcon, { backgroundColor: tool.color + "20" }]}>
                  <Feather name={tool.icon as any} size={24} color={tool.color} />
                </View>
                <View style={styles.toolInfo}>
                  <ThemedText type="h4">{tool.title}</ThemedText>
                  <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                    {tool.description}
                  </ThemedText>
                </View>
                <Feather name="chevron-right" size={20} color={theme.textSecondary} />
              </Card>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  statCard: {
    width: "48%",
    flexGrow: 1,
    padding: Spacing.md,
    alignItems: "center",
    gap: Spacing.xs,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xs,
  },
  alertCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
  },
  toolsContainer: {
    gap: Spacing.sm,
  },
  toolCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    gap: Spacing.md,
  },
  toolIcon: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  toolInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
});
