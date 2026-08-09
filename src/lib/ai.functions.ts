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

const GATEWAY = "https://ai.gateway.lovable.dev/v1";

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

const clamp = (value: unknown) => {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(10, Math.round(n * 10) / 10));
};

const toStringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string").slice(0, 6) : [];

export const evaluateExplanation = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => EvaluateInput.parse(input))
  .handler(async ({ data }): Promise<VoiceFeedback> => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("AI is not configured for this project yet.");

    const binary = Uint8Array.from(atob(data.audioBase64), (c) => c.charCodeAt(0));
    if (binary.byteLength < 2048) {
      throw new Error("That recording was too short — please record your explanation again.");
    }

    const form = new FormData();
    form.append("model", "openai/gpt-4o-mini-transcribe");
    form.append(
      "file",
      new Blob([binary], { type: data.mimeType }),
      `explanation.${extensionFor(data.mimeType)}`,
    );

    const transcribeRes = await fetch(`${GATEWAY}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });

    if (!transcribeRes.ok) {
      const detail = await transcribeRes.text().catch(() => "");
      if (transcribeRes.status === 429) throw new Error("Rate limited — try again in a moment.");
      if (transcribeRes.status === 402) throw new Error("AI credits exhausted for this workspace.");
      throw new Error(`Transcription failed (${transcribeRes.status}): ${detail.slice(0, 200)}`);
    }

    const transcriptJson = (await transcribeRes.json()) as { text?: string };
    const transcript = (transcriptJson.text ?? "").trim();
    if (!transcript) {
      throw new Error("We couldn't hear anything in that recording — please try again.");
    }

    const evalRes = await fetch(`${GATEWAY}/chat/completions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3.6-flash",
        messages: [
          {
            role: "system",
            content:
              "You are a senior technical interviewer at a top tech company. You grade a candidate's spoken explanation of their approach, BEFORE they write code. Be fair but demanding. Always reply with a single JSON object and nothing else, using the keys: correctness, communication, technical, overall (numbers 0-10, one decimal allowed), verdict (one sentence), strengths (array of 2-4 short bullet strings), improvements (array of 3-5 short, actionable bullet strings). Judge correctness against the expected solution, communication on English clarity, structure and filler words, technical on depth, complexity analysis and edge cases.",
          },
          {
            role: "user",
            content: `QUESTION: ${data.questionTitle}\n\nPROMPT: ${data.questionPrompt}\n\nEXPECTED SOLUTION: ${data.expectedSolution}\n\nCANDIDATE SPOKEN EXPLANATION (transcript): """${transcript}"""`,
          },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!evalRes.ok) {
      const detail = await evalRes.text().catch(() => "");
      if (evalRes.status === 429) throw new Error("Rate limited — try again in a moment.");
      if (evalRes.status === 402) throw new Error("AI credits exhausted for this workspace.");
      throw new Error(`Evaluation failed (${evalRes.status}): ${detail.slice(0, 200)}`);
    }

    const evalJson = (await evalRes.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = evalJson.choices?.[0]?.message?.content ?? "{}";
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(raw.replace(/^```json\s*|```$/g, "").trim()) as Record<string, unknown>;
    } catch {
      parsed = {};
    }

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
