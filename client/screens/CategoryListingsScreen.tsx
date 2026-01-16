import React, { useState, useMemo } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Dimensions,
  TextInput,
  ScrollView,
} from "react-native";
import { useRoute, useNavigation, RouteProp } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { ListingCard } from "@/components/ListingCard";
import { EmptyState } from "@/components/EmptyState";
import { useTheme } from "@/hooks/useTheme";
import { useRegion } from "@/context/RegionContext";
import { Spacing, BorderRadius, Colors, Gradients, Shadows } from "@/constants/theme";

type CategoryListingsRouteProp = RouteProp<
  { CategoryListings: { category: string } },
  "CategoryListings"
>;

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_WIDTH = (SCREEN_WIDTH - Spacing.lg * 2 - Spacing.md) / 2;

type SortOption = "recent" | "popular" | "alphabetical";

const filterOptions: { id: SortOption; label: string; icon: keyof typeof Feather.glyphMap }[] = [
  { id: "recent", label: "Recent", icon: "clock" },
  { id: "popular", label: "Popular", icon: "trending-up" },
  { id: "alphabetical", label: "A-Z", icon: "type" },
];

export default function CategoryListingsScreen() {
  const route = useRoute<CategoryListingsRouteProp>();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const { selectedRegion } = useRegion();

  const category = route.params?.category || "tourism";
  const [activeFilter, setActiveFilter] = useState<SortOption>("recent");
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const { data: businessTagsData } = useQuery<Record<string, { id: number; name: string; group: string }[]>>({
    queryKey: ["/api/business-tags"],
    enabled: category === "business",
  });

  const { data: eventTagsData } = useQuery<Record<string, { id: number; name: string; group: string }[]>>({
    queryKey: ["/api/event-tags"],
    enabled: category === "event",
  });

  const tagsData = category === "business" ? businessTagsData : category === "event" ? eventTagsData : undefined;

  const handleSearch = () => {
    setActiveSearch(searchQuery.trim());
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setActiveSearch("");
  };

  const getCategoryTitle = () => {
    switch (category) {
      case "tourism":
        return "Tourism Spots";
      case "business":
        return "Businesses";
      case "event":
        return "Events";
      default:
        return "Listings";
    }
  };

  const getCategoryGradient = () => {
    switch (category) {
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

  const apiUrl = useMemo(() => {
    if (category === "event") {
      let url = `/api/events`;
      const params: string[] = [];
      if (selectedRegion?.id) {
        params.push(`regionId=${selectedRegion.id}`);
      }
      if (selectedTag) {
        params.push(`tag=${encodeURIComponent(selectedTag)}`);
      }
      if (params.length > 0) {
        url += `?${params.join('&')}`;
      }
      return url;
    }
    let url = `/api/listings?category=${category}`;
    if (selectedRegion?.id) {
      url += `&regionId=${selectedRegion.id}`;
    }
    if (selectedTag) {
      url += `&tag=${encodeURIComponent(selectedTag)}`;
    }
    return url;
  }, [category, selectedRegion?.id, selectedTag]);

  const { data, isLoading, refetch } = useQuery<any>({
    queryKey: [apiUrl],
  });

  const filteredAndSortedListings = useMemo(() => {
    const listings = category === "event" ? (data || []) : (data?.listings || []);
    
    // Filter by active search query (only when user submits search)
    const filtered = activeSearch
      ? listings.filter((item: any) => {
          const query = activeSearch.toLowerCase();
          const title = (item.title || "").toLowerCase();
          const description = (item.description || "").toLowerCase();
          const address = (item.address || "").toLowerCase();
          return title.includes(query) || description.includes(query) || address.includes(query);
        })
      : listings;
    
    // Sort filtered results
    const sorted = [...filtered];
    switch (activeFilter) {
      case "popular":
        return sorted.sort((a, b) => (b.viewCount || 0) - (a.viewCount || 0));
      case "alphabetical":
        return sorted.sort((a, b) => a.title.localeCompare(b.title));
      case "recent":
      default:
        return sorted.sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() -
            new Date(a.createdAt || 0).getTime()
        );
    }
  }, [data, activeFilter, activeSearch]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleListingPress = (item: any) => {
    if (category === "event") {
      (navigation as any).navigate("EventDetail", { id: item.id });
    } else {
      (navigation as any).navigate("ListingDetail", { id: item.id, category });
    }
  };

  const renderFilterChip = ({ id, label, icon }: typeof filterOptions[0]) => {
    const isActive = activeFilter === id;
    return (
      <Pressable
        key={id}
        onPress={() => setActiveFilter(id)}
        style={[
          styles.filterChip,
          isActive
            ? { backgroundColor: Colors.light.forest }
            : { backgroundColor: theme.backgroundDefault, borderWidth: 1, borderColor: theme.border },
        ]}
      >
        <Feather
          name={icon}
          size={14}
          color={isActive ? "#FFFFFF" : theme.textSecondary}
        />
        <ThemedText
          type="caption"
          style={[
            styles.filterLabel,
            { color: isActive ? "#FFFFFF" : theme.text },
          ]}
        >
          {label}
        </ThemedText>
      </Pressable>
    );
  };

  const renderItem = ({ item, index }: { item: any; index: number }) => (
    <View style={[styles.gridItem, index % 2 === 0 ? styles.gridItemLeft : styles.gridItemRight]}>
      <ListingCard
        id={item.id}
        title={item.title}
        category={category as "tourism" | "business" | "event"}
        imageUrl={item.imageUrl}
        location={item.address}
        isVerified={item.isVerified}
        hasVirtualTour={!!item.virtualTourUrl}
        onPress={() => handleListingPress(item)}
        size="large"
      />
    </View>
  );

  const getSearchPlaceholder = () => {
    switch (category) {
      case "tourism":
        return "Search attractions...";
      case "business":
        return "Search businesses...";
      case "event":
        return "Search events...";
      default:
        return "Search...";
    }
  };

  const allTags = useMemo(() => {
    if (!tagsData) return [];
    return Object.values(tagsData).flat();
  }, [tagsData]);

  const handleTagPress = (tagName: string) => {
    if (selectedTag === tagName) {
      setSelectedTag(null);
    } else {
      setSelectedTag(tagName);
    }
  };

  const renderHeader = () => (
    <View style={styles.headerContent}>
      <LinearGradient
        colors={getCategoryGradient()}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroGradient}
      >
        <ThemedText type="h1" style={styles.heroTitle}>
          {getCategoryTitle()}
        </ThemedText>
        <ThemedText type="body" style={styles.heroSubtitle}>
          {selectedRegion
            ? `Explore ${selectedRegion.name}`
            : "Discover across Nigeria"}
        </ThemedText>
        <ThemedText type="caption" style={styles.resultCount}>
          {filteredAndSortedListings.length} {filteredAndSortedListings.length === 1 ? "result" : "results"}
          {activeSearch ? ` for "${activeSearch}"` : ""}
          {selectedTag ? ` in "${selectedTag}"` : ""}
        </ThemedText>
      </LinearGradient>

      {(category === "business" || category === "event") && allTags.length > 0 ? (
        <View style={styles.tagSection}>
          <ThemedText type="caption" style={[styles.tagLabel, { color: theme.textSecondary }]}>
            Filter by type:
          </ThemedText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tagScrollContent}
          >
            {selectedTag ? (
              <Pressable
                onPress={() => setSelectedTag(null)}
                style={[styles.tagChip, styles.tagChipClear]}
              >
                <Feather name="x" size={12} color={Colors.light.error} />
                <ThemedText type="caption" style={{ color: Colors.light.error }}>
                  Clear
                </ThemedText>
              </Pressable>
            ) : null}
            {allTags.map((tag) => {
              const isActive = selectedTag === tag.name;
              return (
                <Pressable
                  key={tag.id}
                  onPress={() => handleTagPress(tag.name)}
                  style={[
                    styles.tagChip,
                    isActive
                      ? { backgroundColor: Colors.light.terracotta }
                      : { backgroundColor: theme.backgroundDefault, borderWidth: 1, borderColor: theme.border },
                  ]}
                >
                  <ThemedText
                    type="caption"
                    style={{ color: isActive ? "#FFFFFF" : theme.text }}
                  >
                    {tag.name}
                  </ThemedText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      <View style={styles.filterRow}>
        {filterOptions.map(renderFilterChip)}
      </View>
    </View>
  );

  const getEmptyImage = () => {
    switch (category) {
      case "tourism":
        return require("../../assets/images/empty-tourism.png");
      case "business":
        return require("../../assets/images/empty-businesses.png");
      case "event":
        return require("../../assets/images/empty-events.png");
      default:
        return require("../../assets/images/empty-tourism.png");
    }
  };

  const renderEmpty = () => (
    <EmptyState
      image={getEmptyImage()}
      title={`No ${getCategoryTitle().toLowerCase()} found`}
      description={
        selectedRegion
          ? `Check back soon for new listings in ${selectedRegion.name}`
          : "Select a region to discover local listings"
      }
    />
  );

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.searchWrapper, { paddingTop: headerHeight + Spacing.md }]}>
        <View style={[styles.searchContainer, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}>
          <Feather name="search" size={18} color={theme.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder={getSearchPlaceholder()}
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={handleSearch}
            testID="search-input"
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={handleClearSearch} hitSlop={8}>
              <Feather name="x-circle" size={18} color={theme.textSecondary} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={handleSearch}
            style={[styles.searchButton, { backgroundColor: Colors.light.forest }]}
          >
            <ThemedText type="caption" style={styles.searchButtonText}>Search</ThemedText>
          </Pressable>
        </View>
      </View>
      <FlatList
        data={filteredAndSortedListings}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        contentContainerStyle={[
          styles.listContent,
          { 
            paddingBottom: insets.bottom + Spacing.xl,
          },
        ]}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={!isLoading ? renderEmpty : null}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.light.forest}
          />
        }
        renderItem={renderItem}
      />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchWrapper: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
  },
  headerContent: {
    marginBottom: Spacing.lg,
  },
  heroGradient: {
    paddingVertical: Spacing["3xl"],
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing.lg,
    ...Shadows.floating,
  },
  heroTitle: {
    color: "#FFFFFF",
    marginBottom: Spacing.xs,
  },
  heroSubtitle: {
    color: "rgba(255,255,255,0.9)",
    marginBottom: Spacing.sm,
  },
  resultCount: {
    color: "rgba(255,255,255,0.7)",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: Spacing.xs,
  },
  searchButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginLeft: Spacing.xs,
  },
  searchButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
  tagSection: {
    marginBottom: Spacing.md,
  },
  tagLabel: {
    marginBottom: Spacing.sm,
  },
  tagScrollContent: {
    gap: Spacing.sm,
    paddingRight: Spacing.lg,
  },
  tagChip: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.xs,
  },
  tagChipClear: {
    backgroundColor: "rgba(220, 53, 69, 0.1)",
    borderWidth: 1,
    borderColor: Colors.light.error,
  },
  filterRow: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.full,
    gap: Spacing.xs,
  },
  filterLabel: {
    fontWeight: "600",
  },
  gridItem: {
    width: CARD_WIDTH,
    marginBottom: Spacing.md,
  },
  gridItemLeft: {
    marginRight: Spacing.md / 2,
  },
  gridItemRight: {
    marginLeft: Spacing.md / 2,
  },
});
