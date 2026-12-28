import React from "react";
import { View, Text, Pressable, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, usePathname, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS } from "../constants/theme";

type TabItem = {
  key: string;
  label: string;
  route: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
};

const TABS: TabItem[] = [
  {
    key: "home",
    label: "Home",
    route: "/",
    icon: "home-outline",
    activeIcon: "home",
  },
  {
    key: "services",
    label: "Services",
    route: "/services",
    icon: "grid-outline",
    activeIcon: "grid",
  },
  {
    key: "assistant",
    label: "AI Assistant",
    route: "/voice-assistant",
    icon: "mic-outline",
    activeIcon: "mic",
  },
  {
    key: "history",
    label: "History",
    route: "/history",
    icon: "time-outline",
    activeIcon: "time",
  },
  {
    key: "profile",
    label: "Profile",
    route: "/profile",
    icon: "person-outline",
    activeIcon: "person",
  },
];

export default function BottomNav() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  const isActive = (route: string) => {
    if (route === "/") {
      return pathname === "/" || pathname === "/index";
    }
    return pathname === route || pathname.startsWith(`${route}/`);
  };

  const handlePress = (route: string) => {
    if (isActive(route)) return;
    if (route === "/voice-assistant") {
      router.push(route as Href);
      return;
    }
    router.replace(route as Href);
  };

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, Platform.OS === "ios" ? 16 : 10) },
      ]}
    >
      {TABS.map((tab) => {
        const active = isActive(tab.route);
        const isAssistant = tab.key === "assistant";

        return (
          <Pressable
            key={tab.key}
            style={({ pressed }) => [
              styles.tab,
              pressed && styles.tabPressed,
            ]}
            onPress={() => handlePress(tab.route)}
            accessibilityRole="button"
            accessibilityLabel={tab.label}
          >
            {isAssistant ? (
              <View style={[styles.aiBadge, active && styles.aiBadgeActive]}>
                <Ionicons
                  name={active ? tab.activeIcon : tab.icon}
                  size={20}
                  color={COLORS.white}
                />
              </View>
            ) : (
              <Ionicons
                name={active ? tab.activeIcon : tab.icon}
                size={21}
                color={active ? COLORS.blue : COLORS.secondaryText}
              />
            )}
            <Text
              style={[
                styles.label,
                active && styles.labelActive,
                isAssistant && styles.aiLabel,
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    paddingHorizontal: 6,
    alignItems: "flex-end",
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
    gap: 3,
  },
  tabPressed: {
    opacity: 0.7,
  },
  aiBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -12,
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  aiBadgeActive: {
    backgroundColor: COLORS.blue,
  },
  label: {
    fontSize: 10,
    fontWeight: "600",
    color: COLORS.secondaryText,
  },
  labelActive: {
    color: COLORS.blue,
    fontWeight: "800",
  },
  aiLabel: {
    color: COLORS.navy,
    fontWeight: "700",
  },
});
