import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { COLORS } from "../constants/theme";

type ScreenHeaderProps = {
  eyebrow?: string;
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  iconBg?: string;
  fallbackRoute?: string;
  rightElement?: React.ReactNode;
};

export default function ScreenHeader({
  eyebrow,
  title,
  icon,
  iconColor = COLORS.blue,
  iconBg = COLORS.lightBlue,
  fallbackRoute = "/",
  rightElement,
}: ScreenHeaderProps) {
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(fallbackRoute as Href);
    }
  };

  return (
    <View style={styles.header}>
      <Pressable
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        onPress={handleBack}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Ionicons name="arrow-back" size={21} color={COLORS.navy} />
      </Pressable>

      <View style={styles.titleBlock}>
        {eyebrow ? (
          <Text style={[styles.eyebrow, { color: iconColor }]}>{eyebrow}</Text>
        ) : null}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>

      {rightElement ? (
        rightElement
      ) : icon ? (
        <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
          <Ionicons name={icon} size={22} color={iconColor} />
        </View>
      ) : (
        <View style={styles.spacer} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.75,
  },
  titleBlock: {
    flex: 1,
    marginLeft: 13,
    marginRight: 8,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.4,
    marginBottom: 2,
  },
  title: {
    fontSize: 21,
    fontWeight: "800",
    color: COLORS.navy,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  spacer: {
    width: 42,
  },
});
