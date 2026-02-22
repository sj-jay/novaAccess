/**
 * Multi-Agent Orchestrator
 *
 * Coordinates 4 Nova-powered agents to provide accessible web experiences:
 * 1. Voice Navigator (Nova 2 Sonic) - speech interaction
 * 2. Page Explorer (Nova Act) - UI automation
 * 3. Content Interpreter (Nova 2 Lite) - reasoning & analysis
 * 4. Semantic Indexer (Nova Embeddings) - semantic search
 *
 * The orchestrator:
 * - Routes user intents to the appropriate agent(s)
 * - Manages shared state between agents
 * - Provides real-time status updates via SSE
 */

import type {
  AgentType,
  AgentState,
  AgentStatus,
  AgentMessage,
  OrchestratorState,
  ConversationTurn,
  VoiceIntent,
} from "@/types";

type AgentHandler = (input: string, context: OrchestratorContext) => Promise<string>;

export interface OrchestratorContext {
  currentUrl?: string;
  pageContent?: string;
  pageTitle?: string;
  conversationHistory: ConversationTurn[];
  userPreferences?: Record<string, unknown>;
}

// Event emitter for real-time updates
type OrchestratorEventType = "agent_status" | "agent_message" | "goal_update" | "error";

interface OrchestratorEvent {
  type: OrchestratorEventType;
  agentType?: AgentType;
  data: unknown;
}

type EventListener = (event: OrchestratorEvent) => void;

export class Orchestrator {
  private state: OrchestratorState;
  private agents: Map<AgentType, AgentHandler> = new Map();
  private listeners: EventListener[] = [];

  constructor(sessionId: string) {
    this.state = {
      sessionId,
      agents: {
        "voice-navigator": this.createAgentState("voice-navigator"),
        "page-explorer": this.createAgentState("page-explorer"),
        "content-interpreter": this.createAgentState("content-interpreter"),
        "semantic-indexer": this.createAgentState("semantic-indexer"),
      },
      currentGoal: null,
      conversationHistory: [],
      isProcessing: false,
    };
  }

  private createAgentState(type: AgentType): AgentState {
    return {
      type,
      status: "idle",
      currentTask: null,
      messages: [],
      lastActive: Date.now(),
    };
  }

  // --- Agent Registration ---

  registerAgent(type: AgentType, handler: AgentHandler): void {
    this.agents.set(type, handler);
  }

  // --- Event System ---

  addEventListener(listener: EventListener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private emit(event: OrchestratorEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  private updateAgentStatus(type: AgentType, status: AgentStatus, task?: string): void {
    this.state.agents[type].status = status;
    this.state.agents[type].currentTask = task ?? null;
    this.state.agents[type].lastActive = Date.now();

    this.emit({
      type: "agent_status",
      agentType: type,
      data: { status, task },
    });
  }

  private addAgentMessage(type: AgentType, content: string, metadata?: Record<string, unknown>): void {
    const message: AgentMessage = {
      id: crypto.randomUUID(),
      agentType: type,
      timestamp: Date.now(),
      content,
      metadata,
    };

    this.state.agents[type].messages.push(message);

    this.emit({
      type: "agent_message",
      agentType: type,
      data: message,
    });
  }

  // --- Intent Routing ---

  /**
   * Maps voice intents to the agent(s) that should handle them
   */
  private getAgentsForIntent(intent: VoiceIntent): AgentType[] {
    const routing: Record<VoiceIntent, AgentType[]> = {
      navigate: ["page-explorer", "content-interpreter"],
      read: ["content-interpreter", "voice-navigator"],
      click: ["page-explorer"],
      fill: ["page-explorer", "content-interpreter"],
      search: ["semantic-indexer", "content-interpreter"],
      describe: ["content-interpreter", "semantic-indexer"],
      help: ["content-interpreter", "voice-navigator"],
      back: ["page-explorer"],
      scroll: ["page-explorer"],
      analyze: ["content-interpreter", "semantic-indexer"],
      unknown: ["content-interpreter"],
    };

    return routing[intent] || ["content-interpreter"];
  }

  // --- Core Processing ---

  /**
   * Process a user request by routing to appropriate agents
   */
  async processRequest(
    userInput: string,
    intent: VoiceIntent,
    context: OrchestratorContext
  ): Promise<string> {
    if (this.state.isProcessing) {
      return "I'm still working on your previous request. Please wait a moment.";
    }

    this.state.isProcessing = true;
    this.state.currentGoal = userInput;

    this.emit({
      type: "goal_update",
      data: { goal: userInput, intent },
    });

    // Add to conversation history
    this.state.conversationHistory.push({
      id: crypto.randomUUID(),
      role: "user",
      content: userInput,
      timestamp: Date.now(),
    });

    try {
      const targetAgents = this.getAgentsForIntent(intent);
      let result = "";

      // Execute agents in sequence (primary agent first, then supporting)
      for (const agentType of targetAgents) {
        const handler = this.agents.get(agentType);
        if (!handler) {
          this.addAgentMessage(agentType, `Agent not available`);
          continue;
        }

        this.updateAgentStatus(agentType, "thinking", `Processing: ${userInput}`);

        try {
          const agentResult = await handler(userInput, {
            ...context,
            conversationHistory: this.state.conversationHistory,
          });

          this.updateAgentStatus(agentType, "done");
          this.addAgentMessage(agentType, agentResult);

          // Primary agent's result is the main response
          if (agentType === targetAgents[0]) {
            result = agentResult;
          }
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : "Unknown error";
          this.updateAgentStatus(agentType, "error", errorMsg);
          this.addAgentMessage(agentType, `Error: ${errorMsg}`);
        }
      }

      // Add response to conversation history
      this.state.conversationHistory.push({
        id: crypto.randomUUID(),
        role: "assistant",
        content: result,
        timestamp: Date.now(),
      });

      return result || "I couldn't process that request. Could you try again?";
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : "Unknown error";
      this.emit({ type: "error", data: { error: errorMsg } });
      return `Sorry, I encountered an error: ${errorMsg}`;
    } finally {
      this.state.isProcessing = false;
      this.state.currentGoal = null;

      // Reset all agents to idle
      for (const agentType of Object.keys(this.state.agents) as AgentType[]) {
        if (this.state.agents[agentType].status !== "error") {
          this.updateAgentStatus(agentType, "idle");
        }
      }
    }
  }

  // --- State Accessors ---

  getState(): OrchestratorState {
    return { ...this.state };
  }

  getAgentState(type: AgentType): AgentState {
    return { ...this.state.agents[type] };
  }

  getConversationHistory(): ConversationTurn[] {
    return [...this.state.conversationHistory];
  }

  clearHistory(): void {
    this.state.conversationHistory = [];
    for (const agentType of Object.keys(this.state.agents) as AgentType[]) {
      this.state.agents[agentType].messages = [];
    }
  }
}
