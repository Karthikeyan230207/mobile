
import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  StatusBar,
  Modal,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import {
  createBill,
  createUtilityAccount,
  getBillHistory,
} from "../../services/apiClient";

const C = {
  navy: "#172554",
  blue: "#2563EB",
  bg: "#F8FAFC",
  white: "#FFFFFF",
  light: "#EFF6FF",
  text: "#1E293B",
  muted: "#64748B",
  border: "#E2E8F0",
  green: "#16A34A",
};

export default function ElectricityScreen() {
  const { isAuthenticated, accounts, refreshUserData } = useAuth();
  const [modalVisible, setModalVisible] = useState(false);
  const [consumerNumber, setConsumerNumber] = useState("");
  const [billingPeriod, setBillingPeriod] = useState("");
  const [previousReading, setPreviousReading] = useState("");
  const [currentReading, setCurrentReading] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [lastPayment, setLastPayment] = useState("");

  const [bill, setBill] = useState<{
    consumerNumber: string;
    billingPeriod: string;
    previousReading: string;
    currentReading: string;
    billAmount: string;
    dueDate: string;
    lastPayment: string;
  } | null>(null);

  const [history, setHistory] = useState<
    Array<{
      id: string;
      period: string;
      amount: string;
      units: number;
      dueDate: string;
    }>
  >([]);

  React.useEffect(() => {
    if (!isAuthenticated) return;
    getBillHistory("Electricity")
      .then((res) => {
        const bills = res.bills || [];
        if (bills.length > 0) {
          const latest = bills[0];
          setBill({
            consumerNumber: latest.consumer_number || "",
            billingPeriod: latest.period,
            previousReading: String(latest.previous_reading ?? ""),
            currentReading: String(latest.current_reading ?? ""),
            billAmount: String(latest.amount),
            dueDate: latest.due_date,
            lastPayment: latest.status === "Paid" ? String(latest.amount) : "",
          });
          setHistory(
            bills.map((b) => ({
              id: b.id,
              period: b.period,
              amount: String(b.amount),
              units: Number(b.units ?? 0),
              dueDate: b.due_date,
            }))
          );
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const units =
    bill &&
    Number(bill.currentReading) >= Number(bill.previousReading)
      ? Number(bill.currentReading) - Number(bill.previousReading)
      : null;

  const saveBillPreview = async () => {
    if (
      !consumerNumber.trim() ||
      !previousReading.trim() ||
      !currentReading.trim() ||
      !billAmount.trim() ||
      !dueDate.trim()
    ) {
      Alert.alert("Missing details", "Please fill in all the fields.");
      return;
    }

    if (
      !/^\d+$/.test(consumerNumber) ||
      !Number.isFinite(Number(previousReading)) ||
      !Number.isFinite(Number(currentReading)) ||
      !Number.isFinite(Number(billAmount)) ||
      Number(currentReading) < Number(previousReading) ||
      Number(billAmount) < 0
    ) {
      Alert.alert("Invalid details", "Please check the values you entered.");
      return;
    }

    const computedUnits = Number(currentReading) - Number(previousReading);
    const periodLabel = billingPeriod.trim() || "Current Cycle";

    if (isAuthenticated) {
      try {
        let acct = accounts.find(
          (a) =>
            a.utility_type === "Electricity" &&
            a.consumer_number === consumerNumber.trim()
        );
        if (!acct) {
          const createdAcct = await createUtilityAccount(
            "Electricity",
            consumerNumber.trim()
          );
          acct = createdAcct.account;
        }
        const isoDue = /^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())
          ? dueDate.trim()
          : new Date().toISOString().slice(0, 10);

        const createdBill = await createBill({
          account_id: acct.id,
          period: periodLabel,
          previous_reading: Number(previousReading),
          current_reading: Number(currentReading),
          units: computedUnits,
          amount: Number(billAmount),
          due_date: isoDue,
          status: "Unpaid",
        });

        await refreshUserData();
        setHistory((prev) => [
          {
            id: createdBill.bill.id,
            period: createdBill.bill.period,
            amount: String(createdBill.bill.amount),
            units: Number(createdBill.bill.units ?? computedUnits),
            dueDate: createdBill.bill.due_date,
          },
          ...prev,
        ]);
      } catch (err: any) {
        Alert.alert("Save error", err?.message || "Could not save to backend.");
        return;
      }
    } else {
      setHistory((prev) => [
        {
          id: String(Date.now()),
          period: periodLabel,
          amount: billAmount,
          units: computedUnits,
          dueDate,
        },
        ...prev,
      ]);
    }

    setBill({
      consumerNumber,
      billingPeriod: periodLabel,
      previousReading,
      currentReading,
      billAmount,
      dueDate,
      lastPayment: lastPayment.trim(),
    });

    setModalVisible(false);
    Alert.alert(
      isAuthenticated ? "Bill saved" : "Preview updated",
      isAuthenticated
        ? "Your electricity bill has been saved to your MyBillMate account."
        : "These details are stored only in this screen's temporary state. Log in to save permanently."
    );
  };

  const openMeterCheck = () => {
    Alert.alert(
      "Meter verification",
      "Meter photo upload and reading comparison will be connected in the next implementation phase."
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.back} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color={C.navy} />
          </Pressable>

          <View style={{ flex: 1, marginLeft: 13 }}>
            <Text style={styles.eyebrow}>UTILITY DEPARTMENT</Text>
            <Text style={styles.heading}>Electricity Bill</Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="flash" size={23} color={C.blue} />
          </View>
        </View>

        {/* Bill Summary */}
        <View style={styles.billCard}>
          <View style={styles.billCardTop}>
            <View>
              <Text style={styles.cardLabel}>
                {bill ? "BILL AMOUNT" : "YOUR ELECTRICITY ACCOUNT"}
              </Text>
              <Text style={styles.amount}>
                {bill ? `₹${bill.billAmount}` : "Not added yet"}
              </Text>
            </View>

            <View style={styles.flashCircle}>
              <Ionicons name="flash" size={26} color={C.white} />
            </View>
          </View>

          <View style={styles.cardDivider} />

          {bill ? (
            <>
              <View style={styles.billInfoRow}>
                <Text style={styles.whiteMuted}>Consumer Number</Text>
                <Text style={styles.whiteValue}>{bill.consumerNumber}</Text>
              </View>
              <View style={styles.billInfoRow}>
                <Text style={styles.whiteMuted}>Billing Period</Text>
                <Text style={styles.whiteValue}>{bill.billingPeriod}</Text>
              </View>
              <View style={styles.billInfoRow}>
                <Text style={styles.whiteMuted}>Due Date</Text>
                <Text style={styles.whiteValue}>{bill.dueDate}</Text>
              </View>
              <View style={styles.billInfoRow}>
                <Text style={styles.whiteMuted}>Units Consumed</Text>
                <Text style={styles.whiteValue}>
                  {units !== null ? `${units} kWh` : "Not available"}
                </Text>
              </View>
              <View style={styles.billInfoRow}>
                <Text style={styles.whiteMuted}>Last Payment</Text>
                <Text style={styles.whiteValue}>
                  {bill.lastPayment ? `₹${bill.lastPayment}` : "Not recorded"}
                </Text>
              </View>
            </>
          ) : (
            <Text style={styles.emptyBillText}>
              Add your consumer details to view your personal bill information.
            </Text>
          )}
        </View>

        {/* Quick actions */}
        <View style={styles.quickActions}>
          <Pressable
            style={styles.primaryAction}
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="add-circle-outline" size={20} color={C.white} />
            <Text style={styles.primaryActionText}>
              {bill ? "Update Bill" : "Add Bill Details"}
            </Text>
          </Pressable>

          <Pressable style={styles.secondaryAction} onPress={openMeterCheck}>
            <Ionicons name="camera-outline" size={21} color={C.blue} />
            <Text style={styles.secondaryActionText}>Meter Check</Text>
          </Pressable>
        </View>

        {/* Consumption */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Consumption Overview</Text>
        </View>

        <View style={styles.consumptionCard}>
          <View style={styles.consumptionIcon}>
            <Ionicons name="speedometer-outline" size={24} color={C.blue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.consumptionTitle}>Electricity Units</Text>
            <Text style={styles.consumptionSubtitle}>
              {bill ? "Based on your entered readings" : "No readings available"}
            </Text>
          </View>
          <Text style={styles.unitsValue}>
            {bill && units !== null ? `${units} kWh` : "—"}
          </Text>
        </View>

        <View style={styles.historyCard}>
          <View style={styles.historyTop}>
            <Text style={styles.historyTitle}>Bill History</Text>
            <Ionicons name="time-outline" size={21} color={C.blue} />
          </View>
          {history.length === 0 ? (
            <View style={styles.historyEmpty}>
              <Ionicons name="document-text-outline" size={30} color="#94A3B8" />
              <Text style={styles.historyEmptyTitle}>No bill history yet</Text>
              <Text style={styles.historyEmptyText}>
                Your previous bill records will appear here once added.
              </Text>
            </View>
          ) : (
            <View style={{ marginTop: 12, gap: 10 }}>
              {history.map((item) => (
                <View key={item.id} style={styles.historyItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.historyPeriod}>{item.period}</Text>
                    <Text style={styles.historyMeta}>
                      {item.units} kWh · Due {item.dueDate}
                    </Text>
                  </View>
                  <Text style={styles.historyAmount}>₹{item.amount}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Meter Verification */}
        <Pressable style={styles.meterCard} onPress={openMeterCheck}>
          <View style={styles.meterIcon}>
            <Ionicons name="scan-outline" size={24} color={C.blue} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.meterTitle}>Meter Reading Verification</Text>
            <Text style={styles.meterDescription}>
              Upload a meter photo and check the reading against your bill.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={C.muted} />
        </Pressable>

        {/* AI Assistant */}
        <Pressable
          style={styles.aiCard}
          onPress={() =>
            router.push({
              pathname: "/voice-assistant",
              params: { service: "electricity" },
            } as Href)
          }
        >
          <View style={styles.aiIcon}>
            <Ionicons name="mic" size={25} color={C.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.aiTitle}>Ask MyBillMate AI</Text>
            <Text style={styles.aiSubtitle}>
              Ask about electricity bills, units and due dates.
            </Text>
          </View>
          <Ionicons name="arrow-forward-circle" size={27} color={C.white} />
        </Pressable>

        <Text style={styles.footer}>MyBillMate · Electricity Services</Text>
      </ScrollView>

      {/* Add / Update Bill Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Electricity Details</Text>
                <Text style={styles.modalSubtitle}>
                  Enter your bill information
                </Text>
              </View>
              <Pressable
                onPress={() => setModalVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={22} color={C.navy} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {[
                {
                  label: "Consumer Number",
                  value: consumerNumber,
                  setter: setConsumerNumber,
                  placeholder: "Enter consumer number",
                  keyboard: "number-pad" as const,
                },
                {
                  label: "Billing Period (Optional)",
                  value: billingPeriod,
                  setter: setBillingPeriod,
                  placeholder: "Example: Jan - Feb 2026",
                  keyboard: "default" as const,
                },
                {
                  label: "Previous Meter Reading",
                  value: previousReading,
                  setter: setPreviousReading,
                  placeholder: "Previous reading",
                  keyboard: "decimal-pad" as const,
                },
                {
                  label: "Current Meter Reading",
                  value: currentReading,
                  setter: setCurrentReading,
                  placeholder: "Current reading",
                  keyboard: "decimal-pad" as const,
                },
                {
                  label: "Bill Amount (₹)",
                  value: billAmount,
                  setter: setBillAmount,
                  placeholder: "Enter bill amount",
                  keyboard: "decimal-pad" as const,
                },
                {
                  label: "Due Date",
                  value: dueDate,
                  setter: setDueDate,
                  placeholder: "DD/MM/YYYY",
                  keyboard: "default" as const,
                },
                {
                  label: "Last Payment (₹) - Optional",
                  value: lastPayment,
                  setter: setLastPayment,
                  placeholder: "Enter last payment amount",
                  keyboard: "decimal-pad" as const,
                },
              ].map((field) => (
                <View key={field.label} style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>{field.label}</Text>
                  <TextInput
                    style={styles.fieldInput}
                    value={field.value}
                    onChangeText={field.setter}
                    placeholder={field.placeholder}
                    placeholderTextColor="#94A3B8"
                    keyboardType={field.keyboard}
                  />
                </View>
              ))}

              <Pressable
                style={styles.saveButton}
                onPress={saveBillPreview}
              >
                <Text style={styles.saveButtonText}>Save Preview</Text>
                <Ionicons name="checkmark-circle" size={19} color={C.white} />
              </Pressable>

              <Text style={styles.modalNote}>
                Preview only. Permanent account storage will be connected to
                the backend later.
              </Text>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { padding: 21, paddingBottom: 35 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
  },
  back: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: "800",
    color: C.blue,
    letterSpacing: 1.5,
  },
  heading: {
    fontSize: 22,
    fontWeight: "800",
    color: C.navy,
    marginTop: 3,
  },
  headerIcon: {
    height: 45,
    width: 45,
    borderRadius: 15,
    backgroundColor: C.light,
    alignItems: "center",
    justifyContent: "center",
  },
  billCard: {
    backgroundColor: C.navy,
    borderRadius: 22,
    padding: 21,
  },
  billCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cardLabel: {
    color: "#BFDBFE",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1,
  },
  amount: {
    color: C.white,
    fontSize: 27,
    fontWeight: "800",
    marginTop: 9,
  },
  flashCircle: {
    height: 48,
    width: 48,
    borderRadius: 16,
    backgroundColor: C.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  cardDivider: {
    height: 1,
    backgroundColor: "#33466F",
    marginVertical: 18,
  },
  emptyBillText: {
    color: "#CBD5E1",
    fontSize: 12,
    lineHeight: 19,
  },
  billInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  whiteMuted: { color: "#CBD5E1", fontSize: 12 },
  whiteValue: { color: C.white, fontSize: 12, fontWeight: "700" },
  quickActions: {
    flexDirection: "row",
    gap: 11,
    marginTop: 16,
    marginBottom: 28,
  },
  primaryAction: {
    flex: 1.3,
    height: 51,
    borderRadius: 14,
    backgroundColor: C.blue,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  primaryActionText: {
    color: C.white,
    fontSize: 12,
    fontWeight: "700",
  },
  secondaryAction: {
    flex: 1,
    height: 51,
    borderRadius: 14,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  secondaryActionText: {
    color: C.blue,
    fontSize: 12,
    fontWeight: "700",
  },
  sectionHeader: { marginBottom: 13 },
  sectionTitle: {
    color: C.navy,
    fontSize: 17,
    fontWeight: "800",
  },
  consumptionCard: {
    backgroundColor: C.white,
    borderRadius: 17,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  consumptionIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: C.light,
    alignItems: "center",
    justifyContent: "center",
  },
  consumptionTitle: {
    color: C.text,
    fontWeight: "700",
    fontSize: 13,
    marginLeft: 12,
  },
  consumptionSubtitle: {
    color: C.muted,
    fontSize: 10,
    marginLeft: 12,
    marginTop: 4,
  },
  unitsValue: {
    color: C.navy,
    fontWeight: "800",
    fontSize: 14,
  },
  historyCard: {
    backgroundColor: C.white,
    borderRadius: 18,
    padding: 17,
    marginTop: 15,
    borderWidth: 1,
    borderColor: C.border,
  },
  historyTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  historyTitle: { color: C.navy, fontSize: 15, fontWeight: "800" },
  historyEmpty: {
    alignItems: "center",
    paddingVertical: 25,
  },
  historyEmptyTitle: {
    color: C.text,
    fontSize: 13,
    fontWeight: "700",
    marginTop: 10,
  },
  historyEmptyText: {
    color: C.muted,
    fontSize: 11,
    textAlign: "center",
    marginTop: 5,
    lineHeight: 17,
  },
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
  historyPeriod: {
    color: C.navy,
    fontSize: 13,
    fontWeight: "700",
  },
  historyMeta: {
    color: C.muted,
    fontSize: 11,
    marginTop: 3,
  },
  historyAmount: {
    color: C.blue,
    fontSize: 14,
    fontWeight: "800",
  },
  meterCard: {
    backgroundColor: C.white,
    borderRadius: 17,
    padding: 15,
    marginTop: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  meterIcon: {
    width: 45,
    height: 45,
    borderRadius: 14,
    backgroundColor: C.light,
    alignItems: "center",
    justifyContent: "center",
  },
  meterTitle: { color: C.text, fontSize: 13, fontWeight: "800" },
  meterDescription: {
    color: C.muted,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },
  aiCard: {
    backgroundColor: C.navy,
    borderRadius: 18,
    padding: 17,
    marginTop: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  aiIcon: {
    width: 47,
    height: 47,
    borderRadius: 15,
    backgroundColor: C.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  aiTitle: { color: C.white, fontSize: 14, fontWeight: "800" },
  aiSubtitle: {
    color: "#CBD5E1",
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },
  footer: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 10,
    marginTop: 25,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.5)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: C.white,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 22,
    maxHeight: "88%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
  },
  modalTitle: { color: C.navy, fontSize: 20, fontWeight: "800" },
  modalSubtitle: { color: C.muted, fontSize: 12, marginTop: 5 },
  closeButton: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: C.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  fieldGroup: { marginBottom: 15 },
  fieldLabel: {
    color: C.text,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
  },
  fieldInput: {
    height: 49,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 14,
    color: C.text,
    fontSize: 13,
    backgroundColor: C.bg,
  },
  saveButton: {
    height: 52,
    backgroundColor: C.blue,
    borderRadius: 13,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
    marginTop: 8,
  },
  saveButtonText: { color: C.white, fontSize: 14, fontWeight: "800" },
  modalNote: {
    color: C.muted,
    fontSize: 10,
    textAlign: "center",
    lineHeight: 16,
    marginTop: 12,
    marginBottom: 10,
  },
});
