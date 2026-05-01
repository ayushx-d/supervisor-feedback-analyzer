const OUTPUT_SCHEMA = {
  evidence: [
    {
      quote: "string",
      tag: "positive | negative | neutral",
      interpretation: "string"
    }
  ],
  scoring: {
    score: 1,
    level: "executor | problem_identifier_or_system_builder",
    justification: "string"
  },
  analysis: {
    kpiMapping: {
      quality: "string",
      tat: "string",
      ownership: "string",
      communication: "string",
      processImprovement: "string"
    },
    gaps: ["string"],
    followUpQuestions: ["string"]
  }
};

export function buildEvidencePrompt(transcript) {
  return `
You are analyzing a supervisor transcript about a psychology intern.

Task:
1. Extract direct quotes from the transcript as evidence.
2. Tag each quote as positive, negative, or neutral.
3. Add a short interpretation of what the quote suggests.

Rules:
- Use only information explicitly present in the transcript.
- Do not infer missing facts.
- Extract at least 3 quotes if the transcript contains 3 or more usable statements.
- If fewer than 3 usable quotes exist, return as many exact quotes as are available.
- Keep quotes short and exact.
- Return valid JSON only.

Required JSON shape:
{
  "evidence": [
    {
      "quote": "exact quote from transcript",
      "tag": "positive | negative | neutral",
      "interpretation": "brief evidence-based explanation"
    }
  ]
}

Transcript:
"""${transcript}"""
`.trim();
}

export function buildScoringPrompt(transcript, evidence) {
  return `
You are scoring a psychology intern based on a supervisor transcript.

Task:
1. Score the intern from 1 to 10.
2. Apply this rubric:
   - execution without initiative: score 5 or 6, level "executor"
   - independent problem identification or system-building: score 7 to 10, level "problem_identifier_or_system_builder"
   - if unclear, default to score 5 and level "executor"
3. Ignore supervisor tone completely.
4. Base the decision only on evidence provided.
5. Always choose a score. Never return 0. Never say there is not enough information.

Rules:
- Do not assume missing data.
- Justification must reference the quoted evidence explicitly.
- The score must always be an integer from 1 to 10.
- If the transcript shows task completion but no initiative, choose 5 or 6.
- If the transcript clearly shows independent problem identification, choose 7 or higher.
- If the evidence is mixed or limited, default to 5 instead of refusing to score.
- Return valid JSON only.

Required JSON shape:
{
  "scoring": {
    "score": 1,
    "level": "executor | problem_identifier_or_system_builder",
    "justification": "short explanation grounded in the evidence"
  }
}

Transcript:
"""${transcript}"""

Evidence JSON:
${JSON.stringify({ evidence }, null, 2)}
`.trim();
}

export function buildAnalysisPrompt(transcript, evidence, scoring) {
  return `
You are producing a structured analysis of a psychology intern from a supervisor transcript.

Task:
1. Map evidence to KPIs:
   - quality
   - tat
   - ownership
   - communication
   - processImprovement
2. If a KPI is not mentioned, set it to "Not mentioned".
3. Identify missing dimensions or blind spots in the available feedback.
4. Generate 3 to 5 follow-up questions that would improve evaluation quality.

Rules:
- Do not assume missing data.
- Every conclusion must reference evidence or say "Not mentioned".
- Keep the output factual and concise.
- Return valid JSON only.

Required JSON shape:
{
  "analysis": {
    "kpiMapping": {
      "quality": "string",
      "tat": "string",
      "ownership": "string",
      "communication": "string",
      "processImprovement": "string"
    },
    "gaps": ["string"],
    "followUpQuestions": ["string"]
  }
}

Transcript:
"""${transcript}"""

Evidence JSON:
${JSON.stringify({ evidence }, null, 2)}

Scoring JSON:
${JSON.stringify({ scoring }, null, 2)}
`.trim();
}

export function getOutputSchema() {
  return OUTPUT_SCHEMA;
}
