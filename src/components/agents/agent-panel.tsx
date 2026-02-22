"use client";

import { useState, useEffect } from "react";
import {
  Mic,
  MousePointerClick,
  Brain,
  Search,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Circle,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AgentType, AgentStatus, AgentMessage } from "@/types";

interface AgentInfo {
  type: AgentType;
  label: string;
  novaService: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bgColor: string;
  borderColor: string;
  glowColor: string;
}

const agents: AgentInfo[] = [
  {
    type: "voice-navigator",
    label: "Voice Navigator",
    novaService: "Nova 2 Sonic",
    icon: Mic,
    color: "text-blue-400",
    bgColor: "bg-blue-500/10",
    borderColor: "border-blue-500/30",
    glowColor: "shadow-blue-500/20",
  },
  {
    type: "page-explorer",
    label: "Page Explorer",
    novaService: "Nova Act",
    icon: MousePointerClick,
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/30",
    glowColor: "shadow-emerald-500/20",
  },
  {
    type: "content-interpreter",
    label: "Content Interpreter",
    novaService: "Nova 2 Lite",
    icon: Brain,
    color: "text-purple-400",
    bgColor: "bg-purple-500/10",
    borderColor: "border-purple-500/30",
    glowColor: "shadow-purple-500/20",
  },
  {
    type: "semantic-indexer",
    label: "Semantic Indexer",
    novaService: "Nova Embeddings",
    icon: Search,
    color: "text-orange-400",
    bgColor: "bg-orange-500/10",
    borderColor: "border-orange-500/30",
    glowColor: "shadow-orange-500/20",
  },
];

const statusConfig: Record<AgentStatus, { icon: React.ComponentType<{ className?: string }>; label: string; className: string; pulse?: boolean }> = {
  idle: { icon: Circle, label: "Idle", className: "text-muted-foreground/50" },
  thinking: { icon: Loader2, label: "Thinking...", className: "text-amber-400 animate-spin", pulse: true },
  acting: { icon: Zap, label: "Acting", className: "text-blue-400 animate-pulse", pulse: true },
  waiting: { icon: Circle, label: "Waiting", className: "text-muted-foreground/50" },
  error: { icon: AlertCircle, label: "Error", className: "text-destructive" },
  done: { icon: CheckCircle2, label: "Done", className: "text-emerald-400" },
};

interface AgentPanelProps {
  agentStates?: Record<AgentType, { status: AgentStatus; currentTask: string | null; messages: AgentMessage[] }>;
  className?: string;
}

export function AgentPanel({ agentStates, className }: AgentPanelProps) {
  const [demoStates] = useState<Record<AgentType, AgentStatus>>({
    "voice-navigator": "idle",
    "page-explorer": "idle",
    "content-interpreter": "idle",
    "semantic-indexer": "idle",
  });

  const activeCount = agents.filter((a) => {
    const status = agentStates?.[a.type]?.status ?? demoStates[a.type];
    return status === "thinking" || status === "acting";
  }).length;

  return (
    <Card className={cn("border-border/50 bg-card/80 backdrop-blur-sm", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-sm font-medium">
          <div className="flex items-center gap-2">
            <div className={cn(
              "flex h-2 w-2 rounded-full",
              activeCount > 0 ? "bg-emerald-400 animate-pulse" : "bg-muted-foreground/30"
            )} />
            Agent Activity
          </div>
          {activeCount > 0 && (
            <Badge variant="outline" className="text-[10px] border-emerald-500/20 text-emerald-400 bg-emerald-500/5">
              {activeCount} active
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {agents.map((agent) => {
          const state = agentStates?.[agent.type];
          const status = state?.status ?? demoStates[agent.type];
          const statusInfo = statusConfig[status];
          const StatusIcon = statusInfo.icon;
          const isActive = status === "thinking" || status === "acting";

          return (
            <div
              key={agent.type}
              className={cn(
                "relative rounded-xl border p-3 transition-all duration-300",
                isActive
                  ? `${agent.borderColor} ${agent.bgColor} shadow-lg ${agent.glowColor}`
                  : "border-border/50 hover:border-border"
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  "mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg transition-all",
                  isActive ? agent.bgColor : "bg-muted/50",
                  agent.color
                )}>
                  <agent.icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{agent.label}</span>
                    <div className="flex items-center gap-1.5">
                      <StatusIcon className={cn("h-3 w-3", statusInfo.className)} />
                      <span className={cn(
                        "text-[11px]",
                        isActive ? "text-foreground font-medium" : "text-muted-foreground"
                      )}>
                        {statusInfo.label}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-1.5">
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-border/50 font-normal">
                      {agent.novaService}
                    </Badge>
                    {state?.currentTask && (
                      <span className="text-[11px] text-muted-foreground truncate animate-fade-in">
                        {state.currentTask}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Progress bar for active agents */}
              {isActive && (
                <div className="mt-2.5 h-1 rounded-full bg-muted/50 overflow-hidden">
                  <div className={cn(
                    "h-full rounded-full shimmer",
                    status === "thinking" ? "w-1/2 bg-amber-400/50" : "w-3/4 bg-blue-400/50"
                  )} />
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
