(function () {
  const { createElement: h, useState } = React;
  const root = ReactDOM.createRoot(document.getElementById("root"));

  const sampleTranscript =
    "The intern is reliable with documentation and usually submits notes on time. I have noticed they follow instructions carefully, but they do not consistently flag patterns across similar client cases yet. In one team review, they clearly explained a difficult case and took feedback well. I have not seen enough examples of them redesigning workflows or proactively improving the system.";

  function Section(props) {
    return h("section", { className: "card" }, [
      h("h2", { key: "title" }, props.title),
      h("div", { key: "content" }, props.children)
    ]);
  }

  function App() {
    const [transcript, setTranscript] = useState(sampleTranscript);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleAnalyze() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch("/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ transcript: transcript })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Analysis failed.");
        }

        setResult(data.result);
      } catch (err) {
        setResult(null);
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    }

    const confidence =
      (result && result.confidence) ||
      (result && result.analysis && result.analysis.confidence) ||
      "Not available";

    const categoryLabel =
      result && result.scoring && result.scoring.level === "problem_identifier_or_system_builder"
        ? "Problem Solver"
        : "Executor";

    const evidenceContent =
      result && result.evidence && result.evidence.length
        ? h(
            "div",
            { className: "list" },
            result.evidence.map((item, index) =>
              h("article", { className: "listItem", key: `${item.quote}-${index}` }, [
                h("div", { className: "tagRow", key: "tagRow" }, [
                  h(
                    "span",
                    { className: `tag ${item.tag}`, key: "tag" },
                    item.tag
                  )
                ]),
                h("p", { className: "quote", key: "quote" }, `"${item.quote}"`),
                h("p", { className: "interpretation muted", key: "text" }, item.interpretation)
              ])
            )
          )
        : h("p", { className: "empty" }, "Run an analysis to see extracted evidence.");

    const scoreContent = result
      ? h("div", { className: "scoreBlock" }, [
          h(
            "p",
            { className: "trustLabel", key: "trust" },
            "AI Suggestion — Please review before finalizing"
          ),
          h("div", { className: "scoreValue", key: "score" }, `Score: ${result.scoring.score} / 10`),
          h("p", { className: "scoreLabel", key: "label" }, `Category: ${categoryLabel}`),
          h("p", { className: "confidenceText", key: "confidence" }, `Confidence: ${confidence}`),
          h("p", { className: "justification", key: "text" }, result.scoring.justification)
        ])
      : h("p", { className: "empty" }, "The scoring summary will appear here.");

    const kpiContent = result
      ? h("div", { className: "kpiGrid" }, [
          createKpiItem("Quality", result.analysis.kpiMapping.quality, "quality"),
          createKpiItem("TAT", result.analysis.kpiMapping.tat, "tat"),
          createKpiItem("Ownership", result.analysis.kpiMapping.ownership, "ownership"),
          createKpiItem(
            "Communication",
            result.analysis.kpiMapping.communication,
            "communication"
          ),
          createKpiItem(
            "Process Improvement",
            result.analysis.kpiMapping.processImprovement,
            "processImprovement"
          )
        ])
      : h("p", { className: "empty" }, "KPI mapping will appear after analysis.");

    const gapsContent =
      result && result.analysis && result.analysis.gaps && result.analysis.gaps.length
        ? h(
            "ul",
            { className: "plainList" },
            result.analysis.gaps.map((gap, index) =>
              h("li", { key: `${gap}-${index}` }, gap)
            )
          )
        : h("p", { className: "empty" }, "Gap analysis will appear here.");

    const questionsContent =
      result &&
      result.analysis &&
      result.analysis.followUpQuestions &&
      result.analysis.followUpQuestions.length
        ? h(
            "ol",
            { className: "plainList numbered" },
            result.analysis.followUpQuestions.map((question, index) =>
              h("li", { key: `${question}-${index}` }, question)
            )
          )
        : h("p", { className: "empty" }, "Follow-up questions will appear here.");

    return h("div", { className: "page" }, [
      h("div", { className: "hero", key: "hero" }, [
        h("div", { key: "heroInner" }, [
          h("h1", { key: "title" }, "Supervisor Feedback Analyzer"),
          h(
            "p",
            { className: "subtitle", key: "subtitle" },
            "Paste a supervisor transcript, run a structured Ollama analysis, and review evidence-based evaluation output for a psychology intern."
          )
        ])
      ]),
      h("div", { className: "layout", key: "layout" }, [
        h(Section, { title: "Transcript Input", key: "input" }, [
          h("label", { htmlFor: "transcript", className: "label", key: "label" }, "Supervisor transcript"),
          h("textarea", {
            id: "transcript",
            key: "textarea",
            value: transcript,
            placeholder: "Paste the supervisor transcript here...",
            onChange: (event) => setTranscript(event.target.value)
          }),
          h("div", { className: "actions", key: "actions" }, [
            h(
              "button",
              {
                type: "button",
                onClick: handleAnalyze,
                disabled: loading,
                key: "button"
              },
              "Run Analysis"
            )
          ].concat(
            loading
              ? [h("p", { className: "loadingText", key: "loading" }, "Analyzing transcript...")]
              : []
          )),
          error ? h("p", { className: "error", key: "error" }, error) : null
        ]),
        h("div", { className: "results", key: "results" }, [
          h(Section, { title: "Evidence from Transcript", key: "evidence" }, evidenceContent),
          h(Section, { title: "Score + Justification", key: "score" }, scoreContent),
          h(Section, { title: "KPI Mapping", key: "kpi" }, kpiContent),
          h(Section, { title: "Missing Information (Gaps)", key: "gaps" }, gapsContent),
          h(Section, { title: "Suggested Follow-up Questions", key: "questions" }, questionsContent)
        ])
      ])
    ]);
  }

  function createKpiItem(title, text, key) {
    const isNotMentioned = typeof text === "string" && text.trim().toLowerCase() === "not mentioned";

    return h("div", { className: "kpiItem", key: key }, [
      h("h3", { key: "title" }, title),
      h(
        "p",
        { className: isNotMentioned ? "muted notMentioned" : "", key: "text" },
        text
      )
    ]);
  }

  root.render(h(App));
})();
