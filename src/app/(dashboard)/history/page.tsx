"use client";

import { Clock, Globe, Accessibility, Mic, MousePointerClick, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const agentConfig: Record<string, { color: string }> = {
  "Content Interpreter": { color: "border-purple-500/20 text-purple-400 bg-purple-500/5" },
  "Voice Navigator": { color: "border-blue-500/20 text-blue-400 bg-blue-500/5" },
  "Page Explorer": { color: "border-emerald-500/20 text-emerald-400 bg-emerald-500/5" },
  "Semantic Indexer": { color: "border-orange-500/20 text-orange-400 bg-orange-500/5" },
};

const sessions = [
  {
    id: "1",
    date: "Feb 22, 2026 - 3:45 PM",
    duration: "12 min",
    url: "amazon.com",
    actions: ["Accessibility analysis (Score: 54)", "Voice navigation", "Form automation"],
    agents: ["Content Interpreter", "Voice Navigator", "Page Explorer"],
  },
  {
    id: "2",
    date: "Feb 22, 2026 - 2:30 PM",
    duration: "8 min",
    url: "wikipedia.org",
    actions: ["Page description", "Content search", "Read article aloud"],
    agents: ["Content Interpreter", "Semantic Indexer", "Voice Navigator"],
  },
  {
    id: "3",
    date: "Feb 22, 2026 - 1:15 PM",
    duration: "15 min",
    url: "github.com",
    actions: ["Accessibility analysis (Score: 72)", "Navigate repositories", "Search for issues"],
    agents: ["Content Interpreter", "Page Explorer", "Semantic Indexer"],
  },
];

export default function HistoryPage() {
  return (
    <div className="p-6">
      <div className="mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted">
              <Clock className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Session History</h1>
              <p className="text-sm text-muted-foreground">
                Review past accessibility sessions and agent interactions
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {sessions.map((session) => (
            <Card key={session.id} className="border-border/50 bg-card/80 card-hover">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-sm font-medium">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    {session.url}
                  </CardTitle>
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className="text-[10px] gap-1">
                      <Clock className="h-3 w-3" />
                      {session.duration}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{session.date}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2.5">
                  {session.actions.map((action, i) => (
                    <div key={i} className="flex items-center gap-3 text-sm">
                      <div className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                      <span className="flex-1">{action}</span>
                      <Badge
                        variant="outline"
                        className={cn("text-[10px]", agentConfig[session.agents[i]]?.color)}
                      >
                        {session.agents[i]}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
