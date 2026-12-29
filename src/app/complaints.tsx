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
import ScreenHeader from "../components/ScreenHeader";
import { COLORS } from "../constants/theme";
import { useAuth } from "../context/AuthContext";
import { createComplaint, listComplaints } from "../services/apiClient";

type Department = "Electricity" | "Water Tax" | "Mobile Recharge";
type ComplaintStatus = "Submitted" | "In Progress" | "Resolved";

type Complaint = {
  id: string;
  department: Department;
  category: string;
  referenceNumber: string;
  description: string;
  status: ComplaintStatus;
  createdAt: string;
  isDemo?: boolean;
};

const DEPARTMENTS: Department[] = ["Electricity", "Water Tax", "Mobile Recharge"];

const CATEGORIES: Record<Department, string[]> = {
  Electricity: [
    "High Bill / Wrong Reading",
    "Power Outage / Fluctuation",
    "Meter Issue",
    "Billing Name / Address",
  ],
  "Water Tax": [
    "Wrong Assessment Amount",
    "Payment Not Reflected",
    "Supply Disruption",
    "Ownership Update",
  ],
  "Mobile Recharge": [
    "Plan Not Activated",
    "Network / Data Issue",
    "Deduction Without Recharge",
    "Validity Mismatch",
  ],
};

const DEMO_COMPLAINTS: Complaint[] = [
  {
    id: "DEMO-1042",
    department: "Electricity",
    category: "High Bill / Wrong Reading",
    referenceNumber: "EB-0942817",
    description:
      "Sample: Billed units appear higher than the actual meter reading for the current cycle.",
    status: "In Progress",
    createdAt: "Demo Record",
    isDemo: true,
  },
  {
    id: "DEMO-1031",
    department: "Water Tax",
    category: "Payment Not Reflected",
    referenceNumber: "WT-44109",
    description:
      "Sample: Previous half-yearly water tax payment receipt not updated in portal.",
    status: "Resolved",
    createdAt: "Demo Record",
    isDemo: true,
  },
];

const STATUS_STYLE: Record<
  ComplaintStatus,
  { bg: string; text: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  Submitted: {
    bg: COLORS.lightBlue,
    text: COLORS.blue,
    icon: "paper-plane-outline",
  },
  "In Progress": {
    bg: COLORS.warningBg,
    text: COLORS.warning,
    icon: "time-outline",
  },
  Resolved: {
    bg: COLORS.successBg,
    text: COLORS.success,
    icon: "checkmark-circle-outline",
  },
};

export default function ComplaintsScreen() {
  const { isAuthenticated } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);

  React.useEffect(() => {
    if (!isAuthenticated) return;
    listComplaints()
      .then((res) => {
        const mapped: Complaint[] = (res.complaints || []).map((c) => ({
          id: c.id.slice(0, 8).toUpperCase(),
          department: "Electricity",
          category: "Saved Draft",
          referenceNumber: c.bill_id ? c.bill_id.slice(0, 8) : "General",
          description: c.draft_text,
          status: "Submitted",
          createdAt: c.created_at ? c.created_at.slice(0, 10) : "Saved Draft",
        }));
        setComplaints(mapped);
      })
      .catch(() => {});
  }, [isAuthenticated]);
  const [showDemo, setShowDemo] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(
    null
  );

  const [department, setDepartment] = useState<Department>("Electricity");
  const [category, setCategory] = useState<string>(CATEGORIES.Electricity[0]);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [description, setDescription] = useState("");

  const displayedComplaints = showDemo
    ? [...complaints, ...DEMO_COMPLAINTS]
    : complaints;

  const handleDepartmentChange = (dept: Department) => {
    setDepartment(dept);
    setCategory(CATEGORIES[dept][0]);
  };

  const handleSubmitComplaint = async () => {
    if (!description.trim() || description.trim().length < 10) {
      Alert.alert(
        "Description required",
        "Please describe your issue in at least 10 characters."
      );
      return;
    }

    const draftText = `[${department} - ${category}]${
      referenceNumber.trim() ? ` (Ref: ${referenceNumber.trim()})` : ""
    } ${description.trim()}`;

    let createdId = `CMP-${Math.floor(1000 + Math.random() * 9000)}`;
    if (isAuthenticated) {
      try {
        const res = await createComplaint(draftText);
        createdId = res.complaint.id.slice(0, 8).toUpperCase();
      } catch (err: any) {
        Alert.alert("Save error", err?.message || "Could not save complaint draft.");
        return;
      }
    }

    const newItem: Complaint = {
      id: createdId,
      department,
      category,
      referenceNumber: referenceNumber.trim() || "Not provided",
      description: description.trim(),
      status: "Submitted",
      createdAt: isAuthenticated ? "Saved Draft" : "Local UI Preview",
    };

    setComplaints((prev) => [newItem, ...prev]);
    setReferenceNumber("");
    setDescription("");
    setFormVisible(false);

    Alert.alert(
      isAuthenticated ? "Complaint draft saved" : "Complaint saved (UI Preview)",
      isAuthenticated
        ? "Your complaint draft has been saved to your account. It has not been officially submitted to an external department."
        : "Your complaint has been added to local preview state. Log in to save drafts to your account."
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
          eyebrow="SUPPORT & ASSISTANCE"
          title="Complaints"
          icon="chatbox-ellipses"
          iconColor="#DB2777"
          iconBg="#FDF2F8"
        />

        {/* Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerContent}>
            <Text style={styles.bannerTitle}>Need help with a utility?</Text>
            <Text style={styles.bannerSubtitle}>
              Register a complaint and track its status across Electricity,
              Water Tax, or Mobile Recharge.
            </Text>
          </View>

          <Pressable
            style={styles.newButton}
            onPress={() => setFormVisible(true)}
          >
            <Ionicons name="add-circle-outline" size={19} color={COLORS.white} />
            <Text style={styles.newButtonText}>Register New Complaint</Text>
          </Pressable>
        </View>

        {/* Demo State Toggle */}
        <View style={styles.demoBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.demoTitle}>Demo Preview Records</Text>
            <Text style={styles.demoSubtitle}>
              {showDemo
                ? "Showing clearly labelled sample complaints"
                : "Backend not connected · showing your local entries"}
            </Text>
          </View>
          <Pressable
            style={[styles.demoToggle, showDemo && styles.demoToggleActive]}
            onPress={() => setShowDemo((prev) => !prev)}
          >
            <Text
              style={[
                styles.demoToggleText,
                showDemo && styles.demoToggleTextActive,
              ]}
            >
              {showDemo ? "Hide Demo" : "Show Demo"}
            </Text>
          </Pressable>
        </View>

        {/* Complaint History */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Complaint History</Text>
          <Text style={styles.sectionCount}>
            {displayedComplaints.length} TOTAL
          </Text>
        </View>

        {displayedComplaints.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="document-text-outline"
                size={28}
                color={COLORS.blue}
              />
            </View>
            <Text style={styles.emptyTitle}>No complaints registered</Text>
            <Text style={styles.emptyText}>
              Tap "Register New Complaint" above to log an issue, or enable Demo
              Preview Records to inspect sample statuses.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {displayedComplaints.map((item) => {
              const badge = STATUS_STYLE[item.status];
              return (
                <Pressable
                  key={item.id}
                  style={({ pressed }) => [
                    styles.complaintCard,
                    pressed && { opacity: 0.85 },
                  ]}
                  onPress={() => setSelectedComplaint(item)}
                >
                  <View style={styles.cardTop}>
                    <View style={styles.deptBadge}>
                      <Text style={styles.deptBadgeText}>
                        {item.department}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: badge.bg },
                      ]}
                    >
                      <Ionicons
                        name={badge.icon}
                        size={13}
                        color={badge.text}
                      />
                      <Text style={[styles.statusText, { color: badge.text }]}>
                        {item.status}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.cardCategory}>{item.category}</Text>
                  <Text style={styles.cardDesc} numberOfLines={2}>
                    {item.description}
                  </Text>

                  <View style={styles.cardFooter}>
                    <Text style={styles.cardMeta}>
                      {item.id} · Ref: {item.referenceNumber}
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={17}
                      color={COLORS.muted}
                    />
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        <Text style={styles.footerNote}>
          Complaints entered here are stored in temporary UI state until the
          FastAPI backend is connected.
        </Text>
      </ScrollView>

      {/* Register Complaint Modal */}
      <Modal
        visible={formVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFormVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Register Complaint</Text>
                <Text style={styles.modalSubtitle}>
                  Select department and describe your issue
                </Text>
              </View>
              <Pressable
                style={styles.closeButton}
                onPress={() => setFormVisible(false)}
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
                    onPress={() => handleDepartmentChange(dept)}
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

              <Text style={styles.fieldLabel}>Complaint Category</Text>
              <View style={styles.chipRow}>
                {CATEGORIES[department].map((cat) => (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[
                      styles.chip,
                      category === cat && styles.chipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        category === cat && styles.chipTextActive,
                      ]}
                    >
                      {cat}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.fieldLabel}>
                Reference / Account Number (Optional)
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Consumer / Assessment / Mobile number"
                placeholderTextColor="#94A3B8"
                value={referenceNumber}
                onChangeText={setReferenceNumber}
              />

              <Text style={styles.fieldLabel}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Describe the issue clearly..."
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                value={description}
                onChangeText={setDescription}
              />

              <Pressable
                style={styles.submitButton}
                onPress={handleSubmitComplaint}
              >
                <Text style={styles.submitButtonText}>Submit Complaint</Text>
                <Ionicons
                  name="checkmark-circle"
                  size={19}
                  color={COLORS.white}
                />
              </Pressable>

              <Text style={styles.modalNote}>
                UI Preview only. Real ticket tracking requires backend API
                integration.
              </Text>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Complaint Detail Modal */}
      <Modal
        visible={selectedComplaint !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedComplaint(null)}
      >
        <View style={styles.detailOverlay}>
          <View style={styles.detailCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {selectedComplaint?.id}
                </Text>
                <Text style={styles.modalSubtitle}>
                  {selectedComplaint?.department} ·{" "}
                  {selectedComplaint?.createdAt}
                </Text>
              </View>
              <Pressable
                style={styles.closeButton}
                onPress={() => setSelectedComplaint(null)}
              >
                <Ionicons name="close" size={21} color={COLORS.navy} />
              </Pressable>
            </View>

            {selectedComplaint ? (
              <View style={{ gap: 12 }}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <Text style={styles.detailValue}>
                    {selectedComplaint.status}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Category</Text>
                  <Text style={styles.detailValue}>
                    {selectedComplaint.category}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Reference Number</Text>
                  <Text style={styles.detailValue}>
                    {selectedComplaint.referenceNumber}
                  </Text>
                </View>
                <View style={styles.detailDescBox}>
                  <Text style={styles.detailLabel}>Description</Text>
                  <Text style={styles.detailDescText}>
                    {selectedComplaint.description}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 20, paddingBottom: 36 },
  banner: {
    backgroundColor: COLORS.navy,
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
  },
  bannerContent: { marginBottom: 14 },
  bannerTitle: { color: COLORS.white, fontSize: 17, fontWeight: "800" },
  bannerSubtitle: {
    color: "#CBD5E1",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 5,
  },
  newButton: {
    backgroundColor: COLORS.blue,
    borderRadius: 13,
    height: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  newButtonText: { color: COLORS.white, fontSize: 13, fontWeight: "800" },
  demoBar: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 22,
  },
  demoTitle: { color: COLORS.navy, fontSize: 13, fontWeight: "700" },
  demoSubtitle: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
  demoToggle: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.lightBlue,
    borderWidth: 1,
    borderColor: COLORS.blue,
  },
  demoToggleActive: { backgroundColor: COLORS.blue },
  demoToggleText: { color: COLORS.blue, fontSize: 11, fontWeight: "800" },
  demoToggleTextActive: { color: COLORS.white },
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
    backgroundColor: COLORS.lightBlue,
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
  complaintCard: {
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
    marginBottom: 10,
  },
  deptBadge: {
    backgroundColor: COLORS.lightBlue,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  deptBadgeText: { color: COLORS.blue, fontSize: 11, fontWeight: "800" },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  statusText: { fontSize: 11, fontWeight: "800" },
  cardCategory: { color: COLORS.navy, fontSize: 14, fontWeight: "800" },
  cardDesc: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cardMeta: { color: COLORS.muted, fontSize: 11, fontWeight: "600" },
  footerNote: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 11,
    lineHeight: 16,
    marginTop: 22,
  },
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
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 18,
  },
  modalTitle: { color: COLORS.navy, fontSize: 19, fontWeight: "800" },
  modalSubtitle: { color: COLORS.muted, fontSize: 12, marginTop: 3 },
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
    marginBottom: 8,
  },
  textArea: {
    height: 105,
    paddingTop: 12,
  },
  submitButton: {
    height: 50,
    borderRadius: 13,
    backgroundColor: COLORS.blue,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 14,
  },
  submitButtonText: { color: COLORS.white, fontSize: 14, fontWeight: "800" },
  modalNote: {
    color: COLORS.muted,
    fontSize: 10,
    textAlign: "center",
    marginTop: 10,
    marginBottom: 10,
  },
  detailOverlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  detailCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
  },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  detailLabel: { color: COLORS.muted, fontSize: 12, fontWeight: "600" },
  detailValue: { color: COLORS.navy, fontSize: 13, fontWeight: "700" },
  detailDescBox: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 12,
    marginTop: 4,
  },
  detailDescText: {
    color: COLORS.text,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
});
