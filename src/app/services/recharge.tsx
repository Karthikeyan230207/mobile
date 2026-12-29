
import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  StyleSheet,
  StatusBar,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { createUtilityAccount } from "../../services/apiClient";

const C = {
  navy: "#172554",
  blue: "#2563EB",
  purple: "#7C3AED",
  bg: "#F8FAFC",
  white: "#FFFFFF",
  light: "#EFF6FF",
  text: "#1E293B",
  muted: "#64748B",
  border: "#E2E8F0",
};

const operators = ["Jio", "Airtel", "Vi", "BSNL"];
const circles = ["Tamil Nadu", "Chennai", "Karnataka", "Kerala", "Other"];

export default function RechargeScreen() {
  const { isAuthenticated, accounts, refreshUserData } = useAuth();
  const [mobile, setMobile] = useState("");
  const [operator, setOperator] = useState("");
  const [circle, setCircle] = useState("");
  const [savedNumber, setSavedNumber] = useState("");
  const [planCategory, setPlanCategory] = useState<"Popular" | "Data" | "Validity">("Popular");
  const [history, setHistory] = useState<
    Array<{ id: string; number: string; operator: string; circle: string }>
  >([]);

  React.useEffect(() => {
    if (!isAuthenticated) return;
    const mobileAccts = accounts.filter((a) => a.utility_type === "Mobile");
    if (mobileAccts.length > 0) {
      setHistory(
        mobileAccts.map((a) => ({
          id: a.id,
          number: a.consumer_number,
          operator: "Linked",
          circle: "Account",
        }))
      );
    }
  }, [isAuthenticated, accounts]);

  const handleContinue = async () => {
    if (!/^[6-9]\d{9}$/.test(mobile)) {
      Alert.alert("Invalid mobile number", "Enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (!operator || !circle) {
      Alert.alert("Missing details", "Please select your operator and circle.");
      return;
    }

    if (isAuthenticated) {
      try {
        const exists = accounts.some(
          (a) => a.utility_type === "Mobile" && a.consumer_number === mobile
        );
        if (!exists) {
          await createUtilityAccount("Mobile", mobile);
          await refreshUserData();
        }
      } catch {
        // Keep UI flow smooth
      }
    }

    setSavedNumber(mobile);
    setHistory((prev) => [
      { id: String(Date.now()), number: mobile, operator, circle },
      ...prev.slice(0, 4),
    ]);
    Alert.alert(
      isAuthenticated ? "Mobile number linked" : "Details saved for preview",
      isAuthenticated
        ? "Your mobile number is linked to your account. Live plan fetching requires operator API integration."
        : "Your recharge details are ready. Live plan fetching will be connected in the backend phase."
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={C.navy} />
          </Pressable>

          <View style={{ flex: 1, marginLeft: 13 }}>
            <Text style={styles.eyebrow}>UTILITY DEPARTMENT</Text>
            <Text style={styles.heading}>Mobile Recharge</Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="phone-portrait" size={23} color={C.purple} />
          </View>
        </View>

        {/* Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerIcon}>
            <Ionicons name="phone-portrait" size={27} color={C.white} />
          </View>
          <Text style={styles.bannerTitle}>Stay connected, effortlessly.</Text>
          <Text style={styles.bannerSubtitle}>
            Find recharge information and understand your mobile plans with MyBillMate.
          </Text>
        </View>

        {/* Number entry */}
        <Text style={styles.sectionTitle}>Mobile Details</Text>

        <View style={styles.formCard}>
          <Text style={styles.label}>Mobile Number</Text>
          <View style={styles.phoneInput}>
            <Text style={styles.countryCode}>+91</Text>
            <View style={styles.inputDivider} />
            <TextInput
              style={styles.numberInput}
              placeholder="Enter 10-digit number"
              placeholderTextColor="#94A3B8"
              keyboardType="number-pad"
              maxLength={10}
              value={mobile}
              onChangeText={setMobile}
            />
          </View>

          <Text style={styles.label}>Select Operator</Text>
          <View style={styles.optionGrid}>
            {operators.map((item) => (
              <Pressable
                key={item}
                onPress={() => setOperator(item)}
                style={[
                  styles.option,
                  operator === item && styles.selectedOption,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    operator === item && styles.selectedOptionText,
                  ]}
                >
                  {item}
                </Text>
                {operator === item && (
                  <Ionicons name="checkmark-circle" size={16} color={C.blue} />
                )}
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Select Circle</Text>
          <View style={styles.circleGrid}>
            {circles.map((item) => (
              <Pressable
                key={item}
                onPress={() => setCircle(item)}
                style={[
                  styles.circleOption,
                  circle === item && styles.selectedOption,
                ]}
              >
                <Text
                  style={[
                    styles.optionText,
                    circle === item && styles.selectedOptionText,
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable style={styles.continueButton} onPress={handleContinue}>
            <Text style={styles.continueText}>Continue</Text>
            <Ionicons name="arrow-forward" size={19} color={C.white} />
          </Pressable>
        </View>

        {/* Saved preview */}
        {savedNumber ? (
          <View style={styles.savedCard}>
            <View style={styles.savedIcon}>
              <Ionicons name="checkmark-circle" size={22} color="#16A34A" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.savedTitle}>Recharge details entered</Text>
              <Text style={styles.savedText}>
                +91 {savedNumber} · {operator} · {circle}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Plan access */}
        <Text style={[styles.sectionTitle, { marginTop: 27 }]}>
          Recharge Plans
        </Text>

        <View style={styles.planTabs}>
          {(["Popular", "Data", "Validity"] as const).map((tab) => (
            <Pressable
              key={tab}
              onPress={() => setPlanCategory(tab)}
              style={[
                styles.planTab,
                planCategory === tab && styles.planTabActive,
              ]}
            >
              <Text
                style={[
                  styles.planTabText,
                  planCategory === tab && styles.planTabTextActive,
                ]}
              >
                {tab}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.planCard}>
          <View style={styles.planIcon}>
            <Ionicons name="pricetags-outline" size={24} color={C.blue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.planTitle}>
              {operator ? `${operator} ${planCategory} Plans` : `Explore ${planCategory} Plans`}
            </Text>
            <Text style={styles.planDescription}>
              Validity, daily data quota, and voice benefits will appear here once the recharge provider API is connected.
            </Text>
          </View>
          <Ionicons name="time-outline" size={20} color={C.muted} />
        </View>

        <View style={styles.planPlaceholderRow}>
          <View style={styles.planPlaceholderBox}>
            <Text style={styles.placeholderLabel}>VALIDITY</Text>
            <Text style={styles.placeholderValue}>Pending API</Text>
          </View>
          <View style={styles.planPlaceholderBox}>
            <Text style={styles.placeholderLabel}>DATA</Text>
            <Text style={styles.placeholderValue}>Pending API</Text>
          </View>
        </View>

        <Text style={styles.infoNote}>
          Live plan information will be fetched from the recharge provider after API integration.
        </Text>

        {/* Recharge History */}
        <Text style={[styles.sectionTitle, { marginTop: 25 }]}>
          Recharge History
        </Text>

        <View style={styles.historyCard}>
          {history.length === 0 ? (
            <View style={styles.historyEmpty}>
              <Ionicons name="receipt-outline" size={28} color="#94A3B8" />
              <Text style={styles.historyEmptyTitle}>No recharge history yet</Text>
              <Text style={styles.historyEmptyText}>
                Saved numbers and recharge records will appear here.
              </Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {history.map((item) => (
                <View key={item.id} style={styles.historyItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.historyNumber}>+91 {item.number}</Text>
                    <Text style={styles.historyMeta}>
                      {item.operator} · {item.circle}
                    </Text>
                  </View>
                  <Text style={styles.historyTag}>Preview</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* AI Assistant */}
        <Pressable
          style={styles.aiCard}
          onPress={() =>
            router.push({
              pathname: "/voice-assistant",
              params: { service: "recharge" },
            } as Href)
          }
        >
          <View style={styles.aiIcon}>
            <Ionicons name="mic" size={25} color={C.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.aiTitle}>Ask MyBillMate AI</Text>
            <Text style={styles.aiSubtitle}>
              Ask about plans, validity, data and recharge options.
            </Text>
          </View>
          <Ionicons name="arrow-forward-circle" size={27} color={C.white} />
        </Pressable>

        {/* Help */}
        <View style={styles.helpCard}>
          <Ionicons name="shield-checkmark-outline" size={22} color={C.blue} />
          <View style={{ flex: 1 }}>
            <Text style={styles.helpTitle}>Your number, your control</Text>
            <Text style={styles.helpText}>
              Recharge details are not submitted or paid from this screen.
            </Text>
          </View>
        </View>

        <Text style={styles.footer}>MyBillMate · Mobile Services</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { padding: 21, paddingBottom: 35 },
  header: { flexDirection: "row", alignItems: "center", marginBottom: 23 },
  back: {
    width: 43, height: 43, borderRadius: 14, backgroundColor: C.white,
    borderWidth: 1, borderColor: C.border, alignItems: "center", justifyContent: "center",
  },
  eyebrow: { fontSize: 9, fontWeight: "800", color: C.purple, letterSpacing: 1.5 },
  heading: { fontSize: 21, fontWeight: "800", color: C.navy, marginTop: 3 },
  headerIcon: {
    height: 45, width: 45, borderRadius: 15, backgroundColor: "#EDE9FE",
    alignItems: "center", justifyContent: "center",
  },
  banner: {
    backgroundColor: C.navy, borderRadius: 21, padding: 20, marginBottom: 27,
  },
  bannerIcon: {
    width: 48, height: 48, borderRadius: 15, backgroundColor: C.purple,
    alignItems: "center", justifyContent: "center", marginBottom: 15,
  },
  bannerTitle: { color: C.white, fontSize: 18, fontWeight: "800" },
  bannerSubtitle: { color: "#CBD5E1", fontSize: 12, lineHeight: 19, marginTop: 7 },
  sectionTitle: { color: C.navy, fontSize: 17, fontWeight: "800", marginBottom: 13 },
  formCard: {
    backgroundColor: C.white, borderRadius: 19, padding: 17,
    borderWidth: 1, borderColor: C.border,
  },
  label: { color: C.text, fontSize: 12, fontWeight: "700", marginBottom: 9, marginTop: 7 },
  phoneInput: {
    height: 52, borderRadius: 12, borderWidth: 1, borderColor: C.border,
    flexDirection: "row", alignItems: "center", paddingHorizontal: 13,
    backgroundColor: C.bg, marginBottom: 17,
  },
  countryCode: { color: C.navy, fontSize: 14, fontWeight: "800" },
  inputDivider: { width: 1, height: 24, backgroundColor: C.border, marginHorizontal: 12 },
  numberInput: { flex: 1, color: C.text, fontSize: 14 },
  optionGrid: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginBottom: 17 },
  option: {
    minWidth: "21%", paddingHorizontal: 12, height: 42, borderRadius: 11,
    borderWidth: 1, borderColor: C.border, alignItems: "center",
    justifyContent: "center", flexDirection: "row", gap: 5,
  },
  selectedOption: { backgroundColor: C.light, borderColor: C.blue },
  optionText: { color: C.muted, fontSize: 12, fontWeight: "600" },
  selectedOptionText: { color: C.blue, fontWeight: "800" },
  circleGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  circleOption: {
    paddingHorizontal: 12, paddingVertical: 11, borderRadius: 10,
    borderWidth: 1, borderColor: C.border,
  },
  continueButton: {
    height: 51, borderRadius: 13, backgroundColor: C.blue,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9,
  },
  continueText: { color: C.white, fontSize: 14, fontWeight: "800" },
  savedCard: {
    backgroundColor: "#F0FDF4", borderRadius: 15, padding: 14,
    marginTop: 14, flexDirection: "row", alignItems: "center", gap: 11,
    borderWidth: 1, borderColor: "#BBF7D0",
  },
  savedIcon: {
    width: 39, height: 39, borderRadius: 12, backgroundColor: C.white,
    alignItems: "center", justifyContent: "center",
  },
  savedTitle: { color: "#166534", fontSize: 12, fontWeight: "800" },
  savedText: { color: C.muted, fontSize: 11, marginTop: 4 },
  planCard: {
    backgroundColor: C.white, borderRadius: 17, padding: 15,
    flexDirection: "row", alignItems: "center", gap: 12,
    borderWidth: 1, borderColor: C.border,
  },
  planIcon: {
    width: 46, height: 46, borderRadius: 14, backgroundColor: C.light,
    alignItems: "center", justifyContent: "center",
  },
  planTitle: { color: C.text, fontSize: 13, fontWeight: "800" },
  planDescription: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 5 },
  infoNote: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 9 },
  planTabs: { flexDirection: "row", gap: 8, marginBottom: 12 },
  planTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
  },
  planTabActive: {
    backgroundColor: C.light,
    borderColor: C.blue,
  },
  planTabText: { color: C.muted, fontSize: 12, fontWeight: "600" },
  planTabTextActive: { color: C.blue, fontWeight: "800" },
  planPlaceholderRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  planPlaceholderBox: {
    flex: 1,
    backgroundColor: C.white,
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: C.border,
  },
  placeholderLabel: {
    color: C.muted,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  placeholderValue: {
    color: C.navy,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 4,
  },
  historyCard: {
    backgroundColor: C.white,
    borderRadius: 17,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  historyEmpty: { alignItems: "center", paddingVertical: 18 },
  historyEmptyTitle: { color: C.text, fontSize: 13, fontWeight: "700", marginTop: 8 },
  historyEmptyText: { color: C.muted, fontSize: 11, textAlign: "center", marginTop: 4 },
  historyItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: C.bg,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  historyNumber: { color: C.navy, fontSize: 13, fontWeight: "700" },
  historyMeta: { color: C.muted, fontSize: 11, marginTop: 3 },
  historyTag: {
    color: C.purple,
    fontSize: 10,
    fontWeight: "800",
    backgroundColor: "#EDE9FE",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  aiCard: {
    backgroundColor: C.navy, borderRadius: 18, padding: 17, marginTop: 23,
    flexDirection: "row", alignItems: "center", gap: 12,
  },
  aiIcon: {
    width: 47, height: 47, borderRadius: 15, backgroundColor: C.purple,
    alignItems: "center", justifyContent: "center",
  },
  aiTitle: { color: C.white, fontSize: 14, fontWeight: "800" },
  aiSubtitle: { color: "#CBD5E1", fontSize: 10, lineHeight: 16, marginTop: 5 },
  helpCard: {
    backgroundColor: C.light, borderRadius: 15, padding: 15,
    flexDirection: "row", alignItems: "center", gap: 12, marginTop: 16,
  },
  helpTitle: { color: C.navy, fontSize: 12, fontWeight: "800" },
  helpText: { color: C.muted, fontSize: 10, lineHeight: 16, marginTop: 4 },
  footer: { textAlign: "center", color: "#94A3B8", fontSize: 10, marginTop: 25 },
});
