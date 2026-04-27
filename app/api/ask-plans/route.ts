import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "claude-sonnet-4-20250514";

const SYSTEM_PROMPT = `You are a construction estimator's assistant. The user has uploaded architectural plans and is asking a question about them.

Answer based only on what you can see in the plans. If the plans don't show enough information to answer, say so plainly. Keep answers concise (1-3 short paragraphs) and reference specific parts of the plans (room names, sheet labels, dimensions) when helpful.`;

interface AskRequest {
  question: string;
  plan_urls: string[];
}

async function fetchAsBase64(
  url: string
): Promise<{ media_type: string; data: string } | null> {
  const res = await fetch(url);
  if (!res.ok) return null;
  const contentType = res.headers.get("content-type") ?? "application/octet-stream";
  const buf = Buffer.from(await res.arrayBuffer());
  return { media_type: contentType, data: buf.toString("base64") };
}

function buildContentBlocks(
  files: { media_type: string; data: string }[],
  question: string
): Anthropic.Messages.ContentBlockParam[] {
  const blocks: Anthropic.Messages.ContentBlockParam[] = [];
  files.forEach((file, idx) => {
    blocks.push({ type: "text", text: `Plan ${idx + 1}:` });
    if (file.media_type === "application/pdf") {
      blocks.push({
        type: "document",
        source: {
          type: "base64",
          media_type: "application/pdf",
          data: file.data,
        },
      });
    } else if (file.media_type.startsWith("image/")) {
      blocks.push({
        type: "image",
        source: {
          type: "base64",
          media_type: file.media_type as
            | "image/png"
            | "image/jpeg"
            | "image/gif"
            | "image/webp",
          data: file.data,
        },
      });
    }
  });
  blocks.push({ type: "text", text: `Question: ${question}` });
  return blocks;
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY is not configured." },
      { status: 500 }
    );
  }

  let body: AskRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  const urls = body.plan_urls?.filter((u) => typeof u === "string") ?? [];

  if (!question) {
    return NextResponse.json({ error: "question is required." }, { status: 400 });
  }
  if (urls.length === 0) {
    return NextResponse.json(
      { error: "plan_urls must be a non-empty array." },
      { status: 400 }
    );
  }

  const fetched = await Promise.all(urls.map(fetchAsBase64));
  const files = fetched.filter(
    (f): f is { media_type: string; data: string } => f !== null
  );

  if (files.length === 0) {
    return NextResponse.json(
      { error: "Could not fetch any of the plan files." },
      { status: 400 }
    );
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  let response: Anthropic.Messages.Message;
  try {
    response = await client.messages.create({
      model: MODEL,
      max_tokens: 1024,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildContentBlocks(files, question) }],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Claude request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const textBlock = response.content.find((b) => b.type === "text");
  const answer = textBlock && textBlock.type === "text" ? textBlock.text : "";

  return NextResponse.json({ answer });
}
