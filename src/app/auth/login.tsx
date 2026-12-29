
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
import { sendOtp, verifyOtp } from "../../services/apiClient";
import { useAuth } from "../../context/AuthContext";

const COLORS = {
  navy: "#172554",
  blue: "#2563EB",
  background: "#F8FAFC",
  white: "#FFFFFF",
  lightBlue: "#EFF6FF",
  text: "#172554",
  muted: "#64748B",
  border: "#E2E8F0",
};

export default function LoginScreen() {
  const { setAuthenticatedSession } = useAuth();
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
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
    if (!/^[6-9]\d{9}$/.test(phone)) {
      Alert.alert("Invalid number", "Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    setLoading(true);
    try {
      await sendOtp(phone);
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
      const res = await verifyOtp(phone, otp);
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
      await sendOtp(phone);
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
                <Ionicons name="flash" size={21} color={COLORS.white} />
              </View>
              <Text style={styles.brandName}>MyBillMate</Text>
            </View>
          </View>

          {/* Illustration */}
          <View style={styles.illustrationContainer}>
            <View style={styles.outerCircle}>
              <View style={styles.innerCircle}>
                <Ionicons
                  name={step === "phone" ? "phone-portrait" : "shield-checkmark"}
                  size={48}
                  color={COLORS.blue}
                />
              </View>
              <View style={styles.smallBadge}>
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              </View>
            </View>
          </View>

          {/* Title */}
          <View style={styles.headingContainer}>
            <Text style={styles.title}>
              {step === "phone" ? "Welcome back!" : "Verify your number"}
            </Text>

            <Text style={styles.subtitle}>
              {step === "phone"
                ? "Manage your utility bills smarter with MyBillMate."
                : `Enter the 6-digit OTP for +91 ${phone}.`}
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            {step === "phone" ? (
              <>
                <Text style={styles.label}>Mobile number</Text>

                <View style={styles.phoneInputContainer}>
                  <View style={styles.countryCode}>
                    <Ionicons name="call-outline" size={15} color={COLORS.blue} />
                    <Text style={styles.countryText}>+91</Text>
                    <Ionicons
                      name="chevron-down"
                      size={15}
                      color={COLORS.muted}
                    />
                  </View>

                  <View style={styles.inputDivider} />

                  <TextInput
                    style={styles.phoneInput}
                    placeholder="Enter mobile number"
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
                  Use your registered mobile number to continue.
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
                <Text style={styles.label}>Enter OTP</Text>

                <TextInput
                  style={styles.otpInput}
                  placeholder="------"
                  placeholderTextColor="#CBD5E1"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={otp}
                  onChangeText={(value) =>
                    setOtp(value.replace(/[^0-9]/g, ""))
                  }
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
                  <Text style={styles.primaryButtonText}>Verify & Continue</Text>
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
                      setStep("phone");
                      setOtp("");
                    }}
                  >
                    <Ionicons name="pencil" size={14} color={COLORS.blue} />
                    <Text style={styles.changeNumberText}>Change number</Text>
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
                      {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend OTP"}
                    </Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>

          {/* Security Info */}
          <View style={styles.securityInfo}>
            <Ionicons
              name="lock-closed"
              size={17}
              color={COLORS.blue}
            />
            <Text style={styles.securityText}>
              Your mobile number is kept secure and private.
            </Text>
          </View>

          <View style={styles.switchAuthRow}>
            <Text style={styles.switchAuthText}>New to MyBillMate?</Text>
            <Pressable onPress={() => router.replace("/auth/signup" as Href)}>
              <Text style={styles.switchAuthLink}>Create account</Text>
            </Pressable>
          </View>

          {/* Guest Option */}
          <Pressable
            style={styles.guestButton}
            onPress={() => router.replace("/" as Href)}
          >
            <Text style={styles.guestText}>
              Continue as Guest
            </Text>
            <Ionicons name="arrow-forward" size={16} color={COLORS.blue} />
          </Pressable>

          <Text style={styles.footerText}>
            By continuing, you agree to our Terms of Service and Privacy Policy.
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
    marginTop: 48,
    marginBottom: 28,
  },
  outerCircle: {
    width: 132,
    height: 132,
    borderRadius: 66,
    backgroundColor: "#DBEAFE",
    alignItems: "center",
    justifyContent: "center",
  },
  innerCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  smallBadge: {
    position: "absolute",
    right: 5,
    bottom: 7,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#16A34A",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: COLORS.background,
  },
  headingContainer: {
    alignItems: "center",
    marginBottom: 28,
  },
  title: {
    fontSize: 27,
    fontWeight: "800",
    color: COLORS.navy,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.muted,
    textAlign: "center",
    lineHeight: 22,
    marginTop: 9,
    maxWidth: 290,
  },
  formCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  label: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.text,
    marginBottom: 12,
  },
  phoneInputContainer: {
    height: 58,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },
  countryCode: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  flag: {
    fontSize: 18,
  },
  countryText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },
  inputDivider: {
    height: 25,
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
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 10,
    lineHeight: 18,
  },
  primaryButton: {
    height: 55,
    borderRadius: 14,
    backgroundColor: COLORS.blue,
    marginTop: 24,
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
    height: 62,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: "#F8FAFC",
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: 12,
    color: COLORS.navy,
  },
  changeNumberButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  otpActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 20,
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
  changeNumberText: {
    color: COLORS.blue,
    fontSize: 13,
    fontWeight: "700",
  },
  securityInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 25,
  },
  securityText: {
    color: COLORS.muted,
    fontSize: 12,
  },
  guestButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 28,
    padding: 12,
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
    marginTop: 12,
  },
});
