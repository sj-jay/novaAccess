"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Accessibility,
  Mic,
  MousePointerClick,
  Search,
  ArrowRight,
  Globe,
  Brain,
  Zap,
  Shield,
  Sparkles,
  ChevronRight,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const agents = [
  {
    icon: Mic,
    title: "Voice Navigator",
    service: "Nova 2 Sonic",
    description: "Real-time speech-to-speech web browsing with natural voice commands",
    color: "from-blue-500/20 to-blue-600/5",
    iconColor: "text-blue-400",
    borderColor: "hover:border-blue-500/30",
    glowClass: "group-hover:shadow-[0_0_30px_oklch(0.6_0.2_250/15%)]",
    href: "/voice",
  },
  {
    icon: MousePointerClick,
    title: "Page Explorer",
    service: "Nova Act",
    description: "AI fills forms, clicks buttons, and navigates pages on your behalf",
    color: "from-emerald-500/20 to-emerald-600/5",
    iconColor: "text-emerald-400",
    borderColor: "hover:border-emerald-500/30",
    glowClass: "group-hover:shadow-[0_0_30px_oklch(0.6_0.2_160/15%)]",
    href: "/automate",
  },
  {
    icon: Brain,
    title: "Content Interpreter",
    service: "Nova 2 Lite",
    description: "WCAG audits, alt-text generation, page descriptions, and content simplification",
    color: "from-purple-500/20 to-purple-600/5",
    iconColor: "text-purple-400",
    borderColor: "hover:border-purple-500/30",
    glowClass: "group-hover:shadow-[0_0_30px_oklch(0.6_0.2_290/15%)]",
    href: "/analyze",
  },
  {
    icon: Search,
    title: "Semantic Indexer",
    service: "Nova Embeddings",
    description: "Find any element using natural language — \"Where is the login button?\"",
    color: "from-orange-500/20 to-orange-600/5",
    iconColor: "text-orange-400",
    borderColor: "hover:border-orange-500/30",
    glowClass: "group-hover:shadow-[0_0_30px_oklch(0.6_0.2_50/15%)]",
    href: "/analyze",
  },
];

const stats = [
  { value: 1.3, suffix: "B+", label: "People with disabilities", decimals: 1 },
  { value: 97, suffix: "%", label: "Websites fail WCAG", decimals: 0 },
  { value: 4, suffix: "", label: "Nova AI agents", decimals: 0 },
  { value: 2, suffix: "s", label: "Avg analysis time", prefix: "< ", decimals: 0 },
];

function AnimatedCounter({ value, suffix, prefix, decimals }: { value: number; suffix: string; prefix?: string; decimals: number }) {
  const [count, setCount] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setStarted(true), 400);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!started) return;
    const duration = 1500;
    const steps = 60;
    const increment = value / steps;
    let current = 0;
    const interval = setInterval(() => {
      current += increment;
      if (current >= value) {
        setCount(value);
        clearInterval(interval);
      } else {
        setCount(current);
      }
    }, duration / steps);
    return () => clearInterval(interval);
  }, [started, value]);

  return (
    <span>
      {prefix}{decimals > 0 ? count.toFixed(decimals) : Math.round(count)}{suffix}
    </span>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background effects */}
      <div className="fixed inset-0 bg-gradient-mesh pointer-events-none" />
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-gradient-radial pointer-events-none" />

      {/* Floating orbs */}
      <div className="fixed top-20 left-[10%] w-72 h-72 rounded-full bg-blue-500/5 blur-3xl animate-float pointer-events-none" />
      <div className="fixed top-40 right-[10%] w-96 h-96 rounded-full bg-purple-500/5 blur-3xl animate-float-delayed pointer-events-none" />
      <div className="fixed bottom-20 left-[30%] w-64 h-64 rounded-full bg-emerald-500/4 blur-3xl animate-float-slow pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 border-b border-border/50 glass">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Globe className="h-4 w-4" />
              <div className="absolute inset-0 rounded-xl bg-primary/50 animate-glow-pulse" />
            </div>
            <span className="text-lg font-bold tracking-tight">NovaAccess</span>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="gap-1.5 border-primary/20 bg-primary/5 text-primary">
              <Zap className="h-3 w-3" />
              Powered by Amazon Nova
            </Badge>
            <Link href="/analyze">
              <Button className="gap-2 shadow-lg shadow-primary/20">
                Get Started
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-6 pt-24 pb-16 text-center">
          <div className="fade-up">
            <Badge variant="secondary" className="mb-6 gap-1.5 px-4 py-1.5 text-sm border border-primary/10">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Amazon Nova AI Hackathon 2026
            </Badge>
          </div>

          <h1 className="fade-up stagger-1 mx-auto max-w-4xl text-5xl font-bold tracking-tight sm:text-7xl leading-[1.1]">
            The AI Accessibility Layer{" "}
            <span className="text-gradient">for the Entire Web</span>
          </h1>

          <p className="fade-up stagger-2 mx-auto mt-6 max-w-2xl text-lg text-muted-foreground leading-relaxed">
            4 Amazon Nova AI agents working together to make any website accessible
            in real-time — voice navigation, smart automation, content understanding,
            and semantic search.
          </p>

          <div className="fade-up stagger-3 mt-10 flex items-center justify-center gap-4">
            <Link href="/analyze">
              <Button size="lg" className="gap-2 px-8 h-12 text-base shadow-lg shadow-primary/25 transition-all hover:shadow-xl hover:shadow-primary/30">
                <Accessibility className="h-5 w-5" />
                Analyze a Website
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/voice">
              <Button size="lg" variant="outline" className="gap-2 px-8 h-12 text-base border-primary/20 hover:border-primary/40 transition-all">
                <Mic className="h-5 w-5" />
                Try Voice Navigation
              </Button>
            </Link>
          </div>

          {/* Agent pills */}
          <div className="fade-up stagger-4 mt-12 flex flex-wrap items-center justify-center gap-3">
            {[
              { label: "Nova 2 Sonic", icon: Radio, color: "text-blue-400 border-blue-500/20 bg-blue-500/5" },
              { label: "Nova Act", icon: MousePointerClick, color: "text-emerald-400 border-emerald-500/20 bg-emerald-500/5" },
              { label: "Nova 2 Lite", icon: Brain, color: "text-purple-400 border-purple-500/20 bg-purple-500/5" },
              { label: "Nova Embeddings", icon: Search, color: "text-orange-400 border-orange-500/20 bg-orange-500/5" },
            ].map((tech) => (
              <div key={tech.label} className={`flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm ${tech.color}`}>
                <tech.icon className="h-3.5 w-3.5" />
                {tech.label}
              </div>
            ))}
          </div>
        </section>

        {/* Stats */}
        <section className="relative border-y border-border/50">
          <div className="absolute inset-0 bg-muted/20" />
          <div className="relative mx-auto grid max-w-7xl grid-cols-2 gap-8 px-6 py-16 md:grid-cols-4">
            {stats.map((stat, i) => (
              <div key={stat.label} className={`text-center fade-up stagger-${i + 1}`}>
                <div className="text-4xl font-bold tracking-tight">
                  <AnimatedCounter
                    value={stat.value}
                    suffix={stat.suffix}
                    prefix={stat.prefix}
                    decimals={stat.decimals}
                  />
                </div>
                <div className="mt-2 text-sm text-muted-foreground">{stat.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 4 Nova Agents */}
        <section className="mx-auto max-w-7xl px-6 py-24">
          <div className="mb-16 text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">
              4 AI Agents. <span className="text-gradient">1 Accessible Web.</span>
            </h2>
            <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
              Each agent is powered by a different Amazon Nova service,
              orchestrated together as a multi-agent system.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {agents.map((agent, i) => (
              <Link key={agent.title} href={agent.href}>
                <Card className={`group relative h-full overflow-hidden border-border/50 transition-all duration-300 card-hover ${agent.borderColor} ${agent.glowClass}`}>
                  {/* Gradient background */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${agent.color} opacity-0 transition-opacity duration-300 group-hover:opacity-100`} />

                  <CardContent className="relative p-6">
                    <div className="flex items-start gap-4">
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-background/50 border border-border/50 ${agent.iconColor}`}>
                        <agent.icon className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-lg">{agent.title}</h3>
                          <Badge variant="outline" className="text-[11px] border-border/50">
                            {agent.service}
                          </Badge>
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                          {agent.description}
                        </p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground/50 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-foreground/70" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section className="relative border-t border-border/50">
          <div className="absolute inset-0 bg-muted/20" />
          <div className="relative mx-auto max-w-7xl px-6 py-24">
            <h2 className="mb-16 text-center text-3xl font-bold sm:text-4xl">How It Works</h2>
            <div className="grid gap-12 md:grid-cols-3">
              {[
                {
                  step: "1",
                  title: "Enter a URL",
                  description: "Paste any website URL or speak it using voice commands. NovaAccess works with any website.",
                },
                {
                  step: "2",
                  title: "AI Agents Analyze",
                  description: "The Orchestrator routes your request to the right agents — Nova 2 Lite for reasoning, Embeddings for search, Sonic for voice, and Act for automation.",
                },
                {
                  step: "3",
                  title: "Access Anything",
                  description: "Navigate by voice, get AI descriptions, automate form filling, search by meaning, and receive a full WCAG report.",
                },
              ].map((item, i) => (
                <div key={item.step} className={`text-center fade-up stagger-${i + 1}`}>
                  <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground text-xl font-bold shadow-lg shadow-primary/25">
                    {item.step}
                  </div>
                  <h3 className="text-xl font-semibold">{item.title}</h3>
                  <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Architecture Preview */}
        <section className="mx-auto max-w-7xl px-6 py-24">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold sm:text-4xl">Multi-Agent Architecture</h2>
            <p className="mt-4 text-muted-foreground">Real-time orchestration of 4 Amazon Nova services</p>
          </div>

          <div className="mx-auto max-w-3xl">
            <Card className="overflow-hidden border-border/50 bg-card/50">
              <CardContent className="p-8">
                {/* User Input */}
                <div className="text-center mb-6">
                  <div className="inline-flex items-center gap-2 rounded-full border border-border/50 bg-background/50 px-6 py-2.5 text-sm font-medium">
                    <Mic className="h-4 w-4 text-muted-foreground" />
                    User Input (Voice / Text)
                  </div>
                </div>

                {/* Arrow */}
                <div className="flex justify-center mb-6">
                  <div className="h-8 w-px bg-gradient-to-b from-border to-primary/50" />
                </div>

                {/* Orchestrator */}
                <div className="text-center mb-6">
                  <div className="inline-flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-8 py-3 text-sm font-semibold text-primary shadow-lg shadow-primary/10">
                    <Sparkles className="h-4 w-4" />
                    Orchestrator
                  </div>
                </div>

                {/* Arrows */}
                <div className="flex justify-center mb-6">
                  <div className="flex gap-16">
                    {[0, 1, 2, 3].map((i) => (
                      <div key={i} className="h-8 w-px bg-gradient-to-b from-primary/50 to-border animate-data-flow" style={{ animationDelay: `${i * 0.3}s` }} />
                    ))}
                  </div>
                </div>

                {/* 4 Agents */}
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { name: "Voice Navigator", service: "Nova 2 Sonic", color: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
                    { name: "Page Explorer", service: "Nova Act", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
                    { name: "Content Interpreter", service: "Nova 2 Lite", color: "text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/20" },
                    { name: "Semantic Indexer", service: "Nova Embeddings", color: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/20" },
                  ].map((agent) => (
                    <div key={agent.name} className={`rounded-xl border ${agent.border} ${agent.bg} p-4 text-center transition-all hover:scale-105`}>
                      <div className={`font-medium text-sm ${agent.color}`}>{agent.name}</div>
                      <div className="mt-1.5 text-[11px] text-muted-foreground">{agent.service}</div>
                    </div>
                  ))}
                </div>

                {/* Arrow */}
                <div className="flex justify-center mt-6 mb-6">
                  <div className="h-8 w-px bg-gradient-to-b from-border to-emerald-500/50" />
                </div>

                {/* Output */}
                <div className="text-center">
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-6 py-2.5 text-sm font-medium text-emerald-400">
                    <Shield className="h-4 w-4" />
                    Accessible Web Experience
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* CTA */}
        <section className="relative border-t border-border/50">
          <div className="absolute inset-0 bg-gradient-radial" />
          <div className="relative mx-auto max-w-7xl px-6 py-24 text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">
              Ready to make the web accessible?
            </h2>
            <p className="mt-4 text-muted-foreground max-w-lg mx-auto">
              Start analyzing any website for accessibility issues, or jump straight
              into voice-powered navigation.
            </p>
            <div className="mt-8 flex items-center justify-center gap-4">
              <Link href="/analyze">
                <Button size="lg" className="gap-2 px-8 h-12 shadow-lg shadow-primary/25">
                  <Accessibility className="h-5 w-5" />
                  Start Analyzing
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button size="lg" variant="outline" className="gap-2 px-8 h-12 border-primary/20">
                  View Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/50">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              NovaAccess — Amazon Nova AI Hackathon 2026
            </span>
          </div>
          <div className="text-sm text-muted-foreground">
            Making the web accessible for 1.3 billion people
          </div>
        </div>
      </footer>
    </div>
  );
}
