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
import ScreenHeader from "../components/ScreenHeader";
import { COLORS } from "../constants/theme";
import { useAuth } from "../context/AuthContext";
import {
  getElectricityInsights,
  getWaterTaxInsights,
} from "../services/apiClient";

const SAMPLE_USAGE = [
  { label: "Sep", units: 190, amount: 820 },
  { label: "Oct", units: 220, amount: 980 },
  { label: "Nov", units: 205, amount: 910 },
  { label: "Dec", units: 245, amount: 1120 },
];

export default function InsightsScreen() {
  const { isAuthenticated } = useAuth();
  const [sampleMode, setSampleMode] = useState(false);
  const [ebSeries, setEbSeries] = useState<
    Array<{ label: string; units: number; amount: number }>
  >([]);
  const [ebSummary, setEbSummary] = useState<{
    latestAmount?: number;
    latestUnits?: number | null;
    prevAmount?: number;
    prevUnits?: number | null;
    amountDiff?: number | null;
  } | null>(null);
  const [waterTotal, setWaterTotal] = useState<number | null>(null);

  React.useEffect(() => {
    if (!isAuthenticated) return;
    Promise.all([getElectricityInsights(), getWaterTaxInsights()])
      .then(([eb, wt]) => {
        if (eb.has_data && eb.series.length > 0) {
          setEbSeries(
            eb.series.map((s) => ({
              label: s.period.slice(0, 6),
              units: s.units,
              amount: s.amount,
            }))
          );
          setEbSummary({
            latestAmount: eb.latest_bill?.amount,
            latestUnits: eb.latest_bill?.units,
            prevAmount: eb.previous_bill?.amount,
            prevUnits: eb.previous_bill?.units,
            amountDiff: eb.amount_difference,
          });
        }
        if (wt.has_data) {
          setWaterTotal(wt.total_outstanding);
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const hasRealData = ebSeries.length > 0 || waterTotal !== null;
  const activeSeries = hasRealData && !sampleMode ? ebSeries : SAMPLE_USAGE;
  const maxUnits = Math.max(...activeSeries.map((u) => u.units), 1);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          eyebrow="ANALYTICS"
          title="Bill Insights"
          icon="analytics"
          iconColor="#059669"
          iconBg="#ECFDF5"
        />

        {/* Data Mode Toggle */}
        <View style={styles.modeCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.modeTitle}>
              {sampleMode ? "Sample Data Preview" : "Your Account Data"}
            </Text>
            <Text style={styles.modeSubtitle}>
              {sampleMode
                ? "Showing clearly labelled sample charts for UI preview."
                : "No bills connected yet. Add bills or preview sample charts."}
            </Text>
          </View>
          <Pressable
            style={[styles.modeButton, sampleMode && styles.modeButtonActive]}
            onPress={() => setSampleMode((prev) => !prev)}
          >
            <Text
              style={[
                styles.modeButtonText,
                sampleMode && styles.modeButtonTextActive,
              ]}
            >
              {sampleMode ? "Clear Sample" : "Sample Preview"}
            </Text>
          </Pressable>
        </View>

        {!sampleMode && !hasRealData ? (
          <>
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Ionicons
                  name="bar-chart-outline"
                  size={30}
                  color={COLORS.blue}
                />
              </View>
              <Text style={styles.emptyTitle}>No billing insights yet</Text>
              <Text style={styles.emptyText}>
                Add your Electricity, Water Tax, or Mobile Recharge details to
                compare billing periods and track usage trends.
              </Text>

              <View style={styles.emptyActions}>
                <Pressable
                  style={styles.emptyPrimaryBtn}
                  onPress={() => router.push("/services/electricity" as Href)}
                >
                  <Text style={styles.emptyPrimaryText}>Add Electricity Bill</Text>
                </Pressable>
                <Pressable
                  style={styles.emptySecondaryBtn}
                  onPress={() => setSampleMode(true)}
                >
                  <Text style={styles.emptySecondaryText}>
                    View Sample Charts
                  </Text>
                </Pressable>
              </View>
            </View>
          </>
        ) : (
          <>
            {/* Electricity Overview */}
            <View style={styles.navyCard}>
              <View style={styles.navyTop}>
                <View>
                  <Text style={styles.navyLabel}>
                    {hasRealData && !sampleMode
                      ? "YOUR ELECTRICITY OVERVIEW"
                      : "SAMPLE · ELECTRICITY OVERVIEW"}
                  </Text>
                  <Text style={styles.navyValue}>
                    {hasRealData && !sampleMode && ebSummary
                      ? `${ebSummary.latestUnits ?? 0} kWh · ₹${ebSummary.latestAmount ?? 0}`
                      : "245 kWh · ₹1,120"}
                  </Text>
                </View>
                <View style={styles.trendBadge}>
                  <Ionicons name="trending-up" size={15} color="#FCA5A5" />
                  <Text style={styles.trendText}>
                    {hasRealData && !sampleMode && ebSummary?.amountDiff != null
                      ? `${ebSummary.amountDiff >= 0 ? "+" : ""}₹${ebSummary.amountDiff} vs prev`
                      : "+19.5% vs Nov"}
                  </Text>
                </View>
              </View>
              <Text style={styles.navyHint}>
                {hasRealData && !sampleMode
                  ? "Calculated from your saved electricity bill records."
                  : "Sample comparison against previous billing period (Nov: 205 kWh)."}
              </Text>
            </View>

            {/* Usage Trends Chart */}
            <Text style={styles.sectionTitle}>
              {hasRealData && !sampleMode
                ? "Usage & Bill Trends"
                : "Usage & Bill Trends (Sample)"}
            </Text>
            <View style={styles.chartCard}>
              <View style={styles.chartBars}>
                {activeSeries.map((item) => {
                  const heightPct = Math.round((item.units / maxUnits) * 110);
                  return (
                    <View key={item.label} style={styles.barColumn}>
                      <Text style={styles.barTopLabel}>₹{item.amount}</Text>
                      <View style={styles.barTrack}>
                        <View
                          style={[styles.barFill, { height: heightPct }]}
                        />
                      </View>
                      <Text style={styles.barBottomLabel}>{item.label}</Text>
                      <Text style={styles.barUnitsLabel}>{item.units}u</Text>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Period Comparison */}
            <Text style={styles.sectionTitle}>
              Previous Period Comparison (Sample)
            </Text>
            <View style={styles.compareCard}>
              <View style={styles.compareItem}>
                <Text style={styles.compareLabel}>Previous Period</Text>
                <Text style={styles.compareValue}>₹910</Text>
                <Text style={styles.compareSub}>205 kWh</Text>
              </View>
              <View style={styles.compareDivider} />
              <View style={styles.compareItem}>
                <Text style={styles.compareLabel}>Current Period</Text>
                <Text style={styles.compareValue}>₹1,120</Text>
                <Text style={styles.compareSub}>245 kWh</Text>
              </View>
            </View>

            {/* Water Tax & Recharge Overview */}
            <Text style={styles.sectionTitle}>
              Other Utility Overviews (Sample)
            </Text>
            <View style={styles.overviewRow}>
              <View style={styles.overviewCard}>
                <View
                  style={[styles.overviewIcon, { backgroundColor: COLORS.cyanBg }]}
                >
                  <Ionicons name="water-outline" size={21} color={COLORS.cyan} />
                </View>
                <Text style={styles.overviewTitle}>Water Tax</Text>
                <Text style={styles.overviewAmount}>₹650</Text>
                <Text style={styles.overviewMeta}>Sample Half-Yearly</Text>
              </View>

              <View style={styles.overviewCard}>
                <View
                  style={[
                    styles.overviewIcon,
                    { backgroundColor: COLORS.purpleBg },
                  ]}
                >
                  <Ionicons
                    name="phone-portrait-outline"
                    size={21}
                    color={COLORS.purple}
                  />
                </View>
                <Text style={styles.overviewTitle}>Mobile Recharge</Text>
                <Text style={styles.overviewAmount}>₹299</Text>
                <Text style={styles.overviewMeta}>Sample 28-day cycle</Text>
              </View>
            </View>
          </>
        )}

        {/* AI Insight Section */}
        <Text style={[styles.sectionTitle, { marginTop: 22 }]}>
          MyBillMate AI Insight
        </Text>
        <View style={styles.aiInsightCard}>
          <View style={styles.aiHeader}>
            <View style={styles.aiIcon}>
              <Ionicons name="sparkles" size={18} color={COLORS.white} />
            </View>
            <Text style={styles.aiHeaderText}>Smart Bill Summary</Text>
          </View>
          <Text style={styles.aiBody}>
            {sampleMode
              ? "In the sample preview, electricity usage rose by 40 kWh in December. Checking AC/heater slab rates or comparing meter readings can help keep your next bill lower."
              : "Once your utility bills are connected, MyBillMate AI will highlight sudden bill spikes, tariff slab changes, and savings tips in Tamil or English."}
          </Text>
          <Pressable
            style={styles.aiButton}
            onPress={() => router.push("/voice-assistant" as Href)}
          >
            <Ionicons name="mic" size={17} color={COLORS.white} />
            <Text style={styles.aiButtonText}>Ask MyBillMate AI</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 20, paddingBottom: 36 },
  modeCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },
  modeTitle: { color: COLORS.navy, fontSize: 13, fontWeight: "800" },
  modeSubtitle: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
  modeButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.lightBlue,
    borderWidth: 1,
    borderColor: COLORS.blue,
  },
  modeButtonActive: { backgroundColor: COLORS.blue },
  modeButtonText: { color: COLORS.blue, fontSize: 11, fontWeight: "800" },
  modeButtonTextActive: { color: COLORS.white },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 19,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: COLORS.lightBlue,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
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
  navyCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
  },
  navyTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  navyLabel: {
    color: "#BFDBFE",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  navyValue: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: "800",
    marginTop: 6,
  },
  trendBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#293D6B",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 9,
  },
  trendText: { color: "#FCA5A5", fontSize: 11, fontWeight: "700" },
  navyHint: { color: "#CBD5E1", fontSize: 11, marginTop: 12 },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 11,
  },
  chartCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },
  chartBars: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 170,
  },
  barColumn: { flex: 1, alignItems: "center" },
  barTopLabel: {
    color: COLORS.navy,
    fontSize: 10,
    fontWeight: "700",
    marginBottom: 6,
  },
  barTrack: {
    width: 28,
    height: 115,
    backgroundColor: COLORS.lightBlue,
    borderRadius: 8,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  barFill: {
    width: "100%",
    backgroundColor: COLORS.blue,
    borderRadius: 8,
  },
  barBottomLabel: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 7,
  },
  barUnitsLabel: { color: COLORS.muted, fontSize: 10, marginTop: 2 },
  compareCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  compareItem: { flex: 1, alignItems: "center" },
  compareLabel: { color: COLORS.muted, fontSize: 11, fontWeight: "600" },
  compareValue: {
    color: COLORS.navy,
    fontSize: 20,
    fontWeight: "800",
    marginTop: 5,
  },
  compareSub: { color: COLORS.blue, fontSize: 11, fontWeight: "700", marginTop: 3 },
  compareDivider: { width: 1, height: 48, backgroundColor: COLORS.border },
  overviewRow: { flexDirection: "row", gap: 12 },
  overviewCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  overviewIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  overviewTitle: { color: COLORS.navy, fontSize: 13, fontWeight: "700" },
  overviewAmount: {
    color: COLORS.navy,
    fontSize: 19,
    fontWeight: "800",
    marginTop: 5,
  },
  overviewMeta: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  aiInsightCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 19,
    padding: 18,
  },
  aiHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  aiIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  aiHeaderText: { color: COLORS.white, fontSize: 15, fontWeight: "800" },
  aiBody: {
    color: "#CBD5E1",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 12,
  },
  aiButton: {
    marginTop: 14,
    height: 45,
    borderRadius: 12,
    backgroundColor: COLORS.blue,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  aiButtonText: { color: COLORS.white, fontSize: 13, fontWeight: "800" },
});
