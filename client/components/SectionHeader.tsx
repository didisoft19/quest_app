import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, Colors } from "@/constants/theme";

interface SectionHeaderProps {
  title: string;
  onSeeAllPress?: () => void;
}

export function SectionHeader({ title, onSeeAllPress }: SectionHeaderProps) {
  const { theme } = useTheme();

  return (
    <View style={styles.container}>
      <ThemedText type="h3">{title}</ThemedText>
      {onSeeAllPress ? (
        <Pressable
          onPress={onSeeAllPress}
          style={({ pressed }) => [
            styles.seeAllButton,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <ThemedText type="small" style={{ color: Colors.light.link }}>
            See All
          </ThemedText>
          <Feather name="chevron-right" size={16} color={Colors.light.link} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  seeAllButton: {
    flexDirection: "row",
    alignItems: "center",
  },
});
