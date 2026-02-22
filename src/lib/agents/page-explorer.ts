/**
 * Page Explorer Agent (Nova Act)
 *
 * Responsibilities:
 * - Navigate web pages on behalf of users
 * - Fill forms using voice commands
 * - Click buttons, links, and interactive elements
 * - Execute multi-step UI workflows
 * - Take screenshots and report page state
 *
 * Nova Act is a Python SDK (pip install nova-act) for browser automation.
 * In this Next.js app, we call Nova Act through an API endpoint that
 * bridges to a Python subprocess or a deployed Nova Act workflow.
 *
 * For the hackathon demo, we also support a simulated mode that shows
 * the automation steps without requiring the full Nova Act backend.
 */

import type { AutomationTask, AutomationStep } from "@/types";
import type { OrchestratorContext } from "./orchestrator";

const NOVA_ACT_API_URL = process.env.NOVA_ACT_API_URL || "http://localhost:8001";

interface NovaActRequest {
  url: string;
  instruction: string;
  sessionId?: string;
}

interface NovaActResponse {
  success: boolean;
  result?: string;
  screenshots?: string[]; // base64 encoded
  steps: Array<{
    action: string;
    target?: string;
    value?: string;
    status: string;
  }>;
  error?: string;
}

/**
 * Execute a UI automation task via Nova Act
 */
export async function executeAutomation(
  request: NovaActRequest
): Promise<NovaActResponse> {
  try {
    const response = await fetch(`${NOVA_ACT_API_URL}/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: request.url,
        instruction: request.instruction,
        session_id: request.sessionId,
      }),
    });

    if (!response.ok) {
      throw new Error(`Nova Act API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    // Fallback to simulated mode for demo purposes
    console.warn("Nova Act API unavailable, using simulated mode:", error);
    return simulateAutomation(request);
  }
}

/**
 * Navigate to a URL
 */
export async function navigateTo(url: string, sessionId?: string): Promise<NovaActResponse> {
  return executeAutomation({
    url,
    instruction: `Navigate to ${url}`,
    sessionId,
  });
}

/**
 * Fill a form field identified by description
 */
export async function fillFormField(
  url: string,
  fieldDescription: string,
  value: string,
  sessionId?: string
): Promise<NovaActResponse> {
  return executeAutomation({
    url,
    instruction: `Find the form field "${fieldDescription}" and type "${value}" into it`,
    sessionId,
  });
}

/**
 * Click an element identified by description
 */
export async function clickElement(
  url: string,
  elementDescription: string,
  sessionId?: string
): Promise<NovaActResponse> {
  return executeAutomation({
    url,
    instruction: `Click on the element: "${elementDescription}"`,
    sessionId,
  });
}

/**
 * Execute a multi-step automation workflow
 */
export async function executeWorkflow(
  url: string,
  steps: string[],
  sessionId?: string
): Promise<AutomationTask> {
  const task: AutomationTask = {
    id: crypto.randomUUID(),
    description: steps.join(" → "),
    steps: steps.map((s) => ({
      action: "navigate" as const,
      target: s,
      status: "pending" as const,
    })),
    status: "running",
  };

  for (let i = 0; i < steps.length; i++) {
    task.steps[i].status = "running";

    try {
      const result = await executeAutomation({
        url,
        instruction: steps[i],
        sessionId,
      });

      task.steps[i].status = result.success ? "completed" : "failed";

      if (!result.success) {
        task.status = "failed";
        task.error = result.error;
        break;
      }
    } catch (error) {
      task.steps[i].status = "failed";
      task.status = "failed";
      task.error = error instanceof Error ? error.message : "Unknown error";
      break;
    }
  }

  if (task.status === "running") {
    task.status = "completed";
    task.result = "All steps completed successfully.";
  }

  return task;
}

/**
 * Simulated automation for demo mode when Nova Act backend is unavailable
 */
function simulateAutomation(request: NovaActRequest): NovaActResponse {
  const instruction = request.instruction.toLowerCase();

  // Parse the instruction to generate realistic-looking steps
  const steps: NovaActResponse["steps"] = [];

  if (instruction.includes("navigate")) {
    steps.push({ action: "navigate", target: request.url, status: "completed" });
    steps.push({ action: "wait", target: "page load", status: "completed" });
  }

  if (instruction.includes("click")) {
    steps.push({ action: "scroll", target: "element into view", status: "completed" });
    steps.push({ action: "click", target: instruction.replace(/click on (the )?/i, ""), status: "completed" });
  }

  if (instruction.includes("type") || instruction.includes("fill")) {
    steps.push({ action: "click", target: "form field", status: "completed" });
    steps.push({ action: "type", target: "field", value: "user input", status: "completed" });
  }

  if (instruction.includes("find")) {
    steps.push({ action: "scroll", target: "page scan", status: "completed" });
    steps.push({ action: "screenshot", target: "matching element", status: "completed" });
  }

  if (steps.length === 0) {
    steps.push({ action: "navigate", target: request.url, status: "completed" });
    steps.push({ action: "screenshot", status: "completed" });
  }

  return {
    success: true,
    result: `[Demo Mode] Simulated: ${request.instruction}`,
    steps,
  };
}

/**
 * Handle a request through the Page Explorer agent
 */
export async function handleRequest(
  input: string,
  context: OrchestratorContext
): Promise<string> {
  const url = context.currentUrl || "about:blank";

  const result = await executeAutomation({
    url,
    instruction: input,
  });

  if (result.success) {
    return result.result || `Action completed: ${input}`;
  }

  return `Could not complete the action: ${result.error || "Unknown error"}`;
}
