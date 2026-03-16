import {
  BedrockRuntimeClient,
  ConverseCommand,
  ConverseStreamCommand,
  InvokeModelCommand,
  type ConverseCommandInput,
  type ConverseStreamCommandInput,
  type Message,
} from "@aws-sdk/client-bedrock-runtime";
import { NOVA_CONFIG } from "./config";

// Singleton Bedrock client
let bedrockClient: BedrockRuntimeClient | null = null;

export function getBedrockClient(): BedrockRuntimeClient {
  if (!bedrockClient) {
    bedrockClient = new BedrockRuntimeClient({
      region: NOVA_CONFIG.region,
      // Increase timeout for Nova inference (can take up to 60 min)
      requestHandler: {
        requestTimeout: 120_000, // 2 minutes for most operations
      },
    });
  }
  return bedrockClient;
}

// --- Nova 2 Lite (Reasoning) ---

export interface NovaLiteRequest {
  systemPrompt?: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  maxTokens?: number;
  temperature?: number;
}

export interface NovaLiteResponse {
  content: string;
  usage: { inputTokens: number; outputTokens: number };
  stopReason: string;
}

/**
 * Call Nova 2 Lite for text reasoning (accessibility analysis, alt-text, etc.)
 */
export async function invokeNovaLite(
  request: NovaLiteRequest
): Promise<NovaLiteResponse> {
  const client = getBedrockClient();

  const messages: Message[] = request.messages.map((m) => ({
    role: m.role,
    content: [{ text: m.content }],
  }));

  const input: ConverseCommandInput = {
    modelId: NOVA_CONFIG.models.nova2Lite.modelId,
    messages,
    inferenceConfig: {
      maxTokens: request.maxTokens ?? NOVA_CONFIG.defaultInferenceParams.maxTokens,
      temperature: request.temperature ?? NOVA_CONFIG.defaultInferenceParams.temperature,
      topP: NOVA_CONFIG.defaultInferenceParams.topP,
    },
    ...(request.systemPrompt && {
      system: [{ text: request.systemPrompt }],
    }),
  };

  const command = new ConverseCommand(input);
  const response = await client.send(command);

  const outputContent =
    response.output?.message?.content?.[0]?.text ?? "";

  return {
    content: outputContent,
    usage: {
      inputTokens: response.usage?.inputTokens ?? 0,
      outputTokens: response.usage?.outputTokens ?? 0,
    },
    stopReason: response.stopReason ?? "unknown",
  };
}

/**
 * Stream Nova 2 Lite responses for real-time UI updates
 */
export async function* streamNovaLite(
  request: NovaLiteRequest
): AsyncGenerator<string> {
  const client = getBedrockClient();

  const messages: Message[] = request.messages.map((m) => ({
    role: m.role,
    content: [{ text: m.content }],
  }));

  const input: ConverseStreamCommandInput = {
    modelId: NOVA_CONFIG.models.nova2Lite.modelId,
    messages,
    inferenceConfig: {
      maxTokens: request.maxTokens ?? NOVA_CONFIG.defaultInferenceParams.maxTokens,
      temperature: request.temperature ?? NOVA_CONFIG.defaultInferenceParams.temperature,
      topP: NOVA_CONFIG.defaultInferenceParams.topP,
    },
    ...(request.systemPrompt && {
      system: [{ text: request.systemPrompt }],
    }),
  };

  const command = new ConverseStreamCommand(input);
  const response = await client.send(command);

  if (response.stream) {
    for await (const event of response.stream) {
      if (event.contentBlockDelta?.delta?.text) {
        yield event.contentBlockDelta.delta.text;
      }
    }
  }
}

// --- Nova Multimodal Embeddings ---

export interface EmbeddingRequest {
  texts?: string[];
  images?: Array<{ base64: string; mediaType: string }>;
}

export interface EmbeddingResponse {
  embeddings: number[][];
}

/**
 * Generate embeddings using Nova Multimodal Embeddings
 *
 * Uses the correct schema: schemaVersion + taskType + singleEmbeddingParams
 * Reference: https://docs.aws.amazon.com/nova/latest/userguide/embeddings-schema.html
 */
export async function generateEmbeddings(
  request: EmbeddingRequest
): Promise<EmbeddingResponse> {
  const client = getBedrockClient();
  const allEmbeddings: number[][] = [];

  // Process text inputs
  if (request.texts) {
    for (const text of request.texts) {
      const requestBody = {
        schemaVersion: "nova-multimodal-embed-v1",
        taskType: "SINGLE_EMBEDDING",
        singleEmbeddingParams: {
          embeddingPurpose: "GENERIC_INDEX",
          embeddingDimension: 1024,
          text: {
            truncationMode: "END",
            value: text,
          },
        },
      };

      const command = new InvokeModelCommand({
        modelId: NOVA_CONFIG.models.novaEmbeddings.modelId,
        contentType: "application/json",
        accept: "application/json",
        body: JSON.stringify(requestBody),
      });

      const response = await client.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      allEmbeddings.push(responseBody.embedding);
    }
  }

  // Process image inputs
  if (request.images) {
    for (const img of request.images) {
      const requestBody = {
        schemaVersion: "nova-multimodal-embed-v1",
        taskType: "SINGLE_EMBEDDING",
        singleEmbeddingParams: {
          embeddingPurpose: "GENERIC_INDEX",
          embeddingDimension: 1024,
          image: {
            detailLevel: "STANDARD_IMAGE",
            format: img.mediaType.replace("image/", "") as string,
            source: {
              bytes: img.base64,
            },
          },
        },
      };

      const command = new InvokeModelCommand({
        modelId: NOVA_CONFIG.models.novaEmbeddings.modelId,
        contentType: "application/json",
        accept: "application/json",
        body: JSON.stringify(requestBody),
      });

      const response = await client.send(command);
      const responseBody = JSON.parse(new TextDecoder().decode(response.body));
      allEmbeddings.push(responseBody.embedding);
    }
  }

  return { embeddings: allEmbeddings };
}

/**
 * Compute cosine similarity between two embedding vectors
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}
