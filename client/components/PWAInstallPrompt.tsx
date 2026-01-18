import React, { useEffect, useState } from "react";
import { View, StyleSheet, Pressable, Platform } from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { ThemedText } from "@/components/ThemedText";
import { useThemeContext } from "@/context/ThemeContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { setupInstallPrompt, promptInstall, isPWAInstalled } from "@/lib/pwa";

type BrowserType = "chrome" | "safari" | "firefox" | "edge" | "other";

function detectBrowser(): BrowserType {
  if (Platform.OS !== "web") return "other";
  
  const ua = navigator.userAgent.toLowerCase();
  
  if (ua.includes("edg/")) return "edge";
  if (ua.includes("chrome") && !ua.includes("edg/")) return "chrome";
  if (ua.includes("safari") && !ua.includes("chrome")) return "safari";
  if (ua.includes("firefox")) return "firefox";
  
  return "other";
}

function getInstallInstructions(browser: BrowserType): string {
  switch (browser) {
    case "safari":
      return "Tap the Share button, then 'Add to Home Screen'";
    case "firefox":
      return "Tap the menu (3 dots), then 'Install' or 'Add to Home Screen'";
    case "edge":
      return "Tap the menu (3 dots), then 'Add to Phone' or 'Install'";
    default:
      return "Use your browser menu to add this app to your home screen";
  }
}

export function PWAInstallPrompt() {
  const { colorScheme } = useThemeContext();
  const theme = Colors[colorScheme];
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [showManualInstructions, setShowManualInstructions] = useState(false);
  const [browser, setBrowser] = useState<BrowserType>("other");

  useEffect(() => {
    if (Platform.OS !== "web") return;

    setIsInstalled(isPWAInstalled());
    setBrowser(detectBrowser());
    
    const cleanup = setupInstallPrompt((installable) => {
      setCanInstall(installable);
    });

    const timer = setTimeout(() => {
      if (!canInstall && !isPWAInstalled()) {
        setShowManualInstructions(true);
      }
    }, 2000);

    return () => {
      cleanup();
      clearTimeout(timer);
    };
  }, [canInstall]);

  const handleInstall = async () => {
    const accepted = await promptInstall();
    if (accepted) {
      setCanInstall(false);
      setIsInstalled(true);
    }
  };

  if (Platform.OS !== "web" || isInstalled || dismissed) {
    return null;
  }

  if (canInstall) {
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

  if (showManualInstructions && (browser === "safari" || browser === "firefox")) {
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
              <Feather 
                name={browser === "safari" ? "share" : "more-vertical"} 
                size={24} 
                color="#FFFFFF" 
              />
            </View>
            <View style={styles.textContainer}>
              <ThemedText type="h4" style={styles.title}>
                Add Quest to Home Screen
              </ThemedText>
              <ThemedText type="small" style={styles.subtitle}>
                {getInstallInstructions(browser)}
              </ThemedText>
            </View>
          </View>
          <View style={styles.actions}>
            <Pressable
              onPress={() => setDismissed(true)}
              style={styles.dismissButton}
            >
              <ThemedText style={styles.dismissText}>Got it</ThemedText>
            </Pressable>
          </View>
        </LinearGradient>
      </View>
    );
  }

  return null;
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
