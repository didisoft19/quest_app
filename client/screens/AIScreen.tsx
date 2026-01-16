import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  TextInput,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useRegion } from "@/context/RegionContext";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { apiRequest, queryClient, getApiUrl } from "@/lib/query-client";

const interestOptions = [
  { id: "adventure", label: "Adventure", icon: "compass" },
  { id: "culture", label: "Culture", icon: "book" },
  { id: "food", label: "Food & Dining", icon: "coffee" },
  { id: "nature", label: "Nature", icon: "sun" },
  { id: "shopping", label: "Shopping", icon: "shopping-bag" },
  { id: "nightlife", label: "Nightlife", icon: "moon" },
  { id: "family", label: "Family", icon: "users" },
  { id: "relaxation", label: "Relaxation", icon: "wind" },
];

const durationOptions = [
  { id: 1, label: "1 Day" },
  { id: 2, label: "2 Days" },
  { id: 3, label: "3 Days" },
  { id: 5, label: "5 Days" },
  { id: 7, label: "1 Week" },
];

export default function AIScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { selectedRegion, regions } = useRegion();
  const { user, isAuthenticated } = useAuth();

  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [duration, setDuration] = useState(3);
  const [generatedItinerary, setGeneratedItinerary] = useState<string | null>(null);

  const { data: savedItineraries, isLoading: itinerariesLoading } = useQuery<any[]>({
    queryKey: ["/api/itineraries", user?.id],
    queryFn: async () => {
      const url = new URL("/api/itineraries", getApiUrl());
      url.searchParams.set("userId", user?.id || "");
      const res = await fetch(url);
      return res.json();
    },
    enabled: isAuthenticated && !!user?.id,
  });

  const generateMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/ai/generate-itinerary", {
        regionId: selectedRegion?.id,
        regionName: selectedRegion?.name || "the region",
        interests: selectedInterests,
        duration,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setGeneratedItinerary(data.content);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const saveItineraryMutation = useMutation({
    mutationFn: async () => {
      if (!generatedItinerary || !user?.id || !selectedRegion) {
        throw new Error("Missing required data");
      }
      const interestLabels = selectedInterests.map(id => 
        interestOptions.find(opt => opt.id === id)?.label || id
      );
      const title = `${duration}-Day ${selectedRegion.name} Trip`;
      
      const response = await apiRequest("POST", "/api/itineraries", {
        userId: user.id,
        regionId: selectedRegion.id,
        title,
        content: generatedItinerary,
        interests: interestLabels,
        duration,
      });
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/itineraries", user?.id] });
      setGeneratedItinerary(null);
    },
    onError: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    },
  });

  const toggleInterest = (interestId: string) => {
    Haptics.selectionAsync();
    setSelectedInterests((prev) =>
      prev.includes(interestId)
        ? prev.filter((i) => i !== interestId)
        : [...prev, interestId]
    );
  };

  const handleGenerate = () => {
    if (selectedInterests.length === 0) {
      return;
    }
    generateMutation.mutate();
  };

  const renderItineraryForm = () => (
    <View style={styles.formContainer}>
      <View style={styles.section}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Region
        </ThemedText>
        <View
          style={[
            styles.regionDisplay,
            { backgroundColor: theme.backgroundSecondary },
          ]}
        >
          <Feather name="globe" size={18} color={Colors.light.link} />
          <ThemedText type="body" style={styles.regionText}>
            {selectedRegion?.name || "All Regions"}
          </ThemedText>
        </View>
        <ThemedText
          type="caption"
          style={[styles.hint, { color: theme.textSecondary }]}
        >
          Change region from the Discover tab
        </ThemedText>
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Interests
        </ThemedText>
        <View style={styles.interestsGrid}>
          {interestOptions.map((interest) => {
            const isSelected = selectedInterests.includes(interest.id);
            return (
              <Pressable
                key={interest.id}
                onPress={() => toggleInterest(interest.id)}
                style={[
                  styles.interestChip,
                  {
                    backgroundColor: isSelected
                      ? Colors.light.link
                      : theme.backgroundSecondary,
                    borderColor: isSelected
                      ? Colors.light.link
                      : theme.border,
                  },
                ]}
              >
                <Feather
                  name={interest.icon as any}
                  size={16}
                  color={isSelected ? "#fff" : theme.text}
                />
                <ThemedText
                  type="small"
                  style={[
                    styles.interestLabel,
                    { color: isSelected ? "#fff" : theme.text },
                  ]}
                >
                  {interest.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="h4" style={styles.sectionTitle}>
          Duration
        </ThemedText>
        <View style={styles.durationRow}>
          {durationOptions.map((option) => (
            <Pressable
              key={option.id}
              onPress={() => {
                Haptics.selectionAsync();
                setDuration(option.id);
              }}
              style={[
                styles.durationChip,
                {
                  backgroundColor:
                    duration === option.id
                      ? Colors.light.link
                      : theme.backgroundSecondary,
                },
              ]}
            >
              <ThemedText
                type="small"
                style={{
                  color: duration === option.id ? "#fff" : theme.text,
                  fontWeight: "600",
                }}
              >
                {option.label}
              </ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      <Button
        onPress={handleGenerate}
        disabled={selectedInterests.length === 0 || generateMutation.isPending}
        style={styles.generateButton}
      >
        {generateMutation.isPending ? (
          <View style={styles.loadingButton}>
            <ActivityIndicator size="small" color="#fff" />
            <ThemedText type="body" style={{ color: "#fff", marginLeft: 8 }}>
              Generating...
            </ThemedText>
          </View>
        ) : (
          "Generate Itinerary"
        )}
      </Button>
    </View>
  );

  const renderGeneratedItinerary = () => {
    if (!generatedItinerary) return null;

    return (
      <Card elevation={1} style={styles.itineraryCard}>
        <View style={styles.itineraryHeader}>
          <ThemedText type="h3">Your Itinerary</ThemedText>
          <Pressable
            onPress={() => setGeneratedItinerary(null)}
            style={({ pressed }) => [{ opacity: pressed ? 0.7 : 1 }]}
          >
            <Feather name="x" size={20} color={theme.text} />
          </Pressable>
        </View>
        <ThemedText type="body" style={styles.itineraryContent}>
          {generatedItinerary}
        </ThemedText>
        <View style={styles.itineraryActions}>
          <Pressable
            style={[
              styles.actionButton,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <Feather name="calendar" size={18} color={theme.text} />
            <ThemedText type="small">Add to Calendar</ThemedText>
          </Pressable>
          <Pressable
            onPress={() => {
              if (isAuthenticated && selectedRegion) {
                saveItineraryMutation.mutate();
              }
            }}
            disabled={saveItineraryMutation.isPending || !isAuthenticated || !selectedRegion}
            style={[
              styles.actionButton,
              { 
                backgroundColor: theme.backgroundSecondary,
                opacity: (saveItineraryMutation.isPending || !isAuthenticated || !selectedRegion) ? 0.6 : 1,
              },
            ]}
          >
            {saveItineraryMutation.isPending ? (
              <ActivityIndicator size="small" color={theme.text} />
            ) : (
              <Feather name="bookmark" size={18} color={theme.text} />
            )}
            <ThemedText type="small">
              {!isAuthenticated ? "Login to Save" : !selectedRegion ? "Select Region" : saveItineraryMutation.isPending ? "Saving..." : "Save"}
            </ThemedText>
          </Pressable>
        </View>
      </Card>
    );
  };

  const renderSavedItineraries = () => {
    const itineraries = savedItineraries || [];

    if (itineraries.length === 0 && !generatedItinerary) {
      return null;
    }

    return (
      <View style={styles.savedSection}>
        <ThemedText type="h3" style={styles.savedTitle}>
          Saved Itineraries
        </ThemedText>
        {itineraries.length === 0 ? (
          <ThemedText
            type="body"
            style={{ color: theme.textSecondary, textAlign: "center" }}
          >
            Your saved itineraries will appear here
          </ThemedText>
        ) : (
          itineraries.map((itinerary: any) => (
            <Card key={itinerary.id} elevation={1} style={styles.savedCard}>
              <ThemedText type="h4">{itinerary.title}</ThemedText>
              <ThemedText
                type="caption"
                style={{ color: theme.textSecondary }}
              >
                {new Date(itinerary.createdAt).toLocaleDateString()}
              </ThemedText>
            </Card>
          ))
        )}
      </View>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: tabBarHeight + Spacing.xl,
          paddingHorizontal: Spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <ThemedText type="h1" style={styles.title}>
          AI Trip Planner
        </ThemedText>
        <ThemedText
          type="body"
          style={[styles.subtitle, { color: theme.textSecondary }]}
        >
          Let AI create a personalized itinerary based on your interests
        </ThemedText>

        {generatedItinerary ? (
          renderGeneratedItinerary()
        ) : (
          <>
            {renderItineraryForm()}
            {!isAuthenticated && (
              <ThemedText
                type="caption"
                style={[styles.authHint, { color: theme.textSecondary }]}
              >
                Sign in to save your itineraries
              </ThemedText>
            )}
          </>
        )}

        {isAuthenticated && renderSavedItineraries()}

        {!generatedItinerary && !isAuthenticated && (
          <EmptyState
            image={require("../../assets/images/ai-planner-empty.png")}
            title="Plan your perfect trip"
            description="Select your interests and let AI craft the ideal itinerary for your adventure"
          />
        )}
      </KeyboardAwareScrollViewCompat>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  title: {
    marginBottom: Spacing.sm,
  },
  subtitle: {
    marginBottom: Spacing["2xl"],
  },
  formContainer: {
    gap: Spacing.xl,
  },
  section: {},
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  regionDisplay: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  regionText: {
    flex: 1,
  },
  hint: {
    marginTop: Spacing.xs,
  },
  interestsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  interestChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  interestLabel: {
    fontWeight: "500",
  },
  durationRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  durationChip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  generateButton: {
    marginTop: Spacing.md,
  },
  loadingButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  authHint: {
    textAlign: "center",
    marginTop: Spacing.md,
  },
  itineraryCard: {
    marginBottom: Spacing.xl,
  },
  itineraryHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  itineraryContent: {
    lineHeight: 26,
    marginBottom: Spacing.lg,
  },
  itineraryActions: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.sm,
  },
  savedSection: {
    marginTop: Spacing["2xl"],
  },
  savedTitle: {
    marginBottom: Spacing.md,
  },
  savedCard: {
    marginBottom: Spacing.md,
  },
});
