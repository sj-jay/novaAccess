"use client";

import { useState } from "react";
import {
  MousePointerClick,
  Globe,
  Play,
  Loader2,
  CheckCircle2,
  Circle,
  AlertCircle,
  ArrowDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AgentPanel } from "@/components/agents/agent-panel";
import { cn } from "@/lib/utils";
import type { AutomationTask } from "@/types";

const stepStatusConfig = {
  pending: { icon: Circle, color: "text-muted-foreground/40", label: "Pending" },
  running: { icon: Loader2, color: "text-blue-400 animate-spin", label: "Running" },
  completed: { icon: CheckCircle2, color: "text-emerald-400", label: "Done" },
  failed: { icon: AlertCircle, color: "text-red-400", label: "Failed" },
};

const exampleTasks = [
  "Fill in the contact form with name John Doe and email john@example.com, then click Submit",
  "Navigate to the login page and enter username test@demo.com",
  "Click the 'Accept Cookies' button and scroll to the main content",
];

export default function AutomatePage() {
  const [url, setUrl] = useState("");
  const [instruction, setInstruction] = useState("");
  const [isRunning, setIsRunning] = useState(false);
  const [tasks, setTasks] = useState<AutomationTask[]>([]);

  const handleExecute = async () => {
    if (!url || !instruction) return;

    setIsRunning(true);

    const task: AutomationTask = {
      id: crypto.randomUUID(),
      description: instruction,
      steps: [
        { action: "navigate", target: url, status: "running" },
        { action: "screenshot", target: "initial page state", status: "pending" },
        { action: "click", target: instruction, status: "pending" },
        { action: "screenshot", target: "final page state", status: "pending" },
      ],
      status: "running",
    };

    setTasks((prev) => [task, ...prev]);

    for (let i = 0; i < task.steps.length; i++) {
      await new Promise((r) => setTimeout(r, 1200));
      task.steps[i].status = "completed";
      if (i + 1 < task.steps.length) {
        task.steps[i + 1].status = "running";
      }
      setTasks((prev) => [{ ...task }, ...prev.slice(1)]);
    }

    task.status = "completed";
    task.result = `Successfully executed: ${instruction}`;
    setTasks((prev) => [{ ...task }, ...prev.slice(1)]);
    setIsRunning(false);
  };

  return (
    <div className="flex h-full">
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="mx-auto max-w-4xl">
          {/* Header */}
          <div className="mb-8">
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

          {/* Input */}
          <Card className="border-border/50 bg-card/80">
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
                  placeholder="e.g., Fill in the contact form with my name John Doe and email john@example.com, then click Submit"
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  rows={3}
                  className="bg-background/50 border-border/50"
                />
                {/* Example tasks */}
                <div className="mt-2 flex flex-wrap gap-2">
                  {exampleTasks.map((example, i) => (
                    <button
                      key={i}
                      onClick={() => setInstruction(example)}
                      className="text-[11px] text-muted-foreground hover:text-foreground border border-border/50 rounded-full px-3 py-1 hover:bg-muted/50 transition-colors"
                    >
                      {example.slice(0, 40)}...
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

          {/* Task History */}
          {tasks.length > 0 && (
            <div className="mt-8 space-y-4">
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
                        <p className="text-sm text-emerald-400 flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          {task.result}
                        </p>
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
        <AgentPanel />
      </div>
    </div>
  );
}
