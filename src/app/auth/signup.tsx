import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import { COLORS } from "../../constants/theme";
import { sendOtp, verifyOtp } from "../../services/apiClient";
import { useAuth } from "../../context/AuthContext";

export default function SignupScreen() {
  const { setAuthenticatedSession } = useAuth();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<"en" | "ta">("en");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"details" | "otp">("details");
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setInterval(() => {
      setResendTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleContinue = async () => {
    if (!fullName.trim() || fullName.trim().length < 2) {
      Alert.alert("Invalid name", "Please enter your full name.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      Alert.alert(
        "Invalid number",
        "Please enter a valid 10-digit Indian mobile number."
      );
      return;
    }

    setLoading(true);
    try {
      await sendOtp(phone, fullName.trim(), preferredLanguage);
      setStep("otp");
      setResendTimer(30);
    } catch (err: any) {
      Alert.alert("OTP Error", err?.message || "Unable to send OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    if (!/^\d{6}$/.test(otp)) {
      Alert.alert("Invalid OTP", "Please enter the 6-digit OTP.");
      return;
    }

    setLoading(true);
    try {
      const res = await verifyOtp(
        phone,
        otp,
        fullName.trim(),
        preferredLanguage
      );
      await setAuthenticatedSession(res.profile);
      router.replace("/" as Href);
    } catch (err: any) {
      Alert.alert("Verification failed", err?.message || "Invalid OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    setOtp("");
    setLoading(true);
    try {
      await sendOtp(phone, fullName.trim(), preferredLanguage);
      setResendTimer(30);
      Alert.alert("OTP Sent", "A new OTP has been sent to your mobile number.");
    } catch (err: any) {
      Alert.alert("Resend OTP Error", err?.message || "Unable to resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.background} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Pressable
              style={styles.backButton}
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace("/" as Href);
                }
              }}
            >
              <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
            </Pressable>

            <View style={styles.brand}>
              <View style={styles.brandIcon}>
                <Ionicons name="flash" size={20} color={COLORS.white} />
              </View>
              <Text style={styles.brandName}>MyBillMate</Text>
            </View>
          </View>

          {/* Illustration */}
          <View style={styles.illustrationContainer}>
            <View style={styles.outerCircle}>
              <View style={styles.innerCircle}>
                <Ionicons
                  name={step === "details" ? "person-add" : "shield-checkmark"}
                  size={44}
                  color={COLORS.blue}
                />
              </View>
              <View style={styles.smallBadge}>
                <Ionicons name="checkmark" size={16} color={COLORS.white} />
              </View>
            </View>
          </View>

          {/* Title */}
          <View style={styles.headingContainer}>
            <Text style={styles.title}>
              {step === "details" ? "Create your account" : "Verify your number"}
            </Text>
            <Text style={styles.subtitle}>
              {step === "details"
                ? "Sign up with your Indian mobile number to manage bills and reminders."
                : `Enter the 6-digit OTP for +91 ${phone}.`}
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            {step === "details" ? (
              <>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter your full name"
                  placeholderTextColor="#94A3B8"
                  value={fullName}
                  onChangeText={setFullName}
                />

                <Text style={[styles.label, { marginTop: 16 }]}>Mobile number</Text>
                <View style={styles.phoneInputContainer}>
                  <View style={styles.countryCode}>
                    <Ionicons
                      name="call-outline"
                      size={15}
                      color={COLORS.blue}
                    />
                    <Text style={styles.countryText}>+91</Text>
                  </View>

                  <View style={styles.inputDivider} />

                  <TextInput
                    style={styles.phoneInput}
                    placeholder="Enter 10-digit number"
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    maxLength={10}
                    value={phone}
                    onChangeText={(value) =>
                      setPhone(value.replace(/[^0-9]/g, ""))
                    }
                  />
                </View>

                <Text style={styles.helperText}>
                  We will use this number for OTP verification once backend auth is connected.
                </Text>

                <Pressable
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.buttonPressed,
                    loading && { opacity: 0.7 },
                  ]}
                  onPress={handleContinue}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={COLORS.white} size="small" />
                  ) : (
                    <>
                      <Text style={styles.primaryButtonText}>Continue</Text>
                      <Ionicons
                        name="arrow-forward"
                        size={19}
                        color={COLORS.white}
                      />
                    </>
                  )}
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.label}>Enter 6-digit OTP</Text>

                <TextInput
                  style={styles.otpInput}
                  placeholder="------"
                  placeholderTextColor="#CBD5E1"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={otp}
                  onChangeText={(value) => setOtp(value.replace(/[^0-9]/g, ""))}
                  textAlign="center"
                />

                <Text style={styles.helperText}>
                  OTP service is not connected yet. This is a UI preview.
                </Text>

                <Pressable
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.buttonPressed,
                  ]}
                  onPress={handleVerify}
                >
                  <Text style={styles.primaryButtonText}>
                    Create Account & Verify
                  </Text>
                  <Ionicons
                    name="arrow-forward"
                    size={19}
                    color={COLORS.white}
                  />
                </Pressable>

                <View style={styles.otpActionsRow}>
                  <Pressable
                    style={styles.changeNumberButton}
                    onPress={() => {
                      setStep("details");
                      setOtp("");
                    }}
                  >
                    <Ionicons name="pencil" size={14} color={COLORS.blue} />
                    <Text style={styles.changeNumberText}>Edit details</Text>
                  </Pressable>

                  <Pressable
                    style={styles.changeNumberButton}
                    onPress={handleResend}
                    disabled={resendTimer > 0}
                  >
                    <Ionicons
                      name="refresh"
                      size={14}
                      color={resendTimer > 0 ? COLORS.muted : COLORS.blue}
                    />
                    <Text
                      style={[
                        styles.changeNumberText,
                        resendTimer > 0 && { color: COLORS.muted },
                      ]}
                    >
                      {resendTimer > 0
                        ? `Resend in ${resendTimer}s`
                        : "Resend OTP"}
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>

          <View style={styles.switchAuthRow}>
            <Text style={styles.switchAuthText}>Already have an account?</Text>
            <Pressable onPress={() => router.replace("/auth/login" as Href)}>
              <Text style={styles.switchAuthLink}>Log in</Text>
            </Pressable>
          </View>

          <Pressable
            style={styles.guestButton}
            onPress={() => router.replace("/" as Href)}
          >
            <Text style={styles.guestText}>Continue as Guest</Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.blue} />
          </Pressable>

          <Text style={styles.footerText}>
            By creating an account, you agree to our Terms of Service and Privacy Policy.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 30,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  brand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 18,
    fontWeight: "800",
    color: COLORS.navy,
  },
  illustrationContainer: {
    alignItems: "center",
    marginTop: 36,
    marginBottom: 24,
  },
  outerCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.softBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  innerCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  smallBadge: {
    position: "absolute",
    right: 4,
    bottom: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.success,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: COLORS.background,
  },
  headingContainer: {
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontSize: 25,
    fontWeight: "800",
    color: COLORS.navy,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 8,
    maxWidth: 300,
  },
  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.navy,
    marginBottom: 10,
  },
  textInput: {
    height: 54,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    fontSize: 14,
    color: COLORS.text,
    backgroundColor: COLORS.background,
  },
  phoneInputContainer: {
    height: 54,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    backgroundColor: COLORS.background,
  },
  countryCode: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  countryText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.navy,
  },
  inputDivider: {
    height: 24,
    width: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },
  phoneInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.text,
    height: "100%",
  },
  helperText: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 10,
    lineHeight: 17,
  },
  primaryButton: {
    height: 54,
    borderRadius: 14,
    backgroundColor: COLORS.blue,
    marginTop: 22,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "700",
  },
  otpInput: {
    height: 60,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: 12,
    color: COLORS.navy,
  },
  otpActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 18,
  },
  changeNumberButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  changeNumberText: {
    color: COLORS.blue,
    fontSize: 13,
    fontWeight: "700",
  },
  switchAuthRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 22,
  },
  switchAuthText: {
    color: COLORS.muted,
    fontSize: 13,
  },
  switchAuthLink: {
    color: COLORS.blue,
    fontSize: 13,
    fontWeight: "800",
  },
  guestButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 18,
    padding: 10,
  },
  guestText: {
    color: COLORS.blue,
    fontSize: 14,
    fontWeight: "700",
  },
  footerText: {
    color: "#94A3B8",
    fontSize: 11,
    textAlign: "center",
    lineHeight: 18,
    marginTop: 10,
  },
});
