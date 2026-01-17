import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Dimensions,
  Share,
  TextInput,
  Modal,
  Alert,
  Platform,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, useNavigation } from "@react-navigation/native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery, useMutation } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import * as Calendar from "expo-calendar";
import * as WebBrowser from "expo-web-browser";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { apiRequest, queryClient, getApiUrl } from "@/lib/query-client";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type EventData = {
  id: number;
  title: string;
  description?: string;
  tags?: string;
  regionId: number;
  listingId?: number;
  organizerId?: string;
  imageUrl?: string;
  virtualTourUrl?: string;
  address?: string;
  latitude?: string;
  longitude?: string;
  startDate: string;
  endDate?: string;
  ctaButtonText?: string;
  ctaButtonLink?: string;
  isFeatured?: boolean;
  rsvpCount?: number;
  isRsvped?: boolean;
  createdAt: string;
};

type RsvpStatus = {
  isRsvped: boolean;
};

export default function EventDetailScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const { id } = route.params as { id: number };
  const { user, isAuthenticated } = useAuth();

  const [rsvpModalVisible, setRsvpModalVisible] = useState(false);
  const [email, setEmail] = useState(user?.username || "");

  const { data: event, isLoading } = useQuery<EventData>({
    queryKey: ["/api/events", id],
  });

  const { data: rsvpStatus } = useQuery<RsvpStatus>({
    queryKey: ["/api/events", id, "rsvp", user?.id],
    queryFn: async () => {
      const url = new URL(`/api/events/${id}/rsvp`, getApiUrl());
      url.searchParams.set("userId", user?.id || "");
      const res = await fetch(url);
      return res.json();
    },
    enabled: isAuthenticated && !!user?.id,
  });

  const rsvpMutation = useMutation({
    mutationFn: async (userEmail: string) => {
      const response = await apiRequest("POST", `/api/events/${id}/rsvp`, {
        email: userEmail,
        userId: user?.id,
      });
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setRsvpModalVisible(false);
      queryClient.invalidateQueries({ queryKey: ["/api/events", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/events", id, "rsvp", user?.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/rsvps"] });
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out ${event?.title} on Quest!`,
        url: `https://quest.app/event/${id}`,
      });
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  const handleAddToCalendar = async () => {
    if (!event) return;

    try {
      if (Platform.OS === "web") {
        const startDate = new Date(event.startDate);
        const endDate = event.endDate
          ? new Date(event.endDate)
          : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);

        const formatDate = (date: Date) =>
          date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

        const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${formatDate(startDate)}/${formatDate(endDate)}&details=${encodeURIComponent(event.description || "")}&location=${encodeURIComponent(event.address || "")}`;

        await Linking.openURL(googleCalendarUrl);
        return;
      }

      const { status } = await Calendar.requestCalendarPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Required",
          "Calendar permission is needed to add this event."
        );
        return;
      }

      const calendars = await Calendar.getCalendarsAsync(
        Calendar.EntityTypes.EVENT
      );
      const defaultCalendar = calendars.find(
        (cal) => cal.allowsModifications
      );

      if (!defaultCalendar) {
        Alert.alert("Error", "No calendar available to add events.");
        return;
      }

      const startDate = new Date(event.startDate);
      const endDate = event.endDate
        ? new Date(event.endDate)
        : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);

      await Calendar.createEventAsync(defaultCalendar.id, {
        title: event.title,
        startDate,
        endDate,
        location: event.address,
        notes: event.description,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert("Success", "Event added to your calendar!");
    } catch (error) {
      console.error("Error adding to calendar:", error);
      Alert.alert("Error", "Could not add event to calendar.");
    }
  };

  const handleVirtualTour = async () => {
    if (event?.virtualTourUrl) {
      await WebBrowser.openBrowserAsync(event.virtualTourUrl);
    }
  };

  const handleRsvp = () => {
    if (rsvpStatus?.isRsvped) {
      return;
    }
    setRsvpModalVisible(true);
  };

  const submitRsvp = () => {
    if (!email.trim()) {
      Alert.alert("Email Required", "Please enter your email address.");
      return;
    }
    rsvpMutation.mutate(email);
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.container}>
        <View style={{ paddingTop: Spacing.xl }}>
          <SkeletonLoader height={250} />
          <View style={styles.contentPadding}>
            <SkeletonLoader height={32} style={{ marginTop: Spacing.lg }} />
            <SkeletonLoader width={200} height={20} style={{ marginTop: Spacing.md }} />
            <SkeletonLoader height={100} style={{ marginTop: Spacing.lg }} />
          </View>
        </View>
      </ThemedView>
    );
  }

  if (!event) {
    return (
      <ThemedView style={[styles.container, styles.centered]}>
        <ThemedText type="h3">Event not found</ThemedText>
      </ThemedView>
    );
  }

  const startDate = new Date(event.startDate);
  const isRsvped = rsvpStatus?.isRsvped;

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroContainer}>
          {event.imageUrl ? (
            <Image
              source={{ uri: event.imageUrl }}
              style={styles.heroImage}
              contentFit="cover"
              transition={300}
            />
          ) : (
            <View
              style={[
                styles.heroPlaceholder,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Feather name="calendar" size={48} color={theme.textDisabled} />
            </View>
          )}
          <LinearGradient
            colors={["rgba(0,0,0,0.4)", "transparent", "rgba(0,0,0,0.6)"]}
            style={styles.heroGradient}
          />
          <View style={styles.dateBadge}>
            <ThemedText type="caption" style={styles.dateMonth}>
              {startDate.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}
            </ThemedText>
            <ThemedText type="h1" style={styles.dateDay}>
              {startDate.getDate()}
            </ThemedText>
          </View>
        </View>

        <View style={styles.contentPadding}>
          <ThemedText type="h1" style={styles.title}>
            {event.title}
          </ThemedText>

          <View style={styles.metaSection}>
            <View style={styles.metaItem}>
              <View
                style={[
                  styles.metaIcon,
                  { backgroundColor: Colors.light.link + "15" },
                ]}
              >
                <Feather name="clock" size={18} color={Colors.light.link} />
              </View>
              <View>
                <ThemedText type="body">{formatDate(startDate)}</ThemedText>
                <ThemedText
                  type="caption"
                  style={{ color: theme.textSecondary }}
                >
                  {formatTime(startDate)}
                </ThemedText>
              </View>
            </View>

            {event.address ? (
              <View style={styles.metaItem}>
                <View
                  style={[
                    styles.metaIcon,
                    { backgroundColor: Colors.light.accent + "15" },
                  ]}
                >
                  <Feather name="map-pin" size={18} color={Colors.light.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText type="body" numberOfLines={2}>
                    {event.address}
                  </ThemedText>
                </View>
              </View>
            ) : null}

            {(event.rsvpCount || 0) > 0 ? (
              <View style={styles.metaItem}>
                <View
                  style={[
                    styles.metaIcon,
                    { backgroundColor: "#9C27B0" + "15" },
                  ]}
                >
                  <Feather name="users" size={18} color="#9C27B0" />
                </View>
                <ThemedText type="body">{event.rsvpCount} attending</ThemedText>
              </View>
            ) : null}
          </View>

          {event.virtualTourUrl ? (
            <Pressable
              onPress={handleVirtualTour}
              style={[
                styles.vrButton,
                { backgroundColor: Colors.light.link + "15" },
              ]}
            >
              <Feather name="eye" size={20} color={Colors.light.link} />
              <ThemedText type="body" style={{ color: Colors.light.link, flex: 1 }}>
                Preview Venue Virtually
              </ThemedText>
              <Feather name="chevron-right" size={20} color={Colors.light.link} />
            </Pressable>
          ) : null}

          {event.description ? (
            <View style={styles.section}>
              <ThemedText type="h3" style={styles.sectionTitle}>
                About This Event
              </ThemedText>
              <ThemedText type="body" style={styles.description}>
                {event.description}
              </ThemedText>
            </View>
          ) : null}

          {event.ctaButtonText && event.ctaButtonLink ? (
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                Linking.openURL(event.ctaButtonLink!);
              }}
              style={[styles.ctaButton, { backgroundColor: Colors.light.accent }]}
            >
              <ThemedText type="body" style={styles.ctaButtonText}>
                {event.ctaButtonText}
              </ThemedText>
              <Feather name="external-link" size={18} color="#FFFFFF" />
            </Pressable>
          ) : null}

          <View style={styles.actionButtons}>
            <Button
              onPress={handleRsvp}
              disabled={isRsvped || rsvpMutation.isPending}
              style={[
                styles.rsvpButton,
                isRsvped && { backgroundColor: Colors.light.success },
              ]}
            >
              <View style={styles.buttonContent}>
                <Feather name={isRsvped ? "check" : "send"} size={18} color="#fff" />
                <ThemedText type="body" style={{ color: "#fff" }}>
                  {isRsvped ? "You're Going!" : "RSVP"}
                </ThemedText>
              </View>
            </Button>
            <Pressable
              onPress={handleAddToCalendar}
              style={[
                styles.calendarButton,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Feather name="calendar" size={20} color={theme.text} />
            </Pressable>
            <Pressable
              onPress={handleShare}
              style={[
                styles.shareButton,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Feather name="share-2" size={20} color={theme.text} />
            </Pressable>
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={rsvpModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setRsvpModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <ThemedView style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <ThemedText type="h2">RSVP to Event</ThemedText>
              <Pressable onPress={() => setRsvpModalVisible(false)}>
                <Feather name="x" size={24} color={theme.text} />
              </Pressable>
            </View>
            <ThemedText
              type="body"
              style={[styles.modalSubtitle, { color: theme.textSecondary }]}
            >
              Enter your email to receive event updates
            </ThemedText>
            <TextInput
              style={[
                styles.emailInput,
                {
                  backgroundColor: theme.backgroundSecondary,
                  color: theme.text,
                },
              ]}
              placeholder="your@email.com"
              placeholderTextColor={theme.textSecondary}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <Button
              onPress={submitRsvp}
              disabled={rsvpMutation.isPending}
              style={styles.submitButton}
            >
              {rsvpMutation.isPending ? "Submitting..." : "Confirm RSVP"}
            </Button>
          </ThemedView>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
  },
  heroContainer: {
    width: SCREEN_WIDTH,
    height: 250,
    position: "relative",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  heroPlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  heroGradient: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  dateBadge: {
    position: "absolute",
    top: Spacing.xl,
    right: Spacing.lg,
    backgroundColor: "#fff",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    minWidth: 60,
  },
  dateMonth: {
    color: Colors.light.accent,
    fontWeight: "700",
    fontSize: 11,
  },
  dateDay: {
    color: "#1A1A1A",
  },
  contentPadding: {
    padding: Spacing.lg,
  },
  title: {
    marginBottom: Spacing.lg,
  },
  metaSection: {
    gap: Spacing.md,
    marginBottom: Spacing.xl,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  metaIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  vrButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
    gap: Spacing.md,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  description: {
    lineHeight: 26,
  },
  actionButtons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  rsvpButton: {
    flex: 1,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  calendarButton: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  shareButton: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
    paddingBottom: Spacing["4xl"],
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  modalSubtitle: {
    marginBottom: Spacing.xl,
  },
  emailInput: {
    height: 52,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
    fontSize: 16,
    marginBottom: Spacing.lg,
  },
  submitButton: {},
  ctaButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  ctaButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
});
