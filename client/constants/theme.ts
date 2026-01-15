import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#2D3E36",
    textSecondary: "#5A6B62",
    textDisabled: "#8A9A90",
    buttonText: "#FFFFFF",
    tabIconDefault: "#6B7D73",
    tabIconSelected: "#2D5A3D",
    link: "#2D5A3D",
    accent: "#A67C52",
    backgroundRoot: "#F5F2ED",
    backgroundDefault: "#FFFFFF",
    backgroundSecondary: "#EBE8E3",
    backgroundTertiary: "#E0DDD8",
    border: "#D4D1CC",
    success: "#4A7C59",
    warning: "#C4A35A",
    error: "#B85C4D",
    primary: "#2D5A3D",
    primaryLight: "#4A7C6F",
    primaryDark: "#1E3D2A",
    terracotta: "#A67C52",
    sage: "#7A9E8E",
    cream: "#F5F2ED",
    wheat: "#C4A35A",
    forest: "#2D5A3D",
    earth: "#8B6F47",
  },
  dark: {
    text: "#E8E4DF",
    textSecondary: "#B5AFA8",
    textDisabled: "#6B665F",
    buttonText: "#FFFFFF",
    tabIconDefault: "#8A857E",
    tabIconSelected: "#7A9E8E",
    link: "#7A9E8E",
    accent: "#C4A35A",
    backgroundRoot: "#1A211C",
    backgroundDefault: "#242D26",
    backgroundSecondary: "#2D382F",
    backgroundTertiary: "#364239",
    border: "#3D4A3F",
    success: "#5A8C69",
    warning: "#C4A35A",
    error: "#C86B5C",
    primary: "#4A7C6F",
    primaryLight: "#7A9E8E",
    primaryDark: "#2D5A3D",
    terracotta: "#C4A35A",
    sage: "#7A9E8E",
    cream: "#E8E4DF",
    wheat: "#C4A35A",
    forest: "#4A7C6F",
    earth: "#A67C52",
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 40,
  "5xl": 48,
  inputHeight: 48,
  buttonHeight: 52,
};

export const BorderRadius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  "2xl": 32,
  "3xl": 40,
  full: 9999,
};

export const Typography = {
  heroTitle: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: "700" as const,
  },
  h1: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: "700" as const,
  },
  h2: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "600" as const,
  },
  h3: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "600" as const,
  },
  h4: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "600" as const,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "400" as const,
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400" as const,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "400" as const,
  },
  link: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "400" as const,
  },
};

export const Shadows = {
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHover: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  fab: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
};

export const Fonts = Platform.select({
  ios: {
    sans: "system-ui",
    serif: "ui-serif",
    rounded: "ui-rounded",
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded:
      "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
