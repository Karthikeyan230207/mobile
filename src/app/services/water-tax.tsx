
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
  cyan: "#0891B2",
  bg: "#F8FAFC",
  white: "#FFFFFF",
  light: "#ECFEFF",
  text: "#1E293B",
  muted: "#64748B",
  border: "#E2E8F0",
};

export default function WaterTaxScreen() {
  const { isAuthenticated, accounts, refreshUserData } = useAuth();
  const [modalVisible, setModalVisible] = useState(false);
  const [assessment, setAssessment] = useState("");
  const [amount, setAmount] = useState("");
  const [taxPeriod, setTaxPeriod] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [lastPayment, setLastPayment] = useState("");

  const [bill, setBill] = useState<{
    assessment: string;
    amount: string;
    taxPeriod: string;
    dueDate: string;
    lastPayment: string;
  } | null>(null);

  const [history, setHistory] = useState<
    Array<{ id: string; period: string; amount: string; dueDate: string }>
  >([]);

  React.useEffect(() => {
    if (!isAuthenticated) return;
    getBillHistory("Water")
      .then((res) => {
        const bills = res.bills || [];
        if (bills.length > 0) {
          const latest = bills[0];
          setBill({
            assessment: latest.consumer_number || "",
            amount: String(latest.amount),
            taxPeriod: latest.period,
            dueDate: latest.due_date,
            lastPayment: latest.status === "Paid" ? String(latest.amount) : "",
          });
          setHistory(
            bills.map((b) => ({
              id: b.id,
              period: b.period,
              amount: String(b.amount),
              dueDate: b.due_date,
            }))
          );
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const savePreview = async () => {
    if (!assessment.trim() || !amount.trim() || !taxPeriod.trim() || !dueDate.trim()) {
      Alert.alert("Missing details", "Please fill in all required fields.");
      return;
    }

    if (
      !Number.isFinite(Number(amount)) ||
      Number(amount) < 0 ||
      (lastPayment.trim() &&
        (!Number.isFinite(Number(lastPayment)) || Number(lastPayment) < 0))
    ) {
      Alert.alert("Invalid amount", "Please enter valid payment amounts.");
      return;
    }

    if (isAuthenticated) {
      try {
        let acct = accounts.find(
          (a) =>
            a.utility_type === "Water" &&
            a.consumer_number === assessment.trim()
        );
        if (!acct) {
          const createdAcct = await createUtilityAccount(
            "Water",
            assessment.trim()
          );
          acct = createdAcct.account;
        }
        const isoDue = /^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())
          ? dueDate.trim()
          : new Date().toISOString().slice(0, 10);

        const createdBill = await createBill({
          account_id: acct.id,
          period: taxPeriod.trim(),
          amount: Number(amount),
          due_date: isoDue,
          status: "Unpaid",
        });
        await refreshUserData();
        setHistory((prev) => [
          {
            id: createdBill.bill.id,
            period: createdBill.bill.period,
            amount: String(createdBill.bill.amount),
            dueDate: createdBill.bill.due_date,
          },
          ...prev,
        ]);
      } catch (err: any) {
        Alert.alert("Save error", err?.message || "Could not save water tax.");
        return;
      }
    } else {
      setHistory((prev) => [
        {
          id: String(Date.now()),
          period: taxPeriod,
          amount,
          dueDate,
        },
        ...prev,
      ]);
    }

    setBill({
      assessment,
      amount,
      taxPeriod,
      dueDate,
      lastPayment,
    });

    setModalVisible(false);
    Alert.alert(
      isAuthenticated ? "Details saved" : "Preview updated",
      isAuthenticated
        ? "Water tax record saved to your MyBillMate account."
        : "Details are temporarily stored on this screen. Log in to save permanently."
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
            <Text style={styles.heading}>Water Tax</Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons name="water" size={23} color={C.cyan} />
          </View>
        </View>

        {/* Summary */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardLabel}>OUTSTANDING AMOUNT</Text>
              <Text style={styles.amount}>
                {bill ? `₹${bill.amount}` : "Not added yet"}
              </Text>
            </View>
            <View style={styles.waterCircle}>
              <Ionicons name="water" size={27} color={C.white} />
            </View>
          </View>

          <View style={styles.divider} />

          {bill ? (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.whiteMuted}>Assessment Number</Text>
                <Text style={styles.whiteValue}>{bill.assessment}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.whiteMuted}>Tax Period</Text>
                <Text style={styles.whiteValue}>{bill.taxPeriod}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.whiteMuted}>Due Date</Text>
                <Text style={styles.whiteValue}>{bill.dueDate}</Text>
              </View>
            </>
          ) : (
            <Text style={styles.emptyText}>
              Add your assessment details to view your water tax information.
            </Text>
          )}
        </View>

        {/* Actions */}
        <View style={styles.actions}>
          <Pressable style={styles.primaryButton} onPress={() => setModalVisible(true)}>
            <Ionicons name="add-circle-outline" size={20} color={C.white} />
            <Text style={styles.primaryText}>
              {bill ? "Update Details" : "Add Details"}
            </Text>
          </Pressable>

          <Pressable
            style={styles.secondaryButton}
            onPress={() =>
              Alert.alert("Payment history", "Your payment records will appear here after account integration.")
            }
          >
            <Ionicons name="receipt-outline" size={20} color={C.cyan} />
            <Text style={styles.secondaryText}>History</Text>
          </Pressable>
        </View>

        {/* Account details */}
        <Text style={styles.sectionTitle}>Account Overview</Text>

        <View style={styles.detailCard}>
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="document-text-outline" size={22} color={C.cyan} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>Assessment Number</Text>
              <Text style={styles.detailValue}>
                {bill?.assessment || "Not available"}
              </Text>
            </View>
          </View>

          <View style={styles.line} />

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="calendar-outline" size={22} color={C.cyan} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>Tax Period</Text>
              <Text style={styles.detailValue}>
                {bill?.taxPeriod || "Not available"}
              </Text>
            </View>
          </View>

          <View style={styles.line} />

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="wallet-outline" size={22} color={C.cyan} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.detailLabel}>Last Payment</Text>
              <Text style={styles.detailValue}>
                {bill?.lastPayment ? `₹${bill.lastPayment}` : "Not available"}
              </Text>
            </View>
          </View>
        </View>

        {/* History */}
        <View style={styles.historyCard}>
          <View style={styles.historyHeader}>
            <Text style={styles.sectionTitle}>Tax Payment History</Text>
            <Ionicons name="time-outline" size={21} color={C.cyan} />
          </View>

          {history.length === 0 ? (
            <View style={styles.emptyHistory}>
              <Ionicons name="documents-outline" size={30} color="#94A3B8" />
              <Text style={styles.emptyTitle}>No payment records yet</Text>
              <Text style={styles.emptyDescription}>
                Your previous water tax payments will appear here.
              </Text>
            </View>
          ) : (
            <View style={{ marginTop: 12, gap: 10 }}>
              {history.map((item) => (
                <View key={item.id} style={styles.historyItem}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.historyPeriod}>{item.period}</Text>
                    <Text style={styles.historyMeta}>Due {item.dueDate}</Text>
                  </View>
                  <Text style={styles.historyAmount}>₹{item.amount}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* AI */}
        <Pressable
          style={styles.aiCard}
          onPress={() =>
            router.push({
              pathname: "/voice-assistant",
              params: { service: "water" },
            } as Href)
          }
        >
          <View style={styles.aiIcon}>
            <Ionicons name="mic" size={25} color={C.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.aiTitle}>Ask MyBillMate AI</Text>
            <Text style={styles.aiSubtitle}>
              Ask about water tax, assessment and due dates.
            </Text>
          </View>
          <Ionicons name="arrow-forward-circle" size={27} color={C.white} />
        </Pressable>

        <Text style={styles.footer}>MyBillMate · Water Tax Services</Text>
      </ScrollView>

      {/* Add Details Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.overlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Water Tax Details</Text>
                <Text style={styles.modalSubtitle}>Enter your assessment information</Text>
              </View>
              <Pressable style={styles.closeButton} onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={C.navy} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {[
                {
                  label: "Assessment Number",
                  value: assessment,
                  setter: setAssessment,
                  placeholder: "Enter assessment number",
                  keyboard: "default" as const,
                },
                {
                  label: "Outstanding Amount (₹)",
                  value: amount,
                  setter: setAmount,
                  placeholder: "Enter amount",
                  keyboard: "decimal-pad" as const,
                },
                {
                  label: "Tax Period",
                  value: taxPeriod,
                  setter: setTaxPeriod,
                  placeholder: "Example: Jan - Mar 2026",
                  keyboard: "default" as const,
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
                  placeholder: "Enter last payment",
                  keyboard: "decimal-pad" as const,
                },
              ].map((field) => (
                <View key={field.label} style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>{field.label}</Text>
                  <TextInput
                    style={styles.input}
                    value={field.value}
                    onChangeText={field.setter}
                    placeholder={field.placeholder}
                    placeholderTextColor="#94A3B8"
                    keyboardType={field.keyboard}
                  />
                </View>
              ))}

              <Pressable style={styles.saveButton} onPress={savePreview}>
                <Text style={styles.saveText}>Save Preview</Text>
                <Ionicons name="checkmark-circle" size={19} color={C.white} />
              </Pressable>

              <Text style={styles.note}>
                Temporary preview only. Permanent database storage will be connected later.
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
  header: { flexDirection: "row", alignItems: "center", marginBottom: 24 },
  back: {
    width: 43, height: 43, borderRadius: 14,
    backgroundColor: C.white, borderWidth: 1, borderColor: C.border,
    alignItems: "center", justifyContent: "center",
  },
  eyebrow: { fontSize: 9, fontWeight: "800", color: C.cyan, letterSpacing: 1.5 },
  heading: { fontSize: 22, fontWeight: "800", color: C.navy, marginTop: 3 },
  headerIcon: {
    height: 45, width: 45, borderRadius: 15, backgroundColor: C.light,
    alignItems: "center", justifyContent: "center",
  },
  summaryCard: { backgroundColor: C.navy, borderRadius: 22, padding: 21 },
  summaryTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardLabel: { color: "#BAE6FD", fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  amount: { color: C.white, fontSize: 26, fontWeight: "800", marginTop: 9 },
  waterCircle: {
    height: 49, width: 49, borderRadius: 16, backgroundColor: C.cyan,
    alignItems: "center", justifyContent: "center",
  },
  divider: { height: 1, backgroundColor: "#33466F", marginVertical: 18 },
  emptyText: { color: "#CBD5E1", fontSize: 12, lineHeight: 19 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 12 },
  whiteMuted: { color: "#CBD5E1", fontSize: 12 },
  whiteValue: { color: C.white, fontSize: 12, fontWeight: "700" },
  actions: { flexDirection: "row", gap: 11, marginTop: 16, marginBottom: 27 },
  primaryButton: {
    flex: 1.3, height: 51, borderRadius: 14, backgroundColor: C.blue,
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7,
  },
  primaryText: { color: C.white, fontSize: 12, fontWeight: "700" },
  secondaryButton: {
    flex: 1, height: 51, borderRadius: 14, backgroundColor: C.white,
    borderWidth: 1, borderColor: C.border, flexDirection: "row",
    alignItems: "center", justifyContent: "center", gap: 6,
  },
  secondaryText: { color: C.cyan, fontSize: 12, fontWeight: "700" },
  sectionTitle: { color: C.navy, fontSize: 17, fontWeight: "800" },
  detailCard: {
    backgroundColor: C.white, borderRadius: 18, padding: 16,
    marginTop: 13, borderWidth: 1, borderColor: C.border,
  },
  detailRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, gap: 12 },
  detailIcon: {
    width: 43, height: 43, borderRadius: 13, backgroundColor: C.light,
    alignItems: "center", justifyContent: "center",
  },
  detailLabel: { color: C.muted, fontSize: 11 },
  detailValue: { color: C.text, fontSize: 13, fontWeight: "700", marginTop: 4 },
  line: { height: 1, backgroundColor: C.border, marginVertical: 8 },
  historyCard: {
    backgroundColor: C.white, borderRadius: 18, padding: 17,
    marginTop: 17, borderWidth: 1, borderColor: C.border,
  },
  historyHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  emptyHistory: { alignItems: "center", paddingVertical: 25 },
  emptyTitle: { color: C.text, fontSize: 13, fontWeight: "700", marginTop: 10 },
  emptyDescription: { color: C.muted, fontSize: 11, textAlign: "center", marginTop: 5, lineHeight: 17 },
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
  historyPeriod: { color: C.navy, fontSize: 13, fontWeight: "700" },
  historyMeta: { color: C.muted, fontSize: 11, marginTop: 3 },
  historyAmount: { color: C.cyan, fontSize: 14, fontWeight: "800" },
  aiCard: {
    backgroundColor: C.navy, borderRadius: 18, padding: 17, marginTop: 20,
    flexDirection: "row", alignItems: "center", gap: 12,
  },
  aiIcon: {
    width: 47, height: 47, borderRadius: 15, backgroundColor: C.cyan,
    alignItems: "center", justifyContent: "center",
  },
  aiTitle: { color: C.white, fontSize: 14, fontWeight: "800" },
  aiSubtitle: { color: "#CBD5E1", fontSize: 10, lineHeight: 16, marginTop: 5 },
  footer: { textAlign: "center", color: "#94A3B8", fontSize: 10, marginTop: 25 },
  overlay: { flex: 1, backgroundColor: "rgba(15,23,42,0.5)", justifyContent: "flex-end" },
  modal: {
    backgroundColor: C.white, borderTopLeftRadius: 25, borderTopRightRadius: 25,
    padding: 22, maxHeight: "88%",
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 22 },
  modalTitle: { color: C.navy, fontSize: 20, fontWeight: "800" },
  modalSubtitle: { color: C.muted, fontSize: 12, marginTop: 5 },
  closeButton: {
    width: 37, height: 37, borderRadius: 12, backgroundColor: C.bg,
    alignItems: "center", justifyContent: "center",
  },
  fieldGroup: { marginBottom: 15 },
  fieldLabel: { color: C.text, fontSize: 12, fontWeight: "700", marginBottom: 8 },
  input: {
    height: 49, borderRadius: 12, borderWidth: 1, borderColor: C.border,
    paddingHorizontal: 14, color: C.text, fontSize: 13, backgroundColor: C.bg,
  },
  saveButton: {
    height: 52, backgroundColor: C.blue, borderRadius: 13,
    flexDirection: "row", justifyContent: "center", alignItems: "center",
    gap: 9, marginTop: 8,
  },
  saveText: { color: C.white, fontSize: 14, fontWeight: "800" },
  note: { color: C.muted, fontSize: 10, textAlign: "center", lineHeight: 16, marginTop: 12, marginBottom: 10 },
});
