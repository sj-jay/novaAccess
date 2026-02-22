import { NextRequest, NextResponse } from "next/server";
import { analyzeAccessibility, describePageContent } from "@/lib/agents/content-interpreter";
import { indexPage } from "@/lib/agents/semantic-indexer";

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    // Fetch the page content
    let pageContent: string;
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "NovaAccess/1.0 (Accessibility Analyzer)",
        },
      });
      pageContent = await response.text();
    } catch {
      return NextResponse.json(
        { error: `Could not fetch URL: ${url}` },
        { status: 400 }
      );
    }

    // Run accessibility analysis using Content Interpreter (Nova 2 Lite)
    const report = await analyzeAccessibility(pageContent, url);

    // Index the page content using Semantic Indexer (Nova Embeddings)
    // Extract text elements from HTML for indexing
    const textElements = extractTextElements(pageContent);
    await indexPage(url, textElements).catch((err) =>
      console.warn("Indexing failed (non-critical):", err)
    );

    // Generate page description
    const description = await describePageContent(pageContent, url).catch(
      () => "Page description unavailable."
    );

    return NextResponse.json({
      report,
      description,
      url,
    });
  } catch (error) {
    console.error("Analysis error:", error);
    return NextResponse.json(
      { error: "Analysis failed. Please check your AWS credentials and try again." },
      { status: 500 }
    );
  }
}

/**
 * Simple HTML text extraction for indexing
 */
function extractTextElements(
  html: string
): Array<{ text: string; selector?: string; tagName?: string; isInteractive?: boolean }> {
  const elements: Array<{ text: string; selector?: string; tagName?: string; isInteractive?: boolean }> = [];

  // Extract headings
  const headingRegex = /<(h[1-6])[^>]*>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = headingRegex.exec(html)) !== null) {
    const text = match[2].replace(/<[^>]*>/g, "").trim();
    if (text) {
      elements.push({ text, tagName: match[1], isInteractive: false });
    }
  }

  // Extract paragraphs
  const pRegex = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  while ((match = pRegex.exec(html)) !== null) {
    const text = match[1].replace(/<[^>]*>/g, "").trim();
    if (text && text.length > 10) {
      elements.push({ text: text.slice(0, 500), tagName: "p", isInteractive: false });
    }
  }

  // Extract links
  const linkRegex = /<a[^>]*>([\s\S]*?)<\/a>/gi;
  while ((match = linkRegex.exec(html)) !== null) {
    const text = match[1].replace(/<[^>]*>/g, "").trim();
    if (text) {
      elements.push({ text, tagName: "a", isInteractive: true });
    }
  }

  // Extract buttons
  const buttonRegex = /<button[^>]*>([\s\S]*?)<\/button>/gi;
  while ((match = buttonRegex.exec(html)) !== null) {
    const text = match[1].replace(/<[^>]*>/g, "").trim();
    if (text) {
      elements.push({ text, tagName: "button", isInteractive: true });
    }
  }

  // Extract inputs with labels
  const labelRegex = /<label[^>]*>([\s\S]*?)<\/label>/gi;
  while ((match = labelRegex.exec(html)) !== null) {
    const text = match[1].replace(/<[^>]*>/g, "").trim();
    if (text) {
      elements.push({ text, tagName: "label", isInteractive: true });
    }
  }

  return elements;
}
