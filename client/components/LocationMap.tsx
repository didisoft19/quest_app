import React from "react";
import { View, Pressable, StyleSheet } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { Feather } from "@expo/vector-icons";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius, Colors, Shadows } from "@/constants/theme";

interface LocationMapProps {
  latitude: string;
  longitude: string;
  title: string;
  address?: string;
  onGetDirections: () => void;
}

export function LocationMap({ latitude, longitude, title, address, onGetDirections }: LocationMapProps) {
  return (
    <View style={styles.mapContainer}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
        scrollEnabled={false}
        zoomEnabled={false}
        pitchEnabled={false}
        rotateEnabled={false}
      >
        <Marker
          coordinate={{
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
          }}
          title={title}
          description={address}
        />
      </MapView>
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
  directionsButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
});
