import React, { useState } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  Switch,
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
import { apiRequest, queryClient } from "@/lib/query-client";

type CategoryOption = {
  id: string;
  label: string;
  icon: keyof typeof Feather.glyphMap;
};

const categoryOptions: CategoryOption[] = [
  { id: "tourism", label: "Tourism", icon: "compass" },
  { id: "business", label: "Business", icon: "briefcase" },
];

export default function CreateListingScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation();
  const { theme } = useTheme();
  const { selectedRegion } = useRegion();
  const { user } = useAuth();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("tourism");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [virtualTourId, setVirtualTourId] = useState("");
  const [ctaButtonText, setCtaButtonText] = useState("");
  const [ctaButtonLink, setCtaButtonLink] = useState("");
  const [showCtaSection, setShowCtaSection] = useState(false);

  const isBusiness = user?.accountType === "business";
  const listingRegionId = isBusiness ? user?.registeredRegionId : selectedRegion?.id;
  const listingRegionName = isBusiness ? user?.registeredRegionName : selectedRegion?.name;

  const { data: tagsData } = useQuery<Record<string, { id: number; name: string; group: string }[]>>({
    queryKey: ["/api/business-tags"],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!listingRegionId) {
        throw new Error(isBusiness 
          ? "Your account is not registered to a region. Please contact support."
          : "Please select a region first"
        );
      }
      const response = await apiRequest("POST", "/api/listings", {
        title,
        description,
        category: category === "business" ? "business" : "attraction",
        tags: category === "business" && selectedTag ? selectedTag : undefined,
        address,
        imageUrl: imageUrl || undefined,
        virtualTourId: virtualTourId || undefined,
        ctaButtonText: ctaButtonText || undefined,
        ctaButtonLink: ctaButtonLink || undefined,
        regionId: listingRegionId,
        userId: user?.id,
      });
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/listings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/discover"] });
      Alert.alert("Success", "Your listing has been created!", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    },
    onError: (error: Error) => {
      Alert.alert("Error", error.message || "Failed to create listing");
    },
  });

  const handleSubmit = () => {
    if (!title.trim()) {
      Alert.alert("Error", "Please enter a title");
      return;
    }
    if (!listingRegionId) {
      Alert.alert("Error", isBusiness 
        ? "Your account is not registered to a region"
        : "Please select a region from the Discover tab first"
      );
      return;
    }
    if (showCtaSection && ctaButtonText && !ctaButtonLink) {
      Alert.alert("Error", "Please enter a link for your call-to-action button");
      return;
    }
    if (showCtaSection && ctaButtonLink && !ctaButtonText) {
      Alert.alert("Error", "Please enter button text for your call-to-action");
      return;
    }
    createMutation.mutate();
  };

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
          Basic Information
        </ThemedText>

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
            Title *
          </ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="Enter listing title"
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
            placeholder="Describe your listing..."
            placeholderTextColor={theme.textSecondary}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
            Category *
          </ThemedText>
          <View style={styles.categoryGrid}>
            {categoryOptions.map((option) => (
              <Pressable
                key={option.id}
                onPress={() => {
                  setCategory(option.id);
                  if (option.id === "tourism") {
                    setSelectedTag(null);
                  }
                }}
                style={[
                  styles.categoryOption,
                  { backgroundColor: theme.backgroundDefault, borderColor: theme.border },
                  category === option.id && { borderColor: Colors.light.forest, backgroundColor: Colors.light.forest + "15" },
                ]}
              >
                <Feather
                  name={option.icon}
                  size={24}
                  color={category === option.id ? Colors.light.forest : theme.textSecondary}
                />
                <ThemedText
                  type="caption"
                  style={[
                    styles.categoryLabel,
                    { color: category === option.id ? Colors.light.forest : theme.text },
                  ]}
                >
                  {option.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>

        {category === "business" && tagsData ? (
          <View style={styles.inputGroup}>
            <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
              Business Type *
            </ThemedText>
            <View style={styles.tagsContainer}>
              {Object.entries(tagsData).map(([group, tags]) => (
                <View key={group} style={styles.tagGroup}>
                  <ThemedText type="caption" style={[styles.tagGroupLabel, { color: theme.textSecondary }]}>
                    {group}
                  </ThemedText>
                  <View style={styles.tagRow}>
                    {tags.map((tag) => (
                      <Pressable
                        key={tag.id}
                        onPress={() => setSelectedTag(tag.name)}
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
            Address
          </ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="Enter address"
            placeholderTextColor={theme.textSecondary}
            value={address}
            onChangeText={setAddress}
          />
        </View>

        <ThemedText type="h2" style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>
          Media
        </ThemedText>

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
            Image URL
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

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
            DreemVR Tour ID (optional)
          </ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="32-character tour code"
            placeholderTextColor={theme.textSecondary}
            value={virtualTourId}
            onChangeText={setVirtualTourId}
            autoCapitalize="none"
          />
          <ThemedText type="caption" style={[styles.hint, { color: theme.textSecondary }]}>
            Add a DreemVR tour code to enable virtual tours
          </ThemedText>
        </View>

        <View style={[styles.ctaHeader, { marginTop: Spacing.xl }]}>
          <View style={styles.ctaTitleRow}>
            <ThemedText type="h2" style={styles.sectionTitle}>
              Call-to-Action Button
            </ThemedText>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              (Optional)
            </ThemedText>
          </View>
          <Switch
            value={showCtaSection}
            onValueChange={setShowCtaSection}
            trackColor={{ false: theme.border, true: Colors.light.forest + "80" }}
            thumbColor={showCtaSection ? Colors.light.forest : theme.backgroundSecondary}
          />
        </View>

        {showCtaSection ? (
          <View style={[styles.ctaSection, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}>
            <ThemedText type="caption" style={[styles.ctaDescription, { color: theme.textSecondary }]}>
              Add a custom button that links to your booking page, website, or any external URL.
            </ThemedText>

            <View style={styles.inputGroup}>
              <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
                Button Text
              </ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
                placeholder="e.g., Book Now, Visit Website, Make Reservation"
                placeholderTextColor={theme.textSecondary}
                value={ctaButtonText}
                onChangeText={setCtaButtonText}
              />
            </View>

            <View style={styles.inputGroup}>
              <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
                Button Link
              </ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundSecondary, color: theme.text, borderColor: theme.border }]}
                placeholder="https://your-booking-page.com"
                placeholderTextColor={theme.textSecondary}
                value={ctaButtonLink}
                onChangeText={setCtaButtonLink}
                autoCapitalize="none"
                keyboardType="url"
              />
            </View>

            {ctaButtonText && ctaButtonLink ? (
              <View style={styles.previewSection}>
                <ThemedText type="caption" style={[styles.previewLabel, { color: theme.textSecondary }]}>
                  Preview:
                </ThemedText>
                <View style={[styles.ctaPreview, { backgroundColor: Colors.light.accent }]}>
                  <ThemedText type="body" style={styles.ctaPreviewText}>
                    {ctaButtonText}
                  </ThemedText>
                  <Feather name="external-link" size={16} color="#FFFFFF" />
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        <View style={[styles.regionInfo, isBusiness && { backgroundColor: Colors.light.forest + "10", borderRadius: BorderRadius.md, padding: Spacing.md }]}>
          <Feather name="map-pin" size={16} color={isBusiness ? Colors.light.forest : theme.textSecondary} />
          <View style={{ flex: 1 }}>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              {isBusiness ? "Your business region:" : "This listing will be added to:"}
            </ThemedText>
            <ThemedText type="body" style={{ color: Colors.light.forest, fontWeight: "600" }}>
              {listingRegionName || "No region selected"}
            </ThemedText>
            {isBusiness ? (
              <ThemedText type="caption" style={{ color: theme.textSecondary, marginTop: Spacing.xs }}>
                Business accounts can only create listings in their registered region.
              </ThemedText>
            ) : null}
          </View>
        </View>

        <Button
          onPress={handleSubmit}
          disabled={createMutation.isPending || !title.trim()}
          style={styles.submitButton}
        >
          {createMutation.isPending ? "Creating..." : "Create Listing"}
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
    marginTop: Spacing.xs,
    fontSize: 12,
  },
  categoryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  categoryOption: {
    flex: 1,
    minWidth: "45%",
    alignItems: "center",
    paddingVertical: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: Spacing.xs,
  },
  categoryLabel: {
    fontWeight: "500",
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
  ctaHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.md,
  },
  ctaTitleRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: Spacing.sm,
  },
  ctaSection: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  ctaDescription: {
    marginBottom: Spacing.lg,
    lineHeight: 20,
  },
  previewSection: {
    marginTop: Spacing.md,
  },
  previewLabel: {
    marginBottom: Spacing.sm,
  },
  ctaPreview: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
    gap: Spacing.sm,
  },
  ctaPreviewText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  regionInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.lg,
  },
  submitButton: {
    marginTop: Spacing.md,
  },
});
