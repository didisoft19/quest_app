import React, { useState, useCallback, useMemo } from "react";
import { View, StyleSheet, FlatList, RefreshControl } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";

import { ThemedText } from "@/components/ThemedText";
import { FeaturedSlider } from "@/components/FeaturedSlider";
import { CategoryGrid } from "@/components/CategoryGrid";
import { GreetingWeather } from "@/components/GreetingWeather";
import { SectionHeader } from "@/components/SectionHeader";
import { ListingCard } from "@/components/ListingCard";
import { EventCard } from "@/components/EventCard";
import { EmptyState } from "@/components/EmptyState";
import { GlobalHeader } from "@/components/GlobalHeader";
import { RegionSelector } from "@/components/RegionSelector";
import { FloatingActionButton } from "@/components/FloatingActionButton";
import {
  FeaturedSliderSkeleton,
  ListingCardSkeleton,
  EventCardSkeleton,
} from "@/components/SkeletonLoader";
import { useTheme } from "@/hooks/useTheme";
import { useRegion } from "@/context/RegionContext";
import { useAuth } from "@/context/AuthContext";
import { Spacing } from "@/constants/theme";
import { getApiUrl } from "@/lib/query-client";

interface DiscoverData {
  featured: any[];
  trending: any[];
  upcomingEvents: any[];
  recentBusinesses: any[];
}

export default function DiscoverScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  const { theme } = useTheme();
  const { selectedRegion, setRegions } = useRegion();
  const { user } = useAuth();
  const navigation = useNavigation();

  const [regionSelectorVisible, setRegionSelectorVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const discoverUrl = useMemo(() => {
    if (selectedRegion?.id) {
      return `/api/discover?regionId=${selectedRegion.id}`;
    }
    return "/api/discover";
  }, [selectedRegion?.id]);

  const {
    data: discoverData,
    isLoading,
    refetch,
  } = useQuery<DiscoverData>({
    queryKey: [discoverUrl],
  });

  const { data: regionsData } = useQuery({
    queryKey: ["/api/regions"],
  });

  React.useEffect(() => {
    if (regionsData && Array.isArray(regionsData)) {
      setRegions(regionsData);
    }
  }, [regionsData, setRegions]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleCategoryPress = (category: string) => {
    (navigation as any).navigate("CategoryListings", { category });
  };

  const handleListingPress = (listing: any) => {
    (navigation as any).navigate("ListingDetail", { id: listing.id, category: listing.category });
  };

  const handleEventPress = (event: any) => {
    (navigation as any).navigate("EventDetail", { id: event.id });
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <View>
          <GreetingWeather userName={user?.displayName} />
          <FeaturedSliderSkeleton />
          <CategoryGrid />
          <SectionHeader title="Trending" />
          <FlatList
            horizontal
            data={[1, 2, 3]}
            keyExtractor={(item) => item.toString()}
            contentContainerStyle={styles.horizontalList}
            showsHorizontalScrollIndicator={false}
            renderItem={() => <ListingCardSkeleton />}
          />
          <SectionHeader title="Upcoming Events" />
          {[1, 2].map((i) => (
            <EventCardSkeleton key={i} />
          ))}
        </View>
      );
    }

    const featured = discoverData?.featured || [];
    const trending = discoverData?.trending || [];
    const upcomingEvents = discoverData?.upcomingEvents || [];
    const recentBusinesses = discoverData?.recentBusinesses || [];

    const isEmpty =
      featured.length === 0 &&
      trending.length === 0 &&
      upcomingEvents.length === 0 &&
      recentBusinesses.length === 0;

    if (isEmpty) {
      return (
        <View style={styles.emptyContainer}>
          <GreetingWeather userName={user?.displayName} />
          <CategoryGrid onCategoryPress={handleCategoryPress} />
          <EmptyState
            image={require("../../assets/images/empty-tourism.png")}
            title="Nothing to discover yet"
            description="Check back soon for featured destinations, businesses, and events in your region."
          />
        </View>
      );
    }

    return (
      <View>
        <GreetingWeather userName={user?.displayName} />

        {featured.length > 0 ? (
          <FeaturedSlider
            items={featured.map((item: any) => ({
              id: item.id,
              title: item.title,
              subtitle: item.address,
              imageUrl: item.imageUrl,
              category: item.category,
            }))}
            onItemPress={(item) =>
              handleListingPress({ id: item.id, category: item.category })
            }
          />
        ) : null}

        <CategoryGrid onCategoryPress={handleCategoryPress} />

        {trending.length > 0 ? (
          <>
            <SectionHeader
              title="Trending"
              onSeeAllPress={() => handleCategoryPress("all")}
            />
            <FlatList
              horizontal
              data={trending}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.horizontalList}
              showsHorizontalScrollIndicator={false}
              ItemSeparatorComponent={() => <View style={{ width: Spacing.md }} />}
              renderItem={({ item }) => (
                <ListingCard
                  id={item.id}
                  title={item.title}
                  category={item.category}
                  imageUrl={item.imageUrl}
                  location={item.address}
                  isVerified={item.isVerified}
                  hasVirtualTour={!!item.virtualTourUrl}
                  onPress={() => handleListingPress(item)}
                  size="medium"
                />
              )}
            />
          </>
        ) : null}

        {upcomingEvents.length > 0 ? (
          <>
            <SectionHeader
              title="Upcoming Events"
              onSeeAllPress={() => navigation.navigate("EventsTab" as never)}
            />
            {upcomingEvents.slice(0, 3).map((event: any) => (
              <View key={event.id} style={styles.eventCardWrapper}>
                <EventCard
                  id={event.id}
                  title={event.title}
                  imageUrl={event.imageUrl}
                  location={event.address}
                  startDate={new Date(event.startDate)}
                  rsvpCount={event.rsvpCount || 0}
                  hasVirtualTour={!!event.virtualTourUrl}
                  onPress={() => handleEventPress(event)}
                />
              </View>
            ))}
          </>
        ) : null}

        {recentBusinesses.length > 0 ? (
          <>
            <SectionHeader
              title="Recently Added"
              onSeeAllPress={() => handleCategoryPress("business")}
            />
            <FlatList
              horizontal
              data={recentBusinesses}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.horizontalList}
              showsHorizontalScrollIndicator={false}
              ItemSeparatorComponent={() => <View style={{ width: Spacing.md }} />}
              renderItem={({ item }) => (
                <ListingCard
                  id={item.id}
                  title={item.title}
                  category="business"
                  imageUrl={item.imageUrl}
                  location={item.address}
                  isVerified={item.isVerified}
                  hasVirtualTour={!!item.virtualTourUrl}
                  onPress={() => handleListingPress(item)}
                  size="medium"
                />
              )}
            />
          </>
        ) : null}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.backgroundRoot }]}>
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
        <GlobalHeader
          onSearchPress={() => (navigation as any).navigate("Search")}
          onRegionPress={() => setRegionSelectorVisible(true)}
          onNotificationPress={() => (navigation as any).navigate("Notifications")}
        />
      </View>

      <FlatList
        data={[1]}
        keyExtractor={() => "discover-content"}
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
        renderItem={() => renderContent()}
      />

      <RegionSelector
        visible={regionSelectorVisible}
        onClose={() => setRegionSelectorVisible(false)}
      />

      <FloatingActionButton
        icon="plus"
        onPress={() => (navigation as any).navigate("CreateListing")}
        bottom={tabBarHeight + 20}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingBottom: Spacing.sm,
  },
  horizontalList: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  eventCardWrapper: {
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  emptyContainer: {
    flex: 1,
  },
});
