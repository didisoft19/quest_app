import React, { useState, useMemo } from "react";
import {
  View,
  StyleSheet,
  FlatList,
  TextInput,
  Pressable,
  Keyboard,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { ListingCard } from "@/components/ListingCard";
import { EventCard } from "@/components/EventCard";
import { useTheme } from "@/hooks/useTheme";
import { useRegion } from "@/context/RegionContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";

type SearchResultType = "listing" | "event";

interface SearchResult {
  id: number;
  title: string;
  description?: string;
  imageUrl?: string;
  address?: string;
  type: SearchResultType;
  category?: string;
  startDate?: string;
  endDate?: string;
}

export default function SearchScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const { selectedRegion } = useRegion();

  const [searchQuery, setSearchQuery] = useState("");
  const [activeSearch, setActiveSearch] = useState("");

  const listingsUrl = useMemo(() => {
    let url = "/api/listings";
    if (selectedRegion?.id) {
      url += `?regionId=${selectedRegion.id}`;
    }
    return url;
  }, [selectedRegion?.id]);

  const eventsUrl = useMemo(() => {
    let url = "/api/events";
    if (selectedRegion?.id) {
      url += `?regionId=${selectedRegion.id}`;
    }
    return url;
  }, [selectedRegion?.id]);

  const { data: listingsData } = useQuery<{ listings: any[] }>({
    queryKey: [listingsUrl],
  });

  const { data: eventsData } = useQuery<any[]>({
    queryKey: [eventsUrl],
  });

  const handleSearch = () => {
    Keyboard.dismiss();
    setActiveSearch(searchQuery.trim());
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setActiveSearch("");
  };

  const searchResults = useMemo(() => {
    if (!activeSearch) return [];

    const results: SearchResult[] = [];
    const query = activeSearch.toLowerCase();

    const listings = listingsData?.listings || [];
    listings.forEach((listing: any) => {
      const title = (listing.title || "").toLowerCase();
      const description = (listing.description || "").toLowerCase();
      const address = (listing.address || "").toLowerCase();

      if (title.includes(query) || description.includes(query) || address.includes(query)) {
        results.push({
          id: listing.id,
          title: listing.title,
          description: listing.description,
          imageUrl: listing.imageUrl,
          address: listing.address,
          type: "listing",
          category: listing.category,
        });
      }
    });

    const events = eventsData || [];
    events.forEach((event: any) => {
      const title = (event.title || "").toLowerCase();
      const description = (event.description || "").toLowerCase();
      const address = (event.address || "").toLowerCase();

      if (title.includes(query) || description.includes(query) || address.includes(query)) {
        results.push({
          id: event.id,
          title: event.title,
          description: event.description,
          imageUrl: event.imageUrl,
          address: event.address,
          type: "event",
          startDate: event.startDate,
          endDate: event.endDate,
        });
      }
    });

    return results;
  }, [activeSearch, listingsData, eventsData]);

  const getCategoryForListing = (category?: string) => {
    switch (category) {
      case "attraction":
        return "tourism";
      case "restaurant":
      case "hotel":
      case "shopping":
        return "business";
      default:
        return "tourism";
    }
  };

  const handleResultPress = (result: SearchResult) => {
    if (result.type === "event") {
      (navigation as any).navigate("EventDetail", { id: result.id });
    } else {
      (navigation as any).navigate("ListingDetail", {
        id: result.id,
        category: getCategoryForListing(result.category),
      });
    }
  };

  const renderResult = ({ item }: { item: SearchResult }) => {
    if (item.type === "event") {
      return (
        <View style={styles.resultItem}>
          <EventCard
            id={item.id}
            title={item.title}
            imageUrl={item.imageUrl}
            startDate={item.startDate || ""}
            location={item.address}
            onPress={() => handleResultPress(item)}
          />
        </View>
      );
    }

    return (
      <View style={styles.resultItem}>
        <ListingCard
          id={item.id}
          title={item.title}
          category={getCategoryForListing(item.category) as "tourism" | "business"}
          imageUrl={item.imageUrl}
          location={item.address}
          onPress={() => handleResultPress(item)}
          size="large"
        />
      </View>
    );
  };

  const renderEmpty = () => {
    if (!activeSearch) {
      return (
        <View style={styles.emptyContainer}>
          <Feather name="search" size={48} color={theme.textSecondary} />
          <ThemedText type="h3" style={styles.emptyTitle}>
            Search Quest
          </ThemedText>
          <ThemedText type="body" style={[styles.emptyText, { color: theme.textSecondary }]}>
            Find tourism spots, businesses, and events across Nigeria
          </ThemedText>
        </View>
      );
    }

    return (
      <View style={styles.emptyContainer}>
        <Feather name="search" size={48} color={theme.textSecondary} />
        <ThemedText type="h3" style={styles.emptyTitle}>
          No results found
        </ThemedText>
        <ThemedText type="body" style={[styles.emptyText, { color: theme.textSecondary }]}>
          Try a different search term
        </ThemedText>
      </View>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View style={[styles.searchWrapper, { paddingTop: headerHeight + Spacing.md }]}>
        <View style={[styles.searchContainer, { backgroundColor: theme.backgroundDefault, borderColor: theme.border }]}>
          <Feather name="search" size={18} color={theme.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search listings and events..."
            placeholderTextColor={theme.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={handleSearch}
            testID="global-search-input"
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
        {activeSearch ? (
          <ThemedText type="caption" style={[styles.resultCount, { color: theme.textSecondary }]}>
            {searchResults.length} {searchResults.length === 1 ? "result" : "results"} for "{activeSearch}"
          </ThemedText>
        ) : null}
      </View>

      <FlatList
        data={searchResults}
        keyExtractor={(item) => `${item.type}-${item.id}`}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + Spacing.xl },
        ]}
        ListEmptyComponent={renderEmpty}
        showsVerticalScrollIndicator={false}
        renderItem={renderResult}
        keyboardShouldPersistTaps="handled"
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
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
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
  resultCount: {
    marginTop: Spacing.sm,
  },
  listContent: {
    paddingHorizontal: Spacing.lg,
  },
  resultItem: {
    marginBottom: Spacing.md,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing["3xl"],
    paddingHorizontal: Spacing.xl,
  },
  emptyTitle: {
    marginTop: Spacing.lg,
    textAlign: "center",
  },
  emptyText: {
    marginTop: Spacing.sm,
    textAlign: "center",
  },
});
