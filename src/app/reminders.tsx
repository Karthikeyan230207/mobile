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
  Switch,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import ScreenHeader from "../components/ScreenHeader";
import { COLORS } from "../constants/theme";
import { useAuth } from "../context/AuthContext";
import { getOutstandingBills } from "../services/apiClient";

type Department = "Electricity" | "Water Tax" | "Mobile Recharge";

type ReminderItem = {
  id: string;
  title: string;
  department: Department;
  dueDate: string;
  amount: string;
  enabled: boolean;
  completed: boolean;
};

const DEPARTMENTS: Department[] = ["Electricity", "Water Tax", "Mobile Recharge"];

export default function RemindersScreen() {
  const { isAuthenticated } = useAuth();
  const [reminders, setReminders] = useState<ReminderItem[]>([]);

  React.useEffect(() => {
    if (!isAuthenticated) return;
    getOutstandingBills()
      .then((res) => {
        const billReminders: ReminderItem[] = (res.bills || []).map((b) => ({
          id: `bill-${b.id}`,
          title: `${b.utility_type || "Utility"} Bill (${b.period})`,
          department:
            b.utility_type === "Water"
              ? "Water Tax"
              : b.utility_type === "Mobile"
              ? "Mobile Recharge"
              : "Electricity",
          dueDate: b.due_date,
          amount: String(b.amount),
          enabled: true,
          completed: b.status === "Paid",
        }));
        if (billReminders.length > 0) {
          setReminders(billReminders);
        }
      })
      .catch(() => {});
  }, [isAuthenticated]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState<Department>("Electricity");
  const [dueDate, setDueDate] = useState("");
  const [amount, setAmount] = useState("");

  const upcomingReminders = reminders.filter((r) => !r.completed);
  const pastReminders = reminders.filter((r) => r.completed);

  const openAddModal = () => {
    setEditingId(null);
    setTitle("");
    setDepartment("Electricity");
    setDueDate("");
    setAmount("");
    setModalVisible(true);
  };

  const openEditModal = (item: ReminderItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setDepartment(item.department);
    setDueDate(item.dueDate);
    setAmount(item.amount);
    setModalVisible(true);
  };

  const handleSave = () => {
    if (!title.trim() || !dueDate.trim()) {
      Alert.alert(
        "Missing details",
        "Please enter a reminder title and due date."
      );
      return;
    }

    if (amount.trim() && (!Number.isFinite(Number(amount)) || Number(amount) < 0)) {
      Alert.alert("Invalid amount", "Please enter a valid numeric amount.");
      return;
    }

    if (editingId) {
      setReminders((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? {
                ...item,
                title: title.trim(),
                department,
                dueDate: dueDate.trim(),
                amount: amount.trim(),
              }
            : item
        )
      );
    } else {
      const newItem: ReminderItem = {
        id: String(Date.now()),
        title: title.trim(),
        department,
        dueDate: dueDate.trim(),
        amount: amount.trim(),
        enabled: true,
        completed: false,
      };
      setReminders((prev) => [newItem, ...prev]);
    }

    setModalVisible(false);
  };

  const toggleEnabled = (id: string) => {
    setReminders((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item
      )
    );
  };

  const markCompleted = (id: string) => {
    setReminders((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const deleteReminder = (id: string) => {
    Alert.alert(
      "Delete reminder",
      "Are you sure you want to remove this reminder?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            setReminders((prev) => prev.filter((item) => item.id !== id)),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          eyebrow="SCHEDULE & DUE DATES"
          title="Bill Reminders"
          icon="notifications"
          iconColor={COLORS.warning}
          iconBg={COLORS.warningBg}
        />

        {/* Honest Notification Notice */}
        <View style={styles.noticeBanner}>
          <Ionicons
            name="information-circle-outline"
            size={19}
            color={COLORS.blue}
          />
          <Text style={styles.noticeText}>
            UI Preview: Local reminder list only. Device push notifications are
            not scheduled until notification integration is connected.
          </Text>
        </View>

        <Pressable style={styles.addButton} onPress={openAddModal}>
          <Ionicons name="add-circle-outline" size={20} color={COLORS.white} />
          <Text style={styles.addButtonText}>Add New Reminder</Text>
        </Pressable>

        {/* Upcoming Reminders */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Upcoming Reminders</Text>
          <Text style={styles.sectionCount}>
            {upcomingReminders.length} ACTIVE
          </Text>
        </View>

        {upcomingReminders.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="calendar-outline"
                size={28}
                color={COLORS.warning}
              />
            </View>
            <Text style={styles.emptyTitle}>No upcoming reminders</Text>
            <Text style={styles.emptyText}>
              Add your electricity, water tax, or recharge due dates to keep
              track of them in one place.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {upcomingReminders.map((item) => (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.deptBadge}>
                    <Text style={styles.deptText}>{item.department}</Text>
                  </View>
                  <View style={styles.statusRow}>
                    <Text
                      style={[
                        styles.statusLabel,
                        { color: item.enabled ? COLORS.success : COLORS.muted },
                      ]}
                    >
                      {item.enabled ? "Enabled" : "Paused"}
                    </Text>
                    <Switch
                      value={item.enabled}
                      onValueChange={() => toggleEnabled(item.id)}
                      trackColor={{ false: COLORS.border, true: "#93C5FD" }}
                      thumbColor={item.enabled ? COLORS.blue : "#94A3B8"}
                    />
                  </View>
                </View>

                <Text style={styles.cardTitle}>{item.title}</Text>
                <Text style={styles.cardMeta}>
                  Due: {item.dueDate}
                  {item.amount ? ` · ₹${item.amount}` : ""}
                </Text>

                <View style={styles.cardActions}>
                  <Pressable
                    style={styles.actionPill}
                    onPress={() => markCompleted(item.id)}
                  >
                    <Ionicons
                      name="checkmark-done-outline"
                      size={15}
                      color={COLORS.success}
                    />
                    <Text style={[styles.actionText, { color: COLORS.success }]}>
                      Mark Done
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.actionPill}
                    onPress={() => openEditModal(item)}
                  >
                    <Ionicons
                      name="create-outline"
                      size={15}
                      color={COLORS.blue}
                    />
                    <Text style={[styles.actionText, { color: COLORS.blue }]}>
                      Edit
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.actionPill}
                    onPress={() => deleteReminder(item.id)}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={15}
                      color={COLORS.danger}
                    />
                    <Text style={[styles.actionText, { color: COLORS.danger }]}>
                      Delete
                    </Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Reminder History */}
        <View style={[styles.sectionHeader, { marginTop: 26 }]}>
          <Text style={styles.sectionTitle}>Reminder History</Text>
          <Text style={styles.sectionCount}>{pastReminders.length} DONE</Text>
        </View>

        {pastReminders.length === 0 ? (
          <View style={styles.historyEmpty}>
            <Text style={styles.historyEmptyText}>
              Completed reminders will appear here.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 10 }}>
            {pastReminders.map((item) => (
              <View key={item.id} style={styles.historyCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.historyTitle}>{item.title}</Text>
                  <Text style={styles.historyMeta}>
                    {item.department} · {item.dueDate}
                  </Text>
                </View>
                <Pressable
                  onPress={() => markCompleted(item.id)}
                  style={styles.restoreBtn}
                >
                  <Text style={styles.restoreText}>Restore</Text>
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Add / Edit Reminder Modal */}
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
              <Text style={styles.modalTitle}>
                {editingId ? "Edit Reminder" : "Add Bill Reminder"}
              </Text>
              <Pressable
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={21} color={COLORS.navy} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Department</Text>
              <View style={styles.chipRow}>
                {DEPARTMENTS.map((dept) => (
                  <Pressable
                    key={dept}
                    onPress={() => setDepartment(dept)}
                    style={[
                      styles.chip,
                      department === dept && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        department === dept && styles.chipTextActive,
                      ]}
                    >
                      {dept}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Reminder Title</Text>
              <TextInput
                style={styles.input}
                placeholder="Example: Home EB Bill"
                placeholderTextColor="#94A3B8"
                value={title}
                onChangeText={setTitle}
              />

              <Text style={styles.fieldLabel}>Due Date</Text>
              <TextInput
                style={styles.input}
                placeholder="DD/MM/YYYY"
                placeholderTextColor="#94A3B8"
                value={dueDate}
                onChangeText={setDueDate}
              />

              <Text style={styles.fieldLabel}>Expected Amount (₹) - Optional</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter amount"
                placeholderTextColor="#94A3B8"
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />

              <Pressable style={styles.saveButton} onPress={handleSave}>
                <Text style={styles.saveButtonText}>
                  {editingId ? "Update Reminder" : "Save Reminder"}
                </Text>
                <Ionicons
                  name="checkmark-circle"
                  size={19}
                  color={COLORS.white}
                />
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 20, paddingBottom: 36 },
  noticeBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.lightBlue,
    borderRadius: 14,
    padding: 13,
    marginBottom: 16,
  },
  noticeText: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 11,
    lineHeight: 17,
  },
  addButton: {
    height: 50,
    borderRadius: 14,
    backgroundColor: COLORS.blue,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 24,
  },
  addButtonText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  sectionTitle: { color: COLORS.navy, fontSize: 17, fontWeight: "800" },
  sectionCount: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: COLORS.warningBg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emptyTitle: { color: COLORS.navy, fontSize: 15, fontWeight: "800" },
  emptyText: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
    marginTop: 6,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  deptBadge: {
    backgroundColor: COLORS.lightBlue,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  deptText: { color: COLORS.blue, fontSize: 11, fontWeight: "800" },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  statusLabel: { fontSize: 11, fontWeight: "700" },
  cardTitle: { color: COLORS.navy, fontSize: 15, fontWeight: "800" },
  cardMeta: { color: COLORS.muted, fontSize: 12, marginTop: 4 },
  cardActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  actionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.background,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  actionText: { fontSize: 11, fontWeight: "700" },
  historyEmpty: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 18,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  historyEmptyText: { color: COLORS.muted, fontSize: 12 },
  historyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
  },
  historyTitle: {
    color: COLORS.muted,
    fontSize: 13,
    fontWeight: "700",
    textDecorationLine: "line-through",
  },
  historyMeta: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
  restoreBtn: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.lightBlue,
  },
  restoreText: { color: COLORS.blue, fontSize: 11, fontWeight: "800" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.5)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "88%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: { color: COLORS.navy, fontSize: 19, fontWeight: "800" },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  fieldLabel: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
    marginTop: 8,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  chipActive: {
    backgroundColor: COLORS.lightBlue,
    borderColor: COLORS.blue,
  },
  chipText: { color: COLORS.muted, fontSize: 12, fontWeight: "600" },
  chipTextActive: { color: COLORS.blue, fontWeight: "800" },
  input: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 13,
    color: COLORS.text,
    fontSize: 13,
    backgroundColor: COLORS.background,
    marginBottom: 6,
  },
  saveButton: {
    height: 50,
    borderRadius: 13,
    backgroundColor: COLORS.blue,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 16,
    marginBottom: 12,
  },
  saveButtonText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
});
