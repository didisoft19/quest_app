import React, { useState } from "react";
import {
  View,
  StyleSheet,
  Modal,
  Pressable,
  FlatList,
  TextInput,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { useTheme } from "@/hooks/useTheme";
import { useRegion, Region } from "@/context/RegionContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";

interface RegionSelectorProps {
  visible: boolean;
  onClose: () => void;
}

export function RegionSelector({ visible, onClose }: RegionSelectorProps) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const { regions, selectedRegion, setSelectedRegion } = useRegion();
  const [searchQuery, setSearchQuery] = useState("");

  const filteredRegions = regions.filter((region) =>
    region.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectRegion = (region: Region) => {
    setSelectedRegion(region);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <ThemedView
          style={[
            styles.container,
            { paddingBottom: insets.bottom + Spacing.lg },
          ]}
        >
          <View style={styles.handle} />
          <View style={styles.header}>
            <ThemedText type="h2">Select State</ThemedText>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.closeButton,
                { opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Feather name="x" size={24} color={theme.text} />
            </Pressable>
          </View>

          <View
            style={[
              styles.searchContainer,
              { backgroundColor: theme.backgroundSecondary },
            ]}
          >
            <Feather name="search" size={20} color={theme.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: theme.text }]}
              placeholder="Search Nigerian states..."
              placeholderTextColor={theme.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>

          <FlatList
            data={filteredRegions}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => handleSelectRegion(item)}
                style={({ pressed }) => [
                  styles.regionItem,
                  {
                    backgroundColor: pressed
                      ? theme.backgroundSecondary
                      : "transparent",
                  },
                ]}
              >
                <View style={styles.regionInfo}>
                  <ThemedText type="body" style={styles.regionName}>
                    {item.name}
                  </ThemedText>
                  {item.description ? (
                    <ThemedText
                      type="caption"
                      style={{ color: theme.textSecondary }}
                      numberOfLines={1}
                    >
                      {item.description}
                    </ThemedText>
                  ) : null}
                </View>
                {selectedRegion?.id === item.id ? (
                  <Feather name="check" size={20} color={Colors.light.link} />
                ) : null}
              </Pressable>
            )}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <ThemedText
                  type="body"
                  style={{ color: theme.textSecondary, textAlign: "center" }}
                >
                  No regions found
                </ThemedText>
              </View>
            }
          />
        </ThemedView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  container: {
    height: "75%",
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#ccc",
    alignSelf: "center",
    marginTop: Spacing.sm,
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  closeButton: {
    padding: Spacing.xs,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: Spacing.lg,
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: BorderRadius.sm,
    marginBottom: Spacing.md,
  },
  searchInput: {
    flex: 1,
    marginLeft: Spacing.sm,
    fontSize: 16,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
  },
  regionItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  regionInfo: {
    flex: 1,
  },
  regionName: {
    fontWeight: "500",
  },
  emptyContainer: {
    padding: Spacing["2xl"],
  },
});
