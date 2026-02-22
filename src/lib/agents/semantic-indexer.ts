/**
 * Semantic Indexer Agent (Nova Multimodal Embeddings)
 *
 * Responsibilities:
 * - Create semantic embeddings of page content
 * - Enable natural language search across page elements
 * - Match user voice queries to relevant page elements
 * - Build a knowledge base of visited pages
 * - Find similar elements across different pages
 */

import { generateEmbeddings, cosineSimilarity } from "@/lib/nova";
import type { PageElement } from "@/types";
import type { OrchestratorContext } from "./orchestrator";

interface IndexedElement {
  text: string;
  embedding: number[];
  metadata: {
    selector?: string;
    tagName?: string;
    role?: string;
    url?: string;
    isInteractive?: boolean;
  };
}

// In-memory index (for hackathon; production would use a vector DB)
const pageIndex: Map<string, IndexedElement[]> = new Map();

/**
 * Index a page's content for semantic search
 */
export async function indexPage(
  url: string,
  elements: Array<{ text: string; selector?: string; tagName?: string; role?: string; isInteractive?: boolean }>
): Promise<void> {
  // Filter out empty elements and limit batch size
  const validElements = elements.filter((el) => el.text && el.text.trim().length > 2);
  const batchSize = 20; // Process in batches to avoid rate limits

  const indexedElements: IndexedElement[] = [];

  for (let i = 0; i < validElements.length; i += batchSize) {
    const batch = validElements.slice(i, i + batchSize);
    const texts = batch.map((el) => el.text.slice(0, 512));

    try {
      const result = await generateEmbeddings({ texts });

      for (let j = 0; j < batch.length; j++) {
        if (result.embeddings[j]) {
          indexedElements.push({
            text: batch[j].text,
            embedding: result.embeddings[j],
            metadata: {
              selector: batch[j].selector,
              tagName: batch[j].tagName,
              role: batch[j].role,
              url,
              isInteractive: batch[j].isInteractive,
            },
          });
        }
      }
    } catch (error) {
      console.error(`Failed to index batch ${i / batchSize}:`, error);
    }
  }

  pageIndex.set(url, indexedElements);
}

/**
 * Search indexed content using natural language
 */
export async function searchContent(
  query: string,
  url?: string,
  topK: number = 5
): Promise<Array<{ text: string; score: number; metadata: IndexedElement["metadata"] }>> {
  // Generate embedding for the query
  const queryResult = await generateEmbeddings({ texts: [query] });
  if (!queryResult.embeddings.length) return [];

  const queryEmbedding = queryResult.embeddings[0];

  // Search across indexed pages
  const results: Array<{ text: string; score: number; metadata: IndexedElement["metadata"] }> = [];

  const pagesToSearch = url ? [url] : Array.from(pageIndex.keys());

  for (const pageUrl of pagesToSearch) {
    const elements = pageIndex.get(pageUrl);
    if (!elements) continue;

    for (const element of elements) {
      const score = cosineSimilarity(queryEmbedding, element.embedding);
      results.push({
        text: element.text,
        score,
        metadata: element.metadata,
      });
    }
  }

  // Sort by similarity and return top results
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, topK);
}

/**
 * Find interactive elements matching a natural language description
 */
export async function findElement(
  description: string,
  url: string
): Promise<{ text: string; selector?: string; score: number } | null> {
  const elements = pageIndex.get(url);
  if (!elements) return null;

  // Filter to interactive elements first
  const interactiveElements = elements.filter((el) => el.metadata.isInteractive);
  const searchPool = interactiveElements.length > 0 ? interactiveElements : elements;

  const queryResult = await generateEmbeddings({ texts: [description] });
  if (!queryResult.embeddings.length) return null;

  const queryEmbedding = queryResult.embeddings[0];

  let bestMatch: { text: string; selector?: string; score: number } | null = null;
  let bestScore = -1;

  for (const element of searchPool) {
    const score = cosineSimilarity(queryEmbedding, element.embedding);
    if (score > bestScore) {
      bestScore = score;
      bestMatch = {
        text: element.text,
        selector: element.metadata.selector,
        score,
      };
    }
  }

  return bestMatch && bestMatch.score > 0.5 ? bestMatch : null;
}

/**
 * Handle a request through the Semantic Indexer agent
 */
export async function handleRequest(
  input: string,
  context: OrchestratorContext
): Promise<string> {
  if (!context.currentUrl) {
    return "No page is currently loaded. Navigate to a page first.";
  }

  // Try to find relevant content on the current page
  const results = await searchContent(input, context.currentUrl, 3);

  if (results.length === 0) {
    return "I couldn't find any matching content on this page.";
  }

  const formatted = results
    .map((r, i) => `${i + 1}. "${r.text.slice(0, 100)}" (relevance: ${(r.score * 100).toFixed(0)}%)`)
    .join("\n");

  return `Found ${results.length} relevant matches:\n${formatted}`;
}

/**
 * Get stats about the current index
 */
export function getIndexStats(): { pagesIndexed: number; totalElements: number } {
  let totalElements = 0;
  for (const elements of pageIndex.values()) {
    totalElements += elements.length;
  }
  return {
    pagesIndexed: pageIndex.size,
    totalElements,
  };
}

/**
 * Clear the index for a specific URL or all URLs
 */
export function clearIndex(url?: string): void {
  if (url) {
    pageIndex.delete(url);
  } else {
    pageIndex.clear();
  }
}
