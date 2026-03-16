import { NextRequest, NextResponse } from "next/server";
import { createOrchestrator } from "@/lib/agents";
import { parseVoiceCommand } from "@/lib/agents/voice-navigator";
import type { VoiceIntent } from "@/types";

// Store orchestrator instances per session
const orchestrators = new Map<string, ReturnType<typeof createOrchestrator>>();
// Cache fetched page content per URL to avoid re-fetching
const pageContentCache = new Map<string, string>();

function getOrchestrator(sessionId: string) {
  if (!orchestrators.has(sessionId)) {
    orchestrators.set(sessionId, createOrchestrator(sessionId));
  }
  return orchestrators.get(sessionId)!;
}

async function getPageContent(url: string): Promise<string | undefined> {
  if (!url) return undefined;
  if (pageContentCache.has(url)) return pageContentCache.get(url);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "NovaAccess/1.0 (Accessibility Analyzer)" },
      signal: AbortSignal.timeout(10000),
    });
    const html = await res.text();
    // Cache a trimmed version (first 15k chars, same as analyze route)
    const trimmed = html.slice(0, 15000);
    pageContentCache.set(url, trimmed);
    return trimmed;
  } catch {
    return undefined;
  }
}

export async function POST(request: NextRequest) {
  try {
    const { input, currentUrl, sessionId = "default" } = await request.json();

    if (!input) {
      return NextResponse.json({ error: "Input is required" }, { status: 400 });
    }

    const orchestrator = getOrchestrator(sessionId);

    // Parse the user's input into an intent
    const command = await parseVoiceCommand(input);

    // Fetch page content if URL is provided (cached after first fetch)
    const pageContent = currentUrl ? await getPageContent(currentUrl) : undefined;

    // Process through the multi-agent orchestrator
    const response = await orchestrator.processRequest(input, command.intent, {
      currentUrl,
      pageContent,
      conversationHistory: orchestrator.getConversationHistory(),
    });

    // Determine which agent was primary
    const intentToAgent: Record<VoiceIntent, string> = {
      navigate: "page-explorer",
      read: "content-interpreter",
      click: "page-explorer",
      fill: "page-explorer",
      search: "semantic-indexer",
      describe: "content-interpreter",
      help: "content-interpreter",
      back: "page-explorer",
      scroll: "page-explorer",
      analyze: "content-interpreter",
      unknown: "content-interpreter",
    };

    // If no meaningful response came back (likely no AWS credentials), return 503
    // so the client falls back to demo mode
    if (!response || response === "I couldn't process that request. Could you try again?") {
      return NextResponse.json(
        { error: "Agents unavailable — no AWS credentials configured" },
        { status: 503 }
      );
    }

    return NextResponse.json({
      response,
      intent: command.intent,
      confidence: command.confidence,
      agentSource: intentToAgent[command.intent],
      parameters: command.parameters,
    });
  } catch (error) {
    console.error("Agent processing error:", error);
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    );
  }
}
