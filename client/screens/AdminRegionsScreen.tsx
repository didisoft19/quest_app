import React, { useState, useMemo } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  TextInput,
  Alert,
  FlatList,
  Modal,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { apiRequest, queryClient } from "@/lib/query-client";
import type { Region } from "@shared/schema";

export default function AdminRegionsScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingRegion, setEditingRegion] = useState<Region | null>(null);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: regions, isLoading } = useQuery<Region[]>({
    queryKey: ["/api/admin/regions"],
  });

  const filteredRegions = useMemo(() => {
    if (!regions) return [];
    if (!searchQuery.trim()) return regions;
    const query = searchQuery.toLowerCase();
    return regions.filter(region => 
      region.name.toLowerCase().includes(query) ||
      (region.description?.toLowerCase().includes(query))
    );
  }, [regions, searchQuery]);

  const createMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/regions", {
        name: newName,
        description: newDescription || undefined,
        imageUrl: newImageUrl || undefined,
      });
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/regions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/regions"] });
      setShowAddModal(false);
      resetForm();
      showAlert("Success", "Region added successfully");
    },
    onError: (error: Error) => {
      showAlert("Error", error.message || "Failed to add region");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingRegion) return;
      const response = await apiRequest("PUT", `/api/admin/regions/${editingRegion.id}`, {
        name: newName,
        description: newDescription || undefined,
        imageUrl: newImageUrl || undefined,
      });
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/regions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/regions"] });
      setEditingRegion(null);
      resetForm();
      showAlert("Success", "Region updated successfully");
    },
    onError: (error: Error) => {
      showAlert("Error", error.message || "Failed to update region");
    },
  });

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const toggleMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("PATCH", `/api/admin/regions/${id}/toggle`, {});
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/regions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/regions"] });
    },
    onError: (error: Error) => {
      showAlert("Error", error.message || "Failed to toggle region status");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/admin/regions/${id}`, {});
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/regions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/regions"] });
      showAlert("Success", "Region deleted successfully");
    },
    onError: (error: Error) => {
      showAlert("Error", error.message || "Failed to delete region. It may have listings or events associated.");
    },
  });

  const resetForm = () => {
    setNewName("");
    setNewDescription("");
    setNewImageUrl("");
  };

  const handleEdit = (region: Region) => {
    setEditingRegion(region);
    setNewName(region.name);
    setNewDescription(region.description || "");
    setNewImageUrl(region.imageUrl || "");
  };

  const handleDelete = (region: Region) => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm(`Are you sure you want to delete "${region.name}"? This cannot be undone and will fail if the region has any listings or events.`);
      if (confirmed) {
        deleteMutation.mutate(region.id);
      }
    } else {
      Alert.alert(
        "Delete Region",
        `Are you sure you want to delete "${region.name}"? This cannot be undone and will fail if the region has any listings or events.`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: () => deleteMutation.mutate(region.id),
          },
        ]
      );
    }
  };

  const handleToggle = (region: Region) => {
    const action = region.isDisabled ? "enable" : "disable";
    if (Platform.OS === "web") {
      const confirmed = window.confirm(`Are you sure you want to ${action} "${region.name}"? ${region.isDisabled ? "It will be visible to users again." : "It will be hidden from users."}`);
      if (confirmed) {
        toggleMutation.mutate(region.id);
      }
    } else {
      Alert.alert(
        `${region.isDisabled ? "Enable" : "Disable"} Region`,
        `Are you sure you want to ${action} "${region.name}"? ${region.isDisabled ? "It will be visible to users again." : "It will be hidden from users."}`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: region.isDisabled ? "Enable" : "Disable",
            style: region.isDisabled ? "default" : "destructive",
            onPress: () => toggleMutation.mutate(region.id),
          },
        ]
      );
    }
  };

  const renderRegionItem = ({ item }: { item: Region }) => (
    <Card elevation={1} style={item.isDisabled ? { ...styles.regionCard, ...styles.disabledCard } : styles.regionCard}>
      <View style={styles.regionHeader}>
        <View style={styles.regionInfo}>
          <ThemedText type="h4" style={item.isDisabled ? { color: theme.textSecondary } : undefined}>
            {item.name}
          </ThemedText>
          {item.isDisabled ? (
            <View style={[styles.statusBadge, { backgroundColor: Colors.light.error + "20" }]}>
              <ThemedText type="caption" style={{ color: Colors.light.error }}>
                Disabled
              </ThemedText>
            </View>
          ) : (
            <View style={[styles.statusBadge, { backgroundColor: Colors.light.forest + "20" }]}>
              <ThemedText type="caption" style={{ color: Colors.light.forest }}>
                Active
              </ThemedText>
            </View>
          )}
        </View>
        <View style={styles.actionButtons}>
          <Pressable
            onPress={() => handleToggle(item)}
            style={[styles.iconButton, { backgroundColor: theme.backgroundSecondary }]}
          >
            <Feather
              name={item.isDisabled ? "eye" : "eye-off"}
              size={18}
              color={item.isDisabled ? Colors.light.forest : theme.textSecondary}
            />
          </Pressable>
          <Pressable
            onPress={() => handleEdit(item)}
            style={[styles.iconButton, { backgroundColor: theme.backgroundSecondary }]}
          >
            <Feather name="edit-2" size={18} color={Colors.light.link} />
          </Pressable>
          <Pressable
            onPress={() => handleDelete(item)}
            style={[styles.iconButton, { backgroundColor: Colors.light.error + "15" }]}
          >
            <Feather name="trash-2" size={18} color={Colors.light.error} />
          </Pressable>
        </View>
      </View>
      {item.description ? (
        <ThemedText type="caption" style={{ color: theme.textSecondary, marginTop: Spacing.xs }}>
          {item.description}
        </ThemedText>
      ) : null}
    </Card>
  );

  const renderModal = () => (
    <Modal
      visible={showAddModal || editingRegion !== null}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => {
        setShowAddModal(false);
        setEditingRegion(null);
        resetForm();
      }}
    >
      <ThemedView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <ThemedText type="h3">
            {editingRegion ? "Edit Region" : "Add New Region"}
          </ThemedText>
          <Pressable
            onPress={() => {
              setShowAddModal(false);
              setEditingRegion(null);
              resetForm();
            }}
          >
            <Feather name="x" size={24} color={theme.text} />
          </Pressable>
        </View>

        <View style={styles.modalContent}>
          <View style={styles.inputGroup}>
            <ThemedText type="small" style={styles.label}>
              Name *
            </ThemedText>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="e.g., Lagos"
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                {
                  backgroundColor: theme.backgroundSecondary,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText type="small" style={styles.label}>
              Description
            </ThemedText>
            <TextInput
              value={newDescription}
              onChangeText={setNewDescription}
              placeholder="Brief description of the region"
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={3}
              style={[
                styles.input,
                styles.textArea,
                {
                  backgroundColor: theme.backgroundSecondary,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
            />
          </View>

          <View style={styles.inputGroup}>
            <ThemedText type="small" style={styles.label}>
              Image URL
            </ThemedText>
            <TextInput
              value={newImageUrl}
              onChangeText={setNewImageUrl}
              placeholder="https://example.com/image.jpg"
              placeholderTextColor={theme.textSecondary}
              autoCapitalize="none"
              keyboardType="url"
              style={[
                styles.input,
                {
                  backgroundColor: theme.backgroundSecondary,
                  color: theme.text,
                  borderColor: theme.border,
                },
              ]}
            />
          </View>

          <Button
            onPress={() => {
              if (!newName.trim()) {
                Alert.alert("Error", "Please enter a region name");
                return;
              }
              if (editingRegion) {
                updateMutation.mutate();
              } else {
                createMutation.mutate();
              }
            }}
            disabled={createMutation.isPending || updateMutation.isPending || !newName.trim()}
            style={styles.saveButton}
          >
            {editingRegion ? "Update Region" : "Add Region"}
          </Button>
        </View>
      </ThemedView>
    </Modal>
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={filteredRegions}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderRegionItem}
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.lg,
          paddingBottom: insets.bottom + Spacing["3xl"],
          paddingHorizontal: Spacing.lg,
        }}
        ListHeaderComponent={
          <View style={styles.headerSection}>
            <ThemedText type="h2">Manage Regions</ThemedText>
            <View style={[styles.searchBar, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
              <Feather name="search" size={18} color={theme.textSecondary} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search regions..."
                placeholderTextColor={theme.textSecondary}
                style={[styles.searchInput, { color: theme.text }]}
              />
              {searchQuery.length > 0 ? (
                <Pressable onPress={() => setSearchQuery("")}>
                  <Feather name="x" size={18} color={theme.textSecondary} />
                </Pressable>
              ) : null}
            </View>
            <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.xs }}>
              Add, edit, or disable Nigerian states
            </ThemedText>
            <View style={styles.statsRow}>
              <View style={[styles.statItem, { backgroundColor: Colors.light.forest + "15" }]}>
                <ThemedText type="h3" style={{ color: Colors.light.forest }}>
                  {regions?.filter((r) => !r.isDisabled).length || 0}
                </ThemedText>
                <ThemedText type="caption" style={{ color: Colors.light.forest }}>
                  Active
                </ThemedText>
              </View>
              <View style={[styles.statItem, { backgroundColor: Colors.light.error + "15" }]}>
                <ThemedText type="h3" style={{ color: Colors.light.error }}>
                  {regions?.filter((r) => r.isDisabled).length || 0}
                </ThemedText>
                <ThemedText type="caption" style={{ color: Colors.light.error }}>
                  Disabled
                </ThemedText>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          isLoading ? null : (
            <View style={styles.emptyState}>
              <Feather name="map" size={48} color={theme.textSecondary} />
              <ThemedText type="body" style={{ color: theme.textSecondary, marginTop: Spacing.md }}>
                No regions yet. Add your first region to get started.
              </ThemedText>
            </View>
          )
        }
      />

      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setShowAddModal(true);
        }}
        style={[styles.fab, { bottom: insets.bottom + Spacing.xl }]}
      >
        <Feather name="plus" size={24} color="#fff" />
      </Pressable>

      {renderModal()}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerSection: {
    marginBottom: Spacing.xl,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 4,
  },
  statsRow: {
    flexDirection: "row",
    gap: Spacing.md,
    marginTop: Spacing.lg,
  },
  statItem: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  regionCard: {
    marginBottom: Spacing.md,
    padding: Spacing.lg,
  },
  disabledCard: {
    opacity: 0.7,
  },
  regionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  regionInfo: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs / 2,
    borderRadius: BorderRadius.full,
  },
  actionButtons: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  fab: {
    position: "absolute",
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.light.forest,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: Spacing["3xl"],
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  modalContent: {
    padding: Spacing.lg,
  },
  inputGroup: {
    marginBottom: Spacing.lg,
  },
  label: {
    marginBottom: Spacing.sm,
    fontWeight: "500",
  },
  input: {
    height: 48,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.md,
    fontSize: 16,
    borderWidth: 1,
  },
  textArea: {
    height: 100,
    paddingTop: Spacing.md,
    textAlignVertical: "top",
  },
  saveButton: {
    marginTop: Spacing.lg,
  },
});
