import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Pressable,
  Share,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRoute, useNavigation } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import { WebView } from "react-native-webview";
import * as WebBrowser from "expo-web-browser";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { getDreemVRUrl } from "@/lib/dreemvr";
import { Colors, Spacing } from "@/constants/theme";

export default function VirtualTourScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const { tourId, title } = route.params as { tourId: string; title?: string };
  
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  const tourUrl = getDreemVRUrl(tourId);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Experience this virtual tour on Quest: ${title || "Virtual Tour"}`,
        url: tourUrl,
      });
    } catch (error) {
      console.error("Error sharing:", error);
    }
  };

  const handleOpenExternal = async () => {
    await WebBrowser.openBrowserAsync(tourUrl);
  };

  if (Platform.OS === "web") {
    return (
      <View style={[styles.container, { backgroundColor: theme.backgroundDefault }]}>
        <View style={[styles.header, { paddingTop: insets.top + Spacing.md }]}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.headerButton}
          >
            <Feather name="arrow-left" size={24} color={theme.text} />
          </Pressable>
          <ThemedText type="h3" style={styles.headerTitle} numberOfLines={1}>
            {title || "Virtual Tour"}
          </ThemedText>
          <View style={styles.headerActions}>
            <Pressable onPress={handleShare} style={styles.headerButton}>
              <Feather name="share-2" size={20} color={theme.text} />
            </Pressable>
          </View>
        </View>
        <View style={styles.webFallback}>
          <Feather name="eye" size={64} color={Colors.light.link} />
          <ThemedText type="h2" style={styles.webFallbackTitle}>
            Virtual Tour
          </ThemedText>
          <ThemedText type="body" style={[styles.webFallbackText, { color: theme.textSecondary }]}>
            For the best immersive experience, open this virtual tour in a new window
          </ThemedText>
          <Pressable
            onPress={handleOpenExternal}
            style={[styles.openButton, { backgroundColor: Colors.light.link }]}
          >
            <Feather name="external-link" size={20} color="#fff" />
            <ThemedText type="body" style={{ color: "#fff", fontWeight: "600" }}>
              Open Virtual Tour
            </ThemedText>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: "#000" }]}>
      <View style={[styles.header, styles.headerDark, { paddingTop: insets.top + Spacing.md }]}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={styles.headerButton}
        >
          <Feather name="x" size={24} color="#fff" />
        </Pressable>
        <ThemedText type="h4" style={[styles.headerTitle, { color: "#fff" }]} numberOfLines={1}>
          {title || "Virtual Tour"}
        </ThemedText>
        <View style={styles.headerActions}>
          <Pressable onPress={handleShare} style={styles.headerButton}>
            <Feather name="share-2" size={20} color="#fff" />
          </Pressable>
          <Pressable onPress={handleOpenExternal} style={styles.headerButton}>
            <Feather name="external-link" size={20} color="#fff" />
          </Pressable>
        </View>
      </View>

      {hasError ? (
        <View style={styles.errorContainer}>
          <Feather name="alert-circle" size={48} color={Colors.light.error} />
          <ThemedText type="h3" style={{ color: "#fff", marginTop: Spacing.md }}>
            Unable to load tour
          </ThemedText>
          <ThemedText type="body" style={{ color: "rgba(255,255,255,0.7)", textAlign: "center" }}>
            Please check your connection and try again
          </ThemedText>
          <Pressable
            onPress={handleOpenExternal}
            style={[styles.retryButton, { backgroundColor: Colors.light.link }]}
          >
            <ThemedText type="body" style={{ color: "#fff" }}>
              Open in Browser
            </ThemedText>
          </Pressable>
        </View>
      ) : (
        <WebView
          source={{ uri: tourUrl }}
          style={styles.webview}
          allowsFullscreenVideo
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled
          domStorageEnabled
          startInLoadingState
          onLoadStart={() => setIsLoading(true)}
          onLoadEnd={() => setIsLoading(false)}
          onError={() => {
            setIsLoading(false);
            setHasError(true);
          }}
          renderLoading={() => (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={Colors.light.link} />
              <ThemedText type="body" style={{ color: "#fff", marginTop: Spacing.md }}>
                Loading virtual tour...
              </ThemedText>
            </View>
          )}
        />
      )}

      {isLoading && !hasError ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={Colors.light.link} />
          <ThemedText type="body" style={{ color: "#fff", marginTop: Spacing.md }}>
            Loading virtual tour...
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    zIndex: 10,
  },
  headerDark: {
    backgroundColor: "rgba(0,0,0,0.8)",
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
  },
  headerButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    marginHorizontal: Spacing.sm,
  },
  headerActions: {
    flexDirection: "row",
  },
  webview: {
    flex: 1,
    backgroundColor: "#000",
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000",
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.9)",
  },
  errorContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  retryButton: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: 8,
  },
  webFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
  },
  webFallbackTitle: {
    marginTop: Spacing.lg,
  },
  webFallbackText: {
    textAlign: "center",
    marginTop: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  openButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: 8,
  },
});
