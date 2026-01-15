import React from "react";
import { View, StyleSheet, FlatList } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";

import { ThemedView } from "@/components/ThemedView";
import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";

interface Notification {
  id: string;
  type: "follow" | "event" | "listing" | "system";
  title: string;
  message: string;
  time: string;
  read: boolean;
}

const mockNotifications: Notification[] = [
  {
    id: "1",
    type: "event",
    title: "Upcoming Event",
    message: "Lagos Food Festival starts tomorrow! Don't miss it.",
    time: "2 hours ago",
    read: false,
  },
  {
    id: "2",
    type: "listing",
    title: "New Listing",
    message: "A new tourism spot was added in your selected region.",
    time: "5 hours ago",
    read: false,
  },
  {
    id: "3",
    type: "system",
    title: "Welcome to Quest",
    message: "Start exploring Nigerian destinations with virtual tours and AI trip planning.",
    time: "1 day ago",
    read: true,
  },
];

export default function NotificationsScreen() {
  const { theme } = useTheme();
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();

  const getIconForType = (type: Notification["type"]): keyof typeof Feather.glyphMap => {
    switch (type) {
      case "follow":
        return "user-plus";
      case "event":
        return "calendar";
      case "listing":
        return "map-pin";
      case "system":
        return "info";
      default:
        return "bell";
    }
  };

  const getColorForType = (type: Notification["type"]): string => {
    switch (type) {
      case "follow":
        return Colors.light.sage;
      case "event":
        return Colors.light.terracotta;
      case "listing":
        return Colors.light.forest;
      case "system":
        return Colors.light.primary;
      default:
        return Colors.light.primary;
    }
  };

  const renderNotification = ({ item }: { item: Notification }) => (
    <View
      style={[
        styles.notificationCard,
        {
          backgroundColor: item.read ? theme.backgroundDefault : theme.backgroundSecondary,
          borderColor: theme.border,
        },
      ]}
    >
      <View
        style={[
          styles.iconContainer,
          { backgroundColor: getColorForType(item.type) + "20" },
        ]}
      >
        <Feather
          name={getIconForType(item.type)}
          size={20}
          color={getColorForType(item.type)}
        />
      </View>
      <View style={styles.contentContainer}>
        <View style={styles.headerRow}>
          <ThemedText type="body" numberOfLines={1} style={[styles.title, { fontWeight: "600" }]}>
            {item.title}
          </ThemedText>
          {!item.read ? (
            <View style={[styles.unreadDot, { backgroundColor: Colors.light.terracotta }]} />
          ) : null}
        </View>
        <ThemedText type="body" style={{ color: theme.textSecondary }} numberOfLines={2}>
          {item.message}
        </ThemedText>
        <ThemedText type="caption" style={{ color: theme.textDisabled, marginTop: Spacing.xs }}>
          {item.time}
        </ThemedText>
      </View>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <View style={[styles.emptyIcon, { backgroundColor: theme.backgroundSecondary }]}>
        <Feather name="bell-off" size={48} color={theme.textSecondary} />
      </View>
      <ThemedText type="h3" style={styles.emptyTitle}>
        No Notifications
      </ThemedText>
      <ThemedText type="body" style={{ color: theme.textSecondary, textAlign: "center" }}>
        You'll see updates about events, new listings, and more here.
      </ThemedText>
    </View>
  );

  return (
    <ThemedView style={styles.container}>
      <FlatList
        data={mockNotifications}
        keyExtractor={(item) => item.id}
        renderItem={renderNotification}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: headerHeight + Spacing.md, paddingBottom: insets.bottom + Spacing.lg },
        ]}
        ListEmptyComponent={renderEmptyState}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
    flexGrow: 1,
  },
  notificationCard: {
    flexDirection: "row",
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    gap: Spacing.md,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  contentContainer: {
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.xs,
  },
  title: {
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: Spacing.sm,
  },
  separator: {
    height: Spacing.sm,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xl,
  },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
  },
  emptyTitle: {
    marginBottom: Spacing.sm,
    textAlign: "center",
  },
});
