import { createFileRoute } from "@tanstack/react-router";
import { parseQuestionOnServer } from "@/server/parse-question";

// POST { text, uiLang } -> { fields, model } (fields null when the model failed). Nothing is logged.
export const Route = createFileRoute("/api/parse")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ error: "invalid JSON" }, { status: 400 });
        }
        try {
          return Response.json(await parseQuestionOnServer(body as never));
        } catch {
          return Response.json({ error: "expected { text, uiLang }" }, { status: 400 });
        }
      },
    },
  },
});
