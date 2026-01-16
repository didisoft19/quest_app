import React, { useState } from "react";
import { View, StyleSheet, Pressable, ScrollView } from "react-native";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";

interface FilterChip {
  id: string;
  label: string;
}

interface FilterChipsProps {
  chips: FilterChip[];
  selectedId: string;
  onSelect: (id: string) => void;
}

function Chip({
  chip,
  isSelected,
  onPress,
}: {
  chip: FilterChip;
  isSelected: boolean;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  const [isPressed, setIsPressed] = useState(false);

  const handlePressIn = () => {
    setIsPressed(true);
  };

  const handlePressOut = () => {
    setIsPressed(false);
  };

  return (
    <Pressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.chip,
        {
          backgroundColor: isSelected
            ? Colors.light.forest
            : theme.backgroundSecondary,
          transform: [{ scale: isPressed ? 0.95 : 1 }],
        },
      ]}
    >
      <ThemedText
        type="small"
        style={[
          styles.chipText,
          { color: isSelected ? "#fff" : theme.text },
        ]}
      >
        {chip.label}
      </ThemedText>
    </Pressable>
  );
}

export function FilterChips({ chips, selectedId, onSelect }: FilterChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {chips.map((chip) => (
        <Chip
          key={chip.id}
          chip={chip}
          isSelected={selectedId === chip.id}
          onPress={() => onSelect(chip.id)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  chipText: {
    fontWeight: "600",
  },
});
