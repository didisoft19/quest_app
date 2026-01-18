import React, { useEffect, useState } from "react";
import { View, StyleSheet, Pressable, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { ThemedText } from "@/components/ThemedText";
import { useThemeContext } from "@/context/ThemeContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { setupInstallPrompt, promptInstall, isPWAInstalled } from "@/lib/pwa";

export function PWAInstallPrompt() {
  const { colorScheme } = useThemeContext();
  const theme = Colors[colorScheme];
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "web") return;

    setIsInstalled(isPWAInstalled());
    
    const cleanup = setupInstallPrompt((installable) => {
      setCanInstall(installable);
    });

    return cleanup;
  }, []);

  const handleInstall = async () => {
    const accepted = await promptInstall();
    if (accepted) {
      setCanInstall(false);
      setIsInstalled(true);
    }
  };

  if (Platform.OS !== "web" || isInstalled || dismissed || !canInstall) {
    return null;
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={[theme.forest, "#4A7C6F"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <View style={styles.iconContainer}>
            <Feather name="download" size={24} color="#FFFFFF" />
          </View>
          <View style={styles.textContainer}>
            <ThemedText type="h4" style={styles.title}>
              Install Quest App
            </ThemedText>
            <ThemedText type="small" style={styles.subtitle}>
              Add to home screen for the best experience
            </ThemedText>
          </View>
        </View>
        <View style={styles.actions}>
          <Pressable
            onPress={() => setDismissed(true)}
            style={styles.dismissButton}
          >
            <ThemedText style={styles.dismissText}>Later</ThemedText>
          </Pressable>
          <Pressable onPress={handleInstall} style={styles.installButton}>
            <ThemedText type="body" style={styles.installText}>
              Install
            </ThemedText>
          </Pressable>
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    borderRadius: BorderRadius.lg,
    overflow: "hidden",
  },
  gradient: {
    padding: Spacing.md,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.md,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    color: "#FFFFFF",
    marginBottom: 2,
  },
  subtitle: {
    color: "rgba(255, 255, 255, 0.8)",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: Spacing.md,
  },
  dismissButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  dismissText: {
    color: "rgba(255, 255, 255, 0.8)",
  },
  installButton: {
    backgroundColor: "#FFFFFF",
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  installText: {
    color: "#1B7F79",
  },
});
