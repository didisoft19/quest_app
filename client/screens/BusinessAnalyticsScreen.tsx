import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { getApiUrl } from "@/lib/query-client";

interface Analytics {
  totalListings: number;
  totalEvents: number;
  totalViews: number;
  totalFollowers: number;
  totalRsvps: number;
  verifiedListings: number;
  featuredContent: number;
}

interface ListingStat {
  id: number;
  title: string;
  category: string;
  viewCount: number;
  followerCount: number;
  isVerified: boolean;
  isFeatured: boolean;
  regionName: string;
}

interface EventStat {
  id: number;
  title: string;
  startDate: string;
  rsvpCount: number;
  isFeatured: boolean;
  regionName: string;
}

type TabType = "overview" | "listings" | "events";

export default function BusinessAnalyticsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("overview");

  const { data: analytics, isLoading: analyticsLoading } = useQuery<Analytics>({
    queryKey: ["/api/business/analytics", user?.id],
    queryFn: async () => {
      const url = new URL("/api/business/analytics", getApiUrl());
      url.searchParams.set("userId", user?.id || "");
      const res = await fetch(url);
      return res.json();
    },
    enabled: !!user?.id,
  });

  const { data: listingsStats } = useQuery<ListingStat[]>({
    queryKey: ["/api/business/listings-stats", user?.id],
    queryFn: async () => {
      const url = new URL("/api/business/listings-stats", getApiUrl());
      url.searchParams.set("userId", user?.id || "");
      const res = await fetch(url);
      return res.json();
    },
    enabled: !!user?.id && activeTab === "listings",
  });

  const { data: eventsStats } = useQuery<EventStat[]>({
    queryKey: ["/api/business/events-stats", user?.id],
    queryFn: async () => {
      const url = new URL("/api/business/events-stats", getApiUrl());
      url.searchParams.set("userId", user?.id || "");
      const res = await fetch(url);
      return res.json();
    },
    enabled: !!user?.id && activeTab === "events",
  });

  const handleExportRsvps = async (eventId?: number) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      
      const url = new URL("/api/business/export-rsvps", getApiUrl());
      url.searchParams.set("userId", user?.id || "");
      if (eventId) {
        url.searchParams.set("eventId", eventId.toString());
      }

      if (Platform.OS === "web") {
        window.open(url.toString(), "_blank");
      } else {
        await Linking.openURL(url.toString());
      }
    } catch (error) {
      const message = "Failed to export RSVPs. Please try again.";
      if (Platform.OS === "web") {
        window.alert(message);
      } else {
        Alert.alert("Error", message);
      }
    }
  };

  const statCards = [
    { label: "Total Views", value: analytics?.totalViews || 0, icon: "eye", color: Colors.light.link },
    { label: "Followers", value: analytics?.totalFollowers || 0, icon: "heart", color: Colors.light.accent },
    { label: "RSVPs", value: analytics?.totalRsvps || 0, icon: "check-circle", color: Colors.light.forest },
    { label: "Listings", value: analytics?.totalListings || 0, icon: "map-pin", color: Colors.light.primary },
    { label: "Events", value: analytics?.totalEvents || 0, icon: "calendar", color: "#9333EA" },
    { label: "Featured", value: analytics?.featuredContent || 0, icon: "star", color: "#F59E0B" },
  ];

  const renderOverviewTab = () => (
    <View style={styles.tabContent}>
      <View style={styles.statsGrid}>
        {statCards.map((stat) => (
          <Card key={stat.label} elevation={1} style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: stat.color + "20" }]}>
              <Feather name={stat.icon as any} size={20} color={stat.color} />
            </View>
            <ThemedText type="h2" style={{ color: stat.color }}>
              {stat.value.toLocaleString()}
            </ThemedText>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              {stat.label}
            </ThemedText>
          </Card>
        ))}
      </View>

      {analytics?.verifiedListings ? (
        <Card elevation={1} style={{ ...styles.highlightCard, backgroundColor: Colors.light.forest + "15" }}>
          <Feather name="check-circle" size={24} color={Colors.light.forest} />
          <View style={{ flex: 1 }}>
            <ThemedText type="h4" style={{ color: Colors.light.forest }}>
              {analytics.verifiedListings} Verified Listings
            </ThemedText>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              Verified listings rank higher in search results
            </ThemedText>
          </View>
        </Card>
      ) : null}

      {(analytics?.totalRsvps || 0) > 0 ? (
        <Pressable
          onPress={() => handleExportRsvps()}
          style={[styles.exportButton, { borderColor: Colors.light.forest, borderWidth: 1 }]}
        >
          <Feather name="download" size={18} color={Colors.light.forest} />
          <ThemedText type="body" style={{ color: Colors.light.forest, marginLeft: Spacing.sm }}>
            Export All RSVPs (CSV)
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );

  const renderListingsTab = () => (
    <View style={styles.tabContent}>
      {listingsStats?.length === 0 ? (
        <View style={styles.emptyState}>
          <Feather name="map-pin" size={48} color={theme.textSecondary} />
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            No listings yet
          </ThemedText>
        </View>
      ) : (
        listingsStats?.map((listing) => (
          <Card key={listing.id} elevation={1} style={styles.itemCard}>
            <View style={styles.itemHeader}>
              <View style={{ flex: 1 }}>
                <ThemedText type="h4" numberOfLines={1}>
                  {listing.title}
                </ThemedText>
                <View style={styles.badgeRow}>
                  <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                    {listing.category} • {listing.regionName}
                  </ThemedText>
                  {listing.isVerified ? (
                    <View style={[styles.badge, { backgroundColor: Colors.light.forest + "20" }]}>
                      <Feather name="check" size={10} color={Colors.light.forest} />
                      <ThemedText type="caption" style={{ color: Colors.light.forest, fontSize: 10 }}>
                        Verified
                      </ThemedText>
                    </View>
                  ) : null}
                  {listing.isFeatured ? (
                    <View style={[styles.badge, { backgroundColor: Colors.light.accent + "20" }]}>
                      <Feather name="star" size={10} color={Colors.light.accent} />
                      <ThemedText type="caption" style={{ color: Colors.light.accent, fontSize: 10 }}>
                        Featured
                      </ThemedText>
                    </View>
                  ) : null}
                </View>
              </View>
              <Pressable
                onPress={() => navigation.navigate("CreateListing", { listingId: listing.id })}
                style={[styles.editButton, { backgroundColor: Colors.light.primary + "15" }]}
              >
                <Feather name="edit-2" size={16} color={Colors.light.primary} />
              </Pressable>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Feather name="eye" size={16} color={Colors.light.link} />
                <ThemedText type="body" style={{ fontWeight: "600" }}>
                  {listing.viewCount || 0}
                </ThemedText>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  views
                </ThemedText>
              </View>
              <View style={styles.statItem}>
                <Feather name="heart" size={16} color={Colors.light.accent} />
                <ThemedText type="body" style={{ fontWeight: "600" }}>
                  {listing.followerCount}
                </ThemedText>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  followers
                </ThemedText>
              </View>
            </View>
          </Card>
        ))
      )}
    </View>
  );

  const renderEventsTab = () => (
    <View style={styles.tabContent}>
      {eventsStats?.length === 0 ? (
        <View style={styles.emptyState}>
          <Feather name="calendar" size={48} color={theme.textSecondary} />
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            No events yet
          </ThemedText>
        </View>
      ) : (
        eventsStats?.map((event) => (
          <Card key={event.id} elevation={1} style={styles.itemCard}>
            <View style={styles.itemHeader}>
              <View style={{ flex: 1 }}>
                <ThemedText type="h4" numberOfLines={1}>
                  {event.title}
                </ThemedText>
                <View style={styles.badgeRow}>
                  <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                    {new Date(event.startDate).toLocaleDateString("en-NG", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })} • {event.regionName}
                  </ThemedText>
                  {event.isFeatured ? (
                    <View style={[styles.badge, { backgroundColor: Colors.light.accent + "20" }]}>
                      <Feather name="star" size={10} color={Colors.light.accent} />
                      <ThemedText type="caption" style={{ color: Colors.light.accent, fontSize: 10 }}>
                        Featured
                      </ThemedText>
                    </View>
                  ) : null}
                </View>
              </View>
              <Pressable
                onPress={() => navigation.navigate("CreateEvent", { eventId: event.id })}
                style={[styles.editButton, { backgroundColor: Colors.light.primary + "15" }]}
              >
                <Feather name="edit-2" size={16} color={Colors.light.primary} />
              </Pressable>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Feather name="users" size={16} color={Colors.light.forest} />
                <ThemedText type="body" style={{ fontWeight: "600" }}>
                  {event.rsvpCount}
                </ThemedText>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  RSVPs
                </ThemedText>
              </View>
              {event.rsvpCount > 0 ? (
                <Pressable
                  onPress={() => handleExportRsvps(event.id)}
                  style={[styles.exportSmallButton, { backgroundColor: Colors.light.forest + "15" }]}
                >
                  <Feather name="download" size={14} color={Colors.light.forest} />
                  <ThemedText type="caption" style={{ color: Colors.light.forest }}>
                    Export
                  </ThemedText>
                </Pressable>
              ) : null}
            </View>
          </Card>
        ))
      )}
    </View>
  );

  const tabs: { id: TabType; label: string; icon: string }[] = [
    { id: "overview", label: "Overview", icon: "bar-chart-2" },
    { id: "listings", label: "Listings", icon: "map-pin" },
    { id: "events", label: "Events", icon: "calendar" },
  ];

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.tabBar, { paddingTop: headerHeight + Spacing.md, borderBottomColor: theme.border }]}>
        {tabs.map((tab) => (
          <Pressable
            key={tab.id}
            onPress={() => setActiveTab(tab.id)}
            style={[
              styles.tab,
              activeTab === tab.id && { borderBottomColor: Colors.light.forest, borderBottomWidth: 2 },
            ]}
          >
            <Feather
              name={tab.icon as any}
              size={18}
              color={activeTab === tab.id ? Colors.light.forest : theme.textSecondary}
            />
            <ThemedText
              type="body"
              style={{ color: activeTab === tab.id ? Colors.light.forest : theme.textSecondary }}
            >
              {tab.label}
            </ThemedText>
          </Pressable>
        ))}
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === "overview" && renderOverviewTab()}
        {activeTab === "listings" && renderListingsTab()}
        {activeTab === "events" && renderEventsTab()}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabBar: {
    flexDirection: "row",
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
  },
  tabContent: {
    gap: Spacing.md,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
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
  highlightCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
  },
  exportButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.lg,
  },
  itemCard: {
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    flexWrap: "wrap",
    marginTop: Spacing.xs,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xl,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  exportSmallButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    marginLeft: "auto",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["2xl"],
    gap: Spacing.md,
  },
  editButton: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
