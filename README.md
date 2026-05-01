# Supervisor Feedback Analyzer

A complete local MVP that analyzes supervisor transcripts for psychology interns using React, Express, and Ollama with the `llama3.2` model.

## 1. Folder structure

```text
supervisor-feedback-analyzer/
├── backend/
│   ├── ollama.js
│   ├── package.json
│   ├── prompts.js
│   └── server.js
├── frontend/
│   ├── app.js
│   ├── index.html
│   ├── package.json
│   └── styles.css
├── package.json
└── README.md
```

## 2. How it works

The backend uses a three-step prompt chain:

1. Evidence extraction
2. Scoring using the rubric
3. KPI and gap analysis

Each step calls Ollama locally at `http://localhost:11434/api/generate`.

The backend also includes a safe JSON parsing fallback:

- First it tries `JSON.parse()` directly
- If that fails, it extracts the first JSON object from the response text
- If parsing still fails, the request returns an error instead of hallucinating

## 3. Backend files

### `backend/server.js`

- Starts the Express server
- Exposes `POST /analyze`
- Validates transcript input
- Returns structured JSON

### `backend/ollama.js`

- Exports `callOllama()`
- Exports `analyzeTranscript()`
- Runs the multi-step prompting flow
- Normalizes Ollama output into a stable shape

### `backend/prompts.js`

- Stores reusable prompt templates
- Enforces JSON-only responses
- Includes hallucination guardrails

## 4. Frontend files

### `frontend/app.js`

Includes:

- Transcript textarea
- `Run Analysis` button
- Evidence display
- Score and justification
- KPI mapping
- Gap analysis
- Follow-up questions

The UI is intentionally simple, readable, and local-first.

## 5. API contract

### Request

`POST /analyze`

```json
{
  "transcript": "The intern is reliable with documentation and usually submits notes on time..."
}
```

### Example response

```json
{
  "transcript": "The intern is reliable with documentation and usually submits notes on time...",
  "model": "llama3.2",
  "schema": {
    "evidence": [
      {
        "quote": "string",
        "tag": "positive | negative | neutral",
        "interpretation": "string"
      }
    ],
    "scoring": {
      "score": 0,
      "level": "executor | problem_identifier_or_system_builder | not_mentioned",
      "justification": "string"
    },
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
  },
  "result": {
    "evidence": [
      {
        "quote": "The intern is reliable with documentation",
        "tag": "positive",
        "interpretation": "Suggests consistency in routine documentation work."
      }
    ],
    "scoring": {
      "score": 6,
      "level": "executor",
      "justification": "The evidence highlights reliable task execution and communication, but does not show strong system-building or proactive pattern identification."
    },
    "analysis": {
      "kpiMapping": {
        "quality": "Documentation reliability is mentioned as positive evidence.",
        "tat": "Usually submits notes on time.",
        "ownership": "Not mentioned",
        "communication": "Clearly explained a difficult case in a team review.",
        "processImprovement": "Supervisor has not seen evidence of redesigning workflows."
      },
      "gaps": [
        "No direct evidence about independent ownership of complex cases.",
        "No concrete example of process improvement impact."
      ],
      "followUpQuestions": [
        "Can you share an example where the intern identified a cross-case pattern without prompting?",
        "How does the intern perform when deadlines are compressed?",
        "Has the intern proposed any workflow or documentation improvements?"
      ]
    }
  }
}
```

## 6. Step-by-step setup instructions

### Prerequisites

1. Install Node.js 18 or later
2. Install Ollama
3. Pull the required model:

```bash
ollama pull llama3.2
```

4. Start Ollama:

```bash
ollama serve
```

### Install dependencies

From the project root:

```bash
npm install
```

### Run the backend

In terminal 1:

```bash
npm run dev:backend
```

Backend runs at:

```text
http://localhost:3001
```

### Open the app

Open:

```text
http://localhost:3001
```

## 7. Interview-friendly explanation

This MVP uses a simple but production-minded pattern:

- React handles a small form-driven UI
- Express handles input validation and orchestration
- Ollama runs locally for privacy and zero cloud dependency
- Prompting is split into separate reasoning steps to improve consistency
- JSON parsing is guarded so the app fails safely instead of inventing data

## 8. Notes

- No database is used
- No cloud APIs are used
- If a KPI is missing, the app returns `"Not mentioned"`
- The backend ignores supervisor tone by instructing the model explicitly during scoring
