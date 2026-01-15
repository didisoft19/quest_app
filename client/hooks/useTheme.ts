import { Colors } from "@/constants/theme";
import { useThemeContext } from "@/context/ThemeContext";

export function useTheme() {
  const { colorScheme, themeMode, setThemeMode, toggleTheme } = useThemeContext();
  const isDark = colorScheme === "dark";
  const theme = Colors[colorScheme];

  return {
    theme,
    isDark,
    colorScheme,
    themeMode,
    setThemeMode,
    toggleTheme,
  };
}
