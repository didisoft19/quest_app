import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import MainTabNavigator from "@/navigation/MainTabNavigator";
import ListingDetailScreen from "@/screens/ListingDetailScreen";
import EventDetailScreen from "@/screens/EventDetailScreen";
import CategoryListingsScreen from "@/screens/CategoryListingsScreen";
import NotificationsScreen from "@/screens/NotificationsScreen";
import AuthScreen from "@/screens/AuthScreen";
import VirtualTourScreen from "@/screens/VirtualTourScreen";
import SearchScreen from "@/screens/SearchScreen";
import CreateListingScreen from "@/screens/CreateListingScreen";
import CreateEventScreen from "@/screens/CreateEventScreen";
import AdminRegionsScreen from "@/screens/AdminRegionsScreen";
import AdminDashboardScreen from "@/screens/AdminDashboardScreen";
import AdminUsersScreen from "@/screens/AdminUsersScreen";
import AdminContentScreen from "@/screens/AdminContentScreen";
import BusinessAnalyticsScreen from "@/screens/BusinessAnalyticsScreen";
import ItineraryDetailScreen from "@/screens/ItineraryDetailScreen";
import { useScreenOptions } from "@/hooks/useScreenOptions";

export type RootStackParamList = {
  Main: undefined;
  ListingDetail: { id: number; category: string };
  EventDetail: { id: number };
  ItineraryDetail: { id: number; title: string; content: string; duration?: number; regionName?: string; createdAt: string };
  Auth: { isRegister?: boolean };
  Search: undefined;
  Notifications: undefined;
  CategoryListings: { category: string };
  Settings: undefined;
  CreateListing: { listingId?: number } | undefined;
  CreateEvent: { eventId?: number } | undefined;
  VirtualTour: { tourId: string; title?: string };
  AdminDashboard: undefined;
  AdminRegions: undefined;
  AdminUsers: undefined;
  AdminContent: undefined;
  BusinessAnalytics: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootStackNavigator() {
  const screenOptions = useScreenOptions();

  return (
    <Stack.Navigator screenOptions={screenOptions}>
      <Stack.Screen
        name="Main"
        component={MainTabNavigator}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="ListingDetail"
        component={ListingDetailScreen}
        options={{
          headerTitle: "",
          headerTransparent: true,
        }}
      />
      <Stack.Screen
        name="EventDetail"
        component={EventDetailScreen}
        options={{
          headerTitle: "",
          headerTransparent: true,
        }}
      />
      <Stack.Screen
        name="Auth"
        component={AuthScreen}
        options={{
          presentation: "modal",
          headerTitle: "",
        }}
      />
      <Stack.Screen
        name="CategoryListings"
        component={CategoryListingsScreen}
        options={{
          headerTitle: "",
          headerTransparent: true,
        }}
      />
      <Stack.Screen
        name="Search"
        component={SearchScreen}
        options={{
          headerTitle: "Search",
          headerTransparent: true,
        }}
      />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          headerTitle: "Notifications",
        }}
      />
      <Stack.Screen
        name="VirtualTour"
        component={VirtualTourScreen}
        options={{
          headerShown: false,
          presentation: "fullScreenModal",
        }}
      />
      <Stack.Screen
        name="CreateListing"
        component={CreateListingScreen}
        options={{
          headerTitle: "Create Listing",
        }}
      />
      <Stack.Screen
        name="CreateEvent"
        component={CreateEventScreen}
        options={{
          headerTitle: "Create Event",
        }}
      />
      <Stack.Screen
        name="AdminDashboard"
        component={AdminDashboardScreen}
        options={{
          headerTitle: "Admin Panel",
        }}
      />
      <Stack.Screen
        name="AdminRegions"
        component={AdminRegionsScreen}
        options={{
          headerTitle: "Manage Regions",
        }}
      />
      <Stack.Screen
        name="AdminUsers"
        component={AdminUsersScreen}
        options={{
          headerTitle: "Manage Users",
        }}
      />
      <Stack.Screen
        name="AdminContent"
        component={AdminContentScreen}
        options={{
          headerTitle: "Manage Content",
        }}
      />
      <Stack.Screen
        name="BusinessAnalytics"
        component={BusinessAnalyticsScreen}
        options={{
          headerTitle: "Analytics",
        }}
      />
      <Stack.Screen
        name="ItineraryDetail"
        component={ItineraryDetailScreen}
        options={{
          headerTitle: "Itinerary",
        }}
      />
    </Stack.Navigator>
  );
}
