
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Alert,
  StatusBar,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams, type Href } from "expo-router";

import {
  useAudioRecorder,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  createAudioPlayer,
} from "expo-audio";

import { askVoiceAI } from "../services/api";
import { useAuth } from "../context/AuthContext";

const C = {
  navy: "#172554",
  blue: "#2563EB",
  background: "#F8FAFC",
  white: "#FFFFFF",
  text: "#172554",
  muted: "#64748B",
  border: "#E2E8F0",
  lightBlue: "#EFF6FF",
  green: "#16A34A",
  red: "#DC2626",
};

type Message = {
  id: number;
  type: "user" | "assistant";
  text: string;
  intent?: string;
  audioBase64?: string;
};

type LanguageOption = "Tamil" | "English" | "Tanglish";

const SERVICE_CONTEXT: Record<
  string,
  { label: string; examples: string[] }
> = {
  electricity: {
    label: "Electricity Bills",
    examples: [
      "How is electricity bill calculated?",
      "மின்சார கட்டணம் எப்படி கணக்கிடப்படுகிறது?",
      "Why did my EB units increase this month?",
    ],
  },
  water: {
    label: "Water Tax",
    examples: [
      "How do I check my water tax assessment?",
      "தண்ணீர் வரி எப்போது கட்ட வேண்டும்?",
      "What happens if water tax due date passes?",
    ],
  },
  recharge: {
    label: "Mobile Recharge",
    examples: [
      "How does mobile recharge validity work?",
      "எனக்கு சிறந்த டேட்டா பிளான் எது?",
      "Difference between unlimited and data add-on packs?",
    ],
  },
};

export default function VoiceAssistantScreen() {
  const { isAuthenticated } = useAuth();
  const { service } = useLocalSearchParams<{ service?: string }>();
  const serviceKey = typeof service === "string" ? service.toLowerCase() : "";
  const activeContext = SERVICE_CONTEXT[serviceKey];

  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedLanguage, setSelectedLanguage] =
    useState<LanguageOption>("Tanglish");
  const [messages, setMessages] = useState<Message[]>([]);
  const [playingId, setPlayingId] = useState<number | null>(null);

  const [streamingMessageId, setStreamingMessageId] =
    useState<number | null>(null);

  const [streamedText, setStreamedText] = useState("");

  const scrollRef = useRef<ScrollView>(null);
  const playerRef = useRef<any>(null);
  const listenerRef = useRef<any>(null);

  // STREAMING RESPONSE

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
    scrollRef.current?.scrollToEnd({
      animated: true,
    });
  }, [messages, streamedText]);

  // AUDIO CLEANUP

  useEffect(() => {
    return () => {
      listenerRef.current?.remove();
      playerRef.current?.remove();

      listenerRef.current = null;
      playerRef.current = null;
    };
  }, []);

  // STOP PLAYBACK

  const stopPlayback = () => {
    try {
      listenerRef.current?.remove();
      listenerRef.current = null;

      if (playerRef.current) {
        playerRef.current.pause();
        playerRef.current.remove();
        playerRef.current = null;
      }

      setPlayingId(null);
    } catch (error) {
      console.log("Playback stop error:", error);
      setPlayingId(null);
    }
  };

  // PLAY AI RESPONSE

  const playAudio = (audio: string, id: number) => {
    try {
      if (!audio) return;

      stopPlayback();

      const player = createAudioPlayer({
        uri: `data:audio/mpeg;base64,${audio}`,
      });

      playerRef.current = player;
      setPlayingId(id);

      listenerRef.current = player.addListener(
        "playbackStatusUpdate",
        (status: any) => {
          if (status.didJustFinish) {
            listenerRef.current?.remove();
            listenerRef.current = null;

            player.remove();

            if (playerRef.current === player) {
              playerRef.current = null;
              setPlayingId(null);
            }
          }
        }
      );

      player.play();
    } catch (error) {
      console.log("Audio playback error:", error);
      stopPlayback();

      Alert.alert(
        "Playback Error",
        "Unable to play this response."
      );
    }
  };

  // START RECORDING

  const startRecording = async () => {
    if (loading || recording) return;

    try {
      setErrorMsg(null);
      stopPlayback();

      const permission =
        await requestRecordingPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Microphone Permission",
          "Please allow microphone access to use voice assistant."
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

  // STOP RECORDING AND SEND TO BACKEND

  const stopRecording = async () => {
    if (!recording) return;

    try {
      setRecording(false);
      setLoading(true);
      setErrorMsg(null);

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
        throw new Error("Invalid response from voice assistant.");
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
        playAudio(result.audio_base64, aiMessage.id);
      }
    } catch (error: any) {
      console.error("Voice AI Error:", error);
      const msg = error?.message || "Something went wrong.";
      setErrorMsg(msg);

      Alert.alert(
        "Voice Assistant",
        msg
      );
    } finally {
      setLoading(false);
    }
  };

  // CLEAR CHAT

  const clearChat = () => {
    Alert.alert(
      "Clear conversation",
      "Are you sure you want to clear this conversation?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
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

  // MIC BUTTON

  const handleMicPress = () => {
    if (loading) return;

    if (recording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={C.navy}
      />

      {/* HEADER */}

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
          <Ionicons
            name="arrow-back"
            size={22}
            color={C.white}
          />
        </Pressable>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>
            Voice Assistant
          </Text>

          <View style={styles.statusRow}>
            <View style={styles.onlineDot} />

            <Text style={styles.statusText}>
              {activeContext
                ? `Context: ${activeContext.label}`
                : "Your utility assistant"}
            </Text>
          </View>
        </View>

        <Pressable
          style={styles.clearHeaderButton}
          onPress={clearChat}
        >
          <Ionicons
            name="trash-outline"
            size={19}
            color={C.white}
          />
        </Pressable>
      </View>

      {errorMsg ? (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle-outline" size={17} color={C.red} />
          <Text style={styles.errorBannerText} numberOfLines={2}>
            {errorMsg}
          </Text>
          <Pressable onPress={() => setErrorMsg(null)} hitSlop={8}>
            <Ionicons name="close" size={17} color={C.red} />
          </Pressable>
        </View>
      ) : null}

      {/* CONVERSATION */}

      <ScrollView
        ref={scrollRef}
        style={styles.chatScroll}
        contentContainerStyle={styles.chatContent}
        showsVerticalScrollIndicator={false}
      >
        {messages.length === 0 ? (
          <View style={styles.welcomeSection}>
            <View style={styles.welcomeIcon}>
              <Ionicons
                name="chatbubbles"
                size={34}
                color={C.blue}
              />
            </View>

            <Text style={styles.welcomeTitle}>
              Hello! How can I help?
            </Text>

            <Text style={styles.welcomeDescription}>
              {activeContext
                ? `Ask me anything about ${activeContext.label.toLowerCase()}.`
                : "Ask me anything about electricity bills, water tax or mobile recharge."}
            </Text>

            <View style={styles.languageRow}>
              {(["Tamil", "English", "Tanglish"] as LanguageOption[]).map(
                (lang) => (
                  <Pressable
                    key={lang}
                    onPress={() => setSelectedLanguage(lang)}
                    style={[
                      styles.languageChip,
                      selectedLanguage === lang && styles.languageChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.languageChipText,
                        selectedLanguage === lang &&
                          styles.languageChipTextActive,
                      ]}
                    >
                      {lang}
                    </Text>
                  </Pressable>
                )
              )}
            </View>

            <View style={styles.examples}>
              <Text style={styles.examplesTitle}>
                TRY ASKING
              </Text>

              {(
                activeContext?.examples || [
                  "How is electricity bill calculated?",
                  "மின்சார கட்டணம் எப்படி கணக்கிடப்படுகிறது?",
                  "How does mobile recharge work?",
                ]
              ).map((item, index) => (
                <View
                  key={index}
                  style={styles.exampleCard}
                >
                  <Ionicons
                    name="chatbox-ellipses-outline"
                    size={17}
                    color={C.blue}
                  />

                  <Text style={styles.exampleText}>
                    {item}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View style={styles.messages}>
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
                    <View style={styles.messageAvatar}>
                      <Ionicons
                        name="flash"
                        size={16}
                        color={C.white}
                      />
                    </View>
                  )}

                  <View
                    style={[
                      styles.messageBubble,
                      message.type === "user"
                        ? styles.userBubble
                        : styles.assistantBubble,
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

                    {message.intent && (
                      <Text style={styles.intentText}>
                        {message.intent.replace(/_/g, " ")}
                      </Text>
                    )}

                    {message.audioBase64 && (
                      <Pressable
                        style={[
                          styles.audioButton,
                          playingId === message.id &&
                            styles.audioButtonActive,
                        ]}
                        onPress={() => {
                          if (playingId === message.id) {
                            stopPlayback();
                          } else {
                            playAudio(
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
                          size={19}
                          color={
                            playingId === message.id
                              ? C.red
                              : C.blue
                          }
                        />

                        <Text style={styles.audioButtonText}>
                          {playingId === message.id
                            ? "Stop audio"
                            : "Listen to answer"}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {loading && (
          <View style={styles.processing}>
            <ActivityIndicator
              color={C.blue}
              size="small"
            />

            <Text style={styles.processingText}>
              Understanding your question...
            </Text>
          </View>
        )}
      </ScrollView>

      {/* VOICE CONTROL PANEL */}

      <View style={styles.voicePanel}>
        <View style={styles.panelTop}>
          <View>
            <Text style={styles.panelTitle}>
              {recording
                ? "Listening to you"
                : loading
                ? "Processing your voice"
                : "Talk to MyBillMate"}
            </Text>

            <Text style={styles.panelSubtitle}>
              {recording
                ? "Tap stop when you finish speaking"
                : loading
                ? "Please wait for your answer"
                : "Press the microphone and start speaking"}
            </Text>
          </View>

          <View style={styles.languageTag}>
            <Text style={styles.languageTagText}>
              {selectedLanguage}
            </Text>
          </View>
        </View>

        {/* VOICE VISUALIZER */}

        <View style={styles.waveContainer}>
          {Array.from({ length: 25 }).map((_, index) => (
            <View
              key={index}
              style={[
                styles.waveBar,
                {
                  height:
                    recording
                      ? 9 + ((index * 13) % 27)
                      : loading
                      ? 8 + ((index * 7) % 15)
                      : 5 + ((index * 5) % 10),
                  backgroundColor: recording
                    ? C.blue
                    : loading
                    ? "#93C5FD"
                    : "#CBD5E1",
                },
              ]}
            />
          ))}
        </View>

        <Pressable
          onPress={handleMicPress}
          disabled={loading}
          style={({ pressed }) => [
            styles.micButton,
            recording && styles.micRecording,
            loading && styles.micDisabled,
            pressed && !loading && styles.micPressed,
          ]}
        >
          {loading ? (
            <ActivityIndicator
              color={C.blue}
              size="large"
            />
          ) : (
            <Ionicons
              name={recording ? "stop" : "mic"}
              size={34}
              color={recording ? C.red : C.white}
            />
          )}
        </Pressable>

        <Text style={styles.micHint}>
          {recording
            ? "TAP TO STOP"
            : loading
            ? "PLEASE WAIT"
            : "TAP TO SPEAK"}
        </Text>

        <View style={styles.panelFooter}>
          <View style={styles.footerItem}>
            <Ionicons
              name="shield-checkmark-outline"
              size={15}
              color={C.muted}
            />

            <Text style={styles.footerText}>
              {isAuthenticated ? "Signed-in access" : "Guest access"}
            </Text>
          </View>

          <View style={styles.footerItem}>
            <Ionicons
              name="volume-high-outline"
              size={15}
              color={C.muted}
            />

            <Text style={styles.footerText}>
              Voice responses
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

// --------------------------------------------------
// STYLES
// --------------------------------------------------

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },

  header: {
    backgroundColor: C.navy,
    paddingTop: 48,
    paddingBottom: 20,
    paddingHorizontal: 19,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: "#293D6B",
    alignItems: "center",
    justifyContent: "center",
  },

  headerInfo: {
    flex: 1,
  },

  headerTitle: {
    color: C.white,
    fontSize: 18,
    fontWeight: "900",
  },

  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 5,
  },

  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: "#4ADE80",
  },

  statusText: {
    color: "#CBD5E1",
    fontSize: 10,
  },

  clearHeaderButton: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: "#293D6B",
    alignItems: "center",
    justifyContent: "center",
  },

  chatScroll: {
    flex: 1,
  },

  chatContent: {
    flexGrow: 1,
    padding: 19,
    paddingBottom: 25,
  },

  welcomeSection: {
    alignItems: "center",
    paddingTop: 24,
  },

  welcomeIcon: {
    width: 75,
    height: 75,
    backgroundColor: "#DBEAFE",
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
  },

  welcomeTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: C.navy,
    marginTop: 20,
    textAlign: "center",
  },

  welcomeDescription: {
    fontSize: 12,
    color: C.muted,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 9,
    maxWidth: 290,
  },

  languageBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: C.lightBlue,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 19,
  },

  languageText: {
    color: C.blue,
    fontWeight: "700",
    fontSize: 11,
  },

  examples: {
    width: "100%",
    marginTop: 34,
    gap: 10,
  },

  examplesTitle: {
    fontSize: 10,
    color: C.muted,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 2,
  },

  exampleCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 14,
    backgroundColor: C.white,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: C.border,
  },

  exampleText: {
    color: C.text,
    fontSize: 12,
    flex: 1,
  },

  messages: {
    gap: 17,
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

  messageAvatar: {
    width: 32,
    height: 32,
    borderRadius: 11,
    backgroundColor: C.navy,
    alignItems: "center",
    justifyContent: "center",
  },

  messageBubble: {
    maxWidth: "85%",
    padding: 14,
    borderRadius: 16,
  },

  userBubble: {
    backgroundColor: "#DBEAFE",
    borderBottomRightRadius: 4,
  },

  assistantBubble: {
    backgroundColor: C.white,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: C.border,
  },

  messageLabel: {
    color: C.blue,
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 7,
  },

  messageText: {
    color: C.text,
    fontSize: 14,
    lineHeight: 23,
  },

  cursor: {
    color: C.blue,
    fontWeight: "900",
  },

  intentText: {
    color: C.muted,
    fontSize: 9,
    marginTop: 9,
  },

  audioButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    alignSelf: "flex-start",
    backgroundColor: C.lightBlue,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 12,
  },

  audioButtonActive: {
    backgroundColor: "#FEE2E2",
  },

  audioButtonText: {
    color: C.blue,
    fontSize: 11,
    fontWeight: "800",
  },

  processing: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginTop: 18,
    padding: 12,
  },

  processingText: {
    color: C.muted,
    fontSize: 11,
  },

  voicePanel: {
    backgroundColor: C.white,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: Platform.OS === "ios" ? 29 : 20,
    borderTopWidth: 1,
    borderTopColor: C.border,
    alignItems: "center",
  },

  panelTop: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  panelTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: C.navy,
  },

  panelSubtitle: {
    color: C.muted,
    fontSize: 10,
    marginTop: 5,
  },

  languageTag: {
    backgroundColor: C.lightBlue,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
  },

  languageTagText: {
    color: C.blue,
    fontSize: 10,
    fontWeight: "800",
  },

  waveContainer: {
    flexDirection: "row",
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    marginTop: 14,
    marginBottom: 11,
  },

  waveBar: {
    width: 4,
    borderRadius: 5,
  },

  micButton: {
    width: 75,
    height: 75,
    borderRadius: 40,
    backgroundColor: C.blue,
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
    borderWidth: 5,
    borderColor: "#DBEAFE",
  },

  micRecording: {
    backgroundColor: "#FEE2E2",
    borderColor: "#FECACA",
  },

  micDisabled: {
    opacity: 0.7,
  },

  micPressed: {
    transform: [{ scale: 0.94 }],
  },

  micHint: {
    fontSize: 9,
    fontWeight: "900",
    letterSpacing: 1.2,
    color: C.muted,
    marginTop: 10,
  },

  panelFooter: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 25,
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: C.border,
    width: "100%",
  },

  footerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },

  footerText: {
    color: C.muted,
    fontSize: 10,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#FECACA",
  },
  errorBannerText: {
    flex: 1,
    color: C.red,
    fontSize: 12,
    fontWeight: "600",
  },
  languageRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 18,
  },
  languageChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
  },
  languageChipActive: {
    backgroundColor: C.lightBlue,
    borderColor: C.blue,
  },
  languageChipText: {
    color: C.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  languageChipTextActive: {
    color: C.blue,
    fontWeight: "800",
  },
});
