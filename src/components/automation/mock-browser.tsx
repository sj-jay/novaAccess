"use client";

import { useState, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// --- Animation Types ---

type AnimationAction =
  | { type: "navigate"; url: string; duration: number; stepIndex: number }
  | { type: "moveCursor"; position: { x: number; y: number }; duration: number; stepIndex: number }
  | { type: "click"; position: { x: number; y: number }; duration: number; stepIndex: number }
  | { type: "type"; fieldId: string; value: string; duration: number; stepIndex: number }
  | { type: "wait"; duration: number; stepIndex: number }
  | { type: "pageTransition"; page: MockPage; duration: number; stepIndex: number };

type MockPage = "homepage" | "login" | "contact" | "success-login" | "success-contact";

export interface MockBrowserStep {
  label: string;
  status: "pending" | "running" | "completed";
}

interface MockBrowserProps {
  /** Called with (stepIndex, newStatus) whenever a step changes */
  onStepUpdate: (index: number, status: "pending" | "running" | "completed") => void;
  onComplete: () => void;
  scenario: "login" | "contact";
  isPlaying: boolean;
}

// --- Step definitions (exported so parent can initialize its own state) ---

export const LOGIN_STEPS: MockBrowserStep[] = [
  { label: "Navigate to example.com", status: "pending" },
  { label: "Find and click Login link", status: "pending" },
  { label: "Locate email input field", status: "pending" },
  { label: 'Type "test@demo.com"', status: "pending" },
  { label: "Click Sign In button", status: "pending" },
  { label: "Verify login success", status: "pending" },
];

export const CONTACT_STEPS: MockBrowserStep[] = [
  { label: "Navigate to example.com/contact", status: "pending" },
  { label: "Locate Name input field", status: "pending" },
  { label: 'Type "John Doe"', status: "pending" },
  { label: "Locate Email input field", status: "pending" },
  { label: 'Type "john@example.com"', status: "pending" },
  { label: "Click Submit button", status: "pending" },
  { label: "Verify submission success", status: "pending" },
];

// --- Scenario Sequences ---

const loginSequence: AnimationAction[] = [
  { type: "navigate", url: "https://example.com", duration: 800, stepIndex: 0 },
  { type: "wait", duration: 400, stepIndex: 0 },
  { type: "moveCursor", position: { x: 78, y: 8 }, duration: 600, stepIndex: 1 },
  { type: "click", position: { x: 78, y: 8 }, duration: 400, stepIndex: 1 },
  { type: "pageTransition", page: "login", duration: 600, stepIndex: 1 },
  { type: "moveCursor", position: { x: 50, y: 42 }, duration: 500, stepIndex: 2 },
  { type: "click", position: { x: 50, y: 42 }, duration: 300, stepIndex: 2 },
  { type: "type", fieldId: "email", value: "test@demo.com", duration: 1200, stepIndex: 3 },
  { type: "moveCursor", position: { x: 50, y: 72 }, duration: 500, stepIndex: 4 },
  { type: "click", position: { x: 50, y: 72 }, duration: 400, stepIndex: 4 },
  { type: "pageTransition", page: "success-login", duration: 600, stepIndex: 5 },
  { type: "wait", duration: 600, stepIndex: 5 },
];

const contactSequence: AnimationAction[] = [
  { type: "navigate", url: "https://example.com/contact", duration: 800, stepIndex: 0 },
  { type: "wait", duration: 400, stepIndex: 0 },
  { type: "moveCursor", position: { x: 50, y: 32 }, duration: 500, stepIndex: 1 },
  { type: "click", position: { x: 50, y: 32 }, duration: 300, stepIndex: 1 },
  { type: "type", fieldId: "name", value: "John Doe", duration: 900, stepIndex: 2 },
  { type: "moveCursor", position: { x: 50, y: 47 }, duration: 500, stepIndex: 3 },
  { type: "click", position: { x: 50, y: 47 }, duration: 300, stepIndex: 3 },
  { type: "type", fieldId: "email", value: "john@example.com", duration: 1200, stepIndex: 4 },
  { type: "moveCursor", position: { x: 50, y: 75 }, duration: 500, stepIndex: 5 },
  { type: "click", position: { x: 50, y: 75 }, duration: 400, stepIndex: 5 },
  { type: "pageTransition", page: "success-contact", duration: 600, stepIndex: 6 },
  { type: "wait", duration: 600, stepIndex: 6 },
];

// --- Mock Page Components ---

function HomePage() {
  return (
    <div className="h-full bg-white text-gray-900 flex flex-col">
      <nav className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-gray-50">
        <span className="font-bold text-base text-blue-600">ExampleCo</span>
        <div className="flex gap-4 text-sm">
          <span className="text-gray-600 cursor-default">Home</span>
          <span className="text-gray-600 cursor-default">About</span>
          <span className="text-gray-600 cursor-default">Contact</span>
          <span className="text-blue-600 font-medium cursor-default">Login</span>
        </div>
      </nav>
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <h1 className="text-2xl font-bold mb-2 text-gray-900">Welcome to ExampleCo</h1>
        <p className="text-gray-500 text-sm max-w-xs">
          The best platform for managing your projects and teams efficiently.
        </p>
        <button className="mt-4 px-5 py-2 bg-blue-600 text-white text-sm rounded-md font-medium">
          Get Started
        </button>
      </div>
    </div>
  );
}

function LoginPage({ fieldValues }: { fieldValues: Record<string, string> }) {
  return (
    <div className="h-full bg-white text-gray-900 flex flex-col">
      <nav className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-gray-50">
        <span className="font-bold text-base text-blue-600">ExampleCo</span>
        <div className="flex gap-4 text-sm">
          <span className="text-gray-600">Home</span>
          <span className="text-blue-600 font-medium">Login</span>
        </div>
      </nav>
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-[260px]">
          <h2 className="text-xl font-bold text-center mb-4 text-gray-900">Sign In</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
              <div className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white min-h-[36px] flex items-center">
                <span>{fieldValues.email || ""}</span>
                {!fieldValues.email && <span className="text-gray-400 text-xs">you@example.com</span>}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Password</label>
              <div className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white min-h-[36px] flex items-center">
                <span className="text-gray-400 text-xs">••••••••</span>
              </div>
            </div>
            <button className="w-full py-2 bg-blue-600 text-white text-sm rounded-md font-medium mt-1">
              Sign In
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ContactPage({ fieldValues }: { fieldValues: Record<string, string> }) {
  return (
    <div className="h-full bg-white text-gray-900 flex flex-col">
      <nav className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-gray-50">
        <span className="font-bold text-base text-blue-600">ExampleCo</span>
        <div className="flex gap-4 text-sm">
          <span className="text-gray-600">Home</span>
          <span className="text-blue-600 font-medium">Contact</span>
        </div>
      </nav>
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="w-full max-w-[260px]">
          <h2 className="text-xl font-bold text-center mb-4 text-gray-900">Contact Us</h2>
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Name</label>
              <div className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white min-h-[36px] flex items-center">
                <span>{fieldValues.name || ""}</span>
                {!fieldValues.name && <span className="text-gray-400 text-xs">Your name</span>}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
              <div className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white min-h-[36px] flex items-center">
                <span>{fieldValues.email || ""}</span>
                {!fieldValues.email && <span className="text-gray-400 text-xs">you@example.com</span>}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Message</label>
              <div className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white min-h-[36px] text-gray-400 text-xs">
                Your message...
              </div>
            </div>
            <button className="w-full py-2 bg-blue-600 text-white text-sm rounded-md font-medium mt-1">
              Submit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SuccessPage({ message }: { message: string }) {
  return (
    <div className="h-full bg-white text-gray-900 flex flex-col">
      <nav className="flex items-center justify-between px-5 py-3 border-b border-gray-200 bg-gray-50">
        <span className="font-bold text-base text-blue-600">ExampleCo</span>
      </nav>
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mb-3">
          <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-1">Success!</h2>
        <p className="text-gray-500 text-sm">{message}</p>
      </div>
    </div>
  );
}

// --- Cursor Component ---

function AnimatedCursor({ x, y, clicking }: { x: number; y: number; clicking: boolean }) {
  return (
    <div
      className="absolute pointer-events-none z-30 transition-all duration-500 ease-in-out"
      style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-2px, -2px)" }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="drop-shadow-md">
        <path
          d="M5 3l14 8-6 2-4 6-4-16z"
          fill="#111"
          stroke="white"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      {clicking && (
        <div className="absolute top-1 left-1">
          <div className="w-6 h-6 rounded-full bg-blue-400/40 animate-ping" />
          <div className="absolute inset-0 w-6 h-6 rounded-full bg-blue-400/20" />
        </div>
      )}
    </div>
  );
}

// --- Main MockBrowser Component ---
// Steps state lives in the PARENT. This component only manages visual browser state
// and fires onStepUpdate(index, status) synchronously during animation.

export function MockBrowser({ onStepUpdate, onComplete, scenario, isPlaying }: MockBrowserProps) {
  const [currentPage, setCurrentPage] = useState<MockPage>("homepage");
  const [currentUrl, setCurrentUrl] = useState("https://example.com");
  const [cursorPos, setCursorPos] = useState({ x: 50, y: 50 });
  const [isCursorVisible, setIsCursorVisible] = useState(false);
  const [isClicking, setIsClicking] = useState(false);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const cancelRef = useRef(false);
  const isRunningRef = useRef(false);

  // Stable refs for parent callbacks — avoids re-triggering the effect
  const onStepUpdateRef = useRef(onStepUpdate);
  onStepUpdateRef.current = onStepUpdate;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!isPlaying || isRunningRef.current) return;

    const sequence = scenario === "login" ? loginSequence : contactSequence;

    isRunningRef.current = true;
    cancelRef.current = false;

    // Reset visual state
    setCurrentPage(scenario === "contact" ? "contact" : "homepage");
    setCurrentUrl(scenario === "contact" ? "https://example.com/contact" : "https://example.com");
    setFieldValues({});
    setCursorPos({ x: 50, y: 50 });
    setIsCursorVisible(false);
    setIsClicking(false);

    const sleep = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        setTimeout(() => {
          if (cancelRef.current) reject(new Error("cancelled"));
          else resolve();
        }, ms);
      });

    const typeTextInField = (fieldId: string, text: string, durationMs: number) =>
      new Promise<void>((resolve) => {
        const charDelay = durationMs / text.length;
        let index = 0;
        const interval = setInterval(() => {
          if (cancelRef.current) {
            clearInterval(interval);
            resolve();
            return;
          }
          index++;
          setFieldValues((prev) => ({ ...prev, [fieldId]: text.slice(0, index) }));
          if (index >= text.length) {
            clearInterval(interval);
            resolve();
          }
        }, charDelay);
      });

    const run = async () => {
      await sleep(300);
      if (cancelRef.current) return;
      setIsCursorVisible(true);

      let lastStepIndex = -1;

      for (const action of sequence) {
        if (cancelRef.current) return;

        // Notify parent of step transitions
        if (action.stepIndex !== lastStepIndex) {
          if (lastStepIndex >= 0) {
            onStepUpdateRef.current(lastStepIndex, "completed");
          }
          onStepUpdateRef.current(action.stepIndex, "running");
          lastStepIndex = action.stepIndex;
        }

        switch (action.type) {
          case "navigate":
            setCurrentUrl(action.url);
            await sleep(action.duration);
            break;
          case "moveCursor":
            setCursorPos(action.position);
            await sleep(action.duration);
            break;
          case "click":
            setCursorPos(action.position);
            setIsClicking(true);
            await sleep(200);
            setIsClicking(false);
            await sleep(action.duration - 200);
            break;
          case "type":
            await typeTextInField(action.fieldId, action.value, action.duration);
            break;
          case "wait":
            await sleep(action.duration);
            break;
          case "pageTransition":
            setCurrentPage(action.page);
            await sleep(action.duration);
            break;
        }
      }

      // Mark final step completed
      if (lastStepIndex >= 0) {
        onStepUpdateRef.current(lastStepIndex, "completed");
      }
      setIsCursorVisible(false);

      await sleep(400);
      isRunningRef.current = false;
      onCompleteRef.current();
    };

    run().catch(() => {
      isRunningRef.current = false;
    });

    return () => {
      cancelRef.current = true;
      isRunningRef.current = false;
    };
  }, [isPlaying, scenario]);

  const renderPage = () => {
    switch (currentPage) {
      case "homepage":
        return <HomePage />;
      case "login":
        return <LoginPage fieldValues={fieldValues} />;
      case "contact":
        return <ContactPage fieldValues={fieldValues} />;
      case "success-login":
        return <SuccessPage message="You have been signed in successfully." />;
      case "success-contact":
        return <SuccessPage message="Your message has been sent successfully." />;
    }
  };

  return (
    <div className="rounded-xl border border-border/60 bg-zinc-900 shadow-2xl overflow-hidden">
      {/* Title bar */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-zinc-800 border-b border-zinc-700/60">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500/80" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
          <div className="w-3 h-3 rounded-full bg-green-500/80" />
        </div>
        <div className="flex-1 ml-3">
          <div className="bg-zinc-700/50 rounded-md px-3 py-1 text-xs text-zinc-300 font-mono truncate">
            {currentUrl}
          </div>
        </div>
      </div>
      {/* Browser viewport */}
      <div className="relative w-full" style={{ height: 320 }}>
        <div className="absolute inset-0">{renderPage()}</div>
        {isCursorVisible && (
          <AnimatedCursor x={cursorPos.x} y={cursorPos.y} clicking={isClicking} />
        )}
      </div>
    </div>
  );
}
