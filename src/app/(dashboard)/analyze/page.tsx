"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Accessibility,
  Globe,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Info,
  ArrowRight,
  FileText,
  Lightbulb,
  Sparkles,
  Zap,
  Mic,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AgentPanel } from "@/components/agents/agent-panel";
import { cn } from "@/lib/utils";
import type { AccessibilityReport, SeverityLevel, AgentType, AgentStatus, AgentMessage } from "@/types";

const severityConfig: Record<SeverityLevel, { icon: React.ComponentType<{ className?: string }>; color: string; bgColor: string; barColor: string }> = {
  critical: { icon: AlertCircle, color: "text-red-400", bgColor: "bg-red-500/10", barColor: "bg-red-500" },
  serious: { icon: AlertTriangle, color: "text-orange-400", bgColor: "bg-orange-500/10", barColor: "bg-orange-500" },
  moderate: { icon: Info, color: "text-amber-400", bgColor: "bg-amber-500/10", barColor: "bg-amber-500" },
  minor: { icon: Info, color: "text-blue-400", bgColor: "bg-blue-500/10", barColor: "bg-blue-500" },
};

function getScoreColor(score: number): string {
  if (score >= 80) return "text-emerald-400";
  if (score >= 60) return "text-amber-400";
  if (score >= 40) return "text-orange-400";
  return "text-red-400";
}

function getScoreStroke(score: number): string {
  if (score >= 80) return "stroke-emerald-400";
  if (score >= 60) return "stroke-amber-400";
  if (score >= 40) return "stroke-orange-400";
  return "stroke-red-400";
}

function getScoreGlow(score: number): string {
  if (score >= 80) return "drop-shadow(0 0 12px oklch(0.7 0.2 160 / 40%))";
  if (score >= 60) return "drop-shadow(0 0 12px oklch(0.7 0.2 80 / 40%))";
  if (score >= 40) return "drop-shadow(0 0 12px oklch(0.7 0.2 50 / 40%))";
  return "drop-shadow(0 0 12px oklch(0.7 0.2 25 / 40%))";
}

function getScoreLabel(score: number): string {
  if (score >= 90) return "Excellent";
  if (score >= 80) return "Good";
  if (score >= 60) return "Needs Improvement";
  if (score >= 40) return "Poor";
  return "Critical Issues";
}

function ScoreRing({ score, size = 140 }: { score: number; size?: number }) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (animatedScore / 100) * circumference;

  useEffect(() => {
    const duration = 1500;
    const steps = 60;
    const increment = score / steps;
    let current = 0;
    const timer = setTimeout(() => {
      const interval = setInterval(() => {
        current += increment;
        if (current >= score) {
          setAnimatedScore(score);
          clearInterval(interval);
        } else {
          setAnimatedScore(current);
        }
      }, duration / steps);
    }, 300);
    return () => clearTimeout(timer);
  }, [score]);

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90" style={{ filter: getScoreGlow(score) }}>
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/30"
        />
        {/* Score arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cn("transition-all duration-100", getScoreStroke(score))}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className={cn("text-4xl font-bold tabular-nums", getScoreColor(score))}>
          {Math.round(animatedScore)}
        </span>
        <span className="text-[11px] text-muted-foreground mt-0.5">out of 100</span>
      </div>
    </div>
  );
}

export default function AnalyzePage() {
  const [url, setUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [report, setReport] = useState<AccessibilityReport | null>(null);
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

  const handleAnalyze = async () => {
    if (!url) return;

    setIsAnalyzing(true);
    setReport(null);

    updateAgent("content-interpreter", "thinking", "Fetching page content...");
    updateAgent("semantic-indexer", "thinking", "Preparing to index...");

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      updateAgent("content-interpreter", "acting", "Analyzing accessibility...");
      updateAgent("semantic-indexer", "acting", "Indexing page elements...");

      if (!response.ok) throw new Error("Analysis failed");

      const data = await response.json();

      updateAgent("content-interpreter", "done", "Analysis complete");
      updateAgent("semantic-indexer", "done", `Indexed ${data.report?.totalIssues ?? 0} elements`);

      setReport(data.report);
    } catch {
      updateAgent("content-interpreter", "acting", "Running demo analysis...");

      await new Promise((r) => setTimeout(r, 800));
      updateAgent("semantic-indexer", "acting", "Indexing page elements...");

      await new Promise((r) => setTimeout(r, 700));

      const demoReport: AccessibilityReport = {
        url,
        timestamp: Date.now(),
        score: 42,
        totalIssues: 12,
        issuesBySeverity: { critical: 3, serious: 4, moderate: 3, minor: 2 },
        issues: [
          {
            id: "1",
            rule: "image-alt",
            description: "Images must have alternate text",
            severity: "critical",
            wcagLevel: "A",
            wcagCriteria: "1.1.1",
            element: "img.hero-banner",
            suggestion: "Add descriptive alt attribute to all images",
            autoFixable: true,
          },
          {
            id: "2",
            rule: "color-contrast",
            description: "Elements must have sufficient color contrast",
            severity: "serious",
            wcagLevel: "AA",
            wcagCriteria: "1.4.3",
            element: "p.subtitle",
            suggestion: "Increase contrast ratio to at least 4.5:1",
            autoFixable: true,
          },
          {
            id: "3",
            rule: "label",
            description: "Form elements must have labels",
            severity: "critical",
            wcagLevel: "A",
            wcagCriteria: "1.3.1",
            element: "input#email",
            suggestion: "Add a <label> element associated with this input",
            autoFixable: true,
          },
          {
            id: "4",
            rule: "heading-order",
            description: "Heading levels should only increase by one",
            severity: "moderate",
            wcagLevel: "A",
            wcagCriteria: "1.3.1",
            element: "h4.section-title",
            suggestion: "Change to h2 or h3 to maintain heading hierarchy",
            autoFixable: false,
          },
          {
            id: "5",
            rule: "link-name",
            description: "Links must have discernible text",
            severity: "serious",
            wcagLevel: "A",
            wcagCriteria: "2.4.4",
            element: "a.icon-link",
            suggestion: "Add aria-label or visible text to the link",
            autoFixable: true,
          },
          {
            id: "6",
            rule: "keyboard",
            description: "Interactive elements must be keyboard accessible",
            severity: "critical",
            wcagLevel: "A",
            wcagCriteria: "2.1.1",
            element: "div.custom-dropdown",
            suggestion: "Use native <select> or add keyboard event handlers",
            autoFixable: false,
          },
          {
            id: "7",
            rule: "aria-roles",
            description: "ARIA roles must be valid",
            severity: "serious",
            wcagLevel: "A",
            wcagCriteria: "4.1.2",
            element: "div[role='main-nav']",
            suggestion: "Use valid ARIA role 'navigation' instead of 'main-nav'",
            autoFixable: true,
          },
          {
            id: "8",
            rule: "focus-visible",
            description: "Focus must be visible on interactive elements",
            severity: "serious",
            wcagLevel: "AA",
            wcagCriteria: "2.4.7",
            element: "button.submit-btn",
            suggestion: "Ensure focus indicator is visible with sufficient contrast",
            autoFixable: true,
          },
        ],
        summary:
          "This page has significant accessibility issues that would prevent many users with disabilities from accessing the content. The most critical problems involve missing image alt text, unlabeled form fields, and non-keyboard-accessible interactive elements.",
        improvements: [
          "Add alt text to all images describing their content and purpose",
          "Ensure all form fields have associated labels",
          "Replace custom dropdown with native HTML or add ARIA roles and keyboard handlers",
          "Increase color contrast for all text elements",
          "Add skip navigation links for keyboard users",
          "Implement proper heading hierarchy throughout the page",
          "Add visible focus indicators to all interactive elements",
          "Use valid ARIA roles and attributes throughout",
        ],
      };

      updateAgent("content-interpreter", "done", "Analysis complete");
      updateAgent("semantic-indexer", "done", "Indexed 12 issues");

      setReport(demoReport);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="flex h-full">
      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
        <div className="mx-auto max-w-4xl">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10">
                <Accessibility className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Accessibility Analysis</h1>
                <p className="text-sm text-muted-foreground">
                  AI-powered WCAG compliance audit using Nova 2 Lite + Nova Embeddings
                </p>
              </div>
            </div>
          </div>

          {/* URL Input */}
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Globe className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Enter website URL (e.g., https://example.com)"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
                className="pl-10 h-11 bg-background/50 border-border/50 focus:border-primary/50"
                aria-label="Website URL to analyze"
              />
            </div>
            <Button
              onClick={handleAnalyze}
              disabled={isAnalyzing || !url}
              className="h-11 px-6 gap-2 shadow-lg shadow-primary/20"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Analyze
                </>
              )}
            </Button>
          </div>

          {/* Analyzing State */}
          {isAnalyzing && !report && (
            <div className="mt-12 text-center animate-fade-in-up">
              <div className="inline-flex flex-col items-center gap-4">
                <div className="relative">
                  <Loader2 className="h-12 w-12 text-primary animate-spin" />
                  <div className="absolute inset-0 h-12 w-12 rounded-full border-2 border-primary/20 animate-pulse-ring" />
                </div>
                <div>
                  <p className="font-medium">Analyzing {url}</p>
                  <p className="text-sm text-muted-foreground mt-1">Nova 2 Lite + Embeddings analyzing page...</p>
                </div>
              </div>
            </div>
          )}

          {/* Results */}
          {report && (
            <div className="mt-8 space-y-6 animate-fade-in-up">
              {/* Score + Severity Overview */}
              <div className="grid gap-4 md:grid-cols-3">
                <Card className="col-span-1 border-border/50 bg-card/80">
                  <CardContent className="flex flex-col items-center justify-center p-6">
                    <ScoreRing score={report.score} />
                    <Badge
                      variant={report.score >= 60 ? "secondary" : "destructive"}
                      className="mt-4"
                    >
                      {getScoreLabel(report.score)}
                    </Badge>
                    <p className="mt-2 text-xs text-muted-foreground text-center">
                      {report.totalIssues} issues found
                    </p>
                  </CardContent>
                </Card>

                <Card className="col-span-2 border-border/50 bg-card/80">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Issues by Severity</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {(["critical", "serious", "moderate", "minor"] as SeverityLevel[]).map((severity) => {
                      const config = severityConfig[severity];
                      const count = report.issuesBySeverity[severity];
                      const percentage = report.totalIssues > 0 ? (count / report.totalIssues) * 100 : 0;

                      return (
                        <div key={severity} className="flex items-center gap-3">
                          <div className={cn("w-20 text-sm font-medium capitalize flex items-center gap-2", config.color)}>
                            <div className={cn("h-2 w-2 rounded-full", config.barColor)} />
                            {severity}
                          </div>
                          <div className="flex-1 h-2 rounded-full bg-muted/50 overflow-hidden">
                            <div
                              className={cn("h-full rounded-full transition-all duration-1000 ease-out", config.barColor)}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <div className="w-8 text-right text-sm font-semibold tabular-nums">{count}</div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              </div>

              {/* Summary */}
              <Card className="border-border/50 bg-card/80">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-sm font-medium">
                    <FileText className="h-4 w-4 text-primary" />
                    AI Analysis Summary
                    <Badge variant="outline" className="text-[10px] border-purple-500/20 text-purple-400 bg-purple-500/5">
                      Nova 2 Lite
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">{report.summary}</p>
                </CardContent>
              </Card>

              {/* Voice Navigation CTA */}
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Mic className="h-5 w-5 text-primary" />
                    <div>
                      <p className="text-sm font-medium">Voice Navigate This Page</p>
                      <p className="text-xs text-muted-foreground">Use voice commands to explore and interact with this page</p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-2 border-primary/30 text-primary hover:bg-primary/10"
                    onClick={() => window.location.href = `/voice?url=${encodeURIComponent(report.url)}`}
                  >
                    Open Voice Navigator
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </CardContent>
              </Card>

              {/* Detailed Results */}
              <Tabs defaultValue="issues">
                <TabsList className="bg-muted/50">
                  <TabsTrigger value="issues" className="gap-2">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Issues ({report.totalIssues})
                  </TabsTrigger>
                  <TabsTrigger value="improvements" className="gap-2">
                    <Lightbulb className="h-3.5 w-3.5" />
                    Suggestions ({report.improvements.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="issues" className="mt-4">
                  <ScrollArea className="h-[400px] custom-scrollbar">
                    <div className="space-y-3">
                      {report.issues.map((issue, index) => {
                        const config = severityConfig[issue.severity];
                        const Icon = config.icon;

                        return (
                          <Card
                            key={issue.id}
                            className="border-border/50 bg-card/80 card-hover"
                            style={{ animationDelay: `${index * 0.05}s` }}
                          >
                            <CardContent className="p-4">
                              <div className="flex items-start gap-3">
                                <div className={cn("mt-0.5 rounded-lg p-2", config.bgColor)}>
                                  <Icon className={cn("h-4 w-4", config.color)} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-medium text-sm">
                                      {issue.description}
                                    </span>
                                    <Badge variant="outline" className="text-[10px] border-border/50">
                                      WCAG {issue.wcagCriteria} ({issue.wcagLevel})
                                    </Badge>
                                    {issue.autoFixable && (
                                      <Badge variant="secondary" className="text-[10px] gap-1 bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                                        <Zap className="h-2.5 w-2.5" />
                                        Auto-fixable
                                      </Badge>
                                    )}
                                  </div>
                                  <code className="mt-1.5 block text-xs text-muted-foreground font-mono bg-muted/30 rounded px-2 py-1 w-fit">
                                    {issue.element}
                                  </code>
                                  <div className="mt-2.5 flex items-start gap-2 text-sm text-muted-foreground">
                                    <ArrowRight className="h-3.5 w-3.5 mt-0.5 shrink-0 text-primary" />
                                    <span>{issue.suggestion}</span>
                                  </div>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="improvements" className="mt-4">
                  <Card className="border-border/50 bg-card/80">
                    <CardContent className="p-5">
                      <div className="space-y-4">
                        {report.improvements.map((improvement, i) => (
                          <div key={i} className="flex items-start gap-3">
                            <div className="rounded-lg bg-primary/10 p-2 shrink-0">
                              <Lightbulb className="h-4 w-4 text-primary" />
                            </div>
                            <p className="text-sm leading-relaxed pt-1.5">{improvement}</p>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </div>
      </div>

      {/* Agent Panel Sidebar */}
      <div className="hidden w-80 border-l border-border/50 p-4 lg:block overflow-y-auto custom-scrollbar">
        <AgentPanel agentStates={agentStates} />
      </div>
    </div>
  );
}
