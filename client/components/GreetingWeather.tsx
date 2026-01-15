import React, { useMemo, useState, useEffect } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { ThemedText } from "@/components/ThemedText";
import { useTheme } from "@/hooks/useTheme";
import { useRegion } from "@/context/RegionContext";
import { getApiUrl } from "@/lib/query-client";
import { Spacing, BorderRadius, Gradients, Shadows } from "@/constants/theme";

interface WeatherData {
  temperature: number;
  condition: string;
  icon: string;
}

interface GreetingWeatherProps {
  userName?: string;
}

export function GreetingWeather({ userName }: GreetingWeatherProps) {
  const { theme } = useTheme();
  const { selectedRegion } = useRegion();
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  }, []);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        setIsLoading(true);
        const regionName = selectedRegion?.name || "Lagos";
        const url = new URL("/api/weather", getApiUrl());
        url.searchParams.set("region", regionName);
        
        const response = await fetch(url.toString());
        if (response.ok) {
          const data = await response.json();
          setWeather({
            temperature: data.temperature,
            condition: data.condition,
            icon: data.icon,
          });
        }
      } catch (error) {
        console.error("Failed to fetch weather:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchWeather();
  }, [selectedRegion?.id]);

  const getWeatherIcon = (iconName: string): keyof typeof Feather.glyphMap => {
    const iconMap: Record<string, keyof typeof Feather.glyphMap> = {
      "sun": "sun",
      "cloud": "cloud",
      "cloud-rain": "cloud-rain",
      "cloud-drizzle": "cloud-drizzle",
      "cloud-lightning": "cloud-lightning",
    };
    return iconMap[iconName] || "sun";
  };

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

      <LinearGradient
        colors={Gradients.forest}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.weatherCard, Shadows.floating]}
      >
        <View style={styles.weatherIcon}>
          {isLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Feather 
              name={weather ? getWeatherIcon(weather.icon) : "sun"} 
              size={22} 
              color="#FFFFFF" 
            />
          )}
        </View>
        <View style={styles.weatherInfo}>
          <ThemedText type="h3" style={styles.weatherTemp}>
            {isLoading ? "--" : `${weather?.temperature || 28}°C`}
          </ThemedText>
          <ThemedText type="caption" style={styles.weatherCondition}>
            {isLoading ? "Loading..." : (weather?.condition || "Clear")}
          </ThemedText>
        </View>
      </LinearGradient>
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
