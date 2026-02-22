"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Accessibility,
  Mic,
  MousePointerClick,
  BarChart3,
  History,
  Globe,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  {
    label: "Analyze",
    href: "/analyze",
    icon: Accessibility,
    description: "Accessibility audit",
    color: "text-purple-400",
    activeColor: "bg-purple-500/10 text-purple-400 border-purple-500/20",
  },
  {
    label: "Voice",
    href: "/voice",
    icon: Mic,
    description: "Voice navigation",
    color: "text-blue-400",
    activeColor: "bg-blue-500/10 text-blue-400 border-blue-500/20",
  },
  {
    label: "Automate",
    href: "/automate",
    icon: MousePointerClick,
    description: "UI automation",
    color: "text-emerald-400",
    activeColor: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  },
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: BarChart3,
    description: "Agent activity",
    color: "text-primary",
    activeColor: "bg-primary/10 text-primary border-primary/20",
  },
  {
    label: "History",
    href: "/history",
    icon: History,
    description: "Session history",
    color: "text-muted-foreground",
    activeColor: "bg-muted text-foreground border-border/50",
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-full w-64 flex-col border-r border-border/50 bg-sidebar/80 backdrop-blur-xl">
      {/* Logo */}
      <div className="flex items-center gap-3 border-b border-border/50 px-6 py-5">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
          <Globe className="h-4 w-4" />
        </div>
        <div>
          <h1 className="text-base font-bold tracking-tight">NovaAccess</h1>
          <p className="text-[11px] text-muted-foreground">AI Accessibility Layer</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
                isActive
                  ? `${item.activeColor} border`
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground border border-transparent"
              )}
            >
              <item.icon className={cn("h-4 w-4 transition-colors", isActive ? item.color : "group-hover:text-foreground")} />
              <div className="flex-1">
                <div className="text-[13px]">{item.label}</div>
                <div className={cn(
                  "text-[11px] font-normal transition-colors",
                  isActive ? "opacity-70" : "text-muted-foreground/70"
                )}>
                  {item.description}
                </div>
              </div>
              {isActive && (
                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full bg-current opacity-70" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-border/50 px-4 py-4">
        <div className="flex items-center gap-2 rounded-lg bg-primary/5 border border-primary/10 px-3 py-2.5">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          <div>
            <div className="text-[11px] font-medium text-primary">Powered by Amazon Nova</div>
            <div className="text-[10px] text-muted-foreground">4 AI agents active</div>
          </div>
        </div>
      </div>
    </aside>
  );
}
