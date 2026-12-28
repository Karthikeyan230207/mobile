
import { File } from "expo-file-system";
import { fetch } from "expo/fetch";

const API_BASE_URL = "http://192.168.43.34:5000";

export const askVoiceAI = async (audioUri) => {

  const audioFile = new File(audioUri);

  const response = await fetch(
    `${API_BASE_URL}/voice/query`,
    {
      method: "POST",
      headers: {
        "Content-Type": "audio/mp4"
      },
      body: audioFile
    }
  );

  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.detail || "Voice request failed"
    );
  }

  return result;
};
