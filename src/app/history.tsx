import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import BottomNav from "../components/BottomNav";
import { COLORS } from "../constants/theme";
import { useAuth } from "../context/AuthContext";
import {
  getBillHistory,
  getMeterHistory,
  listComplaints,
} from "../services/apiClient";

type FilterType =
  | "All"
  | "Electricity"
  | "Water Tax"
  | "Mobile Recharge"
  | "Complaints"
  | "Voice AI";

type ActivityItem = {
  id: string;
  department: Exclude<FilterType, "All">;
  title: string;
  subtitle: string;
  date: string;
  amount?: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBg: string;
};

const FILTERS: FilterType[] = [
  "All",
  "Electricity",
  "Water Tax",
  "Mobile Recharge",
  "Complaints",
  "Voice AI",
];

const SAMPLE_ACTIVITIES: ActivityItem[] = [
  {
    id: "1",
    department: "Electricity",
    title: "Sample EB Bill Entry",
    subtitle: "Consumer #0942817 · 245 kWh",
    date: "Sample Record",
    amount: "₹1,120",
    icon: "flash",
    iconColor: COLORS.blue,
    iconBg: COLORS.lightBlue,
  },
  {
    id: "2",
    department: "Water Tax",
    title: "Sample Water Tax Assessment",
    subtitle: "Assessment #WT-44109",
    date: "Sample Record",
    amount: "₹650",
    icon: "water",
    iconColor: COLORS.cyan,
    iconBg: COLORS.cyanBg,
  },
  {
    id: "3",
    department: "Mobile Recharge",
    title: "Sample Recharge Lookup",
    subtitle: "Jio · Tamil Nadu",
    date: "Sample Record",
    icon: "phone-portrait",
    iconColor: COLORS.purple,
    iconBg: COLORS.purpleBg,
  },
  {
    id: "4",
    department: "Complaints",
    title: "Sample Complaint Logged",
    subtitle: "Electricity · High Bill / Wrong Reading",
    date: "Sample Record",
    icon: "chatbox-ellipses",
    iconColor: "#DB2777",
    iconBg: "#FDF2F8",
  },
  {
    id: "5",
    department: "Voice AI",
    title: "Sample Voice AI Query",
    subtitle: "Asked about electricity tariff calculation",
    date: "Sample Record",
    icon: "mic",
    iconColor: COLORS.navy,
    iconBg: COLORS.softBlue,
  },
];

export default function HistoryScreen() {
  const { isAuthenticated } = useAuth();
  const [selectedFilter, setSelectedFilter] = useState<FilterType>("All");
  const [showSample, setShowSample] = useState(false);
  const [realActivities, setRealActivities] = useState<ActivityItem[]>([]);

  React.useEffect(() => {
    if (!isAuthenticated) {
      setRealActivities([]);
      return;
    }
    Promise.all([getBillHistory(), getMeterHistory(), listComplaints()])
      .then(([billsRes, meterRes, complaintsRes]) => {
        const list: ActivityItem[] = [];
        for (const b of billsRes.bills || []) {
          const isWater = b.utility_type === "Water";
          list.push({
            id: `bill-${b.id}`,
            department: isWater ? "Water Tax" : "Electricity",
            title: `${b.utility_type || "Utility"} Bill · ${b.period}`,
            subtitle: `Due ${b.due_date} · ${b.status}`,
            date: b.due_date,
            amount: `₹${b.amount}`,
            icon: isWater ? "water" : "flash",
            iconColor: isWater ? COLORS.cyan : COLORS.blue,
            iconBg: isWater ? COLORS.cyanBg : COLORS.lightBlue,
          });
        }
        for (const m of meterRes.meter_checks || []) {
          list.push({
            id: `meter-${m.id}`,
            department: "Electricity",
            title: `Meter Check · ${m.result}`,
            subtitle: `Reading: ${m.extracted_reading ?? "Pending"}`,
            date: m.created_at.slice(0, 10),
            icon: "camera",
            iconColor: COLORS.blue,
            iconBg: COLORS.lightBlue,
          });
        }
        for (const c of complaintsRes.complaints || []) {
          list.push({
            id: `cmp-${c.id}`,
            department: "Complaints",
            title: "Complaint Draft",
            subtitle: c.draft_text,
            date: c.created_at.slice(0, 10),
            icon: "chatbox-ellipses",
            iconColor: "#DB2777",
            iconBg: "#FDF2F8",
          });
        }
        setRealActivities(list);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const items = showSample ? SAMPLE_ACTIVITIES : realActivities;
  const filtered =
    selectedFilter === "All"
      ? items
      : items.filter((item) => item.department === selectedFilter);

  const clearFilters = () => {
    setSelectedFilter("All");
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>ACTIVITY LOG</Text>
            <Text style={styles.heading}>History</Text>
            <Text style={styles.subtitle}>
              Bills, recharges, complaints and Voice AI sessions.
            </Text>
          </View>
          <Pressable
            style={[styles.sampleBtn, showSample && styles.sampleBtnActive]}
            onPress={() => setShowSample((prev) => !prev)}
          >
            <Text
              style={[
                styles.sampleBtnText,
                showSample && styles.sampleBtnTextActive,
              ]}
            >
              {showSample ? "Hide Sample" : "Sample"}
            </Text>
          </Pressable>
        </View>

        {/* Department Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {FILTERS.map((filter) => (
            <Pressable
              key={filter}
              onPress={() => setSelectedFilter(filter)}
              style={[
                styles.filterChip,
                selectedFilter === filter && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  selectedFilter === filter && styles.filterTextActive,
                ]}
              >
                {filter}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {selectedFilter !== "All" && (
          <View style={styles.activeFilterBar}>
            <Text style={styles.activeFilterText}>
              Showing: {selectedFilter}
            </Text>
            <Pressable onPress={clearFilters}>
              <Text style={styles.clearFilterText}>Clear filters</Text>
            </Pressable>
          </View>
        )}

        {/* Activity List */}
        {filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons name="time-outline" size={30} color={COLORS.blue} />
            </View>
            <Text style={styles.emptyTitle}>
              {selectedFilter === "All"
                ? "No activity history yet"
                : `No ${selectedFilter} activity`}
            </Text>
            <Text style={styles.emptyText}>
              Your bill entries, recharges, complaints, and Voice AI
              conversations will appear here once synced with your account.
            </Text>

            <View style={styles.emptyActions}>
              {selectedFilter !== "All" ? (
                <Pressable
                  style={styles.emptyPrimaryBtn}
                  onPress={clearFilters}
                >
                  <Text style={styles.emptyPrimaryText}>Clear Filters</Text>
                </Pressable>
              ) : (
                <Pressable
                  style={styles.emptyPrimaryBtn}
                  onPress={() => router.push("/voice-assistant" as Href)}
                >
                  <Text style={styles.emptyPrimaryText}>Ask Voice AI</Text>
                </Pressable>
              )}
              <Pressable
                style={styles.emptySecondaryBtn}
                onPress={() => setShowSample(true)}
              >
                <Text style={styles.emptySecondaryText}>Preview Sample</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={{ gap: 11 }}>
            {filtered.map((item) => (
              <View key={item.id} style={styles.activityCard}>
                <View
                  style={[
                    styles.activityIcon,
                    { backgroundColor: item.iconBg },
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={21}
                    color={item.iconColor}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.activityTitle}>{item.title}</Text>
                  <Text style={styles.activitySub}>{item.subtitle}</Text>
                  <Text style={styles.activityDate}>
                    {item.department} · {item.date}
                  </Text>
                </View>

                {item.amount ? (
                  <Text style={styles.activityAmount}>{item.amount}</Text>
                ) : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 20, paddingBottom: 32 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 18,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.6,
    color: COLORS.blue,
    marginBottom: 4,
  },
  heading: { fontSize: 28, fontWeight: "800", color: COLORS.navy },
  subtitle: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
  sampleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.lightBlue,
    borderWidth: 1,
    borderColor: COLORS.blue,
  },
  sampleBtnActive: { backgroundColor: COLORS.blue },
  sampleBtnText: { color: COLORS.blue, fontSize: 11, fontWeight: "800" },
  sampleBtnTextActive: { color: COLORS.white },
  filterRow: { gap: 8, paddingBottom: 14 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  filterText: { color: COLORS.muted, fontSize: 12, fontWeight: "600" },
  filterTextActive: { color: COLORS.white, fontWeight: "800" },
  activeFilterBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  activeFilterText: { color: COLORS.navy, fontSize: 12, fontWeight: "700" },
  clearFilterText: { color: COLORS.blue, fontSize: 12, fontWeight: "800" },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 19,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 6,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.lightBlue,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: { color: COLORS.navy, fontSize: 16, fontWeight: "800" },
  emptyText: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
    marginTop: 6,
  },
  emptyActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
    width: "100%",
  },
  emptyPrimaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyPrimaryText: { color: COLORS.white, fontSize: 12, fontWeight: "700" },
  emptySecondaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.lightBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  emptySecondaryText: { color: COLORS.blue, fontSize: 12, fontWeight: "700" },
  activityCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  activityIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  activityTitle: { color: COLORS.navy, fontSize: 14, fontWeight: "800" },
  activitySub: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
  activityDate: {
    color: COLORS.blue,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 4,
  },
  activityAmount: { color: COLORS.navy, fontSize: 15, fontWeight: "800" },
});
