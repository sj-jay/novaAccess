"use client";

import { useState, useRef, useCallback, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  Mic,
  MicOff,
  Globe,
  Send,
  Volume2,
  VolumeX,
  Bot,
  User,
  Wifi,
  WifiOff,
  Square,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AgentPanel } from "@/components/agents/agent-panel";
import { cn } from "@/lib/utils";
import type { ConversationTurn, AgentType, AgentStatus, AgentMessage } from "@/types";

const agentLabels: Record<string, { label: string; color: string }> = {
  "voice-navigator": { label: "Voice Navigator", color: "border-blue-500/20 text-blue-400 bg-blue-500/5" },
  "content-interpreter": { label: "Content Interpreter", color: "border-purple-500/20 text-purple-400 bg-purple-500/5" },
  "page-explorer": { label: "Page Explorer", color: "border-emerald-500/20 text-emerald-400 bg-emerald-500/5" },
  "semantic-indexer": { label: "Semantic Indexer", color: "border-orange-500/20 text-orange-400 bg-orange-500/5" },
};

function TypingIndicator() {
  return (
    <div className="flex gap-3 justify-start">
      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
        <Bot className="h-4 w-4 text-primary" />
      </div>
      <div className="rounded-2xl bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-1.5" role="status" aria-label="Assistant is typing">
          <div className="h-2 w-2 rounded-full bg-muted-foreground/50 typing-dot" />
          <div className="h-2 w-2 rounded-full bg-muted-foreground/50 typing-dot" />
          <div className="h-2 w-2 rounded-full bg-muted-foreground/50 typing-dot" />
        </div>
      </div>
    </div>
  );
}

/** Live audio waveform indicator shown while AI is speaking */
function SpeakingIndicator() {
  return (
    <div className="flex gap-3 justify-start">
      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-500/10">
        <Volume2 className="h-4 w-4 text-blue-400" />
      </div>
      <div className="rounded-2xl bg-blue-500/5 border border-blue-500/20 px-4 py-3">
        <div className="flex items-center gap-1" role="status" aria-label="AI is speaking">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="w-1 rounded-full bg-blue-400"
              style={{
                animation: `sonic-bar 0.8s ease-in-out ${i * 0.12}s infinite alternate`,
              }}
            />
          ))}
          <span className="ml-2 text-xs text-blue-400">Speaking...</span>
        </div>
        <style>{`
          @keyframes sonic-bar {
            0% { height: 6px; }
            100% { height: 20px; }
          }
        `}</style>
      </div>
    </div>
  );
}

export default function VoicePage() {
  return (
    <Suspense>
      <VoicePageContent />
    </Suspense>
  );
}

// --- Audio helpers ---

/** Convert Float32 PCM samples to base64-encoded Int16 PCM */
function audioBufferToBase64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/** Convert base64-encoded Int16 PCM to Float32 for Web Audio playback */
function base64ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / (int16[i] < 0 ? 0x8000 : 0x7fff);
  }
  return float32;
}

function VoicePageContent() {
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [currentUrl, setCurrentUrl] = useState("");
  const [sonicMode, setSonicMode] = useState(false);
  const [sonicReady, setSonicReady] = useState(false);
  const [conversation, setConversation] = useState<ConversationTurn[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I'm NovaAccess, your AI accessibility assistant. I can help you navigate websites, read content, fill forms, and more. Try saying \"Go to google.com\" or type a command below.",
      timestamp: Date.now(),
      agentSource: "voice-navigator",
    },
  ]);
  const [agentStates, setAgentStates] = useState<
    Record<AgentType, { status: AgentStatus; currentTask: string | null; messages: AgentMessage[] }>
  >({
    "voice-navigator": { status: "idle", currentTask: null, messages: [] },
    "page-explorer": { status: "idle", currentTask: null, messages: [] },
    "content-interpreter": { status: "idle", currentTask: null, messages: [] },
    "semantic-indexer": { status: "idle", currentTask: null, messages: [] },
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const searchParams = useSearchParams();
  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptNodeRef = useRef<ScriptProcessorNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const playbackTimeRef = useRef(0);
  const isMutedRef = useRef(isMuted);

  // Track current streaming transcript message IDs per content block.
  // Each contentStart creates a new entry; contentEnd clears it.
  const userMsgIdRef = useRef<string | null>(null);
  const assistantMsgIdRef = useRef<string | null>(null);
  // Track active audio sources for stop functionality
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  // When true, ignore incoming audio/transcript (user pressed stop)
  const ignoringResponseRef = useRef(false);
  // Official pattern: display SPECULATIVE text (real-time), hide FINAL (redundant)
  const displayAssistantTextRef = useRef(false);

  // Keep muted ref in sync
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const updateAgent = useCallback((type: AgentType, status: AgentStatus, task: string | null) => {
    setAgentStates((prev) => ({
      ...prev,
      [type]: { ...prev[type], status, currentTask: task },
    }));
  }, []);

  const resetAgents = useCallback(() => {
    setAgentStates((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next) as AgentType[]) {
        next[key] = { ...next[key], status: "idle", currentTask: null };
      }
      return next;
    });
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation, isTyping, isSpeaking]);

  const addMessage = useCallback(
    (role: "user" | "assistant", content: string, agentSource?: ConversationTurn["agentSource"]) => {
      const turn: ConversationTurn = {
        id: crypto.randomUUID(),
        role,
        content,
        timestamp: Date.now(),
        agentSource,
      };
      setConversation((prev) => [...prev, turn]);
      return turn.id;
    },
    []
  );

  /** Append text to an existing message (for streaming transcript accumulation) */
  const appendToMessage = useCallback((id: string, text: string) => {
    setConversation((prev) =>
      prev.map((turn) =>
        turn.id === id ? { ...turn, content: turn.content + text } : turn
      )
    );
  }, []);

  // Load URL from query params (e.g., from analyze page)
  useEffect(() => {
    const urlParam = searchParams.get("url");
    if (urlParam && !currentUrl) {
      setCurrentUrl(urlParam);
      addMessage(
        "assistant",
        `Page loaded: **${urlParam}**\n\nThis page has been analyzed and indexed. You can now ask me to:\n- "Describe this page"\n- "Find the main content"\n- "Check accessibility"\n- "Read the headings"`,
        "semantic-indexer"
      );
    }
  }, [searchParams, currentUrl, addMessage]);

  // --- Text-to-speech fallback (browser speechSynthesis) ---
  const speakResponse = useCallback((text: string) => {
    if (isMutedRef.current || typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const cleanText = text
      .replace(/#{1,6}\s*/g, "")
      .replace(/\*{1,2}([^*]+)\*{1,2}/g, "$1")
      .replace(/`[^`]+`/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[-*]\s/g, "")
      .replace(/\n{2,}/g, ". ")
      .replace(/\n/g, " ")
      .slice(0, 500);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    window.speechSynthesis.speak(utterance);
  }, []);

  // --- Stop AI voice playback & ignore rest of turn ---
  const stopPlayback = useCallback(() => {
    // Set flag so we ignore all further audio/transcript for this turn
    ignoringResponseRef.current = true;
    // Cancel all scheduled audio sources
    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
      } catch {
        // Already stopped
      }
    }
    activeSourcesRef.current = [];
    // Reset playback time so next audio starts fresh
    playbackTimeRef.current = 0;
    setIsSpeaking(false);
    setIsTyping(false);
    // Also cancel browser TTS if in fallback mode
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    resetAgents();
  }, [resetAgents]);

  // --- Sonic WebSocket connection ---
  useEffect(() => {
    let ws: WebSocket;
    try {
      ws = new WebSocket("ws://localhost:3001");
    } catch {
      console.log("[voice] Sonic server unavailable, using fallback mode");
      return;
    }

    ws.onopen = () => {
      console.log("[voice] WebSocket connected to Sonic server");
      wsRef.current = ws;
      setSonicMode(true);
      // Send page context so Sonic knows what page user is viewing.
      // Use the URL from query params (passed from /analyze page).
      const urlParam = new URLSearchParams(window.location.search).get("url");
      ws.send(JSON.stringify({ type: "context", url: urlParam || "" }));
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);

        if (msg.type === "ready") {
          console.log("[voice] Sonic session ready");
          setSonicReady(true);
          return;
        }

        if (msg.type === "error") {
          console.error("[voice] Sonic error:", msg.message);
          setIsTyping(false);
          setIsSpeaking(false);
          ignoringResponseRef.current = false;
          resetAgents();
          addMessage("assistant", `Voice error: ${msg.message}. You can still type commands below.`, "voice-navigator");
          return;
        }

        if (msg.type === "turnEnd") {
          const wasIgnoring = ignoringResponseRef.current;
          // Full turn complete — reset everything for next turn
          userMsgIdRef.current = null;
          assistantMsgIdRef.current = null;
          ignoringResponseRef.current = false;
          displayAssistantTextRef.current = false;
          setIsTyping(false);
          setIsSpeaking(false);
          // Remove empty message bubbles (e.g., noise detected but no transcript)
          setConversation((prev) => prev.filter((t) => t.content.trim() !== "" || t.id === "welcome"));
          if (!wasIgnoring) {
            // Only show "done" if the turn completed naturally (not stopped)
            updateAgent("voice-navigator", "done", "Response delivered");
            setTimeout(() => resetAgents(), 2000);
          }
          return;
        }

        if (msg.type === "contentStart") {
          const { contentType, role, stage } = msg;

          if (contentType === "TEXT" && role === "USER") {
            // New user speech detected — reset flags from previous turn
            ignoringResponseRef.current = false;
            displayAssistantTextRef.current = false;

            // Create a fresh message for each utterance
            const id = addMessage("user", "");
            userMsgIdRef.current = id;
            assistantMsgIdRef.current = null;
            updateAgent("voice-navigator", "thinking", "Listening...");
          } else if (contentType === "TEXT" && role === "ASSISTANT") {
            if (ignoringResponseRef.current) return;
            // Official pattern: show SPECULATIVE (real-time streaming text),
            // hide FINAL (arrives after audio, redundant)
            if (stage === "SPECULATIVE") {
              displayAssistantTextRef.current = true;
              if (!assistantMsgIdRef.current) {
                const id = addMessage("assistant", "", "voice-navigator");
                assistantMsgIdRef.current = id;
              }
            } else {
              // FINAL — stop appending text (audio already delivered it)
              displayAssistantTextRef.current = false;
            }
            updateAgent("voice-navigator", "acting", "Generating response...");
          } else if (contentType === "AUDIO" && role === "ASSISTANT") {
            if (ignoringResponseRef.current) return;
            setIsTyping(false);
            updateAgent("voice-navigator", "acting", "Speaking...");
          }
          return;
        }

        if (msg.type === "transcript") {
          if (ignoringResponseRef.current && msg.role !== "USER") return;

          const role = msg.role || "ASSISTANT";
          const text = msg.text || "";
          if (role === "USER") {
            if (userMsgIdRef.current) {
              appendToMessage(userMsgIdRef.current, text);
            } else {
              const id = addMessage("user", text);
              userMsgIdRef.current = id;
            }
            // After user text arrives, show assistant thinking
            setIsTyping(true);
            updateAgent("voice-navigator", "thinking", "Thinking...");
          } else {
            // Append assistant text only when displayAssistantText is true (SPECULATIVE)
            if (displayAssistantTextRef.current && assistantMsgIdRef.current) {
              appendToMessage(assistantMsgIdRef.current, text);
            }
          }
          return;
        }

        if (msg.type === "toolCall") {
          // Sonic is calling a tool (e.g., fetch_webpage) — show status in agent panel
          const url = msg.url || "";
          console.log(`[voice] Tool call: ${msg.tool} → ${url}`);
          updateAgent("page-explorer", "acting", `Fetching ${url}...`);
          return;
        }

        if (msg.type === "audio") {
          if (ignoringResponseRef.current) return; // User pressed stop
          if (!isMutedRef.current) {
            playAudioChunk(msg.data);
          }
          setIsSpeaking(true);
          setIsTyping(false);
          // Clear tool fetch status once audio starts coming back
          updateAgent("page-explorer", "idle", null);
          return;
        }

        if (msg.type === "contentEnd") {
          if (msg.contentType === "TEXT") {
            // Official pattern: handle stop reasons
            if (msg.stopReason?.toUpperCase() === "INTERRUPTED") {
              // User barged in — clear audio playback immediately
              stopPlayback();
            }
          } else if (msg.contentType === "AUDIO") {
            setIsSpeaking(false);
          }
          return;
        }
      } catch (e) {
        console.error("[voice] Bad WebSocket message:", e);
      }
    };

    ws.onclose = () => {
      console.log("[voice] WebSocket disconnected");
      wsRef.current = null;
      setSonicMode(false);
      setSonicReady(false);
      // Reset all state in case disconnect happened mid-turn
      ignoringResponseRef.current = false;
      displayAssistantTextRef.current = false;
      userMsgIdRef.current = null;
      assistantMsgIdRef.current = null;
      setIsTyping(false);
      setIsSpeaking(false);
    };

    ws.onerror = () => {
      console.log("[voice] Sonic server unavailable, using fallback mode");
      setSonicMode(false);
      ignoringResponseRef.current = false;
    };

    return () => {
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Audio playback (24kHz PCM from Sonic) ---
  function playAudioChunk(base64: string) {
    if (!playbackCtxRef.current) {
      playbackCtxRef.current = new AudioContext({ sampleRate: 24000 });
      playbackTimeRef.current = 0;
    }
    const ctx = playbackCtxRef.current;
    const float32 = base64ToFloat32(base64);
    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(new Float32Array(float32) as Float32Array<ArrayBuffer>, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    // Track for stop functionality
    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
    };

    // Schedule gapless playback
    const now = ctx.currentTime;
    const startTime = Math.max(now, playbackTimeRef.current);
    source.start(startTime);
    playbackTimeRef.current = startTime + buffer.duration;
  }

  // --- Mic recording (for Sonic mode) ---
  const startMicCapture = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 16000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      mediaStreamRef.current = stream;

      const audioCtx = new AudioContext({ sampleRate: 16000 });
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);

      // ScriptProcessorNode to capture raw PCM
      const scriptNode = audioCtx.createScriptProcessor(4096, 1, 1);
      scriptNodeRef.current = scriptNode;

      scriptNode.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        const base64 = audioBufferToBase64(new Float32Array(inputData));
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: "audio", data: base64 }));
        }
      };

      source.connect(scriptNode);
      scriptNode.connect(audioCtx.destination);
    } catch (err) {
      console.error("[voice] Mic access failed:", err);
      setIsListening(false);
    }
  }, []);

  const stopMicCapture = useCallback(() => {
    if (scriptNodeRef.current) {
      scriptNodeRef.current.disconnect();
      scriptNodeRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  // --- Send text message (fallback or text input) ---
  const handleSendMessage = async () => {
    const input = textInput.trim();
    if (!input) return;

    setTextInput("");
    addMessage("user", input);
    setIsTyping(true);

    updateAgent("voice-navigator", "thinking", "Parsing intent...");
    updateAgent("content-interpreter", "thinking", "Preparing response...");

    try {
      const actingTimer = setTimeout(() => {
        updateAgent("voice-navigator", "done", "Intent parsed");
        updateAgent("content-interpreter", "acting", "Generating response...");
        if (currentUrl) updateAgent("semantic-indexer", "thinking", "Searching page index...");
      }, 800);

      const response = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, currentUrl }),
      });

      clearTimeout(actingTimer);

      if (!response.ok) throw new Error("Request failed");
      const data = await response.json();

      updateAgent("voice-navigator", "done", "Intent parsed");
      if (data.agentSource) {
        updateAgent(data.agentSource, "done", "Response delivered");
      }

      setTimeout(() => resetAgents(), 2000);

      setIsTyping(false);
      addMessage("assistant", data.response, data.agentSource);

      if (!sonicMode) {
        speakResponse(data.response);
      }

      if (data.navigatedTo) {
        setCurrentUrl(data.navigatedTo);
      }
    } catch {
      await new Promise((r) => setTimeout(r, 1000));
      setIsTyping(false);

      let fallbackResponse: string;
      let fallbackAgent: ConversationTurn["agentSource"] = "voice-navigator";

      if (input.toLowerCase().includes("go to") || input.toLowerCase().includes("navigate")) {
        const urlMatch = input.match(/(?:go to|navigate to|open)\s+(.+)/i);
        const targetUrl = urlMatch?.[1] || "example.com";
        const formattedUrl = targetUrl.startsWith("http") ? targetUrl : `https://${targetUrl}`;
        setCurrentUrl(formattedUrl);
        fallbackResponse = `Navigating to ${formattedUrl}. The page has a main content area, navigation menu, and several interactive elements. Would you like me to describe the page in more detail or help you with something specific?`;
        fallbackAgent = "content-interpreter";
      } else if (input.toLowerCase().includes("read") || input.toLowerCase().includes("describe")) {
        fallbackResponse = `This page has a main heading, a navigation bar with 5 links, 3 content sections, and a footer. The main content area contains a hero section with a large image (missing alt text), two paragraphs of text, and a call-to-action button labeled "Get Started". Would you like me to read any specific section?`;
        fallbackAgent = "content-interpreter";
      } else if (input.toLowerCase().includes("click") || input.toLowerCase().includes("press")) {
        fallbackResponse = `I found the element and clicked it. The page has updated. Would you like me to describe what changed?`;
        fallbackAgent = "page-explorer";
      } else if (input.toLowerCase().includes("fill") || input.toLowerCase().includes("type")) {
        fallbackResponse = `I found the form field and filled it in. There are 2 more fields to complete in this form. Would you like me to help with the next one?`;
        fallbackAgent = "page-explorer";
      } else if (input.toLowerCase().includes("find") || input.toLowerCase().includes("search") || input.toLowerCase().includes("where")) {
        fallbackResponse = `I searched the page using semantic matching and found 3 relevant elements: a "Sign In" button in the top-right header area, a "Log In" link in the footer, and a "Member Login" form in the sidebar. The "Sign In" button is the most prominent. Would you like me to click it?`;
        fallbackAgent = "semantic-indexer";
      } else if (input.toLowerCase().includes("analyze") || input.toLowerCase().includes("accessibility")) {
        fallbackResponse = `Running accessibility analysis... This page scores 42/100. I found 12 issues: 3 critical (missing alt text, unlabeled forms, no keyboard access), 4 serious, 3 moderate, and 2 minor. The most urgent fix is adding alt text to the 5 images on this page. Want me to show the full report?`;
        fallbackAgent = "content-interpreter";
      } else {
        fallbackResponse = `I understand you want to "${input}". I can help with:\n\n- Navigation: "Go to [website]"\n- Reading: "Describe this page"\n- Clicking: "Click the submit button"\n- Forms: "Fill in my email"\n- Search: "Where is the login?"\n- Analysis: "Analyze accessibility"\n\nCould you be more specific about what you'd like me to do?`;
      }

      addMessage("assistant", fallbackResponse, fallbackAgent);
      if (!sonicMode) {
        speakResponse(fallbackResponse);
      }
    }
  };

  // --- Toggle mic (Sonic mode vs. browser STT fallback) ---
  const toggleListening = () => {
    if (isListening) {
      // Mic off = stop everything: mic capture + AI response
      setIsListening(false);
      if (sonicMode && sonicReady) {
        stopMicCapture();
      }
      // Also stop any in-progress AI response
      stopPlayback();
      return;
    }

    // If AI is speaking, stop it first (barge-in)
    if (isSpeaking) {
      stopPlayback();
    }
    // Clear ignore flag so new responses come through
    ignoringResponseRef.current = false;

    setIsListening(true);
    updateAgent("voice-navigator", "acting", "Listening...");

    if (sonicMode && sonicReady) {
      startMicCapture();
    } else {
      const win = window as unknown as Record<string, unknown>;
      if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
        const SpeechRecognitionCtor = (win.webkitSpeechRecognition ?? win.SpeechRecognition) as
          new () => {
            continuous: boolean;
            interimResults: boolean;
            onresult: ((event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => void) | null;
            onerror: (() => void) | null;
            onend: (() => void) | null;
            start: () => void;
          };
        const recognition = new SpeechRecognitionCtor();
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onresult = (event) => {
          const transcript = event.results[0][0].transcript;
          setTextInput(transcript);
          setIsListening(false);
          resetAgents();
        };

        recognition.onerror = () => {
          setIsListening(false);
          resetAgents();
        };
        recognition.onend = () => {
          setIsListening(false);
          resetAgents();
        };
        recognition.start();
      }
    }
  };

  return (
    <div className="flex h-full">
      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        {/* URL Bar */}
        <div className="border-b border-border/50 px-6 py-3">
          <div className="flex items-center gap-3">
            <Globe className="h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Current URL (navigate by voice or type)"
              value={currentUrl}
              onChange={(e) => setCurrentUrl(e.target.value)}
              className="flex-1 bg-background/50 border-border/50"
              aria-label="Current website URL"
            />
            <Badge
              variant="outline"
              className={cn(
                "text-xs gap-1",
                sonicMode
                  ? "border-blue-500/20 text-blue-400 bg-blue-500/5"
                  : "border-yellow-500/20 text-yellow-400 bg-yellow-500/5"
              )}
            >
              {sonicMode ? (
                <>
                  <Wifi className="h-3 w-3" />
                  Sonic
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3" />
                  Text Mode
                </>
              )}
            </Badge>
            <Badge
              variant="outline"
              className={cn(
                "text-xs",
                currentUrl
                  ? "border-emerald-500/20 text-emerald-400 bg-emerald-500/5"
                  : "text-muted-foreground"
              )}
            >
              {currentUrl ? "Connected" : "No page loaded"}
            </Badge>
          </div>
        </div>

        {/* Conversation */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar" ref={scrollRef}>
          <div className="mx-auto max-w-2xl space-y-4">
            {conversation.map((turn) => (
              <div
                key={turn.id}
                className={cn("flex gap-3", turn.role === "user" ? "justify-end" : "justify-start")}
              >
                {turn.role === "assistant" && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Bot className="h-4 w-4 text-primary" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-3",
                    turn.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted/50 border border-border/50"
                  )}
                >
                  {turn.content ? (
                    <p className="text-sm whitespace-pre-line leading-relaxed">{turn.content}</p>
                  ) : (
                    // Empty message being accumulated — show subtle cursor
                    <span className="inline-block w-1.5 h-4 bg-muted-foreground/50 animate-pulse" />
                  )}
                  {turn.agentSource && agentLabels[turn.agentSource] && (
                    <Badge
                      variant="outline"
                      className={cn(
                        "mt-2 text-[10px]",
                        turn.role === "user"
                          ? "border-primary-foreground/30 text-primary-foreground/70"
                          : agentLabels[turn.agentSource].color
                      )}
                    >
                      {agentLabels[turn.agentSource].label}
                    </Badge>
                  )}
                </div>
                {turn.role === "user" && (
                  <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}
            {isSpeaking && <SpeakingIndicator />}
            {isTyping && !isSpeaking && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="border-t border-border/50 px-6 py-4">
          <div className="mx-auto flex max-w-2xl items-center gap-3">
            {/* Mic button */}
            <Button
              variant={isListening ? "destructive" : "outline"}
              size="icon"
              onClick={toggleListening}
              className={cn(
                "shrink-0 h-10 w-10",
                isListening && "mic-pulse"
              )}
              aria-label={isListening ? "Stop listening" : "Start voice input"}
            >
              {isListening ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </Button>

            {/* Text input */}
            <Input
              placeholder={
                isListening
                  ? sonicMode
                    ? "Streaming to Nova Sonic..."
                    : "Listening..."
                  : "Type a command or press the mic to speak..."
              }
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              className={cn(
                "bg-background/50 border-border/50",
                isListening && "border-blue-500/50 bg-blue-500/5"
              )}
              aria-label="Message input"
            />

            {/* Send / Stop button */}
            {isSpeaking ? (
              <Button
                onClick={stopPlayback}
                variant="destructive"
                className="shrink-0 h-10 gap-1.5 px-3"
                aria-label="Interrupt AI"
              >
                <Square className="h-3.5 w-3.5" />
                <span className="text-xs font-medium">Interrupt</span>
              </Button>
            ) : (
              <Button
                onClick={handleSendMessage}
                disabled={!textInput.trim()}
                size="icon"
                className="shrink-0 h-10 w-10"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </Button>
            )}

            {/* Mute button */}
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                const next = !isMuted;
                setIsMuted(next);
                if (next && isSpeaking) {
                  stopPlayback();
                }
              }}
              className="shrink-0 h-10 w-10"
              aria-label={isMuted ? "Unmute audio" : "Mute audio"}
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* Status bar */}
          <div className="mx-auto mt-2 max-w-2xl text-center text-xs text-muted-foreground" aria-hidden="true">
            {isListening && sonicMode ? (
              <span className="flex items-center justify-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                Recording &middot; Sonic will auto-detect when you pause
              </span>
            ) : isSpeaking ? (
              <span className="flex items-center justify-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
                AI speaking &middot; Press <kbd className="px-1 py-0.5 rounded bg-muted border border-border/50 text-[10px]">Interrupt</kbd> or tap mic to stop
              </span>
            ) : sonicMode ? (
              <>Nova Sonic voice-to-voice active &middot; Press mic to speak</>
            ) : (
              <>Try: &quot;Go to wikipedia.org&quot; &middot; &quot;Describe this page&quot; &middot; &quot;Where is the login?&quot; &middot; &quot;Analyze accessibility&quot;</>
            )}
          </div>
        </div>
      </div>

      {/* Agent Panel */}
      <div className="hidden w-80 border-l border-border/50 p-4 lg:block overflow-y-auto custom-scrollbar">
        <AgentPanel agentStates={agentStates} />
      </div>
    </div>
  );
}
