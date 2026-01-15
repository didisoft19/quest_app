import React, { useState } from "react";
import { View, StyleSheet, TextInput, Alert, Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useHeaderHeight } from "@react-navigation/elements";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { Button } from "@/components/Button";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/context/AuthContext";
import { Spacing, BorderRadius, Colors } from "@/constants/theme";

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();
  const { theme } = useTheme();
  const navigation = useNavigation();
  const route = useRoute();
  const { login, register } = useAuth();

  const initialIsRegister = (route.params as any)?.isRegister || false;
  const [isRegister, setIsRegister] = useState(initialIsRegister);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountType, setAccountType] = useState<"individual" | "business">("individual");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async () => {
    if (!username.trim() || !password.trim()) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    if (isRegister && password !== confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    setIsLoading(true);
    try {
      let success: boolean;
      if (isRegister) {
        success = await register(username, password, accountType);
      } else {
        success = await login(username, password);
      }

      if (success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        navigation.goBack();
      } else {
        Alert.alert("Error", isRegister ? "Registration failed" : "Login failed");
      }
    } catch (error) {
      Alert.alert("Error", "An error occurred. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={{
          paddingTop: headerHeight + Spacing.xl,
          paddingBottom: insets.bottom + Spacing.xl,
          paddingHorizontal: Spacing.lg,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerSection}>
          <View
            style={[
              styles.iconContainer,
              { backgroundColor: Colors.light.link + "15" },
            ]}
          >
            <Feather name="compass" size={40} color={Colors.light.link} />
          </View>
          <ThemedText type="h1" style={styles.title}>
            {isRegister ? "Create Account" : "Welcome Back"}
          </ThemedText>
          <ThemedText
            type="body"
            style={[styles.subtitle, { color: theme.textSecondary }]}
          >
            {isRegister
              ? "Join Quest to discover and explore"
              : "Sign in to continue your journey"}
          </ThemedText>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <ThemedText type="small" style={styles.label}>
              Username
            </ThemedText>
            <View
              style={[
                styles.inputContainer,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Feather name="user" size={20} color={theme.textSecondary} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="Enter your username"
                placeholderTextColor={theme.textSecondary}
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <ThemedText type="small" style={styles.label}>
              Password
            </ThemedText>
            <View
              style={[
                styles.inputContainer,
                { backgroundColor: theme.backgroundSecondary },
              ]}
            >
              <Feather name="lock" size={20} color={theme.textSecondary} />
              <TextInput
                style={[styles.input, { color: theme.text }]}
                placeholder="Enter your password"
                placeholderTextColor={theme.textSecondary}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
              />
              <Pressable onPress={() => setShowPassword(!showPassword)}>
                <Feather
                  name={showPassword ? "eye-off" : "eye"}
                  size={20}
                  color={theme.textSecondary}
                />
              </Pressable>
            </View>
          </View>

          {isRegister ? (
            <>
              <View style={styles.inputGroup}>
                <ThemedText type="small" style={styles.label}>
                  Confirm Password
                </ThemedText>
                <View
                  style={[
                    styles.inputContainer,
                    { backgroundColor: theme.backgroundSecondary },
                  ]}
                >
                  <Feather name="lock" size={20} color={theme.textSecondary} />
                  <TextInput
                    style={[styles.input, { color: theme.text }]}
                    placeholder="Confirm your password"
                    placeholderTextColor={theme.textSecondary}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry={!showPassword}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <ThemedText type="small" style={styles.label}>
                  Account Type
                </ThemedText>
                <View style={styles.accountTypeRow}>
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync();
                      setAccountType("individual");
                    }}
                    style={[
                      styles.accountTypeOption,
                      {
                        backgroundColor:
                          accountType === "individual"
                            ? Colors.light.link
                            : theme.backgroundSecondary,
                      },
                    ]}
                  >
                    <Feather
                      name="user"
                      size={18}
                      color={accountType === "individual" ? "#fff" : theme.text}
                    />
                    <ThemedText
                      type="small"
                      style={{
                        color: accountType === "individual" ? "#fff" : theme.text,
                        fontWeight: "600",
                      }}
                    >
                      Individual
                    </ThemedText>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      Haptics.selectionAsync();
                      setAccountType("business");
                    }}
                    style={[
                      styles.accountTypeOption,
                      {
                        backgroundColor:
                          accountType === "business"
                            ? Colors.light.link
                            : theme.backgroundSecondary,
                      },
                    ]}
                  >
                    <Feather
                      name="briefcase"
                      size={18}
                      color={accountType === "business" ? "#fff" : theme.text}
                    />
                    <ThemedText
                      type="small"
                      style={{
                        color: accountType === "business" ? "#fff" : theme.text,
                        fontWeight: "600",
                      }}
                    >
                      Business
                    </ThemedText>
                  </Pressable>
                </View>
              </View>
            </>
          ) : null}

          <Button
            onPress={handleSubmit}
            disabled={isLoading}
            style={styles.submitButton}
          >
            {isLoading
              ? "Please wait..."
              : isRegister
                ? "Create Account"
                : "Sign In"}
          </Button>

          <View style={styles.switchRow}>
            <ThemedText type="body" style={{ color: theme.textSecondary }}>
              {isRegister ? "Already have an account?" : "Don't have an account?"}
            </ThemedText>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setIsRegister(!isRegister);
              }}
            >
              <ThemedText type="link" style={styles.switchLink}>
                {isRegister ? "Sign In" : "Create Account"}
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </KeyboardAwareScrollViewCompat>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerSection: {
    alignItems: "center",
    marginBottom: Spacing["3xl"],
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.xl,
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  subtitle: {
    textAlign: "center",
    maxWidth: 280,
  },
  form: {
    gap: Spacing.lg,
  },
  inputGroup: {},
  label: {
    marginBottom: Spacing.sm,
    fontWeight: "500",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: 16,
  },
  accountTypeRow: {
    flexDirection: "row",
    gap: Spacing.md,
  },
  accountTypeOption: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.sm,
  },
  submitButton: {
    marginTop: Spacing.md,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: Spacing.xs,
    marginTop: Spacing.md,
  },
  switchLink: {
    fontWeight: "600",
  },
});
