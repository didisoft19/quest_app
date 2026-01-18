import React, { useState } from "react";
import { View, StyleSheet, Pressable, Image, FlatList, Switch, Platform, Alert } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { PWAInstallPrompt } from "@/components/PWAInstallPrompt";
import { setupInstallPrompt, promptInstall, isPWAInstalled } from "@/lib/pwa";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { useRegion } from "@/context/RegionContext";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { apiRequest, queryClient, getApiUrl } from "@/lib/query-client";

type ProfileTab = "itineraries" | "following" | "rsvps";

const profileTabs: { id: ProfileTab; label: string; icon: string }[] = [
  { id: "itineraries", label: "Itineraries", icon: "map" },
  { id: "following", label: "Following", icon: "heart" },
  { id: "rsvps", label: "RSVPs", icon: "calendar" },
];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme, isDark, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const { selectedRegion } = useRegion();
  const navigation = useNavigation();

  const [activeTab, setActiveTab] = useState<ProfileTab>("itineraries");
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  React.useEffect(() => {
    if (Platform.OS !== "web") return;
    setIsInstalled(isPWAInstalled());
    const cleanup = setupInstallPrompt((installable) => {
      setCanInstall(installable);
    });
    return cleanup;
  }, []);

  const handleInstallApp = async () => {
    const accepted = await promptInstall();
    if (accepted) {
      setCanInstall(false);
      setIsInstalled(true);
    }
  };

  const { data: itineraries = [] } = useQuery<any[]>({
    queryKey: ["/api/itineraries", user?.id],
    queryFn: async () => {
      const url = new URL("/api/itineraries", getApiUrl());
      url.searchParams.set("userId", user?.id || "");
      const res = await fetch(url);
      return res.json();
    },
    enabled: isAuthenticated && !!user?.id,
  });

  const { data: following = [] } = useQuery<any[]>({
    queryKey: ["/api/user/following", user?.id],
    queryFn: async () => {
      const url = new URL("/api/user/following", getApiUrl());
      url.searchParams.set("userId", user?.id || "");
      const res = await fetch(url);
      return res.json();
    },
    enabled: isAuthenticated && !!user?.id,
  });

  const { data: rsvps = [] } = useQuery<any[]>({
    queryKey: ["/api/user/rsvps", user?.id],
    queryFn: async () => {
      const url = new URL("/api/user/rsvps", getApiUrl());
      url.searchParams.set("userId", user?.id || "");
      const res = await fetch(url);
      return res.json();
    },
    enabled: isAuthenticated && !!user?.id,
  });

  const deleteItineraryMutation = useMutation({
    mutationFn: async (itineraryId: number) => {
      const response = await apiRequest("DELETE", `/api/itineraries/${itineraryId}`, {
        userId: user?.id,
      });
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/itineraries", user?.id] });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert("Error", "Failed to delete itinerary");
    },
  });

  const handleDeleteItinerary = (itineraryId: number, title: string) => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm(`Are you sure you want to delete "${title}"?`);
      if (confirmed) {
        deleteItineraryMutation.mutate(itineraryId);
      }
    } else {
      Alert.alert(
        "Delete Itinerary",
        `Are you sure you want to delete "${title}"?`,
        [
          { text: "Cancel", style: "cancel" },
          { 
            text: "Delete", 
            style: "destructive",
            onPress: () => deleteItineraryMutation.mutate(itineraryId)
          },
        ]
      );
    }
  };

  const handleLogout = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await logout();
  };

  const handleToggleDarkMode = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    toggleTheme();
  };

  const renderGuestProfile = () => (
    <View style={styles.guestContainer}>
      <View style={styles.guestIconContainer}>
        <Feather name="user" size={48} color={theme.textSecondary} />
      </View>
      <ThemedText type="h2" style={styles.guestTitle}>
        Welcome to Quest
      </ThemedText>
      <ThemedText
        type="body"
        style={[styles.guestSubtitle, { color: theme.textSecondary }]}
      >
        Sign in to save itineraries, follow businesses, and RSVP to events
      </ThemedText>
      <Button
        onPress={() => (navigation as any).navigate("Auth")}
        style={styles.signInButton}
      >
        Sign In
      </Button>
      <Pressable
        onPress={() => (navigation as any).navigate("Auth", { isRegister: true })}
        style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}
      >
        <ThemedText type="link" style={styles.registerLink}>
          Create an account
        </ThemedText>
      </Pressable>

      <View style={styles.guestSettingsContainer}>
        {Platform.OS === "web" && !isInstalled ? (
          <Pressable
            onPress={canInstall ? handleInstallApp : undefined}
            style={[
              styles.settingsItem,
              { backgroundColor: Colors.light.link + "15" },
            ]}
          >
            <Feather name="download" size={20} color={Colors.light.link} />
            <ThemedText type="body" style={{ flex: 1, color: Colors.light.link, fontWeight: "600" }}>
              {canInstall ? "Install Quest App" : "Add to Home Screen"}
            </ThemedText>
            <View style={[styles.installBadge, { backgroundColor: Colors.light.link }]}>
              <ThemedText type="caption" style={{ color: "#fff", fontWeight: "600" }}>
                {canInstall ? "Install" : "How-to"}
              </ThemedText>
            </View>
          </Pressable>
        ) : null}
        <View
          style={[
            styles.settingsItem,
            { backgroundColor: theme.backgroundDefault },
          ]}
        >
          <Feather name={isDark ? "moon" : "sun"} size={20} color={isDark ? Colors.light.link : Colors.light.terracotta} />
          <ThemedText type="body" style={{ flex: 1 }}>
            Dark Mode
          </ThemedText>
          <Switch
            value={isDark}
            onValueChange={handleToggleDarkMode}
            trackColor={{ false: "#E0E0E0", true: Colors.light.forest }}
            thumbColor={isDark ? Colors.light.link : "#FFFFFF"}
            ios_backgroundColor="#E0E0E0"
          />
        </View>
      </View>
    </View>
  );

  const renderProfileHeader = () => (
    <View style={styles.profileHeader}>
      <View style={styles.avatarContainer}>
        {user?.avatarUrl ? (
          <Image source={{ uri: user.avatarUrl }} style={styles.avatar} />
        ) : (
          <View
            style={[
              styles.avatarPlaceholder,
              { backgroundColor: Colors.light.link },
            ]}
          >
            <ThemedText type="h1" style={{ color: "#fff" }}>
              {user?.displayName?.[0]?.toUpperCase() ||
                user?.username?.[0]?.toUpperCase() ||
                "U"}
            </ThemedText>
          </View>
        )}
      </View>
      <ThemedText type="h2" style={styles.displayName}>
        {user?.displayName || user?.username}
      </ThemedText>
      {selectedRegion ? (
        <View style={styles.regionBadge}>
          <Feather name="map-pin" size={14} color={Colors.light.link} />
          <ThemedText type="small" style={{ color: Colors.light.link }}>
            {selectedRegion.name}
          </ThemedText>
        </View>
      ) : null}
      {user?.accountType === "business" ? (
        <View
          style={[
            styles.accountTypeBadge,
            { backgroundColor: Colors.light.accent },
          ]}
        >
          <Feather name="briefcase" size={12} color="#fff" />
          <ThemedText type="caption" style={{ color: "#fff", fontWeight: "600" }}>
            Business Account
          </ThemedText>
        </View>
      ) : null}
    </View>
  );

  const renderTabs = () => (
    <View style={styles.tabsContainer}>
      {profileTabs.map((tab) => (
        <Pressable
          key={tab.id}
          onPress={() => {
            Haptics.selectionAsync();
            setActiveTab(tab.id);
          }}
          style={[
            styles.tab,
            activeTab === tab.id && {
              borderBottomColor: Colors.light.link,
              borderBottomWidth: 2,
            },
          ]}
        >
          <Feather
            name={tab.icon as any}
            size={18}
            color={activeTab === tab.id ? Colors.light.link : theme.textSecondary}
          />
          <ThemedText
            type="small"
            style={{
              color: activeTab === tab.id ? Colors.light.link : theme.textSecondary,
              fontWeight: activeTab === tab.id ? "600" : "400",
            }}
          >
            {tab.label}
          </ThemedText>
        </Pressable>
      ))}
    </View>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case "itineraries":
        const itineraryList = itineraries || [];
        if (itineraryList.length === 0) {
          return (
            <EmptyState
              image={require("../../assets/images/empty-itineraries.png")}
              title="No saved itineraries"
              description="Use the AI Trip Planner to create personalized itineraries"
            />
          );
        }
        return (
          <View style={styles.listContainer}>
            {itineraryList.map((itinerary: any) => (
              <Card key={itinerary.id} elevation={1} style={styles.listCard}>
                <View style={styles.cardHeader}>
                  <Feather name="map" size={18} color={Colors.light.link} />
                  <ThemedText type="h4" style={{ flex: 1 }}>
                    {itinerary.title}
                  </ThemedText>
                  <Pressable
                    onPress={() => handleDeleteItinerary(itinerary.id, itinerary.title)}
                    hitSlop={8}
                    style={styles.deleteButton}
                  >
                    <Feather name="trash-2" size={18} color={Colors.light.error || "#EF5350"} />
                  </Pressable>
                </View>
                <ThemedText
                  type="caption"
                  style={{ color: theme.textSecondary }}
                >
                  Created {new Date(itinerary.createdAt).toLocaleDateString()}
                </ThemedText>
                {itinerary.duration ? (
                  <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                    {itinerary.duration} day{itinerary.duration > 1 ? "s" : ""} itinerary
                  </ThemedText>
                ) : null}
                <Pressable
                  onPress={() => (navigation as any).navigate("ItineraryDetail", {
                    id: itinerary.id,
                    title: itinerary.title,
                    content: itinerary.content,
                    duration: itinerary.duration,
                    regionName: itinerary.regionName,
                    createdAt: itinerary.createdAt,
                  })}
                  style={({ pressed }) => [
                    styles.viewButton,
                    pressed && { opacity: 0.7 }
                  ]}
                >
                  <ThemedText type="caption" style={{ color: Colors.light.link }}>
                    View Details
                  </ThemedText>
                  <Feather name="chevron-right" size={14} color={Colors.light.link} />
                </Pressable>
              </Card>
            ))}
          </View>
        );

      case "following":
        const followingList = following || [];
        if (followingList.length === 0) {
          return (
            <EmptyState
              image={require("../../assets/images/empty-following.png")}
              title="Not following anyone"
              description="Follow businesses to get updates on their events and offers"
            />
          );
        }
        return (
          <View style={styles.listContainer}>
            {followingList.map((item: any) => (
              <Pressable
                key={item.id}
                onPress={() => (navigation as any).navigate("ListingDetail", { id: item.listingId || item.id, category: "business" })}
              >
                <Card elevation={1} style={styles.listCard}>
                  <View style={styles.cardHeader}>
                    <Feather name="briefcase" size={18} color={Colors.light.accent} />
                    <ThemedText type="h4" style={{ flex: 1 }}>
                      {item.listing?.title || item.title || "Business"}
                    </ThemedText>
                    <Feather name="chevron-right" size={18} color={theme.textSecondary} />
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        );

      case "rsvps":
        const rsvpList = rsvps || [];
        if (rsvpList.length === 0) {
          return (
            <EmptyState
              image={require("../../assets/images/empty-events.png")}
              title="No RSVPs yet"
              description="RSVP to events to keep track of your plans"
            />
          );
        }
        return (
          <View style={styles.listContainer}>
            {rsvpList.map((rsvp: any) => (
              <Pressable
                key={rsvp.id}
                onPress={() => (navigation as any).navigate("EventDetail", { id: rsvp.eventId || rsvp.event?.id })}
              >
                <Card elevation={1} style={styles.listCard}>
                  <View style={styles.cardHeader}>
                    <Feather name="calendar" size={18} color="#9C27B0" />
                    <ThemedText type="h4" style={{ flex: 1 }}>
                      {rsvp.event?.title || "Event"}
                    </ThemedText>
                    <Feather name="chevron-right" size={18} color={theme.textSecondary} />
                  </View>
                  <ThemedText
                    type="caption"
                    style={{ color: theme.textSecondary }}
                  >
                    {rsvp.event?.startDate
                      ? new Date(rsvp.event.startDate).toLocaleDateString()
                      : ""}
                  </ThemedText>
                </Card>
              </Pressable>
            ))}
          </View>
        );
    }
  };

  const renderSettings = () => (
    <View style={styles.settingsContainer}>
      {Platform.OS === "web" && !isInstalled ? (
        <Pressable
          onPress={canInstall ? handleInstallApp : undefined}
          style={[
            styles.settingsItem,
            { backgroundColor: Colors.light.link + "15" },
          ]}
        >
          <Feather name="download" size={20} color={Colors.light.link} />
          <ThemedText type="body" style={{ flex: 1, color: Colors.light.link, fontWeight: "600" }}>
            {canInstall ? "Install Quest App" : "Add to Home Screen"}
          </ThemedText>
          <View style={[styles.installBadge, { backgroundColor: Colors.light.link }]}>
            <ThemedText type="caption" style={{ color: "#fff", fontWeight: "600" }}>
              {canInstall ? "Install" : "How-to"}
            </ThemedText>
          </View>
        </Pressable>
      ) : null}

      <View
        style={[
          styles.settingsItem,
          { backgroundColor: theme.backgroundDefault },
        ]}
      >
        <Feather name={isDark ? "moon" : "sun"} size={20} color={isDark ? Colors.light.link : Colors.light.terracotta} />
        <ThemedText type="body" style={{ flex: 1 }}>
          Dark Mode
        </ThemedText>
        <Switch
          value={isDark}
          onValueChange={handleToggleDarkMode}
          trackColor={{ false: "#E0E0E0", true: Colors.light.forest }}
          thumbColor={isDark ? Colors.light.link : "#FFFFFF"}
          ios_backgroundColor="#E0E0E0"
        />
      </View>

      <Pressable
        onPress={() => (navigation as any).navigate("Settings")}
        style={[
          styles.settingsItem,
          { backgroundColor: theme.backgroundDefault },
        ]}
      >
        <Feather name="settings" size={20} color={theme.text} />
        <ThemedText type="body" style={{ flex: 1 }}>
          Settings
        </ThemedText>
        <Feather name="chevron-right" size={20} color={theme.textSecondary} />
      </Pressable>

      {(user?.accountType === "business" || user?.accountType === "admin") ? (
        <>
          <View style={[styles.adminDivider, { backgroundColor: theme.border }]} />
          <ThemedText type="caption" style={[styles.adminLabel, { color: Colors.light.forest }]}>
            Content Creation
          </ThemedText>
          <Pressable
            onPress={() => (navigation as any).navigate("CreateListing")}
            style={[
              styles.settingsItem,
              { backgroundColor: Colors.light.forest + "10" },
            ]}
          >
            <Feather name="plus-circle" size={20} color={Colors.light.forest} />
            <ThemedText type="body" style={{ flex: 1 }}>
              Create Listing
            </ThemedText>
            <Feather name="chevron-right" size={20} color={theme.textSecondary} />
          </Pressable>
          <Pressable
            onPress={() => (navigation as any).navigate("CreateEvent")}
            style={[
              styles.settingsItem,
              { backgroundColor: Colors.light.forest + "10" },
            ]}
          >
            <Feather name="calendar" size={20} color={Colors.light.forest} />
            <ThemedText type="body" style={{ flex: 1 }}>
              Create Event
            </ThemedText>
            <Feather name="chevron-right" size={20} color={theme.textSecondary} />
          </Pressable>
          <Pressable
            onPress={() => (navigation as any).navigate("BusinessAnalytics")}
            style={[
              styles.settingsItem,
              { backgroundColor: Colors.light.link + "10" },
            ]}
          >
            <Feather name="bar-chart-2" size={20} color={Colors.light.link} />
            <ThemedText type="body" style={{ flex: 1 }}>
              View Analytics
            </ThemedText>
            <Feather name="chevron-right" size={20} color={theme.textSecondary} />
          </Pressable>
        </>
      ) : null}

      {user?.accountType === "admin" ? (
        <>
          <View style={[styles.adminDivider, { backgroundColor: theme.border }]} />
          <ThemedText type="caption" style={[styles.adminLabel, { color: Colors.light.accent }]}>
            Admin Tools
          </ThemedText>
          <Pressable
            onPress={() => (navigation as any).navigate("AdminDashboard")}
            style={[
              styles.settingsItem,
              { backgroundColor: Colors.light.accent + "10" },
            ]}
          >
            <Feather name="shield" size={20} color={Colors.light.accent} />
            <ThemedText type="body" style={{ flex: 1 }}>
              Admin Panel
            </ThemedText>
            <Feather name="chevron-right" size={20} color={theme.textSecondary} />
          </Pressable>
        </>
      ) : null}

      <Pressable
        onPress={handleLogout}
        style={[
          styles.settingsItem,
          { backgroundColor: theme.backgroundDefault },
        ]}
      >
        <Feather name="log-out" size={20} color={Colors.light.error} />
        <ThemedText type="body" style={{ flex: 1, color: Colors.light.error }}>
          Sign Out
        </ThemedText>
      </Pressable>
    </View>
  );

  if (!isAuthenticated) {
    return (
      <ThemedView style={styles.container}>
        <KeyboardAwareScrollViewCompat
          contentContainerStyle={{
            paddingTop: headerHeight + Spacing.xl,
            paddingBottom: tabBarHeight + Spacing.xl,
            paddingHorizontal: Spacing.lg,
            flex: 1,
            justifyContent: "center",
          }}
        >
          {renderGuestProfile()}
        </KeyboardAwareScrollViewCompat>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl,
        }}
        showsVerticalScrollIndicator={false}
      >
        <PWAInstallPrompt />
        {renderProfileHeader()}
        {renderTabs()}
        <View style={styles.contentContainer}>{renderTabContent()}</View>
        {renderSettings()}
      </KeyboardAwareScrollViewCompat>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  guestContainer: {
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
  },
  guestIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(27, 127, 121, 0.1)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
  },
  guestTitle: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  guestSubtitle: {
    textAlign: "center",
    marginBottom: Spacing["2xl"],
    maxWidth: 280,
  },
  signInButton: {
    width: "100%",
    maxWidth: 280,
    marginBottom: Spacing.md,
  },
  registerLink: {
    textAlign: "center",
  },
  guestSettingsContainer: {
    width: "100%",
    maxWidth: 320,
    marginTop: Spacing["2xl"],
  },
  profileHeader: {
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
  },
  avatarContainer: {
    marginBottom: Spacing.md,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  displayName: {
    marginBottom: Spacing.xs,
  },
  regionBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  accountTypeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
  tabsContainer: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.1)",
    marginHorizontal: Spacing.lg,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.md,
  },
  contentContainer: {
    minHeight: 200,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  listContainer: {
    gap: Spacing.md,
  },
  listCard: {
    padding: Spacing.md,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  viewButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.sm,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    marginHorizontal: -Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  deleteButton: {
    padding: Spacing.xs,
  },
  settingsContainer: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  settingsItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  adminDivider: {
    height: 1,
    marginVertical: Spacing.md,
  },
  adminLabel: {
    fontWeight: "600",
    marginBottom: Spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  installBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
  },
});
