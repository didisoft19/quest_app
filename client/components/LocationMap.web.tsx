import React from "react";
import { View, Pressable, StyleSheet, Text } from "react-native";
import { Feather } from "@expo/vector-icons";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";

interface LocationMapProps {
  latitude: string;
  longitude: string;
  title: string;
  address?: string;
  onGetDirections: () => void;
}

export function LocationMap({ onGetDirections }: LocationMapProps) {
  return (
    <View style={styles.mapContainer}>
      <View style={[styles.map, styles.mapPlaceholder]}>
        <Feather name="map" size={32} color="#888" />
        <Text style={styles.placeholderText}>
          Map available in Expo Go
        </Text>
      </View>
      <Pressable
        onPress={onGetDirections}
        style={[styles.directionsButton, { backgroundColor: Colors.light.link }]}
      >
        <Feather name="navigation" size={18} color="#fff" />
        <Text style={styles.buttonText}>
          Get Directions
        </Text>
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
    backgroundColor: "#f0f0f0",
  },
  placeholderText: {
    color: "#888",
    fontSize: 12,
    marginTop: Spacing.sm,
  },
  directionsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
});
