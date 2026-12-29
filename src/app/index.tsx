
import React, { useState, useEffect, useRef } from "react";
import { router, type Href } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import BottomNav from "../components/BottomNav";

import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  StatusBar,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import {
  useAudioRecorder,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  createAudioPlayer,
} from "expo-audio";

import { askVoiceAI } from "../services/api";
import { getVoiceWelcome, sendOtp, verifyOtp } from "../services/apiClient";
import { useAuth } from "../context/AuthContext";

type Message = {
  id: number;
  type: "user" | "assistant";
  text: string;
  intent?: string;
  audioBase64?: string;
};

type AuthMode = "login" | "signup";

const COLORS = {
  navy: "#172554",
  navyLight: "#243B70",
  blue: "#2563EB",
  blueLight: "#EFF6FF",
  background: "#F8FAFC",
  white: "#FFFFFF",
  text: "#172554",
  muted: "#64748B",
  border: "#E2E8F0",
  amber: "#F59E0B",
  green: "#16A34A",
  red: "#DC2626",
  softBlue: "#DBEAFE",
  lightNavy: "#E8EDF7",
};

const SERVICES = [
  {
    title: "Electricity",
    subtitle: "Bills and consumption",
    icon: "flash-outline" as const,
    color: "#2563EB",
    background: "#EFF6FF",
    route: "/services/electricity",
  },
  {
    title: "Water Tax",
    subtitle: "Water charges and tax",
    icon: "water-outline" as const,
    color: "#0891B2",
    background: "#ECFEFF",
    route: "/services/water-tax",
  },
  {
    title: "Mobile Recharge",
    subtitle: "Plans and validity",
    icon: "phone-portrait-outline" as const,
    color: "#7C3AED",
    background: "#F5F3FF",
    route: "/services/recharge",
  },
  {
    title: "Bill Reminders",
    subtitle: "Stay on schedule",
    icon: "notifications-outline" as const,
    color: "#D97706",
    background: "#FFFBEB",
    route: "/reminders",
  },
  {
    title: "Complaints",
    subtitle: "Get assistance",
    icon: "document-text-outline" as const,
    color: "#DB2777",
    background: "#FDF2F8",
    route: "/complaints",
  },
  {
    title: "Bill Insights",
    subtitle: "Understand your bills",
    icon: "analytics-outline" as const,
    color: "#059669",
    background: "#ECFDF5",
    route: "/insights",
  },
];

export default function HomeScreen() {
  const {
    isAuthenticated,
    profile,
    accounts,
    welcomePlayed,
    setWelcomePlayed,
    setAuthenticatedSession,
  } = useAuth();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [playingId, setPlayingId] = useState<number | null>(null);
  const [streamingMessageId, setStreamingMessageId] =
    useState<number | null>(null);
  const [streamedText, setStreamedText] = useState("");

  // OTP UI STATE

  const [authVisible, setAuthVisible] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [authError, setAuthError] = useState("");

  const playerRef = useRef<any>(null);
  const playbackListenerRef = useRef<any>(null);
  const scrollRef = useRef<ScrollView>(null);

  // STREAMING TEXT

  useEffect(() => {
    if (streamingMessageId === null) return;

    const message = messages.find(
      item => item.id === streamingMessageId
    );

    if (!message) return;

    setStreamedText("");

    let index = 0;

    const timer = setInterval(() => {
      index += 3;
      setStreamedText(message.text.slice(0, index));

      if (index >= message.text.length) {
        clearInterval(timer);
        setStreamingMessageId(null);
      }
    }, 22);

    return () => clearInterval(timer);
  }, [streamingMessageId, messages]);

  // AUTO SCROLL

  useEffect(() => {
    scrollRef.current?.scrollToEnd({ animated: true });
  }, [messages, streamedText]);

  // AUTHENTICATED VOICE WELCOME (2-5s after entering dashboard, no mic permission needed)
  useEffect(() => {
    if (!isAuthenticated || welcomePlayed) return;

    const timer = setTimeout(async () => {
      setWelcomePlayed(true);
      try {
        const welcome = await getVoiceWelcome();
        const welcomeMsg: Message = {
          id: Date.now(),
          type: "assistant",
          text: welcome.text,
          intent: "welcome",
          audioBase64: welcome.audio_base64 || undefined,
        };
        setMessages((prev) => (prev.length === 0 ? [welcomeMsg] : prev));
        setStreamingMessageId(welcomeMsg.id);
        if (welcome.audio_base64) {
          replayAudio(welcome.audio_base64, welcomeMsg.id);
        }
      } catch {
        const fallbackName = profile?.name ? ` ${profile.name}` : "";
        const fallbackText =
          profile?.preferred_language === "ta"
            ? `வணக்கம்${fallbackName}! MyBillMate-க்கு உங்களை வரவேற்கிறோம். உங்கள் மின்சாரக் கட்டணம், குடிநீர் வரி மற்றும் மொபைல் சேவைகள் பற்றி என்னிடம் கேட்கலாம்.`
            : `Welcome${fallbackName} to MyBillMate! You can ask me about your electricity bills, water tax and mobile services.`;
        const welcomeMsg: Message = {
          id: Date.now(),
          type: "assistant",
          text: fallbackText,
          intent: "welcome",
        };
        setMessages((prev) => (prev.length === 0 ? [welcomeMsg] : prev));
      }
    }, 2500);

    return () => clearTimeout(timer);
  }, [isAuthenticated, welcomePlayed, profile, setWelcomePlayed]);

  // AUDIO CLEANUP

  useEffect(() => {
    return () => {
      playbackListenerRef.current?.remove();
      playerRef.current?.remove();

      playbackListenerRef.current = null;
      playerRef.current = null;
    };
  }, []);

  // STOP AUDIO

  const stopPlayback = () => {
    try {
      playbackListenerRef.current?.remove();
      playbackListenerRef.current = null;

      if (playerRef.current) {
        playerRef.current.pause();
        playerRef.current.remove();
        playerRef.current = null;
      }

      setPlayingId(null);
    } catch (error) {
      console.error("Stop playback error:", error);
      setPlayingId(null);
    }
  };

  // PLAY AI AUDIO

  const replayAudio = async (
    audioBase64: string,
    id: number
  ) => {
    try {
      if (!audioBase64) return;

      stopPlayback();

      const newPlayer = createAudioPlayer({
        uri: `data:audio/mpeg;base64,${audioBase64}`,
      });

      playerRef.current = newPlayer;
      setPlayingId(id);

      playbackListenerRef.current = newPlayer.addListener(
        "playbackStatusUpdate",
        (status: any) => {
          if (status.didJustFinish) {
            playbackListenerRef.current?.remove();
            playbackListenerRef.current = null;

            newPlayer.remove();

            if (playerRef.current === newPlayer) {
              playerRef.current = null;
              setPlayingId(null);
            }
          }
        }
      );

      newPlayer.play();
    } catch (error) {
      console.error("Audio playback error:", error);
      stopPlayback();

      Alert.alert("Playback Error", "Unable to play the audio.");
    }
  };

  // START RECORDING

  const startRecording = async () => {
    if (loading) return;

    try {
      stopPlayback();

      const permission =
        await requestRecordingPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Microphone Permission",
          "Please allow microphone access to use MyBillMate."
        );
        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await recorder.prepareToRecordAsync();
      recorder.record();

      setRecording(true);
    } catch (error) {
      console.error("Recording error:", error);
      Alert.alert(
        "Recording Error",
        "Unable to start recording."
      );
    }
  };

  // STOP RECORDING AND ASK AI

  const stopRecording = async () => {
    try {
      setRecording(false);
      setLoading(true);

      await recorder.stop();

      const audioUri = recorder.uri;

      if (!audioUri) {
        throw new Error("Recording file not found.");
      }

      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      const result = await askVoiceAI(audioUri);

      if (!result.transcription || !result.answer) {
        throw new Error(
          "Invalid response from MyBillMate."
        );
      }

      const userMessage: Message = {
        id: Date.now(),
        type: "user",
        text: result.transcription,
      };

      const aiMessage: Message = {
        id: Date.now() + 1,
        type: "assistant",
        text: result.answer,
        intent: result.intent,
        audioBase64: result.audio_base64,
      };

      setMessages(previous => [
        ...previous,
        userMessage,
        aiMessage,
      ]);

      setStreamingMessageId(aiMessage.id);

      if (result.audio_base64) {
        replayAudio(result.audio_base64, aiMessage.id);
      }
    } catch (error: any) {
      console.error("Voice AI Error:", error);

      Alert.alert(
        "Voice AI Error",
        error.message || "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  // CLEAR CHAT

  const clearConversation = () => {
    Alert.alert(
      "Clear conversation",
      "Do you want to clear this conversation?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: () => {
            setMessages([]);
            setStreamedText("");
            setStreamingMessageId(null);
            stopPlayback();
          },
        },
      ]
    );
  };

  // AUTHENTICATION UI

  const openAuth = (mode: AuthMode) => {
    setAuthMode(mode);
    setAuthVisible(true);
    setOtpSent(false);
    setMobile("");
    setOtp("");
    setName("");
    setAuthError("");
  };

  const closeAuth = () => {
    setAuthVisible(false);
    setOtpSent(false);
    setMobile("");
    setOtp("");
    setName("");
    setAuthError("");
  };

  const handleAuthSubmit = async () => {
    if (!otpSent) {
      if (authMode === "signup" && !name.trim()) {
        setAuthError("Please enter your full name.");
        return;
      }

      if (!/^[6-9]\d{9}$/.test(mobile)) {
        setAuthError(
          "Enter a valid 10-digit Indian mobile number."
        );
        return;
      }

      setAuthError("");
      try {
        await sendOtp(mobile, authMode === "signup" ? name.trim() : undefined);
        setOtpSent(true);
      } catch (err: any) {
        setAuthError(err?.message || "Unable to send OTP.");
      }
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setAuthError("Please enter the 6-digit OTP.");
      return;
    }

    setAuthError("");
    try {
      const res = await verifyOtp(
        mobile,
        otp,
        authMode === "signup" ? name.trim() : undefined
      );
      await setAuthenticatedSession(res.profile);
      closeAuth();
    } catch (err: any) {
      setAuthError(err?.message || "OTP verification failed.");
    }
  };

  const resendOtp = async () => {
    setOtp("");
    setAuthError("");
    try {
      await sendOtp(mobile);
      Alert.alert("OTP", "A new OTP has been sent.");
    } catch (err: any) {
      Alert.alert("OTP", err?.message || "Unable to resend OTP.");
    }
  };

  // SERVICE NAVIGATION

  const openFeature = (route: string) => {
    router.push(route as Href);
  };

  // MAIN SCREEN

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor={COLORS.background}
      />

      {/* HEADER */}

      <View style={styles.header}>
        <View style={styles.brandSection}>
          <View style={styles.brandRow}>
            <View style={styles.logoIcon}>
              <Ionicons
                name="flash"
                size={19}
                color={COLORS.white}
              />
            </View>

            <Text style={styles.logo}>
              MyBillMate
            </Text>
          </View>

          <Text style={styles.tagline}>
            Your Everyday Utility Assistant
          </Text>
        </View>

        <View style={styles.headerActions}>
          <View style={styles.headerTopRow}>
            <View style={styles.guestBadge}>
              <View style={styles.onlineDot} />
              <Text style={styles.guestText}>
                {isAuthenticated ? "SIGNED IN" : "GUEST"}
              </Text>
            </View>

            <Pressable
              style={styles.profileIconButton}
              onPress={() => router.push("/profile" as Href)}
              accessibilityRole="button"
              accessibilityLabel="Open profile"
            >
              <Ionicons
                name="person-outline"
                size={18}
                color={COLORS.navy}
              />
            </Pressable>
          </View>

          {!isAuthenticated ? (
            <Pressable
              style={styles.headerLogin}
              onPress={() => openAuth("login")}
            >
              <Text style={styles.headerLoginText}>
                Log in
              </Text>
              <Ionicons
                name="arrow-forward"
                size={13}
                color={COLORS.blue}
              />
            </Pressable>
          ) : (
            <Text style={styles.headerLoginText}>
              {accounts.length} linked
            </Text>
          )}
        </View>
      </View>

      {/* MAIN SCROLL */}

      <ScrollView
        ref={scrollRef}
        style={styles.mainScroll}
        contentContainerStyle={styles.mainContent}
        showsVerticalScrollIndicator={false}
      >
        {/* WELCOME */}

        <View style={styles.voiceSection}>
          <View style={styles.welcomeRow}>
            <View style={styles.welcomeContent}>
              <Text style={styles.eyebrow}>
                YOUR PERSONAL UTILITY ASSISTANT
              </Text>

              <Text style={styles.mainTitle}>
                {isAuthenticated && profile?.name
                  ? `Hello, ${profile.name}!`
                  : "Hello there!"}
              </Text>

              <Text style={styles.mainSubtitle}>
                What can I help you with today?
              </Text>

              <Text style={styles.description}>
                Speak naturally. I'll help you understand
                your everyday utility services.
              </Text>
            </View>

            <View style={styles.welcomeIcon}>
              <Ionicons
                name="chatbubbles-outline"
                size={30}
                color={COLORS.blue}
              />
            </View>
          </View>

          {/* VOICE CARD */}

          <View style={styles.voiceCard}>
            <View style={styles.voiceCardTop}>
              <View style={styles.voiceTitleArea}>
                <Text style={styles.voiceCardTitle}>
                  Talk to MyBillMate
                </Text>

                <Text style={styles.voiceCardSubtitle}>
                  Tamil · English · Tanglish
                </Text>
              </View>

              <View style={styles.aiStatus}>
                <View style={styles.aiStatusDot} />
                <Text style={styles.aiStatusText}>
                  AI READY
                </Text>
              </View>
            </View>

            <View style={styles.micArea}>
              <Pressable
                onPress={
                  recording ? stopRecording : startRecording
                }
                disabled={loading}
                style={({ pressed }) => [
                  styles.micButton,
                  recording && styles.recordingButton,
                  loading && styles.disabledButton,
                  pressed && !loading && styles.micPressed,
                ]}
              >
                {loading ? (
                  <ActivityIndicator
                    color={COLORS.blue}
                    size="large"
                  />
                ) : (
                  <Ionicons
                    name={
                      recording
                        ? "stop"
                        : "mic"
                    }
                    size={35}
                    color={
                      recording
                        ? COLORS.red
                        : COLORS.blue
                    }
                  />
                )}
              </Pressable>

              <Text style={styles.micTitle}>
                {recording
                  ? "Listening to you..."
                  : loading
                  ? "Understanding your question..."
                  : "Tap and speak"}
              </Text>

              <Text style={styles.micDescription}>
                {recording
                  ? "Tap again when you finish speaking"
                  : loading
                  ? "Please wait for your answer"
                  : "Ask your question in your own language"}
              </Text>
            </View>

            <View style={styles.voiceFooter}>
              <View style={styles.voiceFooterItem}>
                <Ionicons
                  name="headset-outline"
                  size={16}
                  color="#BFDBFE"
                />
                <Text style={styles.voiceFooterText}>
                  Voice replies
                </Text>
              </View>

              <View style={styles.voiceFooterDivider} />

              <Pressable
                style={styles.voiceFooterItem}
                onPress={() => router.push("/voice-assistant" as Href)}
              >
                <Ionicons
                  name="expand-outline"
                  size={16}
                  color="#BFDBFE"
                />
                <Text style={styles.voiceFooterText}>
                  Open full assistant
                </Text>
              </Pressable>
            </View>
          </View>

          {/* CONVERSATION */}

          <View style={styles.conversationHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                Conversation
              </Text>

              <Text style={styles.sectionSubtitle}>
                Your assistant responses appear here
              </Text>
            </View>

            {messages.length > 0 && (
              <Pressable
                onPress={clearConversation}
                style={styles.clearButton}
              >
                <Ionicons
                  name="trash-outline"
                  size={15}
                  color={COLORS.red}
                />
                <Text style={styles.clearText}>
                  Clear
                </Text>
              </Pressable>
            )}
          </View>

          {messages.length === 0 ? (
            <View style={styles.emptyConversation}>
              <View style={styles.emptyIconBox}>
                <Ionicons
                  name="chatbubbles-outline"
                  size={26}
                  color={COLORS.blue}
                />
              </View>

              <Text style={styles.emptyTitle}>
                Start a conversation
              </Text>

              <Text style={styles.emptyDescription}>
                Try asking something like:
              </Text>

              <View style={styles.suggestionList}>
                {[
                  "மின்வெட்டு ஏன் ஏற்படுகிறது?",
                  "How is my electricity bill calculated?",
                  "How does mobile recharge work?",
                ].map((item, index) => (
                  <View
                    key={index}
                    style={styles.suggestion}
                  >
                    <Ionicons
                      name="arrow-up-forward"
                      size={15}
                      color={COLORS.blue}
                    />

                    <Text style={styles.suggestionText}>
                      {item}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ) : (
            <View style={styles.chatContent}>
              {messages.map(message => {
                const isStreaming =
                  message.id === streamingMessageId;

                const displayText = isStreaming
                  ? streamedText
                  : message.text;

                return (
                  <View
                    key={message.id}
                    style={[
                      styles.messageRow,
                      message.type === "user"
                        ? styles.userRow
                        : styles.aiRow,
                    ]}
                  >
                    {message.type === "assistant" && (
                      <View style={styles.avatar}>
                        <Ionicons
                          name="flash"
                          size={17}
                          color={COLORS.white}
                        />
                      </View>
                    )}

                    <View
                      style={[
                        styles.bubble,
                        message.type === "user"
                          ? styles.userBubble
                          : styles.aiBubble,
                      ]}
                    >
                      <Text style={styles.messageLabel}>
                        {message.type === "user"
                          ? "YOU"
                          : "MYBILLMATE"}
                      </Text>

                      <Text style={styles.messageText}>
                        {displayText}
                        {isStreaming && (
                          <Text style={styles.cursor}>
                            ▍
                          </Text>
                        )}
                      </Text>

                      {message.type === "assistant" && (
                        <>
                          {message.intent && (
                            <Text style={styles.intentText}>
                              {message.intent.replace(/_/g, " ")}
                            </Text>
                          )}

                          {message.audioBase64 && (
                            <Pressable
                              style={[
                                styles.replayButton,
                                playingId === message.id &&
                                  styles.replayActive,
                              ]}
                              onPress={() => {
                                if (playingId === message.id) {
                                  stopPlayback();
                                } else {
                                  replayAudio(
                                    message.audioBase64!,
                                    message.id
                                  );
                                }
                              }}
                            >
                              <Ionicons
                                name={
                                  playingId === message.id
                                    ? "stop-circle-outline"
                                    : "volume-high-outline"
                                }
                                size={18}
                                color={
                                  playingId === message.id
                                    ? COLORS.red
                                    : COLORS.blue
                                }
                              />

                              <Text
                                style={[
                                  styles.replayText,
                                  playingId === message.id &&
                                    styles.replayActiveText,
                                ]}
                              >
                                {playingId === message.id
                                  ? "Stop speaking"
                                  : "Listen to answer"}
                              </Text>
                            </Pressable>
                          )}
                        </>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          )}

          {loading && (
            <View style={styles.loadingRow}>
              <ActivityIndicator
                size="small"
                color={COLORS.blue}
              />

              <Text style={styles.loadingText}>
                MyBillMate is preparing your answer...
              </Text>
            </View>
          )}
        </View>

        {/* UTILITY HUB */}

        <View style={styles.featuresSection}>
          <View style={styles.sectionHeading}>
            <View>
              <Text style={styles.sectionTitle}>
                Your Utility Hub
              </Text>

              <Text style={styles.sectionSubtitle}>
                Everything you need in one place
              </Text>
            </View>

            <Text style={styles.featureCount}>
              06 SERVICES
            </Text>
          </View>

          <View style={styles.serviceGrid}>
            {SERVICES.map(service => (
              <Pressable
                key={service.title}
                style={({ pressed }) => [
                  styles.serviceCard,
                  pressed && styles.serviceCardPressed,
                ]}
                onPress={() => openFeature(service.route)}
              >
                <View
                  style={[
                    styles.serviceIconBox,
                    { backgroundColor: service.background },
                  ]}
                >
                  <Ionicons
                    name={service.icon}
                    size={24}
                    color={service.color}
                  />
                </View>

                <Text style={styles.serviceTitle}>
                  {service.title}
                </Text>

                <Text style={styles.serviceSubtitle}>
                  {service.subtitle}
                </Text>

                <View style={styles.serviceArrow}>
                  <Ionicons
                    name="arrow-up-forward"
                    size={14}
                    color={COLORS.muted}
                  />
                </View>
              </Pressable>
            ))}
          </View>

          {/* ACCOUNT CARD */}

          <View style={styles.accountCard}>
            <View style={styles.accountTop}>
              <View style={styles.accountIcon}>
                <Ionicons
                  name="person-outline"
                  size={23}
                  color={COLORS.blue}
                />
              </View>

              <View style={styles.accountTextArea}>
                <Text style={styles.accountTitle}>
                  Make MyBillMate yours
                </Text>

                <Text style={styles.accountDescription}>
                  Log in to access personalized utility
                  assistance and your account features.
                </Text>
              </View>
            </View>

            <View style={styles.accountButtons}>
              <Pressable
                style={({ pressed }) => [
                  styles.loginButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={() => openAuth("login")}
              >
                <Text style={styles.loginButtonText}>
                  Log in
                </Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.signupButton,
                  pressed && styles.buttonPressed,
                ]}
                onPress={() => openAuth("signup")}
              >
                <Text style={styles.signupButtonText}>
                  Create account
                </Text>

                <Ionicons
                  name="arrow-forward"
                  size={15}
                  color={COLORS.white}
                />
              </Pressable>
            </View>

            <Text style={styles.accountNote}>
              Your everyday utility companion.
            </Text>
          </View>

          <Text style={styles.bottomBrand}>
            MYBILLMATE • SMARTER EVERYDAY SERVICES
          </Text>
        </View>
      </ScrollView>

      <BottomNav />

      {/* LOGIN / SIGNUP MODAL */}

      <Modal
        visible={authVisible}
        animationType="slide"
        transparent
        onRequestClose={closeAuth}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={
            Platform.OS === "ios"
              ? "padding"
              : undefined
          }
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={closeAuth}
          />

          <View style={styles.authSheet}>
            <View style={styles.modalHandle} />

            <View style={styles.authHeader}>
              <View style={styles.authHeaderContent}>
                <Text style={styles.authTitle}>
                  {otpSent
                    ? "Verify your number"
                    : authMode === "login"
                    ? "Welcome back!"
                    : "Join MyBillMate"}
                </Text>

                <Text style={styles.authSubtitle}>
                  {otpSent
                    ? `Enter the OTP sent to +91 ${mobile}`
                    : "Continue with your mobile number"}
                </Text>
              </View>

              <Pressable
                style={styles.closeButton}
                onPress={closeAuth}
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={COLORS.navy}
                />
              </Pressable>
            </View>

            {!otpSent ? (
              <>
                {authMode === "signup" && (
                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>
                      FULL NAME
                    </Text>

                    <TextInput
                      style={styles.authInput}
                      placeholder="Enter your full name"
                      placeholderTextColor="#94A3B8"
                      value={name}
                      onChangeText={value => {
                        setName(value);
                        setAuthError("");
                      }}
                    />
                  </View>
                )}

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    MOBILE NUMBER
                  </Text>

                  <View style={styles.phoneInputContainer}>
                    <Text style={styles.phoneCode}>
                      +91
                    </Text>

                    <View style={styles.phoneDivider} />

                    <TextInput
                      style={styles.phoneInput}
                      placeholder="10-digit mobile number"
                      placeholderTextColor="#94A3B8"
                      keyboardType="number-pad"
                      maxLength={10}
                      value={mobile}
                      onChangeText={value => {
                        setMobile(
                          value.replace(/[^0-9]/g, "")
                        );
                        setAuthError("");
                      }}
                    />
                  </View>
                </View>
              </>
            ) : (
              <>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>
                    ENTER 6-DIGIT OTP
                  </Text>

                  <TextInput
                    style={styles.otpField}
                    placeholder="------"
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    maxLength={6}
                    textContentType="oneTimeCode"
                    value={otp}
                    onChangeText={value => {
                      setOtp(
                        value.replace(/[^0-9]/g, "")
                      );
                      setAuthError("");
                    }}
                  />
                </View>

                <Pressable
                  onPress={() => {
                    setOtpSent(false);
                    setOtp("");
                    setAuthError("");
                  }}
                >
                  <Text style={styles.changeNumberText}>
                    <Ionicons
                      name="arrow-back"
                      size={13}
                    />{" "}
                    Change mobile number
                  </Text>
                </Pressable>

                <Pressable onPress={resendOtp}>
                  <Text style={styles.resendOtpText}>
                    Didn't receive OTP? Resend
                  </Text>
                </Pressable>
              </>
            )}

            {authError ? (
              <Text style={styles.authError}>
                {authError}
              </Text>
            ) : null}

            <Pressable
              style={styles.authSubmit}
              onPress={handleAuthSubmit}
            >
              <Text style={styles.authSubmitText}>
                {otpSent
                  ? "Verify & Continue"
                  : "Send OTP"}
              </Text>

              <Ionicons
                name="arrow-forward"
                size={18}
                color={COLORS.white}
              />
            </Pressable>

            {!otpSent && (
              <>
                <View style={styles.authSwitch}>
                  <Text style={styles.authSwitchText}>
                    {authMode === "login"
                      ? "Don't have an account?"
                      : "Already have an account?"}
                  </Text>

                  <Pressable
                    onPress={() => {
                      setAuthMode(
                        authMode === "login"
                          ? "signup"
                          : "login"
                      );
                      setName("");
                      setAuthError("");
                    }}
                  >
                    <Text style={styles.authSwitchAction}>
                      {authMode === "login"
                        ? "Sign up"
                        : "Log in"}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.authSecurity}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={15}
                    color={COLORS.green}
                  />

                  <Text style={styles.authDisclaimer}>
                    Secure mobile number verification.
                    Your information stays protected.
                  </Text>
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  header: {
    paddingHorizontal: 21,
    paddingTop: 12,
    paddingBottom: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.background,
  },

  brandSection: {
    flex: 1,
  },

  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  logoIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.blue,
    alignItems: "center",
    justifyContent: "center",
  },

  logo: {
    fontSize: 23,
    fontWeight: "900",
    letterSpacing: -0.8,
    color: COLORS.navy,
  },

  tagline: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 5,
  },

  headerActions: {
    alignItems: "flex-end",
    gap: 5,
  },

  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },

  profileIconButton: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },

  guestBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },

  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: COLORS.green,
  },

  guestText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#166534",
    letterSpacing: 0.6,
  },

  headerLogin: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 4,
  },

  headerLoginText: {
    color: COLORS.blue,
    fontWeight: "800",
    fontSize: 12,
  },

  mainScroll: {
    flex: 1,
  },

  mainContent: {
    paddingBottom: 30,
  },

  voiceSection: {
    paddingHorizontal: 19,
  },

  welcomeRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 5,
    marginBottom: 20,
  },

  welcomeContent: {
    flex: 1,
  },

  eyebrow: {
    fontSize: 9,
    fontWeight: "800",
    color: COLORS.blue,
    letterSpacing: 1.1,
  },

  mainTitle: {
    fontSize: 30,
    fontWeight: "900",
    color: COLORS.navy,
    marginTop: 8,
    letterSpacing: -0.7,
  },

  mainSubtitle: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.navy,
    marginTop: 4,
  },

  description: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 8,
    lineHeight: 19,
    maxWidth: 290,
  },

  welcomeIcon: {
    width: 57,
    height: 57,
    backgroundColor: COLORS.softBlue,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },

  voiceCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 24,
    padding: 18,
    overflow: "hidden",
  },

  voiceCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  voiceTitleArea: {
    flex: 1,
  },

  voiceCardTitle: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: "800",
  },

  voiceCardSubtitle: {
    color: "#CBD5E1",
    fontSize: 11,
    marginTop: 4,
  },

  aiStatus: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#263E70",
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 20,
  },

  aiStatusDot: {
    width: 6,
    height: 6,
    borderRadius: 4,
    backgroundColor: "#4ADE80",
  },

  aiStatusText: {
    fontSize: 8,
    color: "#E0F2FE",
    fontWeight: "800",
  },

  micArea: {
    alignItems: "center",
    paddingVertical: 25,
  },

  micButton: {
    width: 91,
    height: 91,
    borderRadius: 50,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 6,
    borderColor: "#36558E",
    elevation: 6,
  },

  recordingButton: {
    backgroundColor: "#FEE2E2",
    borderColor: "#FCA5A5",
  },

  disabledButton: {
    opacity: 0.7,
  },

  micPressed: {
    transform: [{ scale: 0.94 }],
  },

  micTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 15,
  },

  micDescription: {
    color: "#CBD5E1",
    fontSize: 10,
    marginTop: 5,
    textAlign: "center",
  },

  voiceFooter: {
    borderTopWidth: 1,
    borderTopColor: "#354B76",
    paddingTop: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 24,
  },

  voiceFooterItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  voiceFooterText: {
    color: "#DBEAFE",
    fontSize: 10,
    fontWeight: "600",
  },

  voiceFooterDivider: {
    width: 1,
    height: 16,
    backgroundColor: "#53678D",
  },

  conversationHeader: {
    marginTop: 26,
    marginBottom: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: COLORS.navy,
  },

  sectionSubtitle: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: 4,
  },

  clearButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    padding: 7,
  },

  clearText: {
    color: COLORS.red,
    fontSize: 11,
    fontWeight: "700",
  },

  emptyConversation: {
    backgroundColor: COLORS.white,
    borderRadius: 19,
    padding: 18,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  emptyIconBox: {
    width: 49,
    height: 49,
    borderRadius: 16,
    backgroundColor: COLORS.blueLight,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },

  emptyTitle: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: "800",
  },

  emptyDescription: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },

  suggestionList: {
    width: "100%",
    gap: 8,
    marginTop: 15,
  },

  suggestion: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    padding: 12,
    borderRadius: 11,
    gap: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  suggestionText: {
    color: "#475569",
    fontSize: 11,
    flex: 1,
  },

  chatContent: {
    gap: 15,
    paddingVertical: 5,
  },

  messageRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },

  userRow: {
    justifyContent: "flex-end",
  },

  aiRow: {
    justifyContent: "flex-start",
  },

  avatar: {
    width: 33,
    height: 33,
    borderRadius: 12,
    backgroundColor: COLORS.navy,
    alignItems: "center",
    justifyContent: "center",
  },

  bubble: {
    maxWidth: "86%",
    padding: 14,
    borderRadius: 17,
  },

  userBubble: {
    backgroundColor: COLORS.softBlue,
    borderBottomRightRadius: 4,
  },

  aiBubble: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 4,
    elevation: 2,
    flexShrink: 1,
  },

  messageLabel: {
    fontSize: 9,
    color: COLORS.blue,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 8,
  },

  messageText: {
    fontSize: 14,
    color: COLORS.navy,
    lineHeight: 23,
  },

  cursor: {
    color: COLORS.blue,
    fontWeight: "900",
  },

  intentText: {
    fontSize: 9,
    color: COLORS.muted,
    marginTop: 10,
    letterSpacing: 0.5,
  },

  replayButton: {
    marginTop: 12,
    backgroundColor: COLORS.blueLight,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 10,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },

  replayActive: {
    backgroundColor: "#FEE2E2",
  },

  replayText: {
    color: COLORS.blue,
    fontSize: 11,
    fontWeight: "800",
  },

  replayActiveText: {
    color: COLORS.red,
  },

  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 13,
  },

  loadingText: {
    fontSize: 11,
    color: COLORS.muted,
  },

  featuresSection: {
    marginTop: 30,
    paddingHorizontal: 19,
  },

  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },

  featureCount: {
    fontSize: 9,
    fontWeight: "800",
    color: COLORS.muted,
    letterSpacing: 0.7,
  },

  serviceGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 11,
  },

  serviceCard: {
    width: "48.5%",
    minHeight: 139,
    backgroundColor: COLORS.white,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 13,
    elevation: 1,
  },

  serviceCardPressed: {
    backgroundColor: COLORS.blueLight,
    transform: [{ scale: 0.97 }],
  },

  serviceIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 11,
  },

  serviceTitle: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "800",
  },

  serviceSubtitle: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 5,
  },

  serviceArrow: {
    position: "absolute",
    right: 13,
    top: 14,
  },

  accountCard: {
    backgroundColor: "#EAF1FF",
    borderRadius: 20,
    padding: 17,
    marginTop: 22,
    borderWidth: 1,
    borderColor: "#D6E3FA",
  },

  accountTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },

  accountIcon: {
    width: 45,
    height: 45,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },

  accountTextArea: {
    flex: 1,
  },

  accountTitle: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: "900",
  },

  accountDescription: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 5,
  },

  accountButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 17,
  },

  loginButton: {
    flex: 1,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: COLORS.blue,
    borderRadius: 11,
    alignItems: "center",
    backgroundColor: COLORS.white,
  },

  loginButtonText: {
    color: COLORS.blue,
    fontSize: 12,
    fontWeight: "800",
  },

  signupButton: {
    flex: 1.3,
    paddingVertical: 13,
    backgroundColor: COLORS.blue,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
  },

  signupButtonText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: "800",
  },

  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },

  accountNote: {
    textAlign: "center",
    fontSize: 9,
    color: COLORS.muted,
    marginTop: 13,
  },

  bottomBrand: {
    textAlign: "center",
    color: "#94A3B8",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
    marginTop: 25,
  },

  // AUTH MODAL

  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.55)",
  },

  authSheet: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 27,
    borderTopRightRadius: 27,
    paddingHorizontal: 23,
    paddingTop: 12,
    paddingBottom: Platform.OS === "ios" ? 35 : 25,
  },

  modalHandle: {
    width: 43,
    height: 4,
    backgroundColor: "#CBD5E1",
    borderRadius: 5,
    alignSelf: "center",
    marginBottom: 23,
  },

  authHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 22,
  },

  authHeaderContent: {
    flex: 1,
  },

  authTitle: {
    color: COLORS.navy,
    fontSize: 25,
    fontWeight: "900",
  },

  authSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
  },

  closeButton: {
    width: 35,
    height: 35,
    borderRadius: 12,
    backgroundColor: COLORS.lightNavy,
    alignItems: "center",
    justifyContent: "center",
  },

  inputGroup: {
    marginBottom: 15,
  },

  inputLabel: {
    color: COLORS.muted,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 8,
  },

  authInput: {
    height: 50,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    color: COLORS.navy,
    fontSize: 13,
  },

  phoneInputContainer: {
    height: 52,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
  },

  phoneCode: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: "800",
  },

  phoneDivider: {
    height: 24,
    width: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 12,
  },

  phoneInput: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 14,
    height: "100%",
  },

  otpField: {
    height: 58,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    textAlign: "center",
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: 9,
    color: COLORS.navy,
  },

  changeNumberText: {
    color: COLORS.blue,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 5,
  },

  resendOtpText: {
    color: COLORS.blue,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
    marginTop: 17,
  },

  authError: {
    color: COLORS.red,
    fontSize: 12,
    marginTop: 10,
  },

  authSubmit: {
    height: 52,
    backgroundColor: COLORS.blue,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    marginTop: 15,
  },

  authSubmitText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: "900",
  },

  authSwitch: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 5,
    marginTop: 19,
  },

  authSwitchText: {
    fontSize: 11,
    color: COLORS.muted,
  },

  authSwitchAction: {
    fontSize: 11,
    color: COLORS.blue,
    fontWeight: "900",
  },

  authSecurity: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 15,
  },

  authDisclaimer: {
    color: COLORS.muted,
    textAlign: "center",
    fontSize: 9,
    lineHeight: 15,
  },
});
