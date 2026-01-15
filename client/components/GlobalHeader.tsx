import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useRegion } from "@/context/RegionContext";
import { Spacing, Colors } from "@/constants/theme";

interface GlobalHeaderProps {
  onSearchPress?: () => void;
  onNotificationPress?: () => void;
  onRegionPress?: () => void;
}

export function GlobalHeader({
  onSearchPress,
  onNotificationPress,
  onRegionPress,
}: GlobalHeaderProps) {
  const { theme } = useTheme();
  const { selectedRegion } = useRegion();

  return (
    <View style={styles.container}>
      <Pressable
        onPress={onSearchPress}
        style={({ pressed }) => [
          styles.iconButton,
          { opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <Feather name="search" size={22} color={theme.text} />
      </Pressable>

      <Pressable
        onPress={onRegionPress}
        style={({ pressed }) => [
          styles.regionButton,
          { opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <Feather name="globe" size={16} color={Colors.light.link} />
        <ThemedText type="small" style={styles.regionText}>
          {selectedRegion?.name || "All Regions"}
        </ThemedText>
        <Feather name="chevron-down" size={16} color={theme.textSecondary} />
      </Pressable>

      <Pressable
        onPress={onNotificationPress}
        style={({ pressed }) => [
          styles.iconButton,
          { opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <Feather name="bell" size={22} color={theme.text} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
  },
  iconButton: {
    padding: Spacing.sm,
  },
  regionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  regionText: {
    fontWeight: "600",
  },
});
