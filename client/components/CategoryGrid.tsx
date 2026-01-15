import React from "react";
import { View, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Shadows, Colors } from "@/constants/theme";

interface Category {
  id: string;
  name: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
}

interface CategoryGridProps {
  onCategoryPress?: (category: string) => void;
}

const categories: Category[] = [
  { id: "tourism", name: "Tourism", icon: "map", color: Colors.light.forest },
  { id: "business", name: "Businesses", icon: "briefcase", color: Colors.light.terracotta },
  { id: "event", name: "Events", icon: "gift", color: Colors.light.sage },
];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function CategoryItem({
  category,
  onPress,
}: {
  category: Category;
  onPress?: () => void;
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.95, { damping: 15, stiffness: 150 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 150 });
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        styles.categoryItem,
        { backgroundColor: theme.backgroundDefault },
        Shadows.card,
        animatedStyle,
      ]}
    >
      <View style={[styles.iconContainer, { backgroundColor: category.color + "15" }]}>
        <Feather name={category.icon} size={24} color={category.color} />
      </View>
      <ThemedText type="small" style={styles.categoryName}>
        {category.name}
      </ThemedText>
    </AnimatedPressable>
  );
}

export function CategoryGrid({ onCategoryPress }: CategoryGridProps) {
  return (
    <View style={styles.container}>
      {categories.map((category) => (
        <CategoryItem
          key={category.id}
          category={category}
          onPress={() => onCategoryPress?.(category.id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.xl,
    gap: Spacing.md,
  },
  categoryItem: {
    flex: 1,
    alignItems: "center",
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  categoryName: {
    fontWeight: "600",
    textAlign: "center",
  },
});
