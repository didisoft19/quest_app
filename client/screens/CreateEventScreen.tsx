import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation } from "@react-navigation/native";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useRegion } from "@/context/RegionContext";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { apiRequest, queryClient, getApiUrl } from "@/lib/query-client";

export default function CreateEventScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { selectedRegion } = useRegion();
  const { user } = useAuth();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [startDate, setStartDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endDate, setEndDate] = useState("");
  const [endTime, setEndTime] = useState("");

  const { data: eventTagsData } = useQuery<Record<string, { id: number; name: string; group: string }[]>>({
    queryKey: ["/api/event-tags"],
  });

  const isBusiness = user?.accountType === "business";
  const eventRegionId = isBusiness ? user?.registeredRegionId : selectedRegion?.id;
  const eventRegionName = isBusiness ? user?.registeredRegionName : selectedRegion?.name;

  const { data: listings } = useQuery<any[]>({
    queryKey: ["/api/user/listings", user?.id],
    queryFn: async () => {
      const url = new URL("/api/listings", getApiUrl());
      if (eventRegionId) {
        url.searchParams.set("regionId", eventRegionId.toString());
      }
      url.searchParams.set("userId", user?.id || "");
      const res = await fetch(url);
      return res.json();
    },
    enabled: !!user?.id,
  });

  const [selectedListingId, setSelectedListingId] = useState<number | null>(null);

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!eventRegionId) {
        throw new Error(isBusiness 
          ? "Your account is not registered to a region. Please contact support."
          : "Please select a region first"
        );
      }
      if (!startDate) {
        throw new Error("Please enter a start date");
      }

      const startDateTime = new Date(`${startDate}T${startTime || "00:00"}`);
      const endDateTime = endDate ? new Date(`${endDate}T${endTime || "23:59"}`) : null;

      if (isNaN(startDateTime.getTime())) {
        throw new Error("Invalid start date format. Use YYYY-MM-DD");
      }

      const response = await apiRequest("POST", "/api/events", {
        title,
        description,
        tags: selectedTag || undefined,
        address,
        imageUrl: imageUrl || undefined,
        regionId: eventRegionId,
        organizerId: user?.id,
        listingId: selectedListingId || undefined,
        startDate: startDateTime.toISOString(),
        endDate: endDateTime?.toISOString() || undefined,
      });
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/discover"] });
      Alert.alert("Success", "Your event has been created!", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    },
    onError: (error: Error) => {
      Alert.alert("Error", error.message || "Failed to create event");
    },
  });

  const handleSubmit = () => {
    if (!title.trim()) {
      Alert.alert("Error", "Please enter a title");
      return;
    }
    if (!eventRegionId) {
      Alert.alert("Error", isBusiness 
        ? "Your account is not registered to a region"
        : "Please select a region from the Discover tab first"
      );
      return;
    }
    if (!startDate) {
      Alert.alert("Error", "Please enter a start date");
      return;
    }
    createMutation.mutate();
  };

  const userListings = Array.isArray(listings) ? listings.filter((l: any) => l.userId === user?.id) : [];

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
          Event Details
        </ThemedText>

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
            Event Title *
          </ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="Enter event title"
            placeholderTextColor={theme.textSecondary}
            value={title}
            onChangeText={setTitle}
          />
        </View>

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
            Description
          </ThemedText>
          <TextInput
            style={[styles.textArea, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="Describe your event..."
            placeholderTextColor={theme.textSecondary}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {eventTagsData ? (
          <View style={styles.inputGroup}>
            <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
              Event Type
            </ThemedText>
            <View style={styles.tagsContainer}>
              {Object.entries(eventTagsData).map(([group, tags]) => (
                <View key={group} style={styles.tagGroup}>
                  <ThemedText type="caption" style={[styles.tagGroupLabel, { color: theme.textSecondary }]}>
                    {group}
                  </ThemedText>
                  <View style={styles.tagRow}>
                    {tags.map((tag) => (
                      <Pressable
                        key={tag.id}
                        onPress={() => setSelectedTag(selectedTag === tag.name ? null : tag.name)}
                        style={[
                          styles.tagChip,
                          { backgroundColor: theme.backgroundDefault, borderColor: theme.border },
                          selectedTag === tag.name && { borderColor: Colors.light.forest, backgroundColor: Colors.light.forest + "15" },
                        ]}
                      >
                        <ThemedText
                          type="caption"
                          style={{ color: selectedTag === tag.name ? Colors.light.forest : theme.text }}
                        >
                          {tag.name}
                        </ThemedText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
            Location / Address
          </ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="Enter event location"
            placeholderTextColor={theme.textSecondary}
            value={address}
            onChangeText={setAddress}
          />
        </View>

        <ThemedText type="h2" style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>
          Date & Time
        </ThemedText>

        <View style={styles.dateRow}>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
              Start Date *
            </ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={theme.textSecondary}
              value={startDate}
              onChangeText={setStartDate}
            />
          </View>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
              Start Time
            </ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
              placeholder="HH:MM"
              placeholderTextColor={theme.textSecondary}
              value={startTime}
              onChangeText={setStartTime}
            />
          </View>
        </View>

        <View style={styles.dateRow}>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
              End Date
            </ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={theme.textSecondary}
              value={endDate}
              onChangeText={setEndDate}
            />
          </View>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
              End Time
            </ThemedText>
            <TextInput
              style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
              placeholder="HH:MM"
              placeholderTextColor={theme.textSecondary}
              value={endTime}
              onChangeText={setEndTime}
            />
          </View>
        </View>

        <ThemedText type="h2" style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>
          Media
        </ThemedText>

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
            Event Image URL
          </ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="https://example.com/image.jpg"
            placeholderTextColor={theme.textSecondary}
            value={imageUrl}
            onChangeText={setImageUrl}
            autoCapitalize="none"
            keyboardType="url"
          />
        </View>

        {userListings.length > 0 ? (
          <>
            <ThemedText type="h2" style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>
              Link to Listing (Optional)
            </ThemedText>
            <ThemedText type="caption" style={[styles.hint, { color: theme.textSecondary, marginBottom: Spacing.md }]}>
              Connect this event to one of your listings
            </ThemedText>
            <View style={styles.listingsContainer}>
              <Pressable
                onPress={() => setSelectedListingId(null)}
                style={[
                  styles.listingOption,
                  { backgroundColor: theme.backgroundDefault, borderColor: theme.border },
                  selectedListingId === null && { borderColor: Colors.light.forest, backgroundColor: Colors.light.forest + "15" },
                ]}
              >
                <ThemedText type="body" style={{ color: selectedListingId === null ? Colors.light.forest : theme.text }}>
                  No linked listing
                </ThemedText>
              </Pressable>
              {userListings.map((listing: any) => (
                <Pressable
                  key={listing.id}
                  onPress={() => setSelectedListingId(listing.id)}
                  style={[
                    styles.listingOption,
                    { backgroundColor: theme.backgroundDefault, borderColor: theme.border },
                    selectedListingId === listing.id && { borderColor: Colors.light.forest, backgroundColor: Colors.light.forest + "15" },
                  ]}
                >
                  <ThemedText type="body" style={{ color: selectedListingId === listing.id ? Colors.light.forest : theme.text }}>
                    {listing.title}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        <View style={[styles.regionInfo, isBusiness && { backgroundColor: Colors.light.forest + "10", borderRadius: BorderRadius.md, padding: Spacing.md }]}>
          <Feather name="map-pin" size={16} color={isBusiness ? Colors.light.forest : theme.textSecondary} />
          <View style={{ flex: 1 }}>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              {isBusiness ? "Your business region:" : "This event will be added to:"}
            </ThemedText>
            <ThemedText type="body" style={{ color: Colors.light.forest, fontWeight: "600" }}>
              {eventRegionName || "No region selected"}
            </ThemedText>
            {isBusiness ? (
              <ThemedText type="caption" style={{ color: theme.textSecondary, marginTop: Spacing.xs }}>
                Business accounts can only create events in their registered region.
              </ThemedText>
            ) : null}
          </View>
        </View>

        <Button
          onPress={handleSubmit}
          disabled={createMutation.isPending || !title.trim() || !startDate}
          style={styles.submitButton}
        >
          {createMutation.isPending ? "Creating..." : "Create Event"}
        </Button>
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
  inputGroup: {
    marginBottom: Spacing.lg,
  },
  label: {
    marginBottom: Spacing.xs,
    fontWeight: "500",
  },
  input: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    fontSize: 16,
  },
  textArea: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 120,
  },
  hint: {
    fontSize: 12,
  },
  tagsContainer: {
    gap: Spacing.md,
  },
  tagGroup: {
    gap: Spacing.xs,
  },
  tagGroupLabel: {
    textTransform: "capitalize",
    fontWeight: "600",
  },
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  tagChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  dateRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  listingsContainer: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  listingOption: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  regionInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.lg,
    marginTop: Spacing.lg,
  },
  submitButton: {
    marginTop: Spacing.md,
  },
});
