import React, { useEffect, useRef } from "react";
import { View, StyleSheet, ViewStyle, Animated } from "react-native";

import { useTheme } from "@/hooks/useTheme";
import { BorderRadius, Spacing } from "@/constants/theme";

interface SkeletonLoaderProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function SkeletonLoader({
  width = "100%",
  height = 16,
  borderRadius = BorderRadius.xs,
  style,
}: SkeletonLoaderProps) {
  const { theme } = useTheme();
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.6,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 600,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, []);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: theme.backgroundSecondary,
          opacity,
        },
        style,
      ]}
    />
  );
}

export function ListingCardSkeleton() {
  return (
    <View style={styles.listingCard}>
      <SkeletonLoader height={140} borderRadius={BorderRadius.md} />
      <View style={styles.listingContent}>
        <SkeletonLoader width={60} height={16} style={{ marginBottom: Spacing.xs }} />
        <SkeletonLoader height={20} style={{ marginBottom: Spacing.xs }} />
        <SkeletonLoader width={120} height={14} />
      </View>
    </View>
  );
}

export function EventCardSkeleton() {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.eventCard,
        { backgroundColor: theme.backgroundDefault },
      ]}
    >
      <View style={styles.eventDateColumn}>
        <SkeletonLoader width={30} height={12} />
        <SkeletonLoader width={24} height={28} style={{ marginTop: Spacing.xs }} />
      </View>
      <View style={styles.eventContent}>
        <SkeletonLoader height={20} style={{ marginBottom: Spacing.sm }} />
        <SkeletonLoader width={100} height={14} style={{ marginBottom: Spacing.xs }} />
        <SkeletonLoader width={140} height={14} />
      </View>
      <SkeletonLoader width={80} height={80} borderRadius={BorderRadius.sm} />
    </View>
  );
}

export function FeaturedSliderSkeleton() {
  return (
    <View style={styles.featuredSlider}>
      <SkeletonLoader height={280} borderRadius={BorderRadius.lg} />
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {},
  listingCard: {
    width: 200,
    marginRight: Spacing.md,
  },
  listingContent: {
    padding: Spacing.md,
  },
  eventCard: {
    flexDirection: "row",
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
    gap: Spacing.md,
  },
  eventDateColumn: {
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
  },
  eventContent: {
    flex: 1,
  },
  featuredSlider: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
  },
});
