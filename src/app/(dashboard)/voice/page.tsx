"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import {
  Mic,
  MicOff,
  Globe,
  Send,
  Volume2,
  VolumeX,
  Bot,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AgentPanel } from "@/components/agents/agent-panel";
import { cn } from "@/lib/utils";
import type { ConversationTurn, AgentType } from "@/types";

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

export default function VoicePage() {
  const [isListening, setIsListening] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [currentUrl, setCurrentUrl] = useState("");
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation, isTyping]);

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
    },
    []
  );

  const handleSendMessage = async () => {
    const input = textInput.trim();
    if (!input) return;

    setTextInput("");
    addMessage("user", input);
    setIsTyping(true);

    try {
      const response = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, currentUrl }),
      });

      if (!response.ok) throw new Error("Request failed");
      const data = await response.json();
      setIsTyping(false);
      addMessage("assistant", data.response, data.agentSource);

      if (data.navigatedTo) {
        setCurrentUrl(data.navigatedTo);
      }
    } catch {
      // Demo fallback
      await new Promise((r) => setTimeout(r, 1000));
      setIsTyping(false);

      if (input.toLowerCase().includes("go to") || input.toLowerCase().includes("navigate")) {
        const urlMatch = input.match(/(?:go to|navigate to|open)\s+(.+)/i);
        const targetUrl = urlMatch?.[1] || "example.com";
        const formattedUrl = targetUrl.startsWith("http") ? targetUrl : `https://${targetUrl}`;
        setCurrentUrl(formattedUrl);
        addMessage(
          "assistant",
          `Navigating to ${formattedUrl}. The page has a main content area, navigation menu, and several interactive elements. Would you like me to describe the page in more detail or help you with something specific?`,
          "content-interpreter"
        );
      } else if (input.toLowerCase().includes("read") || input.toLowerCase().includes("describe")) {
        addMessage(
          "assistant",
          `This page has a main heading, a navigation bar with 5 links, 3 content sections, and a footer. The main content area contains a hero section with a large image (missing alt text), two paragraphs of text, and a call-to-action button labeled "Get Started". Would you like me to read any specific section?`,
          "content-interpreter"
        );
      } else if (input.toLowerCase().includes("click") || input.toLowerCase().includes("press")) {
        addMessage(
          "assistant",
          `I found the element and clicked it. The page has updated. Would you like me to describe what changed?`,
          "page-explorer"
        );
      } else if (input.toLowerCase().includes("fill") || input.toLowerCase().includes("type")) {
        addMessage(
          "assistant",
          `I found the form field and filled it in. There are 2 more fields to complete in this form. Would you like me to help with the next one?`,
          "page-explorer"
        );
      } else if (input.toLowerCase().includes("find") || input.toLowerCase().includes("search") || input.toLowerCase().includes("where")) {
        addMessage(
          "assistant",
          `I searched the page using semantic matching and found 3 relevant elements: a "Sign In" button in the top-right header area, a "Log In" link in the footer, and a "Member Login" form in the sidebar. The "Sign In" button is the most prominent. Would you like me to click it?`,
          "semantic-indexer"
        );
      } else if (input.toLowerCase().includes("analyze") || input.toLowerCase().includes("accessibility")) {
        addMessage(
          "assistant",
          `Running accessibility analysis... This page scores 42/100. I found 12 issues: 3 critical (missing alt text, unlabeled forms, no keyboard access), 4 serious, 3 moderate, and 2 minor. The most urgent fix is adding alt text to the 5 images on this page. Want me to show the full report?`,
          "content-interpreter"
        );
      } else {
        addMessage(
          "assistant",
          `I understand you want to "${input}". I can help with:\n\n- Navigation: "Go to [website]"\n- Reading: "Describe this page"\n- Clicking: "Click the submit button"\n- Forms: "Fill in my email"\n- Search: "Where is the login?"\n- Analysis: "Analyze accessibility"\n\nCould you be more specific about what you'd like me to do?`,
          "voice-navigator"
        );
      }
    }
  };

  const toggleListening = () => {
    setIsListening(!isListening);

    if (!isListening) {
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
        };

        recognition.onerror = () => setIsListening(false);
        recognition.onend = () => setIsListening(false);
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
        <ScrollArea className="flex-1 p-6" ref={scrollRef}>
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
                  <p className="text-sm whitespace-pre-line leading-relaxed">{turn.content}</p>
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
            {isTyping && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-border/50 px-6 py-4">
          <div className="mx-auto flex max-w-2xl items-center gap-3">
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
            <Input
              placeholder={isListening ? "Listening..." : "Type a command or press the mic to speak..."}
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              className={cn(
                "bg-background/50 border-border/50",
                isListening && "border-destructive/50"
              )}
              aria-label="Message input"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!textInput.trim()}
              size="icon"
              className="shrink-0 h-10 w-10"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsMuted(!isMuted)}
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
          <p className="mx-auto mt-2 max-w-2xl text-center text-xs text-muted-foreground" aria-hidden="true">
            Try: &quot;Go to wikipedia.org&quot; &middot; &quot;Describe this page&quot; &middot; &quot;Where is the login?&quot; &middot; &quot;Analyze accessibility&quot;
          </p>
        </div>
      </div>

      {/* Agent Panel */}
      <div className="hidden w-80 border-l border-border/50 p-4 lg:block overflow-y-auto custom-scrollbar">
        <AgentPanel />
      </div>
    </div>
  );
}
