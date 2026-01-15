import React, { useState, useRef } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Dimensions,
  Pressable,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";

import { useTheme } from "@/hooks/useTheme";
import { ThemedText } from "@/components/ThemedText";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface ImageGalleryProps {
  images: string[];
  height?: number;
  showCounter?: boolean;
  onImagePress?: (index: number) => void;
}

export function ImageGallery({
  images,
  height = 320,
  showCounter = true,
  onImagePress,
}: ImageGalleryProps) {
  const { theme } = useTheme();
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(contentOffsetX / SCREEN_WIDTH);
    if (index !== activeIndex && index >= 0 && index < images.length) {
      setActiveIndex(index);
    }
  };

  const renderImage = ({ item, index }: { item: string; index: number }) => (
    <Pressable
      onPress={() => onImagePress?.(index)}
      style={({ pressed }) => [{ opacity: pressed ? 0.95 : 1 }]}
    >
      <Image
        source={{ uri: item }}
        style={[styles.image, { height }]}
        contentFit="cover"
        transition={300}
      />
    </Pressable>
  );

  const renderPlaceholder = () => (
    <View
      style={[
        styles.placeholder,
        { height, backgroundColor: theme.backgroundSecondary },
      ]}
    >
      <Feather name="image" size={48} color={theme.textDisabled} />
      <ThemedText type="caption" style={{ color: theme.textDisabled, marginTop: Spacing.sm }}>
        No images available
      </ThemedText>
    </View>
  );

  if (images.length === 0) {
    return renderPlaceholder();
  }

  if (images.length === 1) {
    return (
      <Pressable onPress={() => onImagePress?.(0)}>
        <Image
          source={{ uri: images[0] }}
          style={[styles.image, { height }]}
          contentFit="cover"
          transition={300}
        />
      </Pressable>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={images}
        keyExtractor={(_, index) => index.toString()}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        renderItem={renderImage}
        getItemLayout={(_, index) => ({
          length: SCREEN_WIDTH,
          offset: SCREEN_WIDTH * index,
          index,
        })}
      />

      {showCounter && images.length > 1 ? (
        <View style={styles.counterContainer}>
          <View style={styles.counter}>
            <ThemedText type="caption" style={styles.counterText}>
              {activeIndex + 1} / {images.length}
            </ThemedText>
          </View>
        </View>
      ) : null}

      {images.length > 1 ? (
        <View style={styles.dotsContainer}>
          {images.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                index === activeIndex
                  ? styles.dotActive
                  : { backgroundColor: "rgba(255,255,255,0.5)" },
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
    position: "relative",
  },
  image: {
    width: SCREEN_WIDTH,
  },
  placeholder: {
    width: SCREEN_WIDTH,
    alignItems: "center",
    justifyContent: "center",
  },
  counterContainer: {
    position: "absolute",
    top: Spacing.md,
    right: Spacing.md,
  },
  counter: {
    backgroundColor: "rgba(0,0,0,0.6)",
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  counterText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  dotsContainer: {
    position: "absolute",
    bottom: Spacing.md,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: Spacing.xs,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    backgroundColor: "#FFFFFF",
    width: 24,
  },
});
