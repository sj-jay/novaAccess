export { NOVA_CONFIG } from "./config";
export type { NovaModelKey } from "./config";

export {
  getBedrockClient,
  invokeNovaLite,
  streamNovaLite,
  generateEmbeddings,
  cosineSimilarity,
} from "./bedrock-client";
export type {
  NovaLiteRequest,
  NovaLiteResponse,
  EmbeddingRequest,
  EmbeddingResponse,
} from "./bedrock-client";

export {
  createSessionConfig,
  createAudioInputEvent,
  createSessionEndEvent,
  audioBufferToBase64,
  base64ToAudioBuffer,
} from "./sonic-client";
export type {
  SessionStartEvent,
  AudioInputEvent,
  SessionEndEvent,
  TranscriptionEvent,
  AudioOutputEvent,
  ToolUseEvent,
  SonicEventHandler,
} from "./sonic-client";
