import React from "react";
import { View, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";

interface LocationMapProps {
  latitude: string;
  longitude: string;
  title: string;
  address?: string;
  onGetDirections: () => void;
}

export function LocationMap({ onGetDirections }: LocationMapProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.mapContainer}>
      <View style={[styles.map, styles.mapPlaceholder, { backgroundColor: theme.backgroundSecondary }]}>
        <Feather name="map" size={32} color={theme.textSecondary} />
        <ThemedText type="caption" style={{ color: theme.textSecondary, marginTop: Spacing.sm }}>
          Map available in Expo Go
        </ThemedText>
      </View>
      <Pressable
        onPress={onGetDirections}
        style={[styles.directionsButton, { backgroundColor: Colors.light.link }]}
      >
        <Feather name="navigation" size={18} color="#fff" />
        <ThemedText type="body" style={{ color: "#fff", fontWeight: "600" }}>
          Get Directions
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: {
    borderRadius: BorderRadius.md,
    overflow: "hidden",
    ...Shadows.card,
  },
  map: {
    width: "100%",
    height: 180,
  },
  mapPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  directionsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
});
