
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import BottomNav from "../../components/BottomNav";

const COLORS = {
  navy: "#172554",
  blue: "#2563EB",
  background: "#F8FAFC",
  white: "#FFFFFF",
  lightBlue: "#EFF6FF",
  text: "#1E293B",
  muted: "#64748B",
  border: "#E2E8F0",
};

type Service = {
  title: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  background: string;
  route: string;
};

const services: Service[] = [
  {
    title: "Electricity",
    description: "Understand bills, units and due dates",
    icon: "flash",
    color: "#2563EB",
    background: "#DBEAFE",
    route: "/services/electricity",
  },
  {
    title: "Water Tax",
    description: "Manage water tax and payment details",
    icon: "water",
    color: "#0891B2",
    background: "#CFFAFE",
    route: "/services/water-tax",
  },
  {
    title: "Mobile Recharge",
    description: "Explore plans and recharge information",
    icon: "phone-portrait",
    color: "#7C3AED",
    background: "#EDE9FE",
    route: "/services/recharge",
  },
];

const extraServices = [
  {
    title: "Complaints",
    description: "Register and track service complaints",
    icon: "chatbox-ellipses" as const,
    color: "#EA580C",
    background: "#FFEDD5",
    route: "/complaints",
  },
  {
    title: "Bill Insights",
    description: "Understand your usage and bill changes",
    icon: "analytics" as const,
    color: "#059669",
    background: "#D1FAE5",
    route: "/insights",
  },
];

export default function ServicesScreen() {
  const openService = (route: string) => {
    router.push(route as Href);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.background}
      />

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>MYBILLMATE</Text>
            <Text style={styles.heading}>Services</Text>
            <Text style={styles.subtitle}>
              Everything you need, in one place.
            </Text>
          </View>

          <Pressable
            style={styles.profileButton}
            onPress={() => router.push("/profile")}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
          >
            <Ionicons name="person-outline" size={22} color={COLORS.navy} />
          </Pressable>
        </View>

        {/* Voice Assistant */}
        <Pressable
          style={styles.assistantBanner}
          onPress={() => router.push("/voice-assistant" as any)}
          accessibilityRole="button"
        >
          <View style={styles.assistantIcon}>
            <Ionicons name="mic" size={24} color={COLORS.white} />
          </View>

          <View style={styles.assistantContent}>
            <Text style={styles.assistantTitle}>
              Need help with a bill?
            </Text>
            <Text style={styles.assistantDescription}>
              Ask MyBillMate Voice AI
            </Text>
          </View>

          <Ionicons
            name="arrow-forward-circle"
            size={27}
            color={COLORS.white}
          />
        </Pressable>

        {/* Main Services */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Utility Services</Text>
          <Text style={styles.sectionCaption}>3 SERVICES</Text>
        </View>

        {services.map((service) => (
          <Pressable
            key={service.title}
            style={({ pressed }) => [
              styles.serviceCard,
              pressed && styles.pressed,
            ]}
            onPress={() => openService(service.route)}
          >
            <View
              style={[
                styles.serviceIcon,
                { backgroundColor: service.background },
              ]}
            >
              <Ionicons
                name={service.icon}
                size={27}
                color={service.color}
              />
            </View>

            <View style={styles.serviceInfo}>
              <Text style={styles.serviceTitle}>{service.title}</Text>
              <Text style={styles.serviceDescription}>
                {service.description}
              </Text>
            </View>

            <Ionicons
              name="chevron-forward"
              size={21}
              color="#94A3B8"
            />
          </Pressable>
        ))}

        {/* More Services */}
        <View style={[styles.sectionHeader, { marginTop: 28 }]}>
          <Text style={styles.sectionTitle}>More Services</Text>
        </View>

        <View style={styles.extraGrid}>
          {extraServices.map((item) => (
            <Pressable
              key={item.title}
              style={({ pressed }) => [
                styles.extraCard,
                pressed && styles.pressed,
              ]}
              onPress={() => openService(item.route)}
            >
              <View
                style={[
                  styles.extraIcon,
                  { backgroundColor: item.background },
                ]}
              >
                <Ionicons
                  name={item.icon}
                  size={24}
                  color={item.color}
                />
              </View>

              <Text style={styles.extraTitle}>{item.title}</Text>
              <Text style={styles.extraDescription}>
                {item.description}
              </Text>

              <View style={styles.extraArrow}>
                <Ionicons
                  name="arrow-forward"
                  size={17}
                  color={COLORS.blue}
                />
              </View>
            </Pressable>
          ))}
        </View>

        {/* Account reminder */}
        <View style={styles.accountCard}>
          <View style={styles.accountIcon}>
            <Ionicons
              name="person-add-outline"
              size={23}
              color={COLORS.blue}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.accountTitle}>
              Connect your services
            </Text>
            <Text style={styles.accountDescription}>
              Add your account details to get personalised bill information.
            </Text>
          </View>

          <Pressable
            onPress={() => router.push("/auth/login")}
            accessibilityRole="button"
          >
            <Ionicons
              name="chevron-forward"
              size={21}
              color={COLORS.blue}
            />
          </Pressable>
        </View>

        <Text style={styles.footer}>
          MyBillMate · Your Smart Utility Companion
        </Text>
      </ScrollView>

      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 35,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 25,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 2,
    color: COLORS.blue,
    marginBottom: 5,
  },
  heading: {
    fontSize: 29,
    fontWeight: "800",
    color: COLORS.navy,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 5,
  },
  profileButton: {
    height: 45,
    width: 45,
    borderRadius: 15,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  assistantBanner: {
    backgroundColor: COLORS.navy,
    borderRadius: 19,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
  },
  assistantIcon: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  assistantContent: {
    flex: 1,
    marginLeft: 13,
  },
  assistantTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "800",
  },
  assistantDescription: {
    color: "#CBD5E1",
    fontSize: 12,
    marginTop: 5,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.navy,
  },
  sectionCaption: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: COLORS.muted,
  },
  serviceCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 15,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
  },
  serviceIcon: {
    height: 54,
    width: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  serviceInfo: {
    flex: 1,
    marginLeft: 14,
    marginRight: 8,
  },
  serviceTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: COLORS.text,
  },
  serviceDescription: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 5,
    lineHeight: 16,
  },
  extraGrid: {
    flexDirection: "row",
    gap: 12,
  },
  extraCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 160,
  },
  extraIcon: {
    height: 43,
    width: 43,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  extraTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: COLORS.text,
  },
  extraDescription: {
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 16,
    marginTop: 6,
  },
  extraArrow: {
    alignSelf: "flex-end",
    marginTop: 8,
  },
  accountCard: {
    marginTop: 25,
    backgroundColor: COLORS.lightBlue,
    borderRadius: 17,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  accountIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  accountTitle: {
    color: COLORS.navy,
    fontWeight: "800",
    fontSize: 13,
  },
  accountDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
  },
  footer: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 10,
    marginTop: 27,
  },
});
