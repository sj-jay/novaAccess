export { Orchestrator } from "./orchestrator";
export type { OrchestratorContext } from "./orchestrator";

export * as contentInterpreter from "./content-interpreter";
export * as semanticIndexer from "./semantic-indexer";
export * as pageExplorer from "./page-explorer";
export * as voiceNavigator from "./voice-navigator";

import { Orchestrator } from "./orchestrator";
import { handleRequest as contentHandler } from "./content-interpreter";
import { handleRequest as semanticHandler } from "./semantic-indexer";
import { handleRequest as explorerHandler } from "./page-explorer";
import { handleRequest as voiceHandler } from "./voice-navigator";

/**
 * Create a fully configured orchestrator with all 4 agents registered
 */
export function createOrchestrator(sessionId?: string): Orchestrator {
  const orchestrator = new Orchestrator(sessionId ?? crypto.randomUUID());

  orchestrator.registerAgent("content-interpreter", contentHandler);
  orchestrator.registerAgent("semantic-indexer", semanticHandler);
  orchestrator.registerAgent("page-explorer", explorerHandler);
  orchestrator.registerAgent("voice-navigator", voiceHandler);

  return orchestrator;
}
