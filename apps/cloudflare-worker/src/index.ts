interface Env {
  AI: Ai;
  CORS_ORIGIN?: string;
}

type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
};

type ChatCompletionRequest = {
  model?: string;
  messages?: ChatMessage[];
  stream?: boolean;
  max_tokens?: number;
  temperature?: number;
};

const DEFAULT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

function corsHeaders(env: Env): HeadersInit {
  return {
    "Access-Control-Allow-Origin": env.CORS_ORIGIN ?? "*",
    "Access-Control-Allow-Headers": "authorization, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  };
}

function jsonResponse(data: unknown, env: Env, status = 200): Response {
  return Response.json(data, {
    status,
    headers: corsHeaders(env),
  });
}

function normalizeWorkerModel(model: string | undefined): string {
  if (!model) {
    return DEFAULT_MODEL;
  }

  return model.startsWith("workers-ai/") ? model.slice("workers-ai/".length) : model;
}

async function handleChatCompletions(request: Request, env: Env): Promise<Response> {
  const body = (await request.json()) as ChatCompletionRequest;
  const model = normalizeWorkerModel(body.model);

  if (!body.messages || body.messages.length === 0) {
    return jsonResponse({ error: "messages are required" }, env, 400);
  }

  const result = await env.AI.run(model, {
    messages: body.messages,
    stream: body.stream,
    max_tokens: body.max_tokens,
    temperature: body.temperature,
  });

  if (body.stream && result instanceof ReadableStream) {
    return new Response(result, {
      headers: {
        ...corsHeaders(env),
        "Content-Type": "text/event-stream",
      },
    });
  }

  const response = result as { response?: string; text?: string };
  const content = response.response ?? response.text ?? "";

  return jsonResponse(
    {
      id: crypto.randomUUID(),
      object: "chat.completion",
      created: Math.floor(Date.now() / 1000),
      model,
      choices: [
        {
          index: 0,
          message: { role: "assistant", content },
          finish_reason: "stop",
        },
      ],
    },
    env,
  );
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders(env) });
    }

    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/v1/models") {
      return jsonResponse(
        {
          object: "list",
          data: [
            {
              id: `workers-ai/${DEFAULT_MODEL}`,
              object: "model",
              owned_by: "cloudflare-workers-ai",
            },
          ],
        },
        env,
      );
    }

    if (request.method === "POST" && url.pathname === "/v1/chat/completions") {
      return handleChatCompletions(request, env);
    }

    return jsonResponse({ error: "Not found" }, env, 404);
  },
} satisfies ExportedHandler<Env>;
