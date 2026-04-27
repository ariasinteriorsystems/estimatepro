import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { DEFAULT_RATES, applyRates, type SuggestedLineItem } from "@/lib/rates";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = "claude-sonnet-4-20250514";

const SYSTEM_PROMPT = `You are an expert construction estimator analyzing architectural plans for a Los Angeles County contractor.

Analyze the provided plan images/PDFs and extract:
- The project type (residential remodel, new construction, addition, commercial, etc.)
- Rooms or areas shown
- Trades that will be needed
- Quantities you can read or reasonably infer (square footage, linear feet, fixture/outlet/point counts)
- Any key specs or notes called out on the plans

Return ONLY a JSON object — no prose, no markdown fences. Schema:

{
  "project_type": string,
  "rooms": string[],
  "trades": string[],
  "key_specs": string[],
  "quantities": [
    { "rate_key": "demolition" | "framing" | "electrical" | "plumbing" | "drywall" | "painting" | "flooring" | "tile" | "cabinets" | "countertops",
      "quantity": number,
      "description": string }
  ],
  "notes": string
}

Rules:
- Use only the rate_key values listed above. Skip trades that don't map to one.
- "quantity" must be a number in the unit implied by the rate_key:
    demolition/framing/drywall/painting/flooring/tile/countertops → square feet
    electrical → point count (each outlet, switch, fixture = 1 point)
    plumbing  → fixture count
    cabinets  → linear feet
- If you cannot determine a quantity from the plans, omit that entry rather than guessing wildly. A rough estimate clearly noted in "description" is fine.
- "notes" should briefly explain assumptions or anything unclear from the plans.`;

interface AnalyzeRequest {
  plan_urls: string[];
}

interface AnalysisResult {
  project_type: string;
  rooms: string[];
  trades: string[];
  key_specs: string[];
  quantities: { rate_key: string; quantity: number; description?: string }[];
  notes: string;
  suggested_line_items: SuggestedLineItem[];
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
  files: { media_type: string; data: string }[]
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
  blocks.push({
    type: "text",
    text: "Analyze these plans and respond with the JSON object described in the system prompt.",
  });
  return blocks;
}

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) return fenced[1].trim();
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start !== -1 && end !== -1 && end > start) {
    return text.slice(start, end + 1);
  }
  return text;
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY is not configured." },
      { status: 500 }
    );
  }

  let body: AnalyzeRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const urls = body.plan_urls?.filter((u) => typeof u === "string");
  if (!urls || urls.length === 0) {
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
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildContentBlocks(files) }],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Claude request failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const textBlock = response.content.find((b) => b.type === "text");
  const raw = textBlock && textBlock.type === "text" ? textBlock.text : "";

  let parsed: Omit<AnalysisResult, "suggested_line_items">;
  try {
    parsed = JSON.parse(extractJson(raw));
  } catch {
    return NextResponse.json(
      {
        error:
          "Claude did not return valid JSON. Raw response included for debugging.",
        raw,
      },
      { status: 502 }
    );
  }

  const quantities = Array.isArray(parsed.quantities) ? parsed.quantities : [];
  const suggested_line_items = applyRates(
    quantities
      .filter((q) => q && typeof q.rate_key === "string" && q.rate_key in DEFAULT_RATES)
      .map((q) => ({
        rate_key: q.rate_key,
        quantity: Number(q.quantity) || 0,
        description: q.description,
      }))
  );

  const result: AnalysisResult = {
    project_type: parsed.project_type ?? "",
    rooms: parsed.rooms ?? [],
    trades: parsed.trades ?? [],
    key_specs: parsed.key_specs ?? [],
    quantities,
    notes: parsed.notes ?? "",
    suggested_line_items,
  };

  return NextResponse.json(result);
}
