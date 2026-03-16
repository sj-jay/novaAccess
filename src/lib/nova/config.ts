// Amazon Nova Service Configuration
// Model IDs from https://docs.aws.amazon.com/bedrock/latest/userguide/models-supported.html

export const NOVA_CONFIG = {
  region: process.env.AWS_REGION || "us-east-1",

  models: {
    // Nova 2 Lite - cost-effective reasoning model (text generation)
    // Input: Text, Image, Video | Output: Text | Streaming: Yes
    // Uses cross-region inference profiles
    nova2Lite: {
      modelId: "us.amazon.nova-2-lite-v1:0",
      description: "Cost-effective reasoning for page analysis, alt-text generation, and accessibility insights",
      maxTokens: 4096,
    },

    // Nova 2 Sonic - speech-to-speech conversational AI
    // Input: Speech | Output: Speech, Text | Streaming: Yes (Bidirectional)
    // Available in: ap-northeast-1, eu-north-1, us-east-1, us-west-2
    nova2Sonic: {
      modelId: "amazon.nova-2-sonic-v1:0",
      description: "Real-time voice navigation and speech interaction",
    },

    // Nova Sonic (v1) - original speech model (fallback)
    novaSonic: {
      modelId: "amazon.nova-sonic-v1:0",
      description: "Fallback speech-to-speech model",
    },

    // Nova Multimodal Embeddings - semantic search
    // Input: Text, Image, Audio, Video | Output: Embedding | Streaming: No
    // Available in: us-east-1
    novaEmbeddings: {
      modelId: "amazon.nova-2-multimodal-embeddings-v1:0",
      description: "Semantic search across page content and element matching",
    },
  },

  // Nova Act - UI workflow automation (separate service, Python SDK)
  novaAct: {
    // Nova Act SDK: pip install nova-act
    // GitHub: https://github.com/aws/nova-act
    // Playground: https://nova.amazon.com/act
    // Supports API Key auth and AWS IAM auth
    apiKeyEnvVar: "NOVA_ACT_API_KEY",
    description: "Browser automation for form filling, navigation, and task execution",
  },

  // Default inference parameters for Nova 2 Lite
  defaultInferenceParams: {
    maxTokens: 2048,
    temperature: 0.7,
    topP: 0.9,
  },

  // Voice configuration for Nova Sonic
  voiceConfig: {
    // Available voices: masculine and feminine in EN-US, EN-UK, FR, IT, DE, ES
    defaultVoiceId: "tiffany", // feminine US English
    sampleRate: 16000,
    encoding: "pcm" as const,
  },
} as const;

export type NovaModelKey = keyof typeof NOVA_CONFIG.models;
