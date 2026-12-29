import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  StatusBar,
  Switch,
  Alert,
  Modal,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import BottomNav from "../components/BottomNav";
import { COLORS } from "../constants/theme";
import { useAuth } from "../context/AuthContext";
import { updateMyProfile } from "../services/apiClient";

type LanguagePref = "Tamil" | "English" | "Tanglish";

export default function ProfileScreen() {
  const { isAuthenticated, profile, accounts, signOut, refreshUserData } = useAuth();
  const [language, setLanguage] = useState<LanguagePref>(
    profile?.preferred_language === "ta" ? "Tamil" : "English"
  );
  const [billAlerts, setBillAlerts] = useState(true);
  const [complaintUpdates, setComplaintUpdates] = useState(true);
  const [infoModal, setInfoModal] = useState<{
    title: string;
    body: string;
  } | null>(null);

  React.useEffect(() => {
    if (profile?.preferred_language === "ta") {
      setLanguage("Tamil");
    } else if (profile?.preferred_language === "en") {
      setLanguage("English");
    }
  }, [profile?.preferred_language]);

  const handleLanguageChange = async (lang: LanguagePref) => {
    setLanguage(lang);
    if (isAuthenticated) {
      const code: "en" | "ta" = lang === "Tamil" ? "ta" : "en";
      try {
        await updateMyProfile({ preferred_language: code });
        await refreshUserData();
      } catch {
        // Ignore network error on preference toggle
      }
    }
  };

  const handleLogoutPress = () => {
    if (!isAuthenticated) {
      Alert.alert(
        "Log out",
        "You are currently browsing in Guest mode. Would you like to go to the Sign In screen?",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Go to Login",
            onPress: () => router.push("/auth/login" as Href),
          },
        ]
      );
      return;
    }

    Alert.alert("Log out", "Are you sure you want to sign out of MyBillMate?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.replace("/" as Href);
        },
      },
    ]);
  };

  const countByType = (t: "Electricity" | "Water" | "Mobile") => {
    const c = accounts.filter((a) => a.utility_type === t).length;
    return c > 0 ? `${c} linked` : "Not linked";
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>ACCOUNT</Text>
        <Text style={styles.heading}>Profile & Settings</Text>

        {/* User Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={28} color={COLORS.white} />
          </View>

          <View style={{ flex: 1 }}>
            <View style={styles.nameRow}>
              <Text style={styles.userName}>
                {isAuthenticated && profile?.name ? profile.name : "Guest User"}
              </Text>
              <View style={styles.guestBadge}>
                <Text style={styles.guestBadgeText}>
                  {isAuthenticated ? "VERIFIED" : "GUEST"}
                </Text>
              </View>
            </View>
            <Text style={styles.userPhone}>
              {isAuthenticated && profile?.phone
                ? profile.phone
                : "Mobile number: Not linked yet"}
            </Text>
          </View>
        </View>

        {/* Auth CTA */}
        {!isAuthenticated ? (
          <View style={styles.authCard}>
            <Text style={styles.authTitle}>Sign in to MyBillMate</Text>
            <Text style={styles.authDesc}>
              Link your +91 mobile number to save electricity, water tax, and
              recharge details across sessions.
            </Text>
            <View style={styles.authButtons}>
              <Pressable
                style={styles.loginBtn}
                onPress={() => router.push("/auth/login" as Href)}
              >
                <Text style={styles.loginBtnText}>Log in</Text>
              </Pressable>
              <Pressable
                style={styles.signupBtn}
                onPress={() => router.push("/auth/signup" as Href)}
              >
                <Text style={styles.signupBtnText}>Create account</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Linked Utility Services */}
        <Text style={styles.sectionTitle}>Linked Utility Services</Text>
        <View style={styles.groupCard}>
          {[
            {
              label: "Electricity",
              status: countByType("Electricity"),
              icon: "flash-outline" as const,
              color: COLORS.blue,
              route: "/services/electricity",
            },
            {
              label: "Water Tax",
              status: countByType("Water"),
              icon: "water-outline" as const,
              color: COLORS.cyan,
              route: "/services/water-tax",
            },
            {
              label: "Mobile Recharge",
              status: countByType("Mobile"),
              icon: "phone-portrait-outline" as const,
              color: COLORS.purple,
              route: "/services/recharge",
            },
          ].map((service, idx) => (
            <React.Fragment key={service.label}>
              {idx > 0 && <View style={styles.divider} />}
              <Pressable
                style={styles.rowItem}
                onPress={() => router.push(service.route as Href)}
              >
                <View style={styles.rowLeft}>
                  <Ionicons name={service.icon} size={20} color={service.color} />
                  <Text style={styles.rowTitle}>{service.label}</Text>
                </View>
                <View style={styles.rowRight}>
                  <Text style={styles.rowStatus}>{service.status}</Text>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.muted}
                  />
                </View>
              </Pressable>
            </React.Fragment>
          ))}
        </View>

        {/* Language Preference */}
        <Text style={styles.sectionTitle}>Language Preference</Text>
        <View style={styles.langCard}>
          <Text style={styles.langHint}>
            Preferred language for Voice AI and bill explanations:
          </Text>
          <View style={styles.langRow}>
            {(["Tamil", "English", "Tanglish"] as LanguagePref[]).map((lang) => (
              <Pressable
                key={lang}
                onPress={() => handleLanguageChange(lang)}
                style={[
                  styles.langChip,
                  language === lang && styles.langChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.langChipText,
                    language === lang && styles.langChipTextActive,
                  ]}
                >
                  {lang}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Notification Preferences */}
        <Text style={styles.sectionTitle}>Notification Preferences</Text>
        <View style={styles.groupCard}>
          <View style={styles.rowItem}>
            <View style={styles.rowLeft}>
              <Ionicons
                name="notifications-outline"
                size={20}
                color={COLORS.warning}
              />
              <View>
                <Text style={styles.rowTitle}>Bill Due Reminders</Text>
                <Text style={styles.rowSub}>UI preference (pending push setup)</Text>
              </View>
            </View>
            <Switch
              value={billAlerts}
              onValueChange={setBillAlerts}
              trackColor={{ false: COLORS.border, true: "#93C5FD" }}
              thumbColor={billAlerts ? COLORS.blue : "#94A3B8"}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.rowItem}>
            <View style={styles.rowLeft}>
              <Ionicons
                name="chatbox-ellipses-outline"
                size={20}
                color={COLORS.blue}
              />
              <View>
                <Text style={styles.rowTitle}>Complaint Status Updates</Text>
                <Text style={styles.rowSub}>UI preference (pending backend)</Text>
              </View>
            </View>
            <Switch
              value={complaintUpdates}
              onValueChange={setComplaintUpdates}
              trackColor={{ false: COLORS.border, true: "#93C5FD" }}
              thumbColor={complaintUpdates ? COLORS.blue : "#94A3B8"}
            />
          </View>
        </View>

        {/* Support & Legal */}
        <Text style={styles.sectionTitle}>Support & Legal</Text>
        <View style={styles.groupCard}>
          {[
            {
              title: "Help & Support",
              icon: "help-circle-outline" as const,
              body: "Need help understanding your electricity, water tax, or recharge details? Use the MyBillMate Voice AI Assistant in Tamil, English, or Tanglish, or register a complaint from the Services tab.",
            },
            {
              title: "Privacy Policy",
              icon: "shield-checkmark-outline" as const,
              body: "MyBillMate only processes voice queries you explicitly record and utility details you choose to enter. In Guest mode, no personal account data is stored on our servers.",
            },
            {
              title: "Terms & Conditions",
              icon: "document-text-outline" as const,
              body: "MyBillMate is an AI utility assistant designed to help you understand bills, track reminders, and organize utility information. Payments and official BBPS integrations are not active in this version.",
            },
          ].map((item, idx) => (
            <React.Fragment key={item.title}>
              {idx > 0 && <View style={styles.divider} />}
              <Pressable
                style={styles.rowItem}
                onPress={() =>
                  setInfoModal({ title: item.title, body: item.body })
                }
              >
                <View style={styles.rowLeft}>
                  <Ionicons name={item.icon} size={20} color={COLORS.navy} />
                  <Text style={styles.rowTitle}>{item.title}</Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={COLORS.muted}
                />
              </Pressable>
            </React.Fragment>
          ))}
        </View>

        {/* Logout */}
        <Pressable style={styles.logoutBtn} onPress={handleLogoutPress}>
          <Ionicons name="log-out-outline" size={19} color={COLORS.danger} />
          <Text style={styles.logoutText}>Log out / Switch Account</Text>
        </Pressable>

        <Text style={styles.version}>MyBillMate v1.0.0 · UI Preview</Text>
      </ScrollView>

      <BottomNav />

      {/* Info Modal */}
      <Modal
        visible={infoModal !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setInfoModal(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{infoModal?.title}</Text>
              <Pressable
                style={styles.closeBtn}
                onPress={() => setInfoModal(null)}
              >
                <Ionicons name="close" size={20} color={COLORS.navy} />
              </Pressable>
            </View>
            <Text style={styles.modalBody}>{infoModal?.body}</Text>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 20, paddingBottom: 32 },
  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.6,
    color: COLORS.blue,
    marginBottom: 4,
  },
  heading: {
    fontSize: 27,
    fontWeight: "800",
    color: COLORS.navy,
    marginBottom: 18,
  },
  profileCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 20,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 14,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  userName: { color: COLORS.white, fontSize: 18, fontWeight: "800" },
  guestBadge: {
    backgroundColor: "#293D6B",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  guestBadgeText: { color: "#BFDBFE", fontSize: 9, fontWeight: "800" },
  userPhone: { color: "#CBD5E1", fontSize: 12, marginTop: 4 },
  authCard: {
    backgroundColor: COLORS.lightBlue,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    marginBottom: 22,
  },
  authTitle: { color: COLORS.navy, fontSize: 15, fontWeight: "800" },
  authDesc: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
    marginBottom: 14,
  },
  authButtons: { flexDirection: "row", gap: 10 },
  loginBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  loginBtnText: { color: COLORS.blue, fontSize: 13, fontWeight: "800" },
  signupBtn: {
    flex: 1.2,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  signupBtnText: { color: COLORS.white, fontSize: 13, fontWeight: "800" },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 10,
  },
  groupCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },
  rowItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
  },
  rowLeft: { flexDirection: "row", alignItems: "center", gap: 11, flex: 1 },
  rowRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  rowTitle: { color: COLORS.text, fontSize: 14, fontWeight: "700" },
  rowSub: { color: COLORS.muted, fontSize: 11, marginTop: 2 },
  rowStatus: { color: COLORS.muted, fontSize: 12 },
  divider: { height: 1, backgroundColor: COLORS.border },
  langCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 20,
  },
  langHint: { color: COLORS.muted, fontSize: 12, marginBottom: 12 },
  langRow: { flexDirection: "row", gap: 8 },
  langChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: "center",
  },
  langChipActive: {
    backgroundColor: COLORS.lightBlue,
    borderColor: COLORS.blue,
  },
  langChipText: { color: COLORS.muted, fontSize: 12, fontWeight: "700" },
  langChipTextActive: { color: COLORS.blue, fontWeight: "800" },
  logoutBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.dangerBg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  logoutText: { color: COLORS.danger, fontSize: 13, fontWeight: "800" },
  version: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 11,
    marginTop: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modalTitle: { color: COLORS.navy, fontSize: 18, fontWeight: "800" },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  modalBody: { color: COLORS.text, fontSize: 13, lineHeight: 20 },
});
