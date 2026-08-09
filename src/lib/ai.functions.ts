import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const EvaluateInput = z.object({
  audioBase64: z.string().min(16),
  mimeType: z.string().min(3),
  questionTitle: z.string().min(1),
  questionPrompt: z.string().min(1),
  expectedSolution: z.string().min(1),
});

export interface VoiceFeedback {
  transcript: string;
  correctness: number;
  communication: number;
  technical: number;
  overall: number;
  verdict: string;
  strengths: string[];
  improvements: string[];
}

const OPENROUTER_BASE = "https://openrouter.ai/api/v1";

const extensionFor = (mimeType: string) => {
  const base = mimeType.split(";")[0] ?? "";
  const map: Record<string, string> = {
    "audio/webm": "webm",
    "audio/mp4": "mp4",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/ogg": "ogg",
  };
  return map[base] ?? "webm";
};

const formatFor = (mimeType: string) => {
  const base = mimeType.split(";")[0] ?? "";
  const map: Record<string, string> = {
    "audio/webm": "webm",
    "audio/mp4": "mp4",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/ogg": "webm",
  };
  return map[base] ?? "webm";
};

const clamp = (value: unknown) => {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(10, Math.round(n * 10) / 10));
};

const toStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").slice(0, 6) : [];

function requiredApiKey(): string {
  const apiKey = process.env["OPENROUTER_API_KEY"];
  if (!apiKey) {
    throw new Error("AI is not configured for this project yet. Set OPENROUTER_API_KEY in .env.");
  }
  return apiKey;
}

const feedbackModel = () => process.env["OPENROUTER_MODEL"] || "openrouter/free";
const transcribeModel = () => process.env["OPENROUTER_TRANSCRIBE_MODEL"] || "openai/gpt-audio-mini";

async function transcribe(audioBase64: string, mimeType: string): Promise<string> {
  const apiKey = requiredApiKey();
  const res = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "X-Title": "Rouletteal",
    },
    body: JSON.stringify({
      model: transcribeModel(),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Transcribe the following audio recording of a candidate's spoken explanation verbatim. Return only the transcript text, no commentary.",
            },
            {
              type: "input_audio",
              input_audio: { data: audioBase64, format: formatFor(mimeType) },
            },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    if (res.status === 429) throw new Error("Rate limited — try again in a moment.");
    if (res.status === 402)
      throw new Error("AI credits exhausted — top up your OpenRouter account.");
    throw new Error(`Transcription failed (${res.status}): ${detail.slice(0, 200)}`);
  }

  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return (json.choices?.[0]?.message?.content ?? "").trim();
}

async function evaluateExplanationWithModel(
  apiKey: string,
  messages: { role: string; content: string }[],
  withJsonMode: boolean,
): Promise<string> {
  const res = await fetch(`${OPENROUTER_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "X-Title": "Rouletteal",
    },
    body: JSON.stringify({
      model: feedbackModel(),
      messages,
      ...(withJsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    return Promise.reject({ status: res.status, detail });
  }

  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return json.choices?.[0]?.message?.content ?? "{}";
}

async function getFeedback(raw: string): Promise<Record<string, unknown>> {
  const apiKey = requiredApiKey();
  const messages = [
    {
      role: "system",
      content:
        "You are a senior technical interviewer at a top tech company. You grade a candidate's spoken explanation of their approach, BEFORE they write code. Be fair but demanding. Always reply with a single JSON object and nothing else, using the keys: correctness, communication, technical, overall (numbers 0-10, one decimal allowed), verdict (one sentence), strengths (array of 2-4 short bullet strings), improvements (array of 3-5 short, actionable bullet strings). Judge correctness against the expected solution, communication on English clarity, structure and filler words, technical on depth, complexity analysis and edge cases.",
    },
    {
      role: "user",
      content: raw,
    },
  ];

  const response = await evaluateExplanationWithModel(apiKey, messages, true).catch(
    async (error: { status?: number; detail?: string }) => {
      if (error.status === 429) throw new Error("Rate limited — try again in a moment.");
      if (error.status === 402)
        throw new Error("AI credits exhausted — top up your OpenRouter account.");
      if (error.detail && /response_format|json/i.test(error.detail.slice(0, 500))) {
        return evaluateExplanationWithModel(apiKey, messages, false);
      }
      throw new Error(
        `Evaluation failed (${error.status ?? "unknown"}): ${(error.detail ?? "").slice(0, 200)}`,
      );
    },
  );

  const cleaned = response.replace(/^```json\s*|```$/g, "").trim();
  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export const evaluateExplanation = createServerFn({ method: "POST" })
  .validator((input: unknown) => EvaluateInput.parse(input))
  .handler(async ({ data }): Promise<VoiceFeedback> => {
    const binary = Uint8Array.from(atob(data.audioBase64), (c) => c.charCodeAt(0));
    if (binary.byteLength < 2048) {
      throw new Error("That recording was too short — please record your explanation again.");
    }

    const transcript = await transcribe(data.audioBase64, data.mimeType);
    if (!transcript) {
      throw new Error("We couldn't hear anything in that recording — please try again.");
    }

    const parsed = await getFeedback(
      `QUESTION: ${data.questionTitle}\n\nPROMPT: ${data.questionPrompt}\n\nEXPECTED SOLUTION: ${data.expectedSolution}\n\nCANDIDATE SPOKEN EXPLANATION (transcript): """${transcript}"""`,
    );

    const correctness = clamp(parsed["correctness"]);
    const communication = clamp(parsed["communication"]);
    const technical = clamp(parsed["technical"]);
    const overall =
      clamp(parsed["overall"]) ||
      Math.round(((correctness + communication + technical) / 3) * 10) / 10;

    return {
      transcript,
      correctness,
      communication,
      technical,
      overall,
      verdict:
        typeof parsed["verdict"] === "string"
          ? (parsed["verdict"] as string)
          : "Explanation reviewed.",
      strengths: toStringArray(parsed["strengths"]),
      improvements: toStringArray(parsed["improvements"]),
    };
  });
