import React, { useState } from 'react';
import { View, StyleSheet, Pressable, ActivityIndicator, Alert, Platform } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { ThemedText } from './ThemedText';
import { useThemeContext } from '@/context/ThemeContext';
import { Colors, Spacing, BorderRadius, ColorScheme } from '@/constants/theme';
import { getApiUrl, apiRequest } from '@/lib/query-client';

interface ImageUploaderProps {
  value?: string;
  onChange: (url: string) => void;
  userId?: string;
  folder?: string;
  placeholder?: string;
  aspectRatio?: number;
}

export function ImageUploader({
  value,
  onChange,
  userId,
  folder = 'uploads',
  placeholder = 'Add Image',
  aspectRatio = 16 / 9,
}: ImageUploaderProps) {
  const { colorScheme } = useThemeContext();
  const colors = Colors[colorScheme as ColorScheme];
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera roll permissions to upload images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: aspectRatio === 1 ? [1, 1] : [16, 9],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      await uploadImage(result.assets[0]);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please grant camera permissions to take photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: aspectRatio === 1 ? [1, 1] : [16, 9],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      await uploadImage(result.assets[0]);
    }
  };

  const uploadImage = async (asset: ImagePicker.ImagePickerAsset) => {
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      
      const filename = asset.uri.split('/').pop() || 'image.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      formData.append('file', {
        uri: asset.uri,
        name: filename,
        type,
      } as any);
      
      if (userId) {
        formData.append('userId', userId);
      }
      formData.append('folder', folder);

      const response = await fetch(`${getApiUrl()}/api/upload`, {
        method: 'POST',
        body: formData,
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }

      const data = await response.json();
      onChange(data.url);
    } catch (error: any) {
      console.error('Upload error:', error);
      Alert.alert('Upload Failed', error.message || 'Failed to upload image. Please try again.');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const showOptions = () => {
    if (Platform.OS === 'web') {
      pickImage();
      return;
    }

    Alert.alert('Add Image', 'Choose an option', [
      { text: 'Take Photo', onPress: takePhoto },
      { text: 'Choose from Library', onPress: pickImage },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const removeImage = () => {
    Alert.alert('Remove Image', 'Are you sure you want to remove this image?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => onChange('') },
    ]);
  };

  return (
    <View style={styles.container}>
      {value ? (
        <View style={styles.imageContainer}>
          <Image
            source={{ uri: value }}
            style={[styles.image, { aspectRatio }]}
            contentFit="cover"
          />
          <Pressable
            style={[styles.removeButton, { backgroundColor: colors.error }]}
            onPress={removeImage}
          >
            <Feather name="x" size={16} color="white" />
          </Pressable>
          <Pressable
            style={[styles.changeButton, { backgroundColor: colors.primary }]}
            onPress={showOptions}
          >
            <Feather name="edit-2" size={16} color="white" />
          </Pressable>
        </View>
      ) : (
        <Pressable
          style={[
            styles.placeholder,
            { 
              backgroundColor: colors.surface,
              borderColor: colors.border,
              aspectRatio,
            },
          ]}
          onPress={showOptions}
          disabled={isUploading}
        >
          {isUploading ? (
            <View style={styles.uploadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <ThemedText style={styles.uploadingText}>Uploading...</ThemedText>
            </View>
          ) : (
            <View style={styles.placeholderContent}>
              <Feather name="image" size={32} color={colors.textSecondary} />
              <ThemedText style={[styles.placeholderText, { color: colors.textSecondary }]}>
                {placeholder}
              </ThemedText>
              <ThemedText style={[styles.placeholderHint, { color: colors.textSecondary }]}>
                Tap to upload
              </ThemedText>
            </View>
          )}
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  imageContainer: {
    position: 'relative',
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    borderRadius: BorderRadius.lg,
  },
  removeButton: {
    position: 'absolute',
    top: Spacing.sm,
    right: Spacing.sm,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  changeButton: {
    position: 'absolute',
    bottom: Spacing.sm,
    right: Spacing.sm,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholder: {
    width: '100%',
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 150,
  },
  placeholderContent: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  placeholderText: {
    fontSize: 16,
    fontWeight: '600',
  },
  placeholderHint: {
    fontSize: 12,
  },
  uploadingContainer: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  uploadingText: {
    fontSize: 14,
  },
});
