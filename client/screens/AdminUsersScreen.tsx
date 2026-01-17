import React, { useState, useMemo } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  FlatList,
  Platform,
  Alert,
  Modal,
  TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { Feather } from "@expo/vector-icons";
import { useQuery, useMutation } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { apiRequest, queryClient, getApiUrl } from "@/lib/query-client";
import { UserRoles, RoleDescriptions } from "@shared/permissions";

interface User {
  id: string;
  username: string;
  displayName: string | null;
  accountType: string;
  registeredRegionId: number | null;
  registeredRegionName?: string;
  createdAt: string;
}

const roleColors: Record<string, string> = {
  guest: Colors.light.textSecondary || "#666",
  individual: Colors.light.link,
  business: Colors.light.accent,
  admin: Colors.light.forest,
};

export default function AdminUsersScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ["/api/admin/users"],
    queryFn: async () => {
      const url = new URL("/api/admin/users", getApiUrl());
      const res = await fetch(url);
      return res.json();
    },
  });

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    if (!searchQuery.trim()) return users;
    const query = searchQuery.toLowerCase();
    return users.filter(user => 
      user.username.toLowerCase().includes(query) ||
      (user.displayName?.toLowerCase().includes(query)) ||
      user.accountType.toLowerCase().includes(query)
    );
  }, [users, searchQuery]);

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}: ${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, newRole }: { userId: string; newRole: string }) => {
      const response = await apiRequest("PATCH", `/api/admin/users/${userId}/role`, { accountType: newRole });
      return response.json();
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      setSelectedUser(null);
      showAlert("Success", "User role updated successfully");
    },
    onError: (error: Error) => {
      showAlert("Error", error.message || "Failed to update user role");
    },
  });

  const handleRoleChange = (userId: string, newRole: string) => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm(`Change this user's role to ${newRole}?`);
      if (confirmed) {
        updateRoleMutation.mutate({ userId, newRole });
      }
    } else {
      Alert.alert(
        "Change Role",
        `Change this user's role to ${newRole}?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Confirm", onPress: () => updateRoleMutation.mutate({ userId, newRole }) },
        ]
      );
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "admin": return "shield";
      case "business": return "briefcase";
      case "individual": return "user";
      default: return "user";
    }
  };

  const renderUserItem = ({ item }: { item: User }) => (
    <Pressable onPress={() => setSelectedUser(item)}>
      <Card elevation={1} style={styles.userCard}>
        <View style={styles.userHeader}>
          <View style={[styles.avatar, { backgroundColor: roleColors[item.accountType] + "20" }]}>
            <Feather name={getRoleIcon(item.accountType) as any} size={20} color={roleColors[item.accountType]} />
          </View>
          <View style={styles.userInfo}>
            <ThemedText type="h4">
              {item.displayName || item.username}
            </ThemedText>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              @{item.username}
            </ThemedText>
          </View>
          <View style={[styles.roleBadge, { backgroundColor: roleColors[item.accountType] + "20" }]}>
            <ThemedText type="caption" style={{ color: roleColors[item.accountType], fontWeight: "600" }}>
              {item.accountType}
            </ThemedText>
          </View>
        </View>
        {item.registeredRegionName ? (
          <View style={styles.regionInfo}>
            <Feather name="map-pin" size={12} color={theme.textSecondary} />
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              Registered in {item.registeredRegionName}
            </ThemedText>
          </View>
        ) : null}
        <ThemedText type="caption" style={{ color: theme.textSecondary }}>
          Joined {new Date(item.createdAt).toLocaleDateString()}
        </ThemedText>
      </Card>
    </Pressable>
  );

  const renderRoleModal = () => (
    <Modal
      visible={selectedUser !== null}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setSelectedUser(null)}
    >
      <ThemedView style={styles.modalContainer}>
        <View style={styles.modalHeader}>
          <ThemedText type="h3">Manage User</ThemedText>
          <Pressable onPress={() => setSelectedUser(null)}>
            <Feather name="x" size={24} color={theme.text} />
          </Pressable>
        </View>

        {selectedUser ? (
          <View style={styles.modalContent}>
            <View style={styles.userDetail}>
              <View style={[styles.largeAvatar, { backgroundColor: roleColors[selectedUser.accountType] + "20" }]}>
                <Feather name={getRoleIcon(selectedUser.accountType) as any} size={32} color={roleColors[selectedUser.accountType]} />
              </View>
              <ThemedText type="h2">
                {selectedUser.displayName || selectedUser.username}
              </ThemedText>
              <ThemedText type="body" style={{ color: theme.textSecondary }}>
                @{selectedUser.username}
              </ThemedText>
            </View>

            <ThemedText type="h4" style={styles.sectionTitle}>
              Change Role
            </ThemedText>

            <View style={styles.roleOptions}>
              {Object.entries(UserRoles).filter(([key]) => key !== "GUEST").map(([key, value]) => (
                <Pressable
                  key={key}
                  onPress={() => handleRoleChange(selectedUser.id, value)}
                  style={[
                    styles.roleOption,
                    { borderColor: roleColors[value] },
                    selectedUser.accountType === value && { backgroundColor: roleColors[value] + "20" },
                  ]}
                >
                  <View style={[styles.roleOptionIcon, { backgroundColor: roleColors[value] + "30" }]}>
                    <Feather name={getRoleIcon(value) as any} size={20} color={roleColors[value]} />
                  </View>
                  <View style={styles.roleOptionInfo}>
                    <ThemedText type="body" style={{ fontWeight: "600", textTransform: "capitalize" }}>
                      {value}
                    </ThemedText>
                    <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                      {RoleDescriptions[value as keyof typeof RoleDescriptions]}
                    </ThemedText>
                  </View>
                  {selectedUser.accountType === value ? (
                    <Feather name="check-circle" size={20} color={roleColors[value]} />
                  ) : null}
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </ThemedView>
    </Modal>
  );

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.searchContainer, { top: headerHeight + Spacing.sm }]}>
        <View style={[styles.searchBar, { backgroundColor: theme.backgroundSecondary, borderColor: theme.border }]}>
          <Feather name="search" size={18} color={theme.textSecondary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search users..."
            placeholderTextColor={theme.textSecondary}
            style={[styles.searchInput, { color: theme.text }]}
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery("")}>
              <Feather name="x" size={18} color={theme.textSecondary} />
            </Pressable>
          ) : null}
        </View>
      </View>
      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item.id}
        renderItem={renderUserItem}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: headerHeight + Spacing.lg + 56, paddingBottom: insets.bottom + Spacing.xl },
        ]}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="users" size={48} color={theme.textSecondary} />
            <ThemedText type="body" style={{ color: theme.textSecondary }}>
              {isLoading ? "Loading users..." : "No users found"}
            </ThemedText>
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
      />
      {renderRoleModal()}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchContainer: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 10,
    paddingHorizontal: Spacing.lg,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 4,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
  },
  userCard: {
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  userHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  userInfo: {
    flex: 1,
  },
  roleBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  regionInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.xs,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["3xl"],
    gap: Spacing.md,
  },
  modalContainer: {
    flex: 1,
    padding: Spacing.lg,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: Spacing.xl,
  },
  modalContent: {
    flex: 1,
  },
  userDetail: {
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  largeAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  roleOptions: {
    gap: Spacing.sm,
  },
  roleOption: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: Spacing.md,
  },
  roleOptionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  roleOptionInfo: {
    flex: 1,
    gap: Spacing.xs,
  },
});
