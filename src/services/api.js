import { askVoiceAudio } from "./apiClient";

export const askVoiceAI = async (audioUri) => {
  return askVoiceAudio(audioUri);
};
