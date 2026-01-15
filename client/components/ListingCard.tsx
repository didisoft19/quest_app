import React from "react";
import { View, StyleSheet, Pressable, ImageBackground } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Shadows, Colors, Gradients } from "@/constants/theme";

interface ListingCardProps {
  id: number;
  title: string;
  category: "tourism" | "business" | "event";
  imageUrl?: string;
  location?: string;
  isVerified?: boolean;
  hasVirtualTour?: boolean;
  onPress?: () => void;
  size?: "small" | "medium" | "large";
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ListingCard({
  title,
  category,
  imageUrl,
  location,
  isVerified,
  hasVirtualTour,
  onPress,
  size = "medium",
}: ListingCardProps) {
  const { theme, isDark } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 150 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 150 });
  };

  const sizeStyles = {
    small: { width: 140, height: 180 },
    medium: { width: 200, height: 240 },
    large: { width: "100%" as const, height: 200 },
  };

  const imageHeights = {
    small: 100,
    medium: 140,
    large: 120,
  };

  const getCategoryColor = () => {
    switch (category) {
      case "tourism":
        return Colors.light.forest;
      case "business":
        return Colors.light.terracotta;
      case "event":
        return Colors.light.sage;
      default:
        return Colors.light.forest;
    }
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.container,
        sizeStyles[size],
        {
          backgroundColor: theme.backgroundDefault,
        },
        Shadows.card,
        animatedStyle,
      ]}
    >
      <View style={[styles.imageContainer, { height: imageHeights[size] }]}>
        {imageUrl ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.image}
            contentFit="cover"
            transition={300}
          />
        ) : (
          <View
            style={[
              styles.imagePlaceholder,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <Feather
              name={category === "event" ? "calendar" : "image"}
              size={32}
              color={theme.textDisabled}
            />
          </View>
        )}
        <LinearGradient
          colors={["transparent", "rgba(0,0,0,0.6)"]}
          style={styles.gradient}
        />
        {hasVirtualTour ? (
          <View style={styles.vrBadge}>
            <Feather name="eye" size={12} color="#fff" />
            <ThemedText type="caption" style={styles.vrText}>
              VR
            </ThemedText>
          </View>
        ) : null}
        {isVerified ? (
          <View
            style={[styles.verifiedBadge, { backgroundColor: Colors.light.success }]}
          >
            <Feather name="check" size={12} color="#fff" />
          </View>
        ) : null}
      </View>
      <View style={styles.content}>
        <View style={styles.categoryRow}>
          <View
            style={[styles.categoryBadge, { backgroundColor: getCategoryColor() }]}
          >
            <ThemedText type="caption" style={styles.categoryText}>
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </ThemedText>
          </View>
        </View>
        <ThemedText type="h4" numberOfLines={2} style={styles.title}>
          {title}
        </ThemedText>
        {location ? (
          <View style={styles.locationRow}>
            <Feather name="map-pin" size={12} color={theme.textSecondary} />
            <ThemedText
              type="caption"
              numberOfLines={1}
              style={[styles.location, { color: theme.textSecondary }]}
            >
              {location}
            </ThemedText>
          </View>
        ) : null}
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
  },
  imageContainer: {
    position: "relative",
    overflow: "hidden",
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imagePlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  gradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 60,
  },
  vrBadge: {
    position: "absolute",
    top: Spacing.sm,
    left: Spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.xs,
    gap: 4,
  },
  vrText: {
    color: "#fff",
    fontWeight: "600",
  },
  verifiedBadge: {
    position: "absolute",
    top: Spacing.sm,
    right: Spacing.sm,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    padding: Spacing.md,
  },
  categoryRow: {
    flexDirection: "row",
    marginBottom: Spacing.xs,
  },
  categoryBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  categoryText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 10,
  },
  title: {
    marginBottom: Spacing.xs,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  location: {
    flex: 1,
  },
});
