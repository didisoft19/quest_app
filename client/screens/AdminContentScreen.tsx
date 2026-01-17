import React, { useState, useMemo } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  FlatList,
  Platform,
  Alert,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { apiRequest, queryClient, getApiUrl } from "@/lib/query-client";

type ContentType = "listings" | "events";

interface ContentItem {
  id: number;
  title: string;
  category?: string;
  regionName?: string;
  isVerified?: boolean;
  isFeatured?: boolean;
  createdAt: string;
  userId?: string;
}

export default function AdminContentScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<ContentType>("listings");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: listings, isLoading: listingsLoading } = useQuery<ContentItem[]>({
    queryKey: ["/api/admin/listings"],
    queryFn: async () => {
      const url = new URL("/api/admin/listings", getApiUrl());
      const res = await fetch(url);
      return res.json();
    },
  });

  const { data: events, isLoading: eventsLoading } = useQuery<ContentItem[]>({
    queryKey: ["/api/admin/events"],
    queryFn: async () => {
      const url = new URL("/api/admin/events", getApiUrl());
      const res = await fetch(url);
      return res.json();
    },
  });

  const filteredContent = useMemo(() => {
    const data = activeTab === "listings" ? listings : events;
    if (!data) return [];
    if (!searchQuery.trim()) return data;
    const query = searchQuery.toLowerCase();
    return data.filter(item => 
      item.title.toLowerCase().includes(query) ||
      (item.category?.toLowerCase().includes(query)) ||
      (item.regionName?.toLowerCase().includes(query))
    );
  }, [listings, events, activeTab, searchQuery]);

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const verifyMutation = useMutation({
    mutationFn: async ({ id, type }: { id: number; type: ContentType }) => {
      const endpoint = type === "listings" ? `/api/admin/listings/${id}/verify` : `/api/admin/events/${id}/verify`;
      const response = await apiRequest("PATCH", endpoint, {});
      return response.json();
    },
    onSuccess: (_, { type }) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: [`/api/admin/${type}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/discover"] });
    },
    onError: (error: Error) => {
      showAlert("Error", error.message || "Failed to verify content");
    },
  });

  const featureMutation = useMutation({
    mutationFn: async ({ id, type }: { id: number; type: ContentType }) => {
      const endpoint = type === "listings" ? `/api/admin/listings/${id}/feature` : `/api/admin/events/${id}/feature`;
      const response = await apiRequest("PATCH", endpoint, {});
      return response.json();
    },
    onSuccess: (_, { type }) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: [`/api/admin/${type}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/discover"] });
    },
    onError: (error: Error) => {
      showAlert("Error", error.message || "Failed to feature content");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ id, type }: { id: number; type: ContentType }) => {
      const endpoint = type === "listings" ? `/api/listings/${id}` : `/api/events/${id}`;
      const response = await apiRequest("DELETE", endpoint, { userId: user?.id });
      return response.json();
    },
    onSuccess: (_, { type }) => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: [`/api/admin/${type}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/discover"] });
      showAlert("Success", "Content deleted successfully");
    },
    onError: (error: Error) => {
      showAlert("Error", error.message || "Failed to delete content");
    },
  });

  const handleDelete = (id: number, title: string) => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm(`Are you sure you want to delete "${title}"? This cannot be undone.`);
      if (confirmed) {
        deleteMutation.mutate({ id, type: activeTab });
      }
    } else {
      Alert.alert(
        "Delete Content",
        `Are you sure you want to delete "${title}"? This cannot be undone.`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: () => deleteMutation.mutate({ id, type: activeTab }) },
        ]
      );
    }
  };

  const renderContentItem = ({ item }: { item: ContentItem }) => (
    <Card elevation={1} style={styles.contentCard}>
      <View style={styles.contentHeader}>
        <View style={styles.contentInfo}>
          <ThemedText type="h4" numberOfLines={1}>
            {item.title}
          </ThemedText>
          <View style={styles.metaRow}>
            {item.category ? (
              <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                {item.category}
              </ThemedText>
            ) : null}
            {item.regionName ? (
              <>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>•</ThemedText>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  {item.regionName}
                </ThemedText>
              </>
            ) : null}
          </View>
        </View>
        <View style={styles.badges}>
          {item.isVerified ? (
            <View style={[styles.badge, { backgroundColor: Colors.light.forest + "20" }]}>
              <Feather name="check-circle" size={12} color={Colors.light.forest} />
            </View>
          ) : null}
          {item.isFeatured ? (
            <View style={[styles.badge, { backgroundColor: Colors.light.accent + "20" }]}>
              <Feather name="star" size={12} color={Colors.light.accent} />
            </View>
          ) : null}
        </View>
      </View>
      
      <View style={styles.actions}>
        <Pressable
          onPress={() => verifyMutation.mutate({ id: item.id, type: activeTab })}
          style={[
            styles.actionButton,
            { backgroundColor: item.isVerified ? Colors.light.forest + "20" : theme.backgroundSecondary },
          ]}
        >
          <Feather
            name="check-circle"
            size={16}
            color={item.isVerified ? Colors.light.forest : theme.textSecondary}
          />
          <ThemedText
            type="caption"
            style={{ color: item.isVerified ? Colors.light.forest : theme.textSecondary }}
          >
            {item.isVerified ? "Verified" : "Verify"}
          </ThemedText>
        </Pressable>

        <Pressable
          onPress={() => featureMutation.mutate({ id: item.id, type: activeTab })}
          style={[
            styles.actionButton,
            { backgroundColor: item.isFeatured ? Colors.light.accent + "20" : theme.backgroundSecondary },
          ]}
        >
          <Feather
            name="star"
            size={16}
            color={item.isFeatured ? Colors.light.accent : theme.textSecondary}
          />
          <ThemedText
            type="caption"
            style={{ color: item.isFeatured ? Colors.light.accent : theme.textSecondary }}
          >
            {item.isFeatured ? "Featured" : "Feature"}
          </ThemedText>
        </Pressable>

        <Pressable
          onPress={() => handleDelete(item.id, item.title)}
          style={[styles.actionButton, { backgroundColor: Colors.light.error + "15" }]}
        >
          <Feather name="trash-2" size={16} color={Colors.light.error} />
        </Pressable>
      </View>
    </Card>
  );

  const currentData = activeTab === "listings" ? listings : events;
  const isLoading = activeTab === "listings" ? listingsLoading : eventsLoading;

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.tabBar, { paddingTop: headerHeight + Spacing.md }]}>
        <Pressable
          onPress={() => setActiveTab("listings")}
          style={[
            styles.tab,
            activeTab === "listings" && { borderBottomColor: Colors.light.link, borderBottomWidth: 2 },
          ]}
        >
          <Feather
            name="map-pin"
            size={18}
            color={activeTab === "listings" ? Colors.light.link : theme.textSecondary}
          />
          <ThemedText
            type="body"
            style={{ color: activeTab === "listings" ? Colors.light.link : theme.textSecondary }}
          >
            Listings
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab("events")}
          style={[
            styles.tab,
            activeTab === "events" && { borderBottomColor: Colors.light.link, borderBottomWidth: 2 },
          ]}
        >
          <Feather
            name="calendar"
            size={18}
            color={activeTab === "events" ? Colors.light.link : theme.textSecondary}
          />
          <ThemedText
            type="body"
            style={{ color: activeTab === "events" ? Colors.light.link : theme.textSecondary }}
          >
            Events
          </ThemedText>
        </Pressable>
      </View>

      <View style={styles.searchContainer}>
        <View style={[styles.searchBar, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
          <Feather name="search" size={18} color={theme.textSecondary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={`Search ${activeTab}...`}
            placeholderTextColor={theme.textSecondary}
            style={[styles.searchInput, { color: theme.text }]}
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery("")}>
              <Feather name="x" size={18} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        data={filteredContent}
        keyExtractor={(item) => `${activeTab}-${item.id}`}
        renderItem={renderContentItem}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + Spacing.xl },
        ]}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name={activeTab === "listings" ? "map-pin" : "calendar"} size={48} color={theme.textSecondary} />
            <ThemedText type="body" style={{ color: theme.textSecondary }}>
              {isLoading ? `Loading ${activeTab}...` : `No ${activeTab} found`}
            </ThemedText>
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 4,
  },
  tabBar: {
    flexDirection: "row",
    paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.1)",
  },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  contentCard: {
    padding: Spacing.md,
    gap: Spacing.md,
  },
  contentHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.md,
  },
  contentInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  badges: {
    flexDirection: "row",
    gap: Spacing.xs,
  },
  badge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["3xl"],
    gap: Spacing.md,
  },
});
