import React from "react";
import {
  View,
  StyleSheet,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useRoute, RouteProp } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Card } from "@/components/Card";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, Colors } from "@/constants/theme";

type ItineraryDetailRouteParams = {
  ItineraryDetail: {
    id: number;
    title: string;
    content: string;
    duration?: number;
    regionName?: string;
    createdAt: string;
  };
};

export default function ItineraryDetailScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const route = useRoute<RouteProp<ItineraryDetailRouteParams, "ItineraryDetail">>();
  
  const { title, content, duration, regionName, createdAt } = route.params;

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg, paddingBottom: insets.bottom + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Feather name="map" size={24} color={Colors.light.link} />
            <ThemedText type="h1" style={styles.title}>
              {title}
            </ThemedText>
          </View>
          
          <View style={styles.metaRow}>
            {duration ? (
              <View style={styles.metaItem}>
                <Feather name="clock" size={14} color={theme.textSecondary} />
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  {duration} day{duration > 1 ? "s" : ""}
                </ThemedText>
              </View>
            ) : null}
            
            {regionName ? (
              <View style={styles.metaItem}>
                <Feather name="map-pin" size={14} color={theme.textSecondary} />
                <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                  {regionName}
                </ThemedText>
              </View>
            ) : null}
            
            <View style={styles.metaItem}>
              <Feather name="calendar" size={14} color={theme.textSecondary} />
              <ThemedText type="caption" style={{ color: theme.textSecondary }}>
                {new Date(createdAt).toLocaleDateString()}
              </ThemedText>
            </View>
          </View>
        </View>

        <Card elevation={1} style={styles.contentCard}>
          <ThemedText style={styles.contentText}>
            {content}
          </ThemedText>
        </Card>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  title: {
    flex: 1,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.md,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  contentCard: {
    padding: Spacing.lg,
  },
  contentText: {
    lineHeight: 24,
  },
});
