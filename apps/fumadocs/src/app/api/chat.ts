import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  tool,
  toUIMessageStream,
} from "ai";
import { z } from "zod";

import { source } from "@/shared/content";
import {
  ChatUIMessage,
  type ReadTool,
  SearchTool,
} from "@/shared/ui/ai-search";

import { guardChatRequest } from "./chat-guard";
import {
  createSectionIndex,
  type IndexedPage,
  MAX_SEARCH_RESULTS,
  readSection,
  searchSections,
} from "./docs-search";

const INDEXING_CHUNK_SIZE = 50;

const MAX_TOOL_STEPS = 5;

const MAX_OUTPUT_TOKENS = 1024;

const DEFAULT_MODEL = "anthropic/claude-3.5-sonnet";

let searchServer: Promise<ReturnType<typeof createSectionIndex>> | undefined;

const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

const systemPrompt = [
  "You are an AI assistant for a documentation site.",
  "Use the `search` tool to retrieve relevant docs context before answering when needed.",
  "The `search` tool returns matching documentation sections as JSON, each with a short excerpt. Use those results to ground your answer and cite sources as markdown links using the document `url` field when available.",
  "When an excerpt is not enough to answer, call the `read` tool with that result's `url` to get the full section.",
  "If you cannot find the answer in search results, say you do not know and suggest a better search query.",
].join("\n");

const searchTool = tool({
  description:
    "Search the docs and return the matching sections, each with a short excerpt.",
  inputSchema: z.object({
    query: z.string(),
    limit: z
      .number()
      .int()
      .min(1)
      .max(MAX_SEARCH_RESULTS)
      .default(MAX_SEARCH_RESULTS),
  }),
  async execute({ query, limit }) {
    return await searchSections(await getSearchServer(), query, limit);
  },
}) satisfies SearchTool;

const readTool = tool({
  description:
    "Read one docs section in full, by the `url` of a `search` result, including its anchor.",
  inputSchema: z.object({
    url: z.string().max(2048),
  }),
  async execute({ url }) {
    return readSection(await getSearchServer(), url);
  },
}) satisfies ReadTool;

export const chatHandler = async (ctx: { request: Request }) => {
  const chatRequest = await guardChatRequest(ctx.request);

  if (chatRequest instanceof Response) return chatRequest;
  if (!process.env.OPENROUTER_API_KEY) {
    return new Response("OPENROUTER_API_KEY is not configured", {
      status: 503,
    });
  }

  const stream = streamText({
    model: openrouter.chat(process.env.OPENROUTER_MODEL ?? DEFAULT_MODEL),
    abortSignal: ctx.request.signal,
    stopWhen: stepCountIs(MAX_TOOL_STEPS),
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    tools: {
      search: searchTool,
      read: readTool,
    },
    messages: [
      { role: "system", content: systemPrompt },
      ...(await convertToModelMessages<ChatUIMessage>(chatRequest.messages, {
        convertDataPart(part) {
          if (part.type === "data-client")
            return {
              type: "text",
              text: `[Client Context: ${JSON.stringify(part.data)}]`,
            };
        },
      })),
    ],
    toolChoice: "auto",
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: stream.stream }),
  });
};

function getSearchServer() {
  searchServer ??= createSearchServer().catch((error) => {
    searchServer = undefined;

    throw error;
  });

  return searchServer;
}

async function createSearchServer() {
  const pages = await chunkedAll(
    source.getPages().map(async (page): Promise<IndexedPage> => ({
      title: page.data.title,
      description: page.data.description,
      url: page.url,
      structuredData: await page.data.structuredData(),
    }))
  );

  return createSectionIndex(pages);
}

async function chunkedAll<O>(promises: Promise<O>[]): Promise<O[]> {
  const out: O[] = [];

  for (let i = 0; i < promises.length; i += INDEXING_CHUNK_SIZE) {
    out.push(
      ...(await Promise.all(promises.slice(i, i + INDEXING_CHUNK_SIZE)))
    );
  }

  return out;
}
