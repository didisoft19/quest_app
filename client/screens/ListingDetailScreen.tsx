import React from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Dimensions,
  Share,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useRoute, useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useQuery, useMutation } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";
import { hasVirtualTour, extractDreemVRCode } from "@/lib/dreemvr";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { SkeletonLoader } from "@/components/SkeletonLoader";
import { ImageGallery } from "@/components/ImageGallery";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";
import { apiRequest, queryClient, getApiUrl } from "@/lib/query-client";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type ListingData = {
  id: number;
  title: string;
  description?: string;
  category: string;
  tags?: string;
  regionId: number;
  imageUrl?: string;
  galleryUrls?: string;
  virtualTourUrl?: string;
  virtualTourId?: string;
  address?: string;
  latitude?: string;
  longitude?: string;
  ctaButtonText?: string;
  ctaButtonLink?: string;
  isVerified?: boolean;
  isFeatured?: boolean;
  viewCount?: number;
  followerCount?: number;
  createdAt: string;
};

export default function ListingDetailScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const { id, category = "tourism" } = route.params as { id: number; category?: string };
  const { user, isAuthenticated } = useAuth();

  const { data: listing, isLoading } = useQuery<ListingData>({
    queryKey: ["/api/listings", id],
  });

  const { data: followStatus } = useQuery<{ isFollowing: boolean }>({
    queryKey: ["/api/listings", id, "following", user?.id],
    queryFn: async () => {
      const url = new URL(`/api/listings/${id}/following`, getApiUrl());
      url.searchParams.set("userId", user?.id || "");
      const res = await fetch(url);
      return res.json();
    },
    enabled: isAuthenticated && category === "business" && !!user?.id,
  });

  const isFollowing = followStatus?.isFollowing;

  const followMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/listings/${id}/follow`, {
        userId: user?.id,
      });
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/listings", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/listings", id, "following"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/following"] });
    },
  });

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out ${listing?.title} on Quest!`,
        url: `https://quest.app/listing/${id}`,
      });
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  const handleVirtualTour = () => {
    const tourId = listing?.virtualTourId || (listing?.virtualTourUrl ? extractDreemVRCode(listing.virtualTourUrl) : null);
    if (tourId) {
      (navigation as any).navigate("VirtualTour", {
        tourId,
        title: listing?.title,
      });
    }
  };

  const handleDirections = () => {
    if (listing?.latitude && listing?.longitude) {
      const url = `https://maps.google.com/?q=${listing.latitude},${listing.longitude}`;
      Linking.openURL(url);
    } else if (listing?.address) {
      const url = `https://maps.google.com/?q=${encodeURIComponent(listing.address)}`;
      Linking.openURL(url);
    }
  };

  const getCategoryColor = () => {
    switch (category) {
      case "tourism":
        return Colors.light.link;
      case "business":
        return Colors.light.accent;
      default:
        return Colors.light.link;
    }
  };

  const getGalleryImages = (): string[] => {
    const images: string[] = [];
    
    if (listing?.imageUrl) {
      images.push(listing.imageUrl);
    }
    
    if (listing?.galleryUrls) {
      try {
        const galleryImages = JSON.parse(listing.galleryUrls);
        if (Array.isArray(galleryImages)) {
          images.push(...galleryImages.filter((url: string) => url && url !== listing.imageUrl));
        }
      } catch (e) {
        if (typeof listing.galleryUrls === "string" && listing.galleryUrls.startsWith("http")) {
          images.push(listing.galleryUrls);
        }
      }
    }
    
    return images;
  };

  if (isLoading) {
    return (
      <ThemedView style={styles.container}>
        <View style={{ paddingTop: headerHeight + Spacing.xl }}>
          <SkeletonLoader height={300} />
          <View style={styles.contentPadding}>
            <SkeletonLoader width={80} height={20} style={{ marginTop: Spacing.lg }} />
            <SkeletonLoader height={32} style={{ marginTop: Spacing.sm }} />
            <SkeletonLoader height={100} style={{ marginTop: Spacing.lg }} />
          </View>
        </View>
      </ThemedView>
    );
  }

  if (!listing) {
    return (
      <ThemedView style={[styles.container, styles.centered]}>
        <ThemedText type="h3">Listing not found</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + Spacing.xl }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroContainer}>
          <ImageGallery
            images={getGalleryImages()}
            height={320}
            showCounter={true}
          />
          <LinearGradient
            colors={["rgba(0,0,0,0.4)", "transparent", "rgba(0,0,0,0.6)"]}
            style={styles.heroGradient}
            pointerEvents="none"
          />
        </View>

        <View style={styles.contentPadding}>
          <View style={styles.categoryRow}>
            <View
              style={[
                styles.categoryBadge,
                { backgroundColor: getCategoryColor() },
              ]}
            >
              <ThemedText type="caption" style={styles.categoryText}>
                {category.toUpperCase()}
              </ThemedText>
            </View>
            {listing.isVerified ? (
              <View
                style={[
                  styles.verifiedBadge,
                  { backgroundColor: Colors.light.success },
                ]}
              >
                <Feather name="check" size={12} color="#fff" />
                <ThemedText type="caption" style={styles.verifiedText}>
                  Verified
                </ThemedText>
              </View>
            ) : null}
          </View>

          <ThemedText type="h1" style={styles.title}>
            {listing.title}
          </ThemedText>

          {listing.address ? (
            <Pressable
              onPress={handleDirections}
              style={({ pressed }) => [
                styles.locationRow,
                { opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Feather name="map-pin" size={16} color={theme.textSecondary} />
              <ThemedText
                type="body"
                style={[styles.location, { color: theme.textSecondary }]}
              >
                {listing.address}
              </ThemedText>
              <Feather name="external-link" size={14} color={Colors.light.link} />
            </Pressable>
          ) : null}

          {hasVirtualTour(listing) ? (
            <Pressable
              onPress={handleVirtualTour}
              style={[
                styles.vrButton,
                { backgroundColor: Colors.light.link + "15" },
              ]}
            >
              <View style={styles.vrIconContainer}>
                <Feather name="eye" size={24} color={Colors.light.link} />
              </View>
              <View style={styles.vrTextContainer}>
                <ThemedText type="h4" style={{ color: Colors.light.link }}>
                  Explore Virtually
                </ThemedText>
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  Take an immersive DreemVR tour
                </ThemedText>
              </View>
              <Feather name="chevron-right" size={20} color={Colors.light.link} />
            </Pressable>
          ) : null}

          {listing.description ? (
            <View style={styles.section}>
              <ThemedText type="h3" style={styles.sectionTitle}>
                About
              </ThemedText>
              <ThemedText type="body" style={styles.description}>
                {listing.description}
              </ThemedText>
            </View>
          ) : null}

          {listing.ctaButtonText && listing.ctaButtonLink ? (
            <Pressable
              onPress={() => Linking.openURL(listing.ctaButtonLink!)}
              style={[styles.ctaButton, { backgroundColor: Colors.light.accent }]}
            >
              <ThemedText type="body" style={styles.ctaButtonText}>
                {listing.ctaButtonText}
              </ThemedText>
              <Feather name="external-link" size={16} color="#FFFFFF" />
            </Pressable>
          ) : null}

          {category === "business" && (
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <ThemedText type="h2">{listing.viewCount || 0}</ThemedText>
                <ThemedText
                  type="caption"
                  style={{ color: theme.textSecondary }}
                >
                  Views
                </ThemedText>
              </View>
              <View style={styles.statItem}>
                <ThemedText type="h2">{listing.followerCount || 0}</ThemedText>
                <ThemedText
                  type="caption"
                  style={{ color: theme.textSecondary }}
                >
                  Followers
                </ThemedText>
              </View>
            </View>
          )}

          <View style={styles.actionButtons}>
            {category === "business" && isAuthenticated && (
              <Button
                onPress={() => followMutation.mutate()}
                disabled={followMutation.isPending}
                style={[
                  styles.actionButton,
                  isFollowing && { backgroundColor: theme.backgroundSecondary },
                ]}
              >
                <View style={styles.buttonContent}>
                  <Feather
                    name={isFollowing ? "check" : "heart"}
                    size={18}
                    color={isFollowing ? theme.text : "#fff"}
                  />
                  <ThemedText
                    type="body"
                    style={{ color: isFollowing ? theme.text : "#fff" }}
                  >
                    {isFollowing ? "Following" : "Follow"}
                  </ThemedText>
                </View>
              </Button>
            )}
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
    height: 320,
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
  contentPadding: {
    padding: Spacing.lg,
  },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  categoryBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  categoryText: {
    color: "#fff",
    fontWeight: "700",
    letterSpacing: 1,
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
  },
  verifiedText: {
    color: "#fff",
    fontWeight: "600",
  },
  title: {
    marginBottom: Spacing.sm,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginBottom: Spacing.lg,
  },
  location: {
    flex: 1,
  },
  vrButton: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
    gap: Spacing.md,
  },
  vrIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.light.link + "20",
    alignItems: "center",
    justifyContent: "center",
  },
  vrTextContainer: {
    flex: 1,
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
  ctaButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xl,
    gap: Spacing.sm,
  },
  ctaButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: Spacing.lg,
    marginBottom: Spacing.lg,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "rgba(0,0,0,0.1)",
  },
  statItem: {
    alignItems: "center",
  },
  actionButtons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  actionButton: {
    flex: 1,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  shareButton: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  });
