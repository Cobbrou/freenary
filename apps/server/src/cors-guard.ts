import { cors } from "@elysiajs/cors";
import { Elysia } from "elysia";

export const CORS_ALLOWED_HEADERS = [
  "Content-Type",
  "Authorization",
  "X-CSRF-Token",
  "X-API-Key",
];

export const SURFACES_THAT_ANSWER_AN_API_KEY = [
  "/rpc",
  "/api-reference",
  "/ai/chat",
];

export const answersAnApiKey = (pathname: string): boolean =>
  SURFACES_THAT_ANSWER_AN_API_KEY.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

export const copyResponseStatusOntoWideEvent = (
  set: { status?: number | string },
  response: Response
): Response => {
  set.status = response.status;

  return response;
};

export const createCorsAndApiKeyPlugin = ({
  checkApiKeyRefusal,
  origin,
}: {
  checkApiKeyRefusal: (request: Request) => Promise<Response | null>;
  origin: string;
}) =>
  new Elysia({ name: "cors-and-api-key" })
    .use(
      cors({
        allowedHeaders: CORS_ALLOWED_HEADERS,
        credentials: true,
        methods: ["GET", "POST", "OPTIONS"],
        origin,
      })
    )
    .onBeforeHandle({ as: "global" }, async ({ request, set }) => {
      if (!answersAnApiKey(new URL(request.url).pathname)) {
        return;
      }

      const refusal = await checkApiKeyRefusal(request);

      if (refusal) {
        return copyResponseStatusOntoWideEvent(set, refusal);
      }
    });
