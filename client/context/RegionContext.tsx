import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Region {
  id: number;
  name: string;
  description?: string;
  imageUrl?: string;
}

interface RegionContextType {
  selectedRegion: Region | null;
  regions: Region[];
  setSelectedRegion: (region: Region) => void;
  setRegions: (regions: Region[]) => void;
  isLoading: boolean;
}

const RegionContext = createContext<RegionContextType | undefined>(undefined);

const SELECTED_REGION_KEY = "@quest_selected_region";

export function RegionProvider({ children }: { children: ReactNode }) {
  const [selectedRegion, setSelectedRegionState] = useState<Region | null>(null);
  const [regions, setRegions] = useState<Region[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSavedRegion();
  }, []);

  const loadSavedRegion = async () => {
    try {
      const savedRegion = await AsyncStorage.getItem(SELECTED_REGION_KEY);
      if (savedRegion) {
        setSelectedRegionState(JSON.parse(savedRegion));
      }
    } catch (error) {
      console.error("Error loading saved region:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const setSelectedRegion = async (region: Region) => {
    setSelectedRegionState(region);
    try {
      await AsyncStorage.setItem(SELECTED_REGION_KEY, JSON.stringify(region));
    } catch (error) {
      console.error("Error saving region:", error);
    }
  };

  return (
    <RegionContext.Provider
      value={{
        selectedRegion,
        regions,
        setSelectedRegion,
        setRegions,
        isLoading,
      }}
    >
      {children}
    </RegionContext.Provider>
  );
}

export function useRegion() {
  const context = useContext(RegionContext);
  if (!context) {
    throw new Error("useRegion must be used within a RegionProvider");
  }
  return context;
}
