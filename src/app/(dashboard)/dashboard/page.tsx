"use client";

import {
  Accessibility,
  Mic,
  MousePointerClick,
  Search,
  Activity,
  Clock,
  Globe,
  Sparkles,
  Brain,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AgentPanel } from "@/components/agents/agent-panel";
import { cn } from "@/lib/utils";

const metrics = [
  {
    label: "Pages Analyzed",
    value: "24",
    change: "+5 today",
    icon: Accessibility,
    color: "text-purple-400",
    bgColor: "bg-purple-500/10",
  },
  {
    label: "Voice Commands",
    value: "156",
    change: "+23 today",
    icon: Mic,
    color: "text-blue-400",
    bgColor: "bg-blue-500/10",
  },
  {
    label: "Automations Run",
    value: "42",
    change: "+8 today",
    icon: MousePointerClick,
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
  },
  {
    label: "Elements Indexed",
    value: "1,847",
    change: "+312 today",
    icon: Search,
    color: "text-orange-400",
    bgColor: "bg-orange-500/10",
  },
];

const recentActivity = [
  {
    time: "2 min ago",
    action: "Analyzed accessibility",
    url: "amazon.com",
    agent: "Content Interpreter",
    agentColor: "border-purple-500/20 text-purple-400 bg-purple-500/5",
    score: 54,
  },
  {
    time: "5 min ago",
    action: "Voice navigation session",
    url: "wikipedia.org",
    agent: "Voice Navigator",
    agentColor: "border-blue-500/20 text-blue-400 bg-blue-500/5",
  },
  {
    time: "12 min ago",
    action: "Form automation",
    url: "forms.google.com",
    agent: "Page Explorer",
    agentColor: "border-emerald-500/20 text-emerald-400 bg-emerald-500/5",
  },
  {
    time: "18 min ago",
    action: "Semantic content search",
    url: "github.com",
    agent: "Semantic Indexer",
    agentColor: "border-orange-500/20 text-orange-400 bg-orange-500/5",
  },
  {
    time: "25 min ago",
    action: "Analyzed accessibility",
    url: "nytimes.com",
    agent: "Content Interpreter",
    agentColor: "border-purple-500/20 text-purple-400 bg-purple-500/5",
    score: 67,
  },
];

export default function DashboardPage() {
  return (
    <div className="flex h-full">
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="mx-auto max-w-5xl">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                <Activity className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Dashboard</h1>
                <p className="text-sm text-muted-foreground">
                  Multi-agent activity overview and accessibility metrics
                </p>
              </div>
            </div>
          </div>

          {/* Metrics */}
          <div className="grid gap-4 md:grid-cols-4">
            {metrics.map((metric) => (
              <Card key={metric.label} className="border-border/50 bg-card/80">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className={cn("flex h-9 w-9 items-center justify-center rounded-xl", metric.bgColor)}>
                      <metric.icon className={cn("h-4 w-4", metric.color)} />
                    </div>
                    <Badge variant="outline" className="text-[10px] border-emerald-500/20 text-emerald-400">
                      {metric.change}
                    </Badge>
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl font-bold tabular-nums">{metric.value}</div>
                    <div className="text-xs text-muted-foreground">{metric.label}</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Recent Activity */}
          <Card className="mt-6 border-border/50 bg-card/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <Activity className="h-4 w-4 text-primary" />
                Recent Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                {recentActivity.map((activity, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-4 rounded-lg px-3 py-2.5 text-sm hover:bg-muted/30 transition-colors"
                  >
                    <div className="flex w-20 items-center gap-1.5 text-muted-foreground shrink-0">
                      <Clock className="h-3 w-3" />
                      <span className="text-xs">{activity.time}</span>
                    </div>
                    <div className="flex-1 font-medium">{activity.action}</div>
                    <div className="flex items-center gap-1.5 text-muted-foreground shrink-0">
                      <Globe className="h-3 w-3" />
                      <span className="text-xs">{activity.url}</span>
                    </div>
                    <Badge variant="outline" className={cn("text-[10px] shrink-0", activity.agentColor)}>
                      {activity.agent}
                    </Badge>
                    {activity.score !== undefined && (
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] tabular-nums shrink-0",
                          activity.score >= 60
                            ? "border-emerald-500/20 text-emerald-400"
                            : "border-red-500/20 text-red-400"
                        )}
                      >
                        Score: {activity.score}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Architecture Diagram */}
          <Card className="mt-6 border-border/50 bg-card/80">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm font-medium">
                <Sparkles className="h-4 w-4 text-primary" />
                Multi-Agent Architecture
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-xl border border-border/50 bg-background/50 p-6">
                {/* User Input */}
                <div className="text-center mb-4">
                  <div className="inline-flex items-center gap-2 rounded-full border border-border/50 bg-muted/30 px-5 py-2 text-sm">
                    <Mic className="h-4 w-4 text-muted-foreground" />
                    User Input (Voice / Text)
                  </div>
                </div>

                <div className="flex justify-center mb-4">
                  <div className="h-6 w-px bg-border" />
                </div>

                {/* Orchestrator */}
                <div className="text-center mb-4">
                  <div className="inline-flex items-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-6 py-2.5 text-sm font-semibold text-primary">
                    <Brain className="h-4 w-4" />
                    Orchestrator
                  </div>
                </div>

                <div className="flex justify-center mb-4">
                  <div className="flex gap-[72px]">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="h-6 w-px bg-border" />
                    ))}
                  </div>
                </div>

                {/* 4 Agents */}
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { name: "Voice Navigator", service: "Nova 2 Sonic", color: "text-blue-400", bg: "bg-blue-500/5", border: "border-blue-500/15" },
                    { name: "Page Explorer", service: "Nova Act", color: "text-emerald-400", bg: "bg-emerald-500/5", border: "border-emerald-500/15" },
                    { name: "Content Interpreter", service: "Nova 2 Lite", color: "text-purple-400", bg: "bg-purple-500/5", border: "border-purple-500/15" },
                    { name: "Semantic Indexer", service: "Nova Embeddings", color: "text-orange-400", bg: "bg-orange-500/5", border: "border-orange-500/15" },
                  ].map((agent) => (
                    <div key={agent.name} className={cn("rounded-xl border p-3 text-center", agent.border, agent.bg)}>
                      <div className={cn("font-medium text-sm", agent.color)}>{agent.name}</div>
                      <div className="mt-1 text-[11px] text-muted-foreground">{agent.service}</div>
                    </div>
                  ))}
                </div>

                <div className="flex justify-center mt-4 mb-4">
                  <div className="h-6 w-px bg-border" />
                </div>

                {/* Output */}
                <div className="text-center">
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/15 bg-emerald-500/5 px-5 py-2 text-sm text-emerald-400">
                    <Accessibility className="h-4 w-4" />
                    Accessible Web Experience
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="hidden w-80 border-l border-border/50 p-4 lg:block overflow-y-auto custom-scrollbar">
        <AgentPanel />
      </div>
    </div>
  );
}
