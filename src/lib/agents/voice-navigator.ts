/**
 * Voice Navigator Agent (Nova 2 Sonic)
 *
 * Responsibilities:
 * - Process real-time speech input from users
 * - Generate spoken responses for navigation feedback
 * - Manage voice conversation context
 * - Parse voice commands into structured intents
 *
 * This agent wraps the Nova 2 Sonic bidirectional streaming API
 * and provides a higher-level interface for the Orchestrator.
 *
 * The actual audio streaming happens client-side (browser → API → Bedrock).
 * This module provides the server-side session management and intent parsing.
 */

import { invokeNovaLite } from "@/lib/nova";
import type { VoiceCommand, VoiceIntent } from "@/types";
import type { OrchestratorContext } from "./orchestrator";

const INTENT_PARSE_PROMPT = `You are an intent parser for NovaAccess, an accessibility tool.
Parse the user's voice command into a structured intent.

Available intents:
- navigate: Go to a URL or page element (e.g., "go to google.com", "open the settings page")
- read: Read page content aloud (e.g., "read the main content", "what does this page say")
- click: Click an element (e.g., "click the submit button", "press the login link")
- fill: Fill a form field (e.g., "type my name in the first field", "enter my email")
- search: Search for content (e.g., "find the contact information", "search for pricing")
- describe: Describe the page (e.g., "what's on this page", "describe the layout")
- help: Get help (e.g., "help me", "what can you do")
- back: Go back (e.g., "go back", "previous page")
- scroll: Scroll the page (e.g., "scroll down", "go to the top")
- analyze: Run accessibility analysis (e.g., "check accessibility", "scan this page")

Respond with ONLY a JSON object:
{"intent": "<intent>", "parameters": {"<key>": "<value>"}, "confidence": <0-1>}`;

/**
 * Parse a voice transcript into a structured command
 */
export async function parseVoiceCommand(transcript: string): Promise<VoiceCommand> {
  try {
    const response = await invokeNovaLite({
      systemPrompt: INTENT_PARSE_PROMPT,
      messages: [{ role: "user", content: transcript }],
      maxTokens: 256,
      temperature: 0.1,
    });

    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in response");

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      transcript,
      confidence: parsed.confidence ?? 0.5,
      intent: (parsed.intent as VoiceIntent) ?? "unknown",
      parameters: parsed.parameters ?? {},
    };
  } catch {
    return {
      transcript,
      confidence: 0,
      intent: "unknown",
      parameters: {},
    };
  }
}

/**
 * Generate a voice response text (to be spoken by Nova Sonic)
 */
export async function generateVoiceResponse(
  userCommand: string,
  actionResult: string,
  context: OrchestratorContext
): Promise<string> {
  const response = await invokeNovaLite({
    systemPrompt: `You are NovaAccess, a voice-first accessibility assistant.
Generate a brief, natural spoken response to tell the user what happened.
Keep responses under 2 sentences. Be warm and helpful.
If describing page content, be clear and specific about locations.`,
    messages: [
      {
        role: "user",
        content: `User said: "${userCommand}"
Action result: ${actionResult}
Current page: ${context.currentUrl || "none"}

Generate a brief spoken response:`,
      },
    ],
    maxTokens: 256,
    temperature: 0.7,
  });

  return response.content;
}

/**
 * Handle a request through the Voice Navigator agent
 */
export async function handleRequest(
  input: string,
  context: OrchestratorContext
): Promise<string> {
  // The voice navigator primarily parses intents and generates responses
  // Actual voice I/O is handled by the client-side Sonic session
  const command = await parseVoiceCommand(input);

  return `Voice command parsed: intent="${command.intent}", confidence=${(command.confidence * 100).toFixed(0)}%`;
}
