import React, { useRef, useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  Pressable,
  Dimensions,
  FlatList,
  ViewToken,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { Spacing, BorderRadius, Colors, Shadows, Gradients } from "@/constants/theme";

interface FeaturedItem {
  id: number;
  title: string;
  subtitle?: string;
  imageUrl?: string;
  category: "tourism" | "business" | "event";
}

interface FeaturedSliderProps {
  items: FeaturedItem[];
  onItemPress?: (item: FeaturedItem) => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const SLIDER_WIDTH = SCREEN_WIDTH - Spacing.lg * 2;
const SLIDER_HEIGHT = 280;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function SliderItem({
  item,
  onPress,
}: {
  item: FeaturedItem;
  onPress?: () => void;
}) {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.98, { damping: 15, stiffness: 150 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 150 });
  };

  const getCategoryColor = () => {
    switch (item.category) {
      case "tourism":
        return Colors.light.forest;
      case "business":
        return Colors.light.terracotta;
      case "event":
        return Colors.light.sage;
      default:
        return Colors.light.forest;
    }
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[styles.slideContainer, animatedStyle]}
    >
      {item.imageUrl ? (
        <Image
          source={{ uri: item.imageUrl }}
          style={styles.slideImage}
          contentFit="cover"
          transition={300}
        />
      ) : (
        <View
          style={[
            styles.slidePlaceholder,
            { backgroundColor: theme.backgroundSecondary },
          ]}
        />
      )}
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.7)"]}
        style={styles.gradient}
      />
      <View style={styles.slideContent}>
        <View
          style={[styles.categoryBadge, { backgroundColor: getCategoryColor() }]}
        >
          <ThemedText type="caption" style={styles.categoryText}>
            {item.category.toUpperCase()}
          </ThemedText>
        </View>
        <ThemedText type="h2" style={styles.slideTitle} numberOfLines={2}>
          {item.title}
        </ThemedText>
        {item.subtitle ? (
          <ThemedText type="small" style={styles.slideSubtitle} numberOfLines={1}>
            {item.subtitle}
          </ThemedText>
        ) : null}
      </View>
    </AnimatedPressable>
  );
}

export function FeaturedSlider({ items, onItemPress }: FeaturedSliderProps) {
  const { theme } = useTheme();
  const flatListRef = useRef<FlatList>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0) {
        setActiveIndex(viewableItems[0].index || 0);
      }
    }
  ).current;

  const viewabilityConfig = useRef({
    viewAreaCoveragePercentThreshold: 50,
  }).current;

  useEffect(() => {
    if (items.length <= 1) return;

    const interval = setInterval(() => {
      const nextIndex = (activeIndex + 1) % items.length;
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
    }, 5000);

    return () => clearInterval(interval);
  }, [activeIndex, items.length]);

  if (items.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={items}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        snapToInterval={SLIDER_WIDTH + Spacing.md}
        decelerationRate="fast"
        contentContainerStyle={styles.listContent}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <SliderItem
            item={item}
            onPress={() => onItemPress?.(item)}
          />
        )}
      />
      {items.length > 1 ? (
        <View style={styles.pagination}>
          {items.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                {
                  backgroundColor:
                    index === activeIndex
                      ? Colors.light.forest
                      : theme.textDisabled,
                },
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.xl,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
  },
  slideContainer: {
    width: SLIDER_WIDTH,
    height: SLIDER_HEIGHT,
    borderRadius: BorderRadius.xl,
    overflow: "hidden",
    marginRight: Spacing.md,
    ...Shadows.floating,
  },
  slideImage: {
    width: "100%",
    height: "100%",
  },
  slidePlaceholder: {
    width: "100%",
    height: "100%",
  },
  gradient: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "60%",
  },
  slideContent: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    padding: Spacing.xl,
  },
  categoryBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.xs,
    marginBottom: Spacing.sm,
  },
  categoryText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 10,
    letterSpacing: 1,
  },
  slideTitle: {
    color: "#fff",
    marginBottom: Spacing.xs,
  },
  slideSubtitle: {
    color: "rgba(255,255,255,0.8)",
  },
  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: Spacing.md,
    gap: Spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
