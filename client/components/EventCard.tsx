import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Shadows, Colors } from "@/constants/theme";

interface EventCardProps {
  id: number;
  title: string;
  imageUrl?: string;
  location?: string;
  startDate: Date;
  rsvpCount?: number;
  hasVirtualTour?: boolean;
  isRsvped?: boolean;
  onPress?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function EventCard({
  title,
  imageUrl,
  location,
  startDate,
  rsvpCount = 0,
  hasVirtualTour,
  isRsvped,
  onPress,
}: EventCardProps) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15, stiffness: 150 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 150 });
  };

  const formatDate = (date: Date) => {
    const options: Intl.DateTimeFormatOptions = {
      weekday: "short",
      month: "short",
      day: "numeric",
    };
    return date.toLocaleDateString("en-US", options);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.container,
        { backgroundColor: theme.backgroundDefault },
        Shadows.card,
        animatedStyle,
      ]}
    >
      <View style={styles.dateColumn}>
        <ThemedText type="caption" style={{ color: Colors.light.accent }}>
          {startDate.toLocaleDateString("en-US", { month: "short" }).toUpperCase()}
        </ThemedText>
        <ThemedText type="h2" style={styles.dayText}>
          {startDate.getDate()}
        </ThemedText>
      </View>

      <View style={styles.content}>
        <ThemedText type="h4" numberOfLines={2} style={styles.title}>
          {title}
        </ThemedText>
        <View style={styles.metaRow}>
          <Feather name="clock" size={12} color={theme.textSecondary} />
          <ThemedText
            type="caption"
            style={[styles.meta, { color: theme.textSecondary }]}
          >
            {formatTime(startDate)}
          </ThemedText>
        </View>
        {location ? (
          <View style={styles.metaRow}>
            <Feather name="map-pin" size={12} color={theme.textSecondary} />
            <ThemedText
              type="caption"
              numberOfLines={1}
              style={[styles.meta, { color: theme.textSecondary }]}
            >
              {location}
            </ThemedText>
          </View>
        ) : null}
        <View style={styles.bottomRow}>
          {rsvpCount > 0 ? (
            <View style={styles.rsvpBadge}>
              <Feather name="users" size={12} color={theme.textSecondary} />
              <ThemedText
                type="caption"
                style={{ color: theme.textSecondary }}
              >
                {rsvpCount} going
              </ThemedText>
            </View>
          ) : null}
          {hasVirtualTour ? (
            <View style={styles.vrBadge}>
              <Feather name="eye" size={12} color={Colors.light.link} />
              <ThemedText type="caption" style={{ color: Colors.light.link }}>
                VR
              </ThemedText>
            </View>
          ) : null}
          {isRsvped ? (
            <View
              style={[
                styles.rsvpedBadge,
                { backgroundColor: Colors.light.success },
              ]}
            >
              <Feather name="check" size={12} color="#fff" />
              <ThemedText type="caption" style={styles.rsvpedText}>
                Going
              </ThemedText>
            </View>
          ) : null}
        </View>
      </View>

      {imageUrl ? (
        <Image
          source={{ uri: imageUrl }}
          style={styles.image}
          contentFit="cover"
          transition={300}
        />
      ) : null}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    borderRadius: BorderRadius.md,
    overflow: "hidden",
    padding: Spacing.md,
    gap: Spacing.md,
  },
  dateColumn: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.sm,
  },
  dayText: {
    fontWeight: "700",
  },
  content: {
    flex: 1,
    justifyContent: "center",
  },
  title: {
    marginBottom: Spacing.xs,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 2,
  },
  meta: {
    flex: 1,
  },
  bottomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  rsvpBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  vrBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  rsvpedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.xs,
  },
  rsvpedText: {
    color: "#fff",
    fontWeight: "600",
  },
  image: {
    width: 80,
    height: 80,
    borderRadius: BorderRadius.sm,
  },
});
