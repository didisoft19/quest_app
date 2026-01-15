import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useRegion } from "@/context/RegionContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";

interface GreetingWeatherProps {
  userName?: string;
}

export function GreetingWeather({ userName }: GreetingWeatherProps) {
  const { theme } = useTheme();
  const { selectedRegion } = useRegion();

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  const weatherData = useMemo(() => {
    const weathers = [
      { temp: 28, condition: "Sunny", icon: "sun" as const },
      { temp: 31, condition: "Partly Cloudy", icon: "cloud" as const },
      { temp: 26, condition: "Cloudy", icon: "cloud" as const },
      { temp: 24, condition: "Light Rain", icon: "cloud-rain" as const },
    ];
    const index = Math.floor(Math.random() * weathers.length);
    return weathers[0];
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.greetingSection}>
        <ThemedText type="h2" style={styles.greeting}>
          {greeting}{userName ? `, ${userName}` : ""}
        </ThemedText>
        <ThemedText type="body" style={{ color: theme.textSecondary }}>
          {selectedRegion ? `Explore ${selectedRegion.name}` : "Select a state to explore"}
        </ThemedText>
      </View>

      <View style={[styles.weatherCard, { backgroundColor: Colors.light.forest }]}>
        <View style={styles.weatherIcon}>
          <Feather name={weatherData.icon} size={24} color="#FFFFFF" />
        </View>
        <View style={styles.weatherInfo}>
          <ThemedText type="h3" style={styles.weatherTemp}>
            {weatherData.temp}°C
          </ThemedText>
          <ThemedText type="caption" style={styles.weatherCondition}>
            {weatherData.condition}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  greetingSection: {
    flex: 1,
  },
  greeting: {
    marginBottom: Spacing.xs,
  },
  weatherCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    gap: Spacing.sm,
  },
  weatherIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  weatherInfo: {
    alignItems: "flex-end",
  },
  weatherTemp: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  weatherCondition: {
    color: "rgba(255,255,255,0.8)",
  },
});
