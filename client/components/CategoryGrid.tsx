import React from "react";
import { View, StyleSheet, Pressable, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Shadows, Colors, Gradients } from "@/constants/theme";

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

  const handlePress = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress?.();
  };

  const getGradient = () => {
    switch (category.id) {
      case "tourism":
        return Gradients.forest;
      case "business":
        return Gradients.sunset;
      case "event":
        return Gradients.sage;
      default:
        return Gradients.forest;
    }
  };

  return (
    <AnimatedPressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.categoryItem, Shadows.card, animatedStyle]}
    >
      <LinearGradient
        colors={getGradient()}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradientContainer}
      >
        <View style={styles.iconContainer}>
          <Feather name={category.icon} size={18} color="#FFFFFF" />
        </View>
        <ThemedText type="small" style={styles.categoryName}>
          {category.name}
        </ThemedText>
      </LinearGradient>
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
    gap: Spacing.sm,
  },
  categoryItem: {
    flex: 1,
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
  },
  gradientContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    gap: Spacing.xs,
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  categoryName: {
    fontWeight: "600",
    fontSize: 12,
    color: "#FFFFFF",
  },
});
