// ============================================================
// NovaAccess Core Type Definitions
// ============================================================

// --- Agent Types ---

export type AgentType = "voice-navigator" | "page-explorer" | "content-interpreter" | "semantic-indexer";

export type AgentStatus = "idle" | "thinking" | "acting" | "waiting" | "error" | "done";

export interface AgentMessage {
  id: string;
  agentType: AgentType;
  timestamp: number;
  content: string;
  metadata?: Record<string, unknown>;
}

export interface AgentState {
  type: AgentType;
  status: AgentStatus;
  currentTask: string | null;
  messages: AgentMessage[];
  lastActive: number;
}

export interface OrchestratorState {
  sessionId: string;
  agents: Record<AgentType, AgentState>;
  currentGoal: string | null;
  conversationHistory: ConversationTurn[];
  isProcessing: boolean;
}

// --- Conversation Types ---

export interface ConversationTurn {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
  agentSource?: AgentType;
  audioUrl?: string;
}

// --- Accessibility Types ---

export type WCAGLevel = "A" | "AA" | "AAA";

export type SeverityLevel = "critical" | "serious" | "moderate" | "minor";

export interface AccessibilityIssue {
  id: string;
  rule: string;
  description: string;
  severity: SeverityLevel;
  wcagLevel: WCAGLevel;
  wcagCriteria: string;
  element: string; // CSS selector or description
  suggestion: string;
  autoFixable: boolean;
}

export interface AccessibilityReport {
  url: string;
  timestamp: number;
  score: number; // 0-100
  totalIssues: number;
  issuesBySeverity: Record<SeverityLevel, number>;
  issues: AccessibilityIssue[];
  summary: string; // AI-generated summary
  improvements: string[]; // Suggested improvements
}

// --- Page Analysis Types ---

export interface PageElement {
  selector: string;
  tagName: string;
  role?: string;
  text?: string;
  ariaLabel?: string;
  isInteractive: boolean;
  boundingBox?: { x: number; y: number; width: number; height: number };
}

export interface PageAnalysis {
  url: string;
  title: string;
  description: string; // AI-generated page description
  structure: PageElement[];
  landmarks: PageElement[];
  interactiveElements: PageElement[];
  images: Array<{
    src: string;
    alt: string | null;
    aiDescription?: string; // AI-generated alt text
  }>;
}

// --- Voice Types ---

export interface VoiceCommand {
  transcript: string;
  confidence: number;
  intent: VoiceIntent;
  parameters: Record<string, string>;
}

export type VoiceIntent =
  | "navigate"      // Go to a URL or element
  | "read"          // Read page content
  | "click"         // Click an element
  | "fill"          // Fill a form field
  | "search"        // Search for content
  | "describe"      // Describe what's on screen
  | "help"          // Get help
  | "back"          // Go back
  | "scroll"        // Scroll the page
  | "analyze"       // Run accessibility analysis
  | "unknown";

// --- Automation Types ---

export interface AutomationTask {
  id: string;
  description: string;
  steps: AutomationStep[];
  status: "pending" | "running" | "completed" | "failed";
  result?: string;
  error?: string;
}

export interface AutomationStep {
  action: "navigate" | "click" | "type" | "select" | "scroll" | "wait" | "screenshot";
  target?: string; // CSS selector or description
  value?: string;
  status: "pending" | "running" | "completed" | "failed";
}

// --- Session Types ---

export interface UserSession {
  id: string;
  userId?: string;
  startedAt: number;
  lastActiveAt: number;
  currentUrl?: string;
  preferences: UserPreferences;
  history: SessionAction[];
}

export interface UserPreferences {
  voiceSpeed: number; // 0.5 - 2.0
  voiceEnabled: boolean;
  autoReadPage: boolean;
  highContrast: boolean;
  fontSize: "normal" | "large" | "extra-large";
  simplifiedView: boolean;
}

export interface SessionAction {
  timestamp: number;
  type: "navigate" | "voice_command" | "automation" | "analysis";
  description: string;
  url?: string;
}

// --- API Types ---

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface StreamEvent {
  type: "agent_update" | "analysis_progress" | "voice_response" | "error";
  agentType?: AgentType;
  data: unknown;
}
