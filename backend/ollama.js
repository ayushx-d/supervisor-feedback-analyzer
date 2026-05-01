import {
  buildAnalysisPrompt,
  buildEvidencePrompt,
  buildScoringPrompt,
  getOutputSchema
} from "./prompts.js";

const OLLAMA_URL = "http://localhost:11434/api/generate";
const MODEL = "llama3.2";

function safeParse(text) {
  const trimmed = text.trim();
  const withoutMarkdown = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(withoutMarkdown);
  } catch {
    // Continue to fallback parsing below.
  }

  const firstBrace = withoutMarkdown.indexOf("{");
  const lastBrace = withoutMarkdown.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }

  const candidate = withoutMarkdown.slice(firstBrace, lastBrace + 1);

  try {
    return JSON.parse(candidate);
  } catch {
    return null;
  }
}

function normalizeEvidence(parsed) {
  if (!parsed || !Array.isArray(parsed.evidence)) {
    return [];
  }

  return parsed.evidence
    .map((item) => ({
      quote: typeof item?.quote === "string" ? item.quote.trim() : "",
      tag: ["positive", "negative", "neutral"].includes(item?.tag)
        ? item.tag
        : "neutral",
      interpretation:
        typeof item?.interpretation === "string"
          ? item.interpretation.trim()
          : "Not mentioned"
    }))
    .filter((item) => item.quote);
}

function normalizeScoring(parsed, evidence) {
  const rawScore = Number(parsed?.scoring?.score);
  const score = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(10, Math.round(rawScore)))
    : 0;

  let level = parsed?.scoring?.level;

  if (!["executor", "problem_identifier_or_system_builder", "not_mentioned"].includes(level)) {
    level = evidence.length === 0
      ? "not_mentioned"
      : score >= 7
        ? "problem_identifier_or_system_builder"
        : "executor";
  }

  const justification =
    typeof parsed?.scoring?.justification === "string" && parsed.scoring.justification.trim()
      ? parsed.scoring.justification.trim()
      : evidence.length === 0
        ? "Not mentioned. The transcript does not provide enough evidence for scoring."
        : "Scored using only the extracted transcript evidence.";

  return {
    score: evidence.length === 0 ? 0 : score,
    level: evidence.length === 0 ? "not_mentioned" : level,
    justification
  };
}

function normalizeAnalysis(parsed) {
  const kpiMapping = parsed?.analysis?.kpiMapping ?? {};
  const getText = (value) =>
    typeof value === "string" && value.trim() ? value.trim() : "Not mentioned";

  const gaps = Array.isArray(parsed?.analysis?.gaps) && parsed.analysis.gaps.length > 0
    ? parsed.analysis.gaps.map((item) => (typeof item === "string" && item.trim() ? item.trim() : "Not mentioned"))
    : ["Not enough detail on unaddressed performance dimensions."];

  const followUpQuestions = Array.isArray(parsed?.analysis?.followUpQuestions) &&
    parsed.analysis.followUpQuestions.length > 0
    ? parsed.analysis.followUpQuestions
        .map((item) => (typeof item === "string" && item.trim() ? item.trim() : ""))
        .filter(Boolean)
        .slice(0, 5)
    : [
        "Can you share a specific example of the intern handling a complex case independently?",
        "How consistently does the intern meet expected turnaround times?",
        "What evidence shows the intern improving systems or processes?"
      ];

  return {
    kpiMapping: {
      quality: getText(kpiMapping.quality),
      tat: getText(kpiMapping.tat),
      ownership: getText(kpiMapping.ownership),
      communication: getText(kpiMapping.communication),
      processImprovement: getText(kpiMapping.processImprovement)
    },
    gaps,
    followUpQuestions
  };
}

export async function callOllama(prompt) {
  const response = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: MODEL,
      prompt,
      stream: false,
      format: "json",
      options: {
        temperature: 0.1
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Ollama request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const parsed = safeParse(data.response ?? "");

  if (!parsed) {
    throw new Error("Ollama returned a non-JSON response.");
  }

  return parsed;
}

export async function analyzeTranscript(transcript) {
  const cleanedTranscript = transcript.trim();

  if (!cleanedTranscript) {
    throw new Error("Transcript is required.");
  }

  const evidenceResponse = await callOllama(buildEvidencePrompt(cleanedTranscript));
  const evidence = normalizeEvidence(evidenceResponse);

  const scoringResponse = await callOllama(
    buildScoringPrompt(cleanedTranscript, evidence)
  );
  const scoring = normalizeScoring(scoringResponse, evidence);

  const analysisResponse = await callOllama(
    buildAnalysisPrompt(cleanedTranscript, evidence, scoring)
  );
  const analysis = normalizeAnalysis(analysisResponse);

  return {
    transcript: cleanedTranscript,
    model: MODEL,
    schema: getOutputSchema(),
    result: {
      evidence,
      scoring,
      analysis
    }
  };
}
