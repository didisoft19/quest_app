import React, { useState, useCallback, useMemo } from "react";
import { View, StyleSheet, FlatList, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";

import { ThemedView } from "@/components/ThemedView";
import { EventCard } from "@/components/EventCard";
import { FilterChips } from "@/components/FilterChips";
import { GlobalHeader } from "@/components/GlobalHeader";
import { RegionSelector } from "@/components/RegionSelector";
import { EmptyState } from "@/components/EmptyState";
import { EventCardSkeleton } from "@/components/SkeletonLoader";
import { useTheme } from "@/hooks/useTheme";
import { useRegion } from "@/context/RegionContext";
import { Spacing } from "@/constants/theme";
import { getApiUrl } from "@/lib/query-client";

const dateFilters = [
  { id: "all", label: "All" },
  { id: "today", label: "Today" },
  { id: "week", label: "This Week" },
  { id: "month", label: "This Month" },
];

export default function EventsScreen() {
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { selectedRegion } = useRegion();
  const navigation = useNavigation();

  const [regionSelectorVisible, setRegionSelectorVisible] = useState(false);
  const [dateFilter, setDateFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);

  const eventsUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (selectedRegion?.id) {
      params.set("regionId", String(selectedRegion.id));
    }
    if (dateFilter && dateFilter !== "all") {
      params.set("dateFilter", dateFilter);
    }
    const queryString = params.toString();
    return `/api/events${queryString ? `?${queryString}` : ""}`;
  }, [selectedRegion?.id, dateFilter]);

  const {
    data: eventsData,
    isLoading,
    refetch,
  } = useQuery<any[]>({
    queryKey: [eventsUrl],
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleEventPress = (event: any) => {
    (navigation as any).navigate("EventDetail", { id: event.id });
  };

  const events: any[] = eventsData || [];

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
        <GlobalHeader
          onSearchPress={() => (navigation as any).navigate("Search")}
          onRegionPress={() => setRegionSelectorVisible(true)}
          onNotificationPress={() => (navigation as any).navigate("Notifications")}
        />
      </View>
      <View style={styles.filterContainer}>
        <FilterChips
          chips={dateFilters}
          selectedId={dateFilter}
          onSelect={setDateFilter}
        />
      </View>
    </View>
  );

  const renderEmpty = () => (
    <EmptyState
      image={require("../../assets/images/empty-events.png")}
      title="No events found"
      description={
        selectedRegion
          ? `No events in ${selectedRegion.name} right now. Check back soon!`
          : "Select a region to discover local events"
      }
    />
  );

  const renderLoading = () => (
    <View style={styles.loadingContainer}>
      {[1, 2, 3, 4].map((i) => (
        <EventCardSkeleton key={i} />
      ))}
    </View>
  );

  return (
    <ThemedView style={styles.container}>
      {renderHeader()}

      {isLoading ? (
        renderLoading()
      ) : events.length === 0 ? (
        renderEmpty()
      ) : (
        <FlatList
          data={events}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={{
            paddingTop: Spacing.md,
            paddingBottom: tabBarHeight + Spacing.xl,
          }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.link}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.eventCardWrapper}>
              <EventCard
                id={item.id}
                title={item.title}
                imageUrl={item.imageUrl}
                location={item.address}
                startDate={new Date(item.startDate)}
                rsvpCount={item.rsvpCount || 0}
                hasVirtualTour={!!item.virtualTourUrl}
                isRsvped={item.isRsvped}
                onPress={() => handleEventPress(item)}
              />
            </View>
          )}
        />
      )}

      <RegionSelector
        visible={regionSelectorVisible}
        onClose={() => setRegionSelectorVisible(false)}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {},
  header: {
    paddingBottom: Spacing.md,
  },
  filterContainer: {
    paddingBottom: Spacing.md,
  },
  loadingContainer: {
    flex: 1,
    paddingTop: Spacing.md,
  },
  eventCardWrapper: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
});
