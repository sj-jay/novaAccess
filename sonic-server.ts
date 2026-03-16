/**
 * Nova 2 Sonic WebSocket Bridge Server
 *
 * Bridges browser WebSocket ↔ Bedrock InvokeModelWithBidirectionalStream
 * for real-time speech-to-speech with Amazon Nova 2 Sonic.
 *
 * Features:
 * - Tool use: fetch_webpage tool lets Sonic read any URL on demand
 * - Page context: initial URL from client is fetched and included in system prompt
 * - Multi-turn: audio stream stays open with automatic turn detection
 *
 * Run: npx tsx sonic-server.ts
 * Connects on: ws://localhost:3001
 */

import { createServer } from "http";
import { WebSocketServer, WebSocket } from "ws";
import {
  BedrockRuntimeClient,
  InvokeModelWithBidirectionalStreamCommand,
} from "@aws-sdk/client-bedrock-runtime";
import { NodeHttp2Handler } from "@smithy/node-http-handler";
import { fromIni } from "@aws-sdk/credential-provider-ini";
import { randomUUID } from "crypto";

const PORT = 3001;
const MODEL_ID = "amazon.nova-2-sonic-v1:0";
const REGION = process.env.AWS_REGION || "us-east-1";
const PROFILE = process.env.AWS_PROFILE || "nova-cli";

const SYSTEM_PROMPT = `You are NovaAccess, an AI accessibility assistant that helps people with disabilities navigate the web.
You help users browse websites, read content aloud, fill forms, and understand page layouts through voice commands.
Be concise, helpful, and always prioritize the user's accessibility needs.
When describing page elements, be specific about their location and purpose.
You have access to a fetch_webpage tool that lets you read any URL. When a user asks about a website, ALWAYS use this tool to fetch and read the actual page content before responding.`;

/** Fetch a page and extract text content */
async function fetchPageContent(url: string): Promise<string> {
  // Normalize URL
  if (!url.startsWith("http")) {
    url = "https://" + url;
  }
  try {
    console.log(`[sonic] Fetching page: ${url}`);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "NovaAccess/1.0 (Accessibility Assistant)" },
    });
    clearTimeout(timeout);
    if (!res.ok) return `Error: HTTP ${res.status} when fetching ${url}`;
    const html = await res.text();
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<nav[\s\S]*?<\/nav>/gi, " [Navigation] ")
      .replace(/<header[\s\S]*?<\/header>/gi, " [Header] ")
      .replace(/<footer[\s\S]*?<\/footer>/gi, " [Footer] ")
      .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, "\nHeading $1: $2\n")
      .replace(/<a[^>]+href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, "$2 (link: $1)")
      .replace(/<img[^>]+alt="([^"]*)"[^>]*>/gi, "[Image: $1]")
      .replace(/<img[^>]*>/gi, "[Image: no alt text]")
      .replace(/<button[^>]*>([\s\S]*?)<\/button>/gi, "[Button: $1]")
      .replace(/<input[^>]+type="([^"]*)"[^>]*>/gi, "[Input: $1]")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/&[a-z]+;/gi, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 4000);
    console.log(`[sonic] Fetched ${text.length} chars from ${url}`);
    return text || "(Page appears to be empty)";
  } catch (err) {
    console.error("[sonic] Failed to fetch page:", err);
    return `Error: Could not fetch ${url}. The site may be unreachable.`;
  }
}

// --- Bedrock client ---
const bedrockClient = new BedrockRuntimeClient({
  region: REGION,
  credentials: fromIni({ profile: PROFILE }),
  requestHandler: new NodeHttp2Handler({
    requestTimeout: 300_000,
    sessionTimeout: 300_000,
    disableConcurrentStreams: false,
    maxConcurrentStreams: 20,
  }),
});

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

// --- WebSocket server ---
const httpServer = createServer();
const wss = new WebSocketServer({ server: httpServer });

wss.on("connection", (ws: WebSocket) => {
  console.log("[sonic] Client connected");

  const promptName = randomUUID();
  const systemContentName = randomUUID();
  const audioContentName = randomUUID();

  // Queues consumed by the async generator
  const audioQueue: string[] = [];
  const eventQueue: unknown[] = []; // For injecting tool results mid-stream
  let audioResolve: (() => void) | null = null;
  let sessionActive = true;
  let responseComplete = false;
  let pageUrl = "";

  // Pending tool use — stored on toolUse event, executed on contentEnd(TOOL)
  let pendingToolName = "";
  let pendingToolUseId = "";
  let pendingToolContent = "";

  // Wait for the client to send initial context (URL) before starting Sonic
  let resolveInit: (() => void) | null = null;
  const initPromise = new Promise<void>((resolve) => {
    resolveInit = resolve;
    setTimeout(resolve, 2000);
  });

  let resolveResponseDone: (() => void) | null = null;
  const responseDonePromise = new Promise<void>((resolve) => {
    resolveResponseDone = resolve;
  });

  function signalResponseDone() {
    responseComplete = true;
    if (resolveResponseDone) {
      resolveResponseDone();
      resolveResponseDone = null;
    }
  }

  function wakeGenerator() {
    if (audioResolve) {
      audioResolve();
      audioResolve = null;
    }
  }

  function enqueueAudio(base64: string) {
    audioQueue.push(base64);
    wakeGenerator();
  }

  /** Queue arbitrary events (tool results) to be sent to Sonic */
  function enqueueEvents(...events: unknown[]) {
    eventQueue.push(...events);
    wakeGenerator();
  }

  function signalDisconnect() {
    sessionActive = false;
    wakeGenerator();
    signalResponseDone();
  }

  async function buildSystemPrompt(): Promise<string> {
    let prompt = SYSTEM_PROMPT;
    if (pageUrl) {
      const content = await fetchPageContent(pageUrl);
      prompt += `\n\nThe user is currently viewing this webpage: ${pageUrl}
When they ask about "this page" or "the page", they are referring to ${pageUrl}.
Here is the text content extracted from the page:
---
${content}
---`;
    }
    return prompt;
  }

  // --- Tool use: process tool call from Sonic and send result back ---
  async function handleToolUse(toolName: string, toolUseId: string, rawContent: string) {
    console.log(`[sonic] Tool call: ${toolName} (${toolUseId})`);

    let resultText: string;

    if (toolName === "fetch_webpage") {
      let url: string;
      try {
        const params = typeof rawContent === "string" ? JSON.parse(rawContent) : rawContent;
        url = params.url || rawContent;
      } catch {
        url = rawContent;
      }

      // Notify client
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "toolCall", tool: toolName, url }));
      }

      resultText = await fetchPageContent(url);
    } else {
      resultText = `Unknown tool: ${toolName}`;
    }

    // Send tool result back to Sonic via the event queue
    const toolContentName = randomUUID();

    enqueueEvents(
      // contentStart for tool result
      {
        event: {
          contentStart: {
            promptName,
            contentName: toolContentName,
            interactive: false,
            type: "TOOL",
            role: "TOOL",
            toolResultInputConfiguration: {
              toolUseId,
              type: "TEXT",
              textInputConfiguration: {
                mediaType: "text/plain",
              },
            },
          },
        },
      },
      // tool result content
      {
        event: {
          toolResult: {
            promptName,
            contentName: toolContentName,
            content: JSON.stringify({ result: resultText }),
          },
        },
      },
      // contentEnd
      {
        event: {
          contentEnd: {
            promptName,
            contentName: toolContentName,
          },
        },
      }
    );

    console.log(`[sonic] Tool result queued (${resultText.length} chars)`);
  }

  // --- Async generator that yields events to Sonic ---
  async function* generateInputEvents() {
    await initPromise;

    const systemPrompt = await buildSystemPrompt();
    console.log("[sonic] Starting session" + (pageUrl ? ` with page context: ${pageUrl}` : ""));

    // 1. sessionStart
    yield wrap({
      event: {
        sessionStart: {
          inferenceConfiguration: {
            maxTokens: 1024,
            topP: 0.9,
            temperature: 0.7,
          },
        },
      },
    });

    // 2. promptStart (with tool configuration)
    yield wrap({
      event: {
        promptStart: {
          promptName,
          textOutputConfiguration: { mediaType: "text/plain" },
          audioOutputConfiguration: {
            mediaType: "audio/lpcm",
            sampleRateHertz: 24000,
            sampleSizeBits: 16,
            channelCount: 1,
            voiceId: "tiffany",
            encoding: "base64",
            audioType: "SPEECH",
          },
          toolUseOutputConfiguration: {
            mediaType: "application/json",
          },
          toolConfiguration: {
            tools: [
              {
                toolSpec: {
                  name: "fetch_webpage",
                  description:
                    "Fetches and reads the text content of a webpage. Use this tool whenever the user mentions a website URL or asks you to describe, read, analyze, check, or navigate to any webpage. Always use this tool to get real page content instead of guessing.",
                  inputSchema: {
                    json: JSON.stringify({
                      type: "object",
                      properties: {
                        url: {
                          type: "string",
                          description: "The URL of the webpage to fetch (e.g., 'https://example.com')",
                        },
                      },
                      required: ["url"],
                    }),
                  },
                },
              },
            ],
          },
        },
      },
    });

    // 3. System prompt
    yield wrap({
      event: {
        contentStart: {
          promptName,
          contentName: systemContentName,
          type: "TEXT",
          interactive: false,
          role: "SYSTEM",
          textInputConfiguration: { mediaType: "text/plain" },
        },
      },
    });

    yield wrap({
      event: {
        textInput: {
          promptName,
          contentName: systemContentName,
          content: systemPrompt,
        },
      },
    });

    yield wrap({
      event: {
        contentEnd: {
          promptName,
          contentName: systemContentName,
        },
      },
    });

    // 4. Audio content start
    yield wrap({
      event: {
        contentStart: {
          promptName,
          contentName: audioContentName,
          type: "AUDIO",
          interactive: true,
          role: "USER",
          audioInputConfiguration: {
            mediaType: "audio/lpcm",
            sampleRateHertz: 16000,
            sampleSizeBits: 16,
            channelCount: 1,
            audioType: "SPEECH",
            encoding: "base64",
          },
        },
      },
    });

    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "ready" }));
    }

    // 5. Main loop: yield tool results + audio chunks
    while (sessionActive) {
      // Wait for events or audio
      while (eventQueue.length === 0 && audioQueue.length === 0 && sessionActive) {
        await new Promise<void>((resolve) => {
          audioResolve = resolve;
          setTimeout(resolve, 100);
        });
      }

      if (!sessionActive) break;

      // Drain tool result events first (higher priority)
      while (eventQueue.length > 0) {
        const evt = eventQueue.shift()!;
        yield wrap(evt);
      }

      // Then drain audio
      while (audioQueue.length > 0) {
        const chunk = audioQueue.shift()!;
        yield wrap({
          event: {
            audioInput: {
              promptName,
              contentName: audioContentName,
              content: chunk,
            },
          },
        });
      }
    }

    // 6. Close audio content
    yield wrap({
      event: {
        contentEnd: {
          promptName,
          contentName: audioContentName,
        },
      },
    });

    if (!responseComplete) {
      console.log("[sonic] Waiting for response to complete before closing session...");
      await Promise.race([
        responseDonePromise,
        new Promise<void>((r) => setTimeout(r, 15_000)),
      ]);
    }

    // 7. Close session
    yield wrap({ event: { promptEnd: { promptName } } });
    yield wrap({ event: { sessionEnd: {} } });
  }

  function wrap(event: unknown) {
    return {
      chunk: {
        bytes: textEncoder.encode(JSON.stringify(event)),
      },
    };
  }

  // Handle messages from browser
  ws.on("message", (data: Buffer | string) => {
    try {
      const msg = JSON.parse(typeof data === "string" ? data : data.toString());
      if (msg.type === "context") {
        pageUrl = msg.url || "";
        console.log("[sonic] Received page context:", pageUrl || "(none)");
        if (resolveInit) {
          resolveInit();
          resolveInit = null;
        }
      } else if (msg.type === "audio" && msg.data) {
        enqueueAudio(msg.data);
      }
    } catch (e) {
      console.error("[sonic] Bad message from client:", e);
    }
  });

  ws.on("close", () => {
    console.log("[sonic] Client disconnected");
    sessionActive = false;
    signalDisconnect();
  });

  ws.on("error", (err) => {
    console.error("[sonic] WebSocket error:", err);
    sessionActive = false;
    signalDisconnect();
  });

  // Start the bidirectional stream
  (async () => {
    try {
      const command = new InvokeModelWithBidirectionalStreamCommand({
        modelId: MODEL_ID,
        body: generateInputEvents(),
      });

      const response = await bedrockClient.send(command);

      console.log("[sonic] Bidirectional stream opened, reading response events...");

      for await (const event of response.body!) {
        if (event.chunk?.bytes) {
          try {
            const json = JSON.parse(textDecoder.decode(event.chunk.bytes));
            const eventKeys = Object.keys(json.event || {});

            if (json.event?.audioOutput) {
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(
                  JSON.stringify({
                    type: "audio",
                    data: json.event.audioOutput.content,
                  })
                );
              }
            } else if (json.event?.textOutput) {
              console.log(`[sonic] textOutput (${json.event.textOutput.role}): ${json.event.textOutput.content?.substring(0, 80)}`);
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(
                  JSON.stringify({
                    type: "transcript",
                    role: json.event.textOutput.role || "ASSISTANT",
                    text: json.event.textOutput.content,
                    contentId: json.event.textOutput.contentId,
                  })
                );
              }
            } else if (json.event?.toolUse) {
              // Sonic wants to call a tool — store data, execute on contentEnd(TOOL)
              const tu = json.event.toolUse;
              console.log(`[sonic] toolUse: ${tu.toolName} id=${tu.toolUseId} content=${tu.content?.substring(0, 100)}`);
              pendingToolName = tu.toolName;
              pendingToolUseId = tu.toolUseId;
              pendingToolContent = tu.content || "";
            } else if (json.event?.contentStart) {
              const cs = json.event.contentStart;
              console.log(`[sonic] contentStart: type=${cs.type} role=${cs.role} stage=${cs.additionalModelFields || ""}`);
              if (ws.readyState === WebSocket.OPEN) {
                const stage = cs.additionalModelFields
                  ? JSON.parse(cs.additionalModelFields).generationStage
                  : undefined;
                ws.send(
                  JSON.stringify({
                    type: "contentStart",
                    contentType: cs.type,
                    role: cs.role,
                    contentId: cs.contentId,
                    stage,
                  })
                );
              }
            } else if (json.event?.contentEnd) {
              const ce = json.event.contentEnd;
              console.log(`[sonic] contentEnd: type=${ce.type} stopReason=${ce.stopReason}`);

              // Official pattern: execute tool on contentEnd with type TOOL
              if (ce.type === "TOOL" && pendingToolUseId) {
                handleToolUse(pendingToolName, pendingToolUseId, pendingToolContent);
                pendingToolName = "";
                pendingToolUseId = "";
                pendingToolContent = "";
              }

              if (ws.readyState === WebSocket.OPEN) {
                ws.send(
                  JSON.stringify({
                    type: "contentEnd",
                    contentType: ce.type,
                    contentId: ce.contentId,
                    stopReason: ce.stopReason,
                  })
                );
              }
            } else if (json.event?.completionEnd) {
              console.log("[sonic] completionEnd received, stopReason:", json.event.completionEnd.stopReason);
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ type: "turnEnd" }));
              }
              signalResponseDone();
            } else {
              console.log("[sonic] event:", eventKeys.join(","));
            }
          } catch {
            // Non-JSON chunk, ignore
          }
        } else if (event.modelStreamErrorException) {
          console.error("[sonic] Model stream error:", event.modelStreamErrorException);
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: "error",
                message: event.modelStreamErrorException.message || "Model stream error",
              })
            );
          }
          signalResponseDone();
        } else if (event.internalServerException) {
          console.error("[sonic] Internal error:", event.internalServerException);
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(
              JSON.stringify({
                type: "error",
                message: "Internal server error",
              })
            );
          }
          signalResponseDone();
        }
      }

      console.log("[sonic] Response stream ended");
      signalResponseDone();
    } catch (err: unknown) {
      const errObj = err as Record<string, unknown>;
      const name = errObj?.name || "";
      const message = err instanceof Error ? err.message : String(err);
      const statusCode = errObj?.["$metadata"]
        ? (errObj["$metadata"] as Record<string, unknown>)?.httpStatusCode
        : undefined;

      console.error("[sonic] Stream error:", name, message);
      if (statusCode) console.error("[sonic] HTTP status:", statusCode);

      let clientMessage = message;
      if (name === "CredentialsProviderError" || message.includes("credentials")) {
        clientMessage = `AWS credentials not found. Check AWS_PROFILE="${PROFILE}" or set AWS_ACCESS_KEY_ID/SECRET.`;
      } else if (name === "AccessDeniedException" || message.includes("AccessDenied")) {
        clientMessage = `Access denied for model ${MODEL_ID}. Ensure model access is enabled in Bedrock console (region: ${REGION}).`;
      } else if (name === "ResourceNotFoundException" || message.includes("not found")) {
        clientMessage = `Model ${MODEL_ID} not found in ${REGION}. Nova Sonic is available in us-east-1, us-west-2, ap-northeast-1, eu-north-1.`;
      } else if (name === "ValidationException") {
        clientMessage = `Invalid request to Bedrock: ${message}`;
      } else if (name === "ThrottlingException" || message.includes("throttl")) {
        clientMessage = "Request throttled by Bedrock. Please wait a moment and try again.";
      }

      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "error", message: clientMessage }));
      }
    }
  })();
});

httpServer.listen(PORT, () => {
  console.log(`[sonic] WebSocket server running on ws://localhost:${PORT}`);
  console.log(`[sonic] Tools: fetch_webpage`);
});