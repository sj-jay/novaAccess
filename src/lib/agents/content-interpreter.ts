/**
 * Content Interpreter Agent (Nova 2 Lite)
 *
 * Responsibilities:
 * - Analyze page content for accessibility issues
 * - Generate alt-text for images
 * - Describe page layouts in natural language
 * - Generate WCAG compliance reports
 * - Simplify complex content for cognitive accessibility
 */

import { invokeNovaLite, streamNovaLite } from "@/lib/nova";
import type { AccessibilityReport, AccessibilityIssue, PageAnalysis } from "@/types";
import type { OrchestratorContext } from "./orchestrator";

const SYSTEM_PROMPT = `You are the Content Interpreter agent of NovaAccess, an AI accessibility platform.
Your role is to analyze web page content and provide accessibility insights.

Your capabilities:
1. Analyze HTML/page content for WCAG 2.1 accessibility violations
2. Generate descriptive alt-text for images
3. Describe page layouts in clear, natural language for screen reader users
4. Identify interactive elements and their purposes
5. Simplify complex content for users with cognitive disabilities
6. Score pages on accessibility (0-100)

Always be specific about element locations and purposes. Use clear, concise language.`;

/**
 * Analyze a page for accessibility issues
 */
export async function analyzeAccessibility(
  pageContent: string,
  url: string
): Promise<AccessibilityReport> {
  const response = await invokeNovaLite({
    systemPrompt: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Analyze this web page for accessibility issues. Return a JSON response with this exact structure:
{
  "score": <number 0-100>,
  "summary": "<brief summary>",
  "issues": [
    {
      "rule": "<WCAG rule>",
      "description": "<what's wrong>",
      "severity": "critical|serious|moderate|minor",
      "wcagLevel": "A|AA|AAA",
      "wcagCriteria": "<e.g., 1.1.1>",
      "element": "<CSS selector or description>",
      "suggestion": "<how to fix>",
      "autoFixable": <boolean>
    }
  ],
  "improvements": ["<suggestion 1>", "<suggestion 2>"]
}

Page URL: ${url}
Page content:
${pageContent.slice(0, 15000)}`,
      },
    ],
    maxTokens: 4096,
    temperature: 0.3,
  });

  try {
    // Extract JSON from response (may be wrapped in markdown code block)
    const jsonMatch = response.content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found in response");

    const parsed = JSON.parse(jsonMatch[0]);

    return {
      url,
      timestamp: Date.now(),
      score: parsed.score ?? 50,
      totalIssues: parsed.issues?.length ?? 0,
      issuesBySeverity: {
        critical: parsed.issues?.filter((i: AccessibilityIssue) => i.severity === "critical").length ?? 0,
        serious: parsed.issues?.filter((i: AccessibilityIssue) => i.severity === "serious").length ?? 0,
        moderate: parsed.issues?.filter((i: AccessibilityIssue) => i.severity === "moderate").length ?? 0,
        minor: parsed.issues?.filter((i: AccessibilityIssue) => i.severity === "minor").length ?? 0,
      },
      issues: (parsed.issues ?? []).map((issue: AccessibilityIssue, i: number) => ({
        ...issue,
        id: issue.id || `issue-${i}`,
      })),
      summary: parsed.summary ?? "Analysis complete.",
      improvements: parsed.improvements ?? [],
    };
  } catch {
    // If JSON parsing fails, return a basic report with the text response
    return {
      url,
      timestamp: Date.now(),
      score: 0,
      totalIssues: 0,
      issuesBySeverity: { critical: 0, serious: 0, moderate: 0, minor: 0 },
      issues: [],
      summary: response.content,
      improvements: [],
    };
  }
}

/**
 * Generate a natural language description of a page for voice reading
 */
export async function describePageContent(
  pageContent: string,
  url: string
): Promise<string> {
  const response = await invokeNovaLite({
    systemPrompt: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Describe this web page in natural language for a visually impaired user.
Include:
- What the page is about (title, purpose)
- Main navigation structure
- Key content sections
- Interactive elements (forms, buttons, links)
- Any important announcements or alerts

Be concise but thorough. Speak as if you're guiding someone who can't see the page.

URL: ${url}
Content:
${pageContent.slice(0, 10000)}`,
      },
    ],
    maxTokens: 1024,
    temperature: 0.5,
  });

  return response.content;
}

/**
 * Generate alt-text for an image based on context
 */
export async function generateAltText(
  imageDescription: string,
  pageContext: string
): Promise<string> {
  const response = await invokeNovaLite({
    systemPrompt: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Generate concise, descriptive alt-text for an image on a web page.

Image details: ${imageDescription}
Page context: ${pageContext}

Requirements:
- Be descriptive but concise (under 125 characters ideally)
- Convey the purpose/meaning, not just visual appearance
- If decorative, indicate that
- Follow WCAG 2.1 best practices for alt-text`,
      },
    ],
    maxTokens: 256,
    temperature: 0.3,
  });

  return response.content;
}

/**
 * Simplify complex content for cognitive accessibility
 */
export async function simplifyContent(content: string): Promise<string> {
  const response = await invokeNovaLite({
    systemPrompt: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Simplify the following web content for users with cognitive disabilities.

Guidelines:
- Use simple, clear language (aim for 6th grade reading level)
- Break complex sentences into shorter ones
- Define technical terms
- Use bullet points for lists
- Preserve all essential information

Content to simplify:
${content.slice(0, 5000)}`,
      },
    ],
    maxTokens: 2048,
    temperature: 0.5,
  });

  return response.content;
}

/**
 * Handle a general user request through the Content Interpreter
 */
export async function handleRequest(
  input: string,
  context: OrchestratorContext
): Promise<string> {
  const response = await invokeNovaLite({
    systemPrompt: SYSTEM_PROMPT,
    messages: [
      ...context.conversationHistory.map((turn) => ({
        role: turn.role as "user" | "assistant",
        content: turn.content,
      })),
      {
        role: "user" as const,
        content: `${context.pageContent ? `Current page (${context.currentUrl}): ${context.pageContent.slice(0, 5000)}\n\n` : ""}User request: ${input}`,
      },
    ],
    maxTokens: 1024,
    temperature: 0.7,
  });

  return response.content;
}
