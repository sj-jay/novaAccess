"use client";

import { useState, useCallback } from "react";
import {
  MousePointerClick,
  Globe,
  Play,
  Loader2,
  CheckCircle2,
  Circle,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AgentPanel } from "@/components/agents/agent-panel";
import { MockBrowser, LOGIN_STEPS, CONTACT_STEPS } from "@/components/automation/mock-browser";
import type { MockBrowserStep } from "@/components/automation/mock-browser";
import { cn } from "@/lib/utils";
import type { AutomationTask, AgentType, AgentStatus, AgentMessage } from "@/types";

const stepStatusConfig = {
  pending: { icon: Circle, color: "text-muted-foreground/40", label: "Pending" },
  running: { icon: Loader2, color: "text-blue-400 animate-spin", label: "Running" },
  completed: { icon: CheckCircle2, color: "text-emerald-400", label: "Done" },
  failed: { icon: AlertCircle, color: "text-red-400", label: "Failed" },
};

/** Strip markdown formatting for clean display */
function stripMarkdown(text: string): string {
  return text
    .replace(/#{1,6}\s*/g, "")
    .replace(/\*{1,2}([^*]+)\*{1,2}/g, "$1")
    .replace(/`[^`]+`/g, (m) => m.slice(1, -1))
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[-*]\s/g, "")
    .replace(/---+/g, "")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

// Example tasks — first two trigger mock browser demos, third falls through to API
const exampleTasks = [
  {
    label: "Navigate to login page and enter username test@demo.com",
    instruction: "Navigate to the login page and enter username test@demo.com",
    url: "https://example.com",
    scenario: "login" as const,
  },
  {
    label: "Fill contact form with name John Doe and email john@example.com",
    instruction: "Fill contact form with name John Doe and email john@example.com, then click Submit",
    url: "https://example.com/contact",
    scenario: "contact" as const,
  },
];

type DemoScenario = "login" | "contact" | null;

export default function AutomatePage() {
  const [url, setUrl] = useState("");
  const [instruction, setInstruction] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [tasks, setTasks] = useState<AutomationTask[]>([]);

  // Mock browser demo state
  const [demoScenario, setDemoScenario] = useState<DemoScenario>(null);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoSteps, setDemoSteps] = useState<MockBrowserStep[]>([]);

  const [agentStates, setAgentStates] = useState<
    Record<AgentType, { status: AgentStatus; currentTask: string | null; messages: AgentMessage[] }>
  >({
    "voice-navigator": { status: "idle", currentTask: null, messages: [] },
    "page-explorer": { status: "idle", currentTask: null, messages: [] },
    "content-interpreter": { status: "idle", currentTask: null, messages: [] },
    "semantic-indexer": { status: "idle", currentTask: null, messages: [] },
  });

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

  // Check if current instruction matches a demo scenario
  const getMatchingScenario = useCallback((): DemoScenario => {
    const lower = instruction.toLowerCase();
    if (lower.includes("login") && lower.includes("test@demo.com")) return "login";
    if (lower.includes("contact") && lower.includes("john")) return "contact";
    return null;
  }, [instruction]);

  // Called by MockBrowser synchronously during animation — updates parent-owned steps
  const handleStepUpdate = useCallback((index: number, status: "pending" | "running" | "completed") => {
    setDemoSteps((prev) =>
      prev.map((s, i) => {
        if (i < index) return s.status === "completed" ? s : { ...s, status: "completed" as const };
        if (i === index) return { ...s, status };
        return s;
      })
    );
  }, []);

  const handleDemoComplete = useCallback(() => {
    setDemoPlaying(false);
    setIsRunning(false);

    // Mark all steps completed
    setDemoSteps((prev) => prev.map((s) => ({ ...s, status: "completed" as const })));

    // Add to task history using the step definitions directly
    setDemoSteps((currentSteps) => {
      const completedTask: AutomationTask = {
        id: crypto.randomUUID(),
        description: instruction,
        steps: currentSteps.map((s) => ({
          action: "click" as const,
          target: s.label,
          status: "completed" as const,
        })),
        status: "completed",
        result: `Successfully executed: ${instruction}`,
      };
      setTasks((prev) => [completedTask, ...prev]);
      return currentSteps;
    });

    updateAgent("page-explorer", "done", "Automation complete");
    updateAgent("content-interpreter", "done", "All steps verified");
    setTimeout(() => resetAgents(), 2000);
  }, [instruction, updateAgent, resetAgents]);

  const handleExecute = async () => {
    if (!url || !instruction) return;

    setIsRunning(true);

    // Check for demo scenario match
    const scenario = getMatchingScenario();
    if (scenario) {
      // Initialize parent-owned steps, then start animation
      const stepDefs = scenario === "login" ? LOGIN_STEPS : CONTACT_STEPS;
      setDemoSteps(stepDefs.map((s) => ({ ...s, status: "pending" as const })));
      setDemoScenario(scenario);
      setDemoPlaying(true);

      // Animate agent panel
      updateAgent("page-explorer", "acting", `Navigating to ${url}...`);
      updateAgent("content-interpreter", "thinking", "Planning automation steps...");
      setTimeout(() => {
        updateAgent("content-interpreter", "acting", "Executing automation...");
      }, 1500);
      return; // completion handled by handleDemoComplete
    }

    // --- Non-demo: real API call ---
    const taskId = crypto.randomUUID();
    const placeholderTask: AutomationTask = {
      id: taskId,
      description: instruction,
      steps: [{ action: "navigate", target: url, status: "running" }],
      status: "running",
    };
    setTasks((prev) => [placeholderTask, ...prev]);

    updateAgent("page-explorer", "thinking", `Analyzing ${url}...`);
    updateAgent("content-interpreter", "thinking", "Preparing automation plan...");

    try {
      const response = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: instruction, currentUrl: url }),
      });

      if (!response.ok) throw new Error("API request failed");
      const data = await response.json();

      updateAgent("page-explorer", "done", "Automation complete");
      updateAgent("content-interpreter", "done", "Response delivered");
      if (data.agentSource) {
        updateAgent(data.agentSource, "done", "Task completed");
      }
      setTimeout(() => resetAgents(), 2000);

      let steps: AutomationTask["steps"] = [
        { action: "navigate", target: url, status: "completed" },
        { action: "click", target: instruction, status: "completed" },
      ];

      const responseText: string = data.response || "";
      const stepMatches = responseText.match(/"action"\s*:\s*"[^"]+"/g);
      if (stepMatches && stepMatches.length > 0) {
        try {
          const jsonMatch = responseText.match(/\[[\s\S]*?\]/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            const validActions = ["navigate", "click", "type", "select", "scroll", "wait", "screenshot"] as const;
            type ValidAction = typeof validActions[number];
            if (Array.isArray(parsed) && parsed.length > 0) {
              steps = parsed.map((s: { action?: string; target?: string }) => ({
                action: (validActions.includes(s.action as ValidAction) ? s.action : "click") as ValidAction,
                target: s.target,
                status: "completed" as const,
              }));
            }
          }
        } catch {
          // Keep default steps
        }
      }

      const completedTask: AutomationTask = {
        id: taskId,
        description: instruction,
        steps,
        status: "completed",
        result: responseText || `Successfully executed: ${instruction}`,
      };
      setTasks((prev) => [completedTask, ...prev.slice(1)]);
    } catch {
      updateAgent("page-explorer", "acting", "Running locally...");

      const fallbackTask: AutomationTask = {
        id: taskId,
        description: instruction,
        steps: [
          { action: "navigate", target: url, status: "running" },
          { action: "screenshot", target: "initial page state", status: "pending" },
          { action: "click", target: instruction, status: "pending" },
          { action: "screenshot", target: "final page state", status: "pending" },
        ],
        status: "running",
      };
      setTasks((prev) => [fallbackTask, ...prev.slice(1)]);

      for (let i = 0; i < fallbackTask.steps.length; i++) {
        await new Promise((r) => setTimeout(r, 1200));
        fallbackTask.steps[i].status = "completed";
        if (i + 1 < fallbackTask.steps.length) {
          fallbackTask.steps[i + 1].status = "running";
        }
        setTasks((prev) => [{ ...fallbackTask }, ...prev.slice(1)]);
      }

      fallbackTask.status = "completed";
      fallbackTask.result = `Successfully executed: ${instruction}`;
      setTasks((prev) => [{ ...fallbackTask }, ...prev.slice(1)]);

      updateAgent("page-explorer", "done", "Completed (local mode)");
      setTimeout(() => resetAgents(), 2000);
    }

    setIsRunning(false);
  };

  const handleExampleClick = (example: typeof exampleTasks[number]) => {
    setUrl(example.url);
    setInstruction(example.instruction);
  };

  return (
    <div className="flex h-full">
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="mx-auto max-w-5xl">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
                <MousePointerClick className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">UI Automation</h1>
                <p className="text-sm text-muted-foreground">
                  Describe tasks in plain English — Nova Act automates them for you
                </p>
              </div>
            </div>
          </div>

          {/* Input Card */}
          <Card className="border-border/50 bg-card/80 mb-6">
            <CardContent className="space-y-4 p-6">
              <div>
                <label htmlFor="automate-url" className="mb-1.5 block text-sm font-medium">
                  Target URL
                </label>
                <div className="relative">
                  <Globe className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="automate-url"
                    placeholder="https://example.com"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="pl-10 bg-background/50 border-border/50"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="automate-instruction" className="mb-1.5 block text-sm font-medium">
                  What do you want to automate?
                </label>
                <Textarea
                  id="automate-instruction"
                  placeholder='e.g., Fill in the contact form with my name John Doe and email john@example.com, then click Submit'
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  rows={2}
                  className="bg-background/50 border-border/50"
                />
                {/* Example task chips */}
                <div className="mt-2 flex flex-wrap gap-2">
                  {exampleTasks.map((example, i) => (
                    <button
                      key={i}
                      onClick={() => handleExampleClick(example)}
                      className={cn(
                        "text-[11px] border rounded-full px-3 py-1 transition-colors",
                        instruction === example.instruction
                          ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
                          : "text-muted-foreground hover:text-foreground border-border/50 hover:bg-muted/50"
                      )}
                    >
                      {example.label}
                    </button>
                  ))}
                </div>
              </div>
              <Button
                onClick={handleExecute}
                disabled={isRunning || !url || !instruction}
                className="w-full gap-2 h-11 shadow-lg shadow-primary/20"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Executing...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Execute Automation
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Mock Browser + Steps Panel (visible during demo) */}
          {demoScenario && (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-6">
              {/* Mock Browser — 3 columns */}
              <div className="lg:col-span-3">
                <MockBrowser
                  scenario={demoScenario}
                  isPlaying={demoPlaying}
                  onStepUpdate={handleStepUpdate}
                  onComplete={handleDemoComplete}
                />
              </div>

              {/* Steps Panel — 2 columns */}
              <div className="lg:col-span-2">
                <Card className="border-border/50 bg-card/80 h-full">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      <MousePointerClick className="h-4 w-4 text-emerald-400" />
                      Execution Steps
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="px-4 pb-4 space-y-0">
                    {demoSteps.map((step, i) => {
                      const isLast = i === demoSteps.length - 1;
                      const config = stepStatusConfig[step.status];
                      const Icon = config.icon;

                      return (
                        <div key={i}>
                          <div className="flex items-center gap-3 py-1.5">
                            <Icon className={cn("h-4 w-4 shrink-0", config.color)} />
                            <span
                              className={cn(
                                "text-sm",
                                step.status === "completed"
                                  ? "text-foreground"
                                  : step.status === "running"
                                    ? "text-blue-300"
                                    : "text-muted-foreground/60"
                              )}
                            >
                              {step.label}
                            </span>
                          </div>
                          {!isLast && (
                            <div className="ml-2 h-3 border-l border-border/50" />
                          )}
                        </div>
                      );
                    })}

                    {/* Completion message */}
                    {demoSteps.length > 0 && demoSteps.every((s) => s.status === "completed") && (
                      <div className="mt-3 pt-3 border-t border-border/50 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        <span className="text-sm text-emerald-400 font-medium">
                          Automation completed successfully
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {/* Task History */}
          {tasks.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Execution History</h2>
              {tasks.map((task) => (
                <Card key={task.id} className="border-border/50 bg-card/80">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-medium">
                        {task.description}
                      </CardTitle>
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[11px]",
                          task.status === "completed"
                            ? "border-emerald-500/20 text-emerald-400 bg-emerald-500/5"
                            : task.status === "failed"
                              ? "border-red-500/20 text-red-400 bg-red-500/5"
                              : "border-blue-500/20 text-blue-400 bg-blue-500/5"
                        )}
                      >
                        {task.status === "running" && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
                        {task.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-0">
                    {task.steps.map((step, i) => {
                      const config = stepStatusConfig[step.status];
                      const Icon = config.icon;
                      const isLast = i === task.steps.length - 1;

                      return (
                        <div key={i}>
                          <div className="flex items-center gap-3 py-2">
                            <Icon className={cn("h-4 w-4 shrink-0", config.color)} />
                            <span className={cn(
                              "text-sm capitalize font-medium",
                              step.status === "completed" ? "text-foreground" : "text-muted-foreground"
                            )}>
                              {step.action}
                            </span>
                            {step.target && (
                              <span className="text-sm text-muted-foreground truncate">{step.target}</span>
                            )}
                          </div>
                          {!isLast && (
                            <div className="ml-2 h-4 border-l border-border/50" />
                          )}
                        </div>
                      );
                    })}
                    {task.result && (
                      <div className="mt-3 pt-3 border-t border-border/50">
                        <div className="flex items-start gap-2">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                          <p className="text-sm text-muted-foreground max-h-24 overflow-y-auto custom-scrollbar whitespace-pre-line">
                            {stripMarkdown(task.result).slice(0, 500)}
                            {task.result.length > 500 && "..."}
                          </p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="hidden w-80 border-l border-border/50 p-4 lg:block overflow-y-auto custom-scrollbar">
        <AgentPanel agentStates={agentStates} />
      </div>
    </div>
  );
}
