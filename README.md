# DeepSleep: The Trusted Vaccine Navigator

A pharmacist decision-support tool built for GSK at **START Hack League Zürich 2026**.

**🔴 SUBMISSION DEADLINE: Sunday 06 Dec 07:30 CET (7 hours remaining)**

## Project Status

- ✅ **Core MVP**: Fully functional demo with all 8 vaccines
- ✅ **Risk-group follow-ups**: 10 missing conditions fixed and integrated
- ✅ **Smart clustering**: Umbrella questions reduce follow-up time by ~30%
- ✅ **Multilingual**: DE/FR perfect parity, templates mandatory at compile time
- ✅ **Safety verified**: 16/16 test cases pass, 0 safety errors
- ✅ **Demo ready**: Merged to main, deployable locally

## Critical Files

- `CLAUDE.md` — Project rules, stack, architecture principle
- `CASE.md` — Case definition, judging criteria, acceptance tests
- `DECISIONS.md` — Technical decisions and measurements
- `docs/case/ARCHITECTURE.md` — System design (pipeline 1 → engine → i18n)
- `docs/superpowers/plans/2026-12-05-execution-plan.md` — Task map

## Development

### Setup
```bash
git clone https://github.com/Sidxah/deepsleep_start_hack_2026.git
cd deepsleep_start_hack_2026
bun install
bun run kb:setup  # For pipeline (Python venv)
```

### Run locally
```bash
bun run dev              # Dev server on localhost:3000
bun run build            # Production build
bun run demo:local       # Build + preview (Cloudflare Worker sim)
```

### Test & verify
```bash
bun run test             # Run all unit tests (354 tests)
bun run eval             # Evaluation on 16 gold cases
```

### Key commands
- `bun run kb:build` — Pipeline: extract rules from PDFs → knowledge.json
- `bun run kb:validate` — Validate every quote is verbatim on its source page
- `bun run kb:check` — Zod gate: knowledge.json matches schema
- `bun run test -- --run` — Tests (vitest, no watch mode)

## Architecture

**Official sources** (data pack, internal only)  
↓  
**Pipeline 1** (Python, offline, no model)  
→ Extract facts, validate quotes verbatim, detect conflicts  
↓  
**knowledge.json** (500 KB, versioned, frozen)  
↓  
**Browser engine** (pure TS, no I/O, <50ms)  
→ Deterministic verdict + trace  
↓  
**i18n templates** (src/i18n/answers.ts)  
→ DE/FR mandatory, EN/IT optional  

**No LLM decides, no sentence is guessed.** The LLM only reads handwriting (booklets) and parses free text (questions).

## Lanes

**Three owners, merge-commit workflow** (`main` branch protected):

1. **Anis843** (front end) — components, UI labels, styles
2. **WilenYaici** (booklet + parsing) — OCR, question parser, server functions
3. **RayaneNasri** (engine + rules) — verdict logic, templates, evaluation

PR review: author + lane owner + at least one teammate.

## Recent Changes

- **Clustering integration** (Sat 22:16) — Smart questions now group related conditions
  - "Any chronic disease?" replaces 7 individual questions
  - 30% faster follow-up when conditions don't apply
  - Enabled by default, can be disabled per call
- **Risk-group conditions** (Sat 21:00) — 10 missing follow-ups added
  - Postpartum, BMI, trisomy 21, immunosuppressive therapy, etc.
  - All now properly asked and evaluated

## Submission Checklist

- [ ] Demo runs locally without errors: `bun run demo:local`
- [ ] All tests pass: `bun run test -- --run`
- [ ] Eval passes: `bun run eval` (0 safety errors)
- [ ] Video recorded (3 min max)
- [ ] Slides/pitch prepared
- [ ] Git log clean, PR merged
- [ ] ZIP file (excludes data pack, eval gold, build artifacts)
- [ ] Submit by **07:30 CET Sunday 06 Dec** via app.hackleague.org

## Key Decisions

- **Rules engine in browser** (D3) — Nothing leaves the device, <50ms latency
- **Offline pipeline with model review** (D2) — Accuracy over speed; every rule is sourced
- **Conflicts shown side-by-side** (D5) — Most restrictive answer, pharmacist sees both options
- **Clustering for time savings** (UI integration) — Umbrella questions reduce redundancy

## Useful Links

- **Demo**: `http://localhost:3000` (after `bun run dev`)
- **GitHub**: https://github.com/Sidxah/deepsleep_start_hack_2026
- **Data pack**: `docs/case/data/` (internal only, never upload)
- **Case definition**: `CASE.md` (read first)
- **Execution plan**: `docs/superpowers/plans/2026-12-05-execution-plan.md`

## Questions?

See `CLAUDE.md` for setup, rules, and architecture principles. Check `DECISIONS.md` for technical context.

---

**Built by**: Rayane Nasri, Anis, Wilen Yaici  
**For**: GSK "The Trusted Vaccine Navigator"  
**Judges**: Partner-picked winner per case + "Best Project Built with ElevenLabs" prize  
**Deadline**: Sun 06 Dec 08:00 CET (hard stop)
