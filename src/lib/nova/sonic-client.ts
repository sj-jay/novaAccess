/**
 * Nova 2 Sonic - Speech-to-Speech Client
 *
 * Uses the Bedrock InvokeModelWithBidirectionalStream API for real-time
 * voice interaction. This is an event-driven bidirectional WebSocket protocol.
 *
 * Architecture:
 * - Client sends audio chunks + config events → Model
 * - Model sends transcription + audio response events → Client
 *
 * Reference: https://docs.aws.amazon.com/nova/latest/userguide/speech.html
 */

import { NOVA_CONFIG } from "./config";

// --- Event Types for Nova Sonic Bidirectional Streaming ---

// Input events (client → model)
export interface SessionStartEvent {
  event: {
    sessionStart: {
      inferenceConfiguration: {
        voice: {
          voiceId: string;
        };
        text: {
          textConfiguration: {
            mediaType: "text/plain";
          };
        };
        audio: {
          outputAudioConfiguration: {
            sampleRateHertz: number;
            mediaType: "audio/pcm" | "audio/opus";
          };
        };
      };
      system: {
        content: Array<{ text: string }>;
      };
    };
  };
}

export interface AudioInputEvent {
  event: {
    audioInput: {
      promptName: string;
      contentType: string;
      audio: string; // base64 encoded audio chunk
    };
  };
}

export interface SessionEndEvent {
  event: {
    sessionEnd: Record<string, never>;
  };
}

// Output events (model → client)
export interface TranscriptionEvent {
  event: {
    textOutput: {
      role: "USER" | "ASSISTANT";
      content: string;
    };
  };
}

export interface AudioOutputEvent {
  event: {
    audioOutput: {
      content: string; // base64 encoded audio
    };
  };
}

export interface ToolUseEvent {
  event: {
    toolUse: {
      toolUseId: string;
      toolName: string;
      content: string;
    };
  };
}

// --- Sonic Session Manager ---

export type SonicEventHandler = {
  onTranscription?: (role: "USER" | "ASSISTANT", text: string) => void;
  onAudioOutput?: (audioBase64: string) => void;
  onToolUse?: (toolName: string, toolUseId: string, content: string) => void;
  onError?: (error: Error) => void;
  onSessionEnd?: () => void;
};

/**
 * Creates the session start configuration for Nova Sonic
 */
export function createSessionConfig(options?: {
  voiceId?: string;
  systemPrompt?: string;
  sampleRate?: number;
}): SessionStartEvent {
  return {
    event: {
      sessionStart: {
        inferenceConfiguration: {
          voice: {
            voiceId: options?.voiceId ?? NOVA_CONFIG.voiceConfig.defaultVoiceId,
          },
          text: {
            textConfiguration: {
              mediaType: "text/plain",
            },
          },
          audio: {
            outputAudioConfiguration: {
              sampleRateHertz: options?.sampleRate ?? NOVA_CONFIG.voiceConfig.sampleRate,
              mediaType: "audio/pcm",
            },
          },
        },
        system: {
          content: [
            {
              text:
                options?.systemPrompt ??
                `You are NovaAccess, an AI accessibility assistant that helps people with disabilities navigate the web.
You help users browse websites, read content aloud, fill forms, and understand page layouts through voice commands.
Be concise, helpful, and always prioritize the user's accessibility needs.
When describing page elements, be specific about their location and purpose.`,
            },
          ],
        },
      },
    },
  };
}

/**
 * Creates an audio input event from raw audio data
 */
export function createAudioInputEvent(
  audioBase64: string,
  promptName: string = "default"
): AudioInputEvent {
  return {
    event: {
      audioInput: {
        promptName,
        contentType: "audio/pcm",
        audio: audioBase64,
      },
    },
  };
}

/**
 * Creates a session end event
 */
export function createSessionEndEvent(): SessionEndEvent {
  return {
    event: {
      sessionEnd: {},
    },
  };
}

/**
 * Utility: Convert Float32Array audio buffer to base64 PCM
 */
export function audioBufferToBase64(float32Array: Float32Array): string {
  // Convert Float32 to Int16 PCM
  const int16Array = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i++) {
    const s = Math.max(-1, Math.min(1, float32Array[i]));
    int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }

  // Convert to base64
  const bytes = new Uint8Array(int16Array.buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Utility: Convert base64 PCM audio to Float32Array for Web Audio API playback
 */
export function base64ToAudioBuffer(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const int16Array = new Int16Array(bytes.buffer);
  const float32Array = new Float32Array(int16Array.length);
  for (let i = 0; i < int16Array.length; i++) {
    float32Array[i] = int16Array[i] / (int16Array[i] < 0 ? 0x8000 : 0x7fff);
  }

  return float32Array;
}
