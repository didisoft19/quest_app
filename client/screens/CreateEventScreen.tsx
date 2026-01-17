import React, { useState, useEffect } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  Modal,
  ActivityIndicator,
  Switch,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import DateTimePicker from "@react-native-community/datetimepicker";
import type { RootStackParamList } from "@/navigation/RootStackNavigator";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { useTheme } from "@/hooks/useTheme";
import { useRegion } from "@/context/RegionContext";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";
import { apiRequest, queryClient, getApiUrl } from "@/lib/query-client";

type PickerMode = "date" | "time";
type PickerField = "startDate" | "startTime" | "endDate" | "endTime";

export default function CreateEventScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, "CreateEvent">>();
  const { theme } = useTheme();
  const { selectedRegion } = useRegion();
  const { user } = useAuth();

  const eventId = route.params?.eventId;
  const isEditMode = !!eventId;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [address, setAddress] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [ctaButtonText, setCtaButtonText] = useState("");
  const [ctaButtonLink, setCtaButtonLink] = useState("");
  const [showCtaSection, setShowCtaSection] = useState(false);
  
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState<Date | null>(null);

  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<PickerMode>("date");
  const [activeField, setActiveField] = useState<PickerField>("startDate");
  const [tempDate, setTempDate] = useState(new Date());

  const { data: existingEvent, isLoading: isLoadingEvent } = useQuery({
    queryKey: ["/api/events", eventId],
    queryFn: async () => {
      const response = await fetch(`${process.env.EXPO_PUBLIC_DOMAIN ? `https://${process.env.EXPO_PUBLIC_DOMAIN}` : ''}/api/events/${eventId}`);
      return response.json();
    },
    enabled: isEditMode,
  });

  useEffect(() => {
    if (existingEvent && isEditMode) {
      setTitle(existingEvent.title || "");
      setDescription(existingEvent.description || "");
      setSelectedTag(existingEvent.tags || null);
      setAddress(existingEvent.address || "");
      setImageUrl(existingEvent.imageUrl || "");
      setCtaButtonText(existingEvent.ctaButtonText || "");
      setCtaButtonLink(existingEvent.ctaButtonLink || "");
      if (existingEvent.ctaButtonText || existingEvent.ctaButtonLink) {
        setShowCtaSection(true);
      }
      if (existingEvent.startDate) {
        const start = new Date(existingEvent.startDate);
        setStartDate(start);
        setStartTime(start);
      }
      if (existingEvent.endDate) {
        const end = new Date(existingEvent.endDate);
        setEndDate(end);
        setEndTime(end);
      }
      if (existingEvent.listingId) {
        setSelectedListingId(existingEvent.listingId);
      }
    }
  }, [existingEvent, isEditMode]);

  useEffect(() => {
    if (isEditMode) {
      navigation.setOptions({ headerTitle: "Edit Event" });
    }
  }, [isEditMode, navigation]);

  const { data: eventTagsData } = useQuery<Record<string, { id: number; name: string; group: string }[]>>({
    queryKey: ["/api/event-tags"],
  });

  const isBusiness = user?.accountType === "business";
  const eventRegionId = isBusiness ? user?.registeredRegionId : selectedRegion?.id;
  const eventRegionName = isBusiness ? user?.registeredRegionName : selectedRegion?.name;

  const { data: listings } = useQuery<any[]>({
    queryKey: ["/api/user/listings", user?.id],
    queryFn: async () => {
      const url = new URL("/api/listings", getApiUrl());
      if (eventRegionId) {
        url.searchParams.set("regionId", eventRegionId.toString());
      }
      url.searchParams.set("userId", user?.id || "");
      const res = await fetch(url);
      return res.json();
    },
    enabled: !!user?.id,
  });

  const [selectedListingId, setSelectedListingId] = useState<number | null>(null);

  const openPicker = (field: PickerField, mode: PickerMode) => {
    setActiveField(field);
    setPickerMode(mode);
    
    let initialDate = new Date();
    if (field === "startDate" && startDate) initialDate = startDate;
    else if (field === "startTime" && startTime) initialDate = startTime;
    else if (field === "endDate" && endDate) initialDate = endDate;
    else if (field === "endTime" && endTime) initialDate = endTime;
    
    setTempDate(initialDate);
    setShowPicker(true);
  };

  const handlePickerChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowPicker(false);
      if (event.type === "dismissed") return;
    }
    
    if (selectedDate) {
      setTempDate(selectedDate);
      if (Platform.OS === "android") {
        applyPickerValue(selectedDate);
      }
    }
  };

  const applyPickerValue = (date: Date) => {
    switch (activeField) {
      case "startDate":
        setStartDate(date);
        break;
      case "startTime":
        setStartTime(date);
        break;
      case "endDate":
        setEndDate(date);
        break;
      case "endTime":
        setEndTime(date);
        break;
    }
  };

  const confirmPicker = () => {
    applyPickerValue(tempDate);
    setShowPicker(false);
  };

  const formatDate = (date: Date | null) => {
    if (!date) return "";
    return date.toLocaleDateString("en-NG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (date: Date | null) => {
    if (!date) return "";
    return date.toLocaleTimeString("en-NG", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const showAlert = (title: string, message: string, onOk?: () => void) => {
    if (Platform.OS === "web") {
      window.alert(`${title}: ${message}`);
      if (onOk) onOk();
    } else {
      Alert.alert(title, message, onOk ? [{ text: "OK", onPress: onOk }] : undefined);
    }
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const regionId = isEditMode ? existingEvent?.regionId : eventRegionId;
      if (!regionId && !isEditMode) {
        throw new Error(isBusiness 
          ? "Your account is not registered to a region. Please contact support."
          : "Please select a region first"
        );
      }
      if (!startDate) {
        throw new Error("Please select a start date");
      }

      const startDateTime = new Date(startDate);
      if (startTime) {
        startDateTime.setHours(startTime.getHours(), startTime.getMinutes());
      }

      let endDateTime = null;
      if (endDate) {
        endDateTime = new Date(endDate);
        if (endTime) {
          endDateTime.setHours(endTime.getHours(), endTime.getMinutes());
        } else {
          endDateTime.setHours(23, 59);
        }
      }

      const payload = {
        title,
        description,
        tags: selectedTag || undefined,
        address,
        imageUrl: imageUrl || undefined,
        ctaButtonText: ctaButtonText || undefined,
        ctaButtonLink: ctaButtonLink || undefined,
        regionId: regionId,
        organizerId: user?.id,
        listingId: selectedListingId || undefined,
        startDate: startDateTime.toISOString(),
        endDate: endDateTime?.toISOString() || undefined,
      };

      if (isEditMode) {
        const response = await apiRequest("PUT", `/api/events/${eventId}`, payload);
        return response.json();
      } else {
        const response = await apiRequest("POST", "/api/events", payload);
        return response.json();
      }
    },
    onSuccess: () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/discover"] });
      queryClient.invalidateQueries({ queryKey: ["/api/business/events-stats"] });
      showAlert("Success", isEditMode ? "Your event has been updated!" : "Your event has been created!", () => navigation.goBack());
    },
    onError: (error: Error) => {
      showAlert("Error", error.message || `Failed to ${isEditMode ? "update" : "create"} event`);
    },
  });

  const handleSubmit = () => {
    if (!title.trim()) {
      showAlert("Error", "Please enter a title");
      return;
    }
    if (!isEditMode && !eventRegionId) {
      showAlert("Error", isBusiness 
        ? "Your account is not registered to a region"
        : "Please select a region from the Discover tab first"
      );
      return;
    }
    if (!startDate) {
      showAlert("Error", "Please select a start date");
      return;
    }
    if (showCtaSection && ctaButtonText && !ctaButtonLink) {
      showAlert("Error", "Please enter a link for your call-to-action button");
      return;
    }
    if (showCtaSection && ctaButtonLink && !ctaButtonText) {
      showAlert("Error", "Please enter button text for your call-to-action");
      return;
    }
    saveMutation.mutate();
  };

  const userListings = Array.isArray(listings) ? listings.filter((l: any) => l.userId === user?.id) : [];

  const renderDateTimeButton = (
    label: string,
    value: string,
    onPress: () => void,
    required?: boolean
  ) => (
    <Pressable
      onPress={onPress}
      style={[
        styles.dateButton,
        { backgroundColor: theme.backgroundDefault, borderColor: theme.border },
      ]}
    >
      <Feather name="calendar" size={18} color={theme.textSecondary} />
      <ThemedText
        type="body"
        style={{ flex: 1, color: value ? theme.text : theme.textSecondary }}
      >
        {value || label}
      </ThemedText>
      {required && !value ? (
        <ThemedText type="caption" style={{ color: Colors.light.accent }}>
          Required
        </ThemedText>
      ) : null}
    </Pressable>
  );

  const renderTimeButton = (
    label: string,
    value: string,
    onPress: () => void
  ) => (
    <Pressable
      onPress={onPress}
      style={[
        styles.dateButton,
        { backgroundColor: theme.backgroundDefault, borderColor: theme.border },
      ]}
    >
      <Feather name="clock" size={18} color={theme.textSecondary} />
      <ThemedText
        type="body"
        style={{ flex: 1, color: value ? theme.text : theme.textSecondary }}
      >
        {value || label}
      </ThemedText>
    </Pressable>
  );

  const renderPicker = () => {
    if (Platform.OS === "web") {
      return (
        <Modal
          visible={showPicker}
          transparent
          animationType="fade"
          onRequestClose={() => setShowPicker(false)}
        >
          <View style={styles.modalOverlay}>
            <Pressable
              style={styles.modalBackdrop}
              onPress={() => setShowPicker(false)}
            />
            <View style={[styles.webPickerContainer, { backgroundColor: theme.backgroundDefault }]}>
              <ThemedText type="h4" style={{ marginBottom: Spacing.md }}>
                Select {pickerMode === "date" ? "Date" : "Time"}
              </ThemedText>
              <input
                type={pickerMode}
                value={
                  pickerMode === "date"
                    ? `${tempDate.getFullYear()}-${String(tempDate.getMonth() + 1).padStart(2, "0")}-${String(tempDate.getDate()).padStart(2, "0")}`
                    : `${String(tempDate.getHours()).padStart(2, "0")}:${String(tempDate.getMinutes()).padStart(2, "0")}`
                }
                onChange={(e) => {
                  if (pickerMode === "date") {
                    const [year, month, day] = e.target.value.split("-").map(Number);
                    const newDate = new Date(tempDate);
                    newDate.setFullYear(year, month - 1, day);
                    setTempDate(newDate);
                  } else {
                    const [hours, minutes] = e.target.value.split(":").map(Number);
                    const newDate = new Date(tempDate);
                    newDate.setHours(hours, minutes, 0, 0);
                    setTempDate(newDate);
                  }
                }}
                min={pickerMode === "date" ? `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}` : undefined}
                style={{
                  padding: 12,
                  fontSize: 16,
                  borderRadius: 8,
                  border: `1px solid ${theme.border}`,
                  backgroundColor: theme.backgroundDefault,
                  color: theme.text,
                  width: "100%",
                  marginBottom: 16,
                }}
              />
              <View style={styles.pickerButtons}>
                <Pressable
                  onPress={() => setShowPicker(false)}
                  style={[styles.pickerButton, { backgroundColor: theme.backgroundSecondary }]}
                >
                  <ThemedText type="body">Cancel</ThemedText>
                </Pressable>
                <Pressable
                  onPress={confirmPicker}
                  style={[styles.pickerButton, { backgroundColor: Colors.light.forest }]}
                >
                  <ThemedText type="body" style={{ color: "white" }}>
                    Confirm
                  </ThemedText>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      );
    }

    if (Platform.OS === "ios") {
      return (
        <Modal
          visible={showPicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowPicker(false)}
        >
          <View style={styles.iosModalOverlay}>
            <Pressable
              style={styles.modalBackdrop}
              onPress={() => setShowPicker(false)}
            />
            <View style={[styles.iosPickerContainer, { backgroundColor: theme.backgroundDefault }]}>
              <View style={styles.pickerHeader}>
                <Pressable onPress={() => setShowPicker(false)}>
                  <ThemedText type="body" style={{ color: Colors.light.link }}>
                    Cancel
                  </ThemedText>
                </Pressable>
                <Pressable onPress={confirmPicker}>
                  <ThemedText type="body" style={{ color: Colors.light.link, fontWeight: "600" }}>
                    Done
                  </ThemedText>
                </Pressable>
              </View>
              <DateTimePicker
                value={tempDate}
                mode={pickerMode}
                display="spinner"
                onChange={handlePickerChange}
                minimumDate={pickerMode === "date" ? (activeField.includes("start") ? new Date() : startDate || new Date()) : undefined}
              />
            </View>
          </View>
        </Modal>
      );
    }

    if (showPicker) {
      return (
        <DateTimePicker
          value={tempDate}
          mode={pickerMode}
          display="default"
          onChange={handlePickerChange}
          minimumDate={pickerMode === "date" ? (activeField.includes("start") ? new Date() : startDate || new Date()) : undefined}
        />
      );
    }

    return null;
  };

  if (isEditMode && isLoadingEvent) {
    return (
      <ThemedView style={[styles.container, { justifyContent: "center", alignItems: "center" }]}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <ThemedText type="body" style={{ marginTop: Spacing.md, color: theme.textSecondary }}>
          Loading event...
        </ThemedText>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          { paddingTop: headerHeight + Spacing.lg, paddingBottom: insets.bottom + Spacing.xl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ThemedText type="h2" style={styles.sectionTitle}>
          Event Details
        </ThemedText>

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
            Event Title *
          </ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="Enter event title"
            placeholderTextColor={theme.textSecondary}
            value={title}
            onChangeText={setTitle}
          />
        </View>

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
            Description
          </ThemedText>
          <TextInput
            style={[styles.textArea, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="Describe your event..."
            placeholderTextColor={theme.textSecondary}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {eventTagsData ? (
          <View style={styles.inputGroup}>
            <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
              Event Type
            </ThemedText>
            <View style={styles.tagsContainer}>
              {Object.entries(eventTagsData).map(([group, tags]) => (
                <View key={group} style={styles.tagGroup}>
                  <ThemedText type="caption" style={[styles.tagGroupLabel, { color: theme.textSecondary }]}>
                    {group}
                  </ThemedText>
                  <View style={styles.tagRow}>
                    {tags.map((tag) => (
                      <Pressable
                        key={tag.id}
                        onPress={() => setSelectedTag(selectedTag === tag.name ? null : tag.name)}
                        style={[
                          styles.tagChip,
                          { backgroundColor: theme.backgroundDefault, borderColor: theme.border },
                          selectedTag === tag.name && { borderColor: Colors.light.forest, backgroundColor: Colors.light.forest + "15" },
                        ]}
                      >
                        <ThemedText
                          type="caption"
                          style={{ color: selectedTag === tag.name ? Colors.light.forest : theme.text }}
                        >
                          {tag.name}
                        </ThemedText>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
            Location / Address
          </ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="Enter event location"
            placeholderTextColor={theme.textSecondary}
            value={address}
            onChangeText={setAddress}
          />
        </View>

        <ThemedText type="h2" style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>
          Date & Time
        </ThemedText>

        <View style={styles.dateRow}>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
              Start Date *
            </ThemedText>
            {renderDateTimeButton(
              "Select date",
              formatDate(startDate),
              () => openPicker("startDate", "date"),
              true
            )}
          </View>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
              Start Time
            </ThemedText>
            {renderTimeButton(
              "Select time",
              formatTime(startTime),
              () => openPicker("startTime", "time")
            )}
          </View>
        </View>

        <View style={styles.dateRow}>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
              End Date
            </ThemedText>
            {renderDateTimeButton(
              "Select date",
              formatDate(endDate),
              () => openPicker("endDate", "date")
            )}
          </View>
          <View style={[styles.inputGroup, { flex: 1 }]}>
            <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
              End Time
            </ThemedText>
            {renderTimeButton(
              "Select time",
              formatTime(endTime),
              () => openPicker("endTime", "time")
            )}
          </View>
        </View>

        <ThemedText type="h2" style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>
          Media
        </ThemedText>

        <View style={styles.inputGroup}>
          <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
            Event Image URL
          </ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
            placeholder="https://example.com/image.jpg"
            placeholderTextColor={theme.textSecondary}
            value={imageUrl}
            onChangeText={setImageUrl}
            autoCapitalize="none"
            keyboardType="url"
          />
        </View>

        <ThemedText type="h2" style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>
          Call-to-Action Button
        </ThemedText>

        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <ThemedText type="body">Add a custom button</ThemedText>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              Link to tickets, registration, or more info
            </ThemedText>
          </View>
          <Switch
            value={showCtaSection}
            onValueChange={setShowCtaSection}
            trackColor={{ false: theme.border, true: Colors.light.forest + "50" }}
            thumbColor={showCtaSection ? Colors.light.forest : theme.backgroundSecondary}
          />
        </View>

        {showCtaSection ? (
          <View style={styles.ctaSection}>
            <View style={styles.inputGroup}>
              <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
                Button Text
              </ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
                placeholder="e.g., Get Tickets, Register Now, Learn More"
                placeholderTextColor={theme.textSecondary}
                value={ctaButtonText}
                onChangeText={setCtaButtonText}
              />
            </View>
            <View style={styles.inputGroup}>
              <ThemedText type="caption" style={[styles.label, { color: theme.textSecondary }]}>
                Button Link
              </ThemedText>
              <TextInput
                style={[styles.input, { backgroundColor: theme.backgroundDefault, color: theme.text, borderColor: theme.border }]}
                placeholder="https://example.com/tickets"
                placeholderTextColor={theme.textSecondary}
                value={ctaButtonLink}
                onChangeText={setCtaButtonLink}
                autoCapitalize="none"
                keyboardType="url"
              />
            </View>
            {ctaButtonText && ctaButtonLink ? (
              <View style={styles.ctaPreviewContainer}>
                <ThemedText type="caption" style={{ color: theme.textSecondary, marginBottom: Spacing.sm }}>
                  Preview:
                </ThemedText>
                <View style={[styles.ctaPreview, { backgroundColor: Colors.light.accent }]}>
                  <ThemedText type="body" style={styles.ctaPreviewText}>
                    {ctaButtonText}
                  </ThemedText>
                  <Feather name="external-link" size={16} color="#FFFFFF" />
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        {userListings.length > 0 ? (
          <>
            <ThemedText type="h2" style={[styles.sectionTitle, { marginTop: Spacing.xl }]}>
              Link to Listing (Optional)
            </ThemedText>
            <ThemedText type="caption" style={[styles.hint, { color: theme.textSecondary, marginBottom: Spacing.md }]}>
              Connect this event to one of your listings
            </ThemedText>
            <View style={styles.listingsContainer}>
              <Pressable
                onPress={() => setSelectedListingId(null)}
                style={[
                  styles.listingOption,
                  { backgroundColor: theme.backgroundDefault, borderColor: theme.border },
                  selectedListingId === null && { borderColor: Colors.light.forest, backgroundColor: Colors.light.forest + "15" },
                ]}
              >
                <ThemedText type="body" style={{ color: selectedListingId === null ? Colors.light.forest : theme.text }}>
                  No linked listing
                </ThemedText>
              </Pressable>
              {userListings.map((listing: any) => (
                <Pressable
                  key={listing.id}
                  onPress={() => setSelectedListingId(listing.id)}
                  style={[
                    styles.listingOption,
                    { backgroundColor: theme.backgroundDefault, borderColor: theme.border },
                    selectedListingId === listing.id && { borderColor: Colors.light.forest, backgroundColor: Colors.light.forest + "15" },
                  ]}
                >
                  <ThemedText type="body" style={{ color: selectedListingId === listing.id ? Colors.light.forest : theme.text }}>
                    {listing.title}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        <View style={[styles.regionInfo, isBusiness && { backgroundColor: Colors.light.forest + "10", borderRadius: BorderRadius.md, padding: Spacing.md }]}>
          <Feather name="map-pin" size={16} color={isBusiness ? Colors.light.forest : theme.textSecondary} />
          <View style={{ flex: 1 }}>
            <ThemedText type="caption" style={{ color: theme.textSecondary }}>
              {isBusiness ? "Your business region:" : "This event will be added to:"}
            </ThemedText>
            <ThemedText type="body" style={{ color: Colors.light.forest, fontWeight: "600" }}>
              {eventRegionName || "No region selected"}
            </ThemedText>
            {isBusiness ? (
              <ThemedText type="caption" style={{ color: theme.textSecondary, marginTop: Spacing.xs }}>
                Business accounts can only create events in their registered region.
              </ThemedText>
            ) : null}
          </View>
        </View>

        <Button
          onPress={handleSubmit}
          disabled={saveMutation.isPending || !title.trim() || !startDate}
          style={styles.submitButton}
        >
          {saveMutation.isPending ? (isEditMode ? "Saving..." : "Creating...") : (isEditMode ? "Save Changes" : "Create Event")}
        </Button>
      </ScrollView>
      
      {renderPicker()}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.lg,
  },
  sectionTitle: {
    marginBottom: Spacing.md,
  },
  inputGroup: {
    marginBottom: Spacing.lg,
  },
  label: {
    marginBottom: Spacing.xs,
    fontWeight: "500",
  },
  input: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    fontSize: 16,
  },
  textArea: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    fontSize: 16,
    minHeight: 120,
  },
  hint: {
    fontSize: 12,
  },
  tagsContainer: {
    gap: Spacing.md,
  },
  tagGroup: {
    gap: Spacing.xs,
  },
  tagGroupLabel: {
    textTransform: "capitalize",
    fontWeight: "600",
  },
  tagRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  tagChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  dateRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  dateButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  listingsContainer: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  listingOption: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
  },
  regionInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    marginBottom: Spacing.lg,
    marginTop: Spacing.lg,
  },
  submitButton: {
    marginTop: Spacing.md,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBackdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  iosModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  iosPickerContainer: {
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    paddingBottom: 20,
  },
  pickerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.1)",
  },
  webPickerContainer: {
    width: 300,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  pickerButtons: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  pickerButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: "center",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: Spacing.md,
    marginBottom: Spacing.md,
  },
  ctaSection: {
    marginBottom: Spacing.md,
  },
  ctaPreviewContainer: {
    marginTop: Spacing.sm,
  },
  ctaPreview: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: BorderRadius.md,
  },
  ctaPreviewText: {
    color: "#FFFFFF",
    fontWeight: "600",
  },
});
