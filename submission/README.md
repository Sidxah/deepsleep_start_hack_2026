# PharmaSee: submission

Team DeepSleep · GSK case "The Trusted Vaccine Navigator" · START Hack League Zürich 2026

This folder replaces the ZIP file that the submission platform did not accept. Everything the ZIP held is in this repository; this page says where.

## Open these first

1. **Technical defense** (PDF): why each choice was made, with the measurement behind it → [`01_Technical_defense.pdf`](01_Technical_defense.pdf) (same file as `defense/defense.pdf`; LaTeX source: [`../defense/defense.tex`](../defense/defense.tex))
2. **Live app** → https://pharmasee.sidahmedbouamama.workers.dev
3. **Demo video** → submitted with the project on app.hackleague.org

## Then

| What | Where |
|---|---|
| What the product does and how to run it | [`../README.md`](../README.md) |
| Decision log: every number we quote | [`../DECISIONS.md`](../DECISIONS.md) |
| The case, the judging criteria and the acceptance tests | [`../CASE.md`](../CASE.md) |
| Architecture | [`../docs/case/ARCHITECTURE.md`](../docs/case/ARCHITECTURE.md) |
| Pitch slides (open `00-problem.html` in a browser) | [`../docs/slides/`](../docs/slides/) |
| The app (TanStack Start, TypeScript) | [`../src/`](../src/) |
| The rules engine, run in the browser | [`../src/engine/`](../src/engine/) |
| The knowledge base built from the official sources | [`../src/knowledge/knowledge.json`](../src/knowledge/knowledge.json) |
| Offline pipeline that builds it (Python) | [`../pipeline/`](../pipeline/) |
| Evaluation runner and booklet bench | [`../eval/`](../eval/) |
