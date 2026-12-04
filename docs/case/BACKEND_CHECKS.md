# Backend checks and components — Trusted Vaccine Navigator (GSK case)

> Analysis of `docs/case/` (case definition + everything in `docs/case/data/`), written Fri 4 Dec 2026.
> Scope: **backend only**, target language **Python**. No code yet, only what the software must check and how to split it.
> Every rule cites its source with the IDs of `04_Sources_metadata.xlsx`:
> **D01** Swiss vaccination plan 2026 (Impfplan) · **D02** KLV Art. 12a reference document, version 01.01.2027 · **D03** BAG commentary on the KLV changes (AS 2026 336) · **D04** pharmaSuisse cantonal overview 11.11.2026 · **D05** BAG bulletin RSV 2026 · **T01** `02_Cantonal_table.xlsx` · **B1–B5** booklets · **CASE** `case_definition.pdf` · **README** `00_README.pdf` · **DECK** `05_GSK_PRESENTATION.pptx`.
> Page numbers (p.) are PDF pages.

---

## 0. What the case really asks (in one screen)

For one person at the counter, the backend must answer **three independent questions per vaccine**, then combine them:

| Axis | Question | Authoritative source | Can disagree with the others? |
|---|---|---|---|
| **A. Recommended?** | Is this person due, for which vaccine, when is the next dose? | D01 (+ D05 for RSV) | Yes |
| **B. Allowed here?** | May a pharmacist in *this canton* give it, or is a doctor needed? | T01 (cantonal text prevails over D04) | Yes |
| **C. Covered?** | Does basic insurance (OKP) pay, and does it need a medical order? | D02 + D03 (Art. 4a para. 1bis KLV) | Yes |

Examples where the axes disagree (all from the data pack):
- RSV for a 76-year-old in BE: **recommended** (D05), **allowed** in BE (T01), **not covered** (D02 §4.20). → "Recommended, you may give it, patient pays."
- Pneumococcal for a 67-year-old in NE: **recommended** (D01 p.15–16), **covered** (D02 §4.8), **not allowed** in NE (T01 NE|Pneumococcal). → "Due, but a doctor must give it in NE."
- Pertussis for a grandparent of a newborn: **recommended** (D01 p.26), **not covered** ("no coverage for indirect protection", D02 §4.2).

Plus two cross-cutting duties:
- **Abstain**: "I don't know, check X" whenever data is missing, unreadable or contradictory (CASE must-haves; DECK slide 11).
- **Trace**: every verdict carries its rule IDs, the exact passage, document, version and date (CASE; DECK slide 11), and a "Show calculation" trace for at least 2 vaccines (CASE).

The **8 vaccines in scope**: influenza, COVID-19, TBE (FSME), herpes zoster, diphtheria-tetanus-pertussis booster (± polio), pneumococcal, meningococcal, RSV (README §1, T01, DECK slide 12).
⚠ The case definition page still says "6 core vaccines, final list confirmed at kick-off"; README, T01 and the GSK deck all say 8. **We build for 8.**

---

## 1. Catalogue of checks

IDs are stable so code, tests and DECISIONS.md can reference them. "Engine" = deterministic Python; never the LLM (CASE: "Explicit rules… not left to a language model to guess").

### 1.1 Input and patient-profile checks (P)

| ID | Check | Rule | Source |
|---|---|---|---|
| P1 | Age from date of birth at the reference date | Ages follow the KLV convention: "ab 65 Jahren" = from the 65th birthday; "Alter 4–7" = from 4th birthday to the day before the 8th. Reference date = **05.12.2026** for the booklets. | D02 §3 p.3; README §3 |
| P2 | Minimum age 16 for pharmacy vaccination and OKP billing | < 16 → doctor (paediatrician / school doctor). | D03 §2.1 p.3; T01 Rules "Min. age" |
| P3 | Canton is one of the 26 codes | Needed for every axis-B answer. | T01 Overview |
| P4 | Pregnancy status (and gestational week if pregnant) | Changes recommendation (flu, COVID, pertussis, RSV) **and** forces a medical order for OKP; several cantons exclude pregnant persons. | D03 §2.1 p.4; D02 §4.2/4.6/4.16/4.20; T01 Cantons (AG, AR, BL, SG, SO, TI, ZH…) |
| P5 | Immunodeficiency / immunosuppressive therapy | Doctor needed for OKP; excluded in several cantons; changes zoster, pneumococcal, dT interval. | D03 p.3; D02 §4.1/4.8/4.17; T01 Cantons (AR, SG, TI, ZH, GR zoster note) |
| P6 | Chronic conditions (risk-group lists) | Drive risk-group indications for flu, COVID, pneumococcal, zoster ≥50, meningococcal, RSV 18–74. Must be coded as **closed lists**, not free text. | D02 §4.6, 4.8, 4.9, 4.16, 4.17; D01 p.24–28; D05 Table 3 |
| P7 | Autoimmune disease | Excluded in AR, SG, ZH. | T01 Cantons |
| P8 | Known contraindication / prior anaphylaxis to a vaccine or component | Contraindication for all vaccines → doctor. | D01 §5c p.43 |
| P9 | Severe acute illness today | Postpone vaccination. | D01 §5c p.43 |
| P10 | Active herpes-zoster episode | Postpone Shingrix-type vaccine until healed. | D01 p.15, p.24 |
| P11 | Reason for vaccination: travel / occupational / post-exposure | Travel and occupational indications are never OKP-covered; post-exposure needs a medical order (except tetanus after injury with complete basic immunisation, see C12). | D02 §2 p.2; D03 p.4 |
| P12 | Vaccination record available? | No booklet / no documentation = **unknown vaccination status** → medical order needed. | D03 p.3 |
| P13 | Regular contact with infants < 6 months | Pertussis (dTpa) recommendation in any age; not OKP-covered. | D01 p.14, p.26; D02 §4.2 |
| P14 | Residence or stays in a TBE risk area | All of CH except Ticino; TI residents only if they stay in a risk area. | D01 p.22; D02 §4.11 |
| P15 | Expected delivery date (pregnant) | RSV maternal vaccine only if due date Oct–Mar and week 32+0 to 36+0. | D02 §4.20; D05 |
| P16 | Pharmacist qualification (config, not per patient) | Federal diploma from 2022 or FPH certificate "Impfen und Blutentnahme". | D03 p.3; T01 National_2027 |

### 1.2 Booklet reading checks (B) — Part B

| ID | Check | Why / example in the pack | Source |
|---|---|---|---|
| B1 | Extract per entry: date, product/antigen text, lot, signer/stamp, booklet section, page | Required output: list of vaccinations found. | CASE Part B |
| B2 | Parse heterogeneous dates | `16.6.92`, `5.11.93`, `3.4.15`, `19/1/16`, `03.10.2006`, year only `1977`, `1968`, `1996`. Two-digit years need a century rule bounded by date of birth. | B1, B2, B3, B4 |
| B3 | Year-only or partial dates are kept as **imprecise** | Use the most conservative day for interval maths and say so in the trace. | B2 (1977), B3 (1968), B4 (1996) |
| B4 | Map brand / abbreviation → antigens | `DiTePer + Polio`, `DTP-Polio`, `DTPa-IPV`, `dT`, `Td`, `Td-pur`, `Boostrix` (dTpa), `Boostrix Polio` (dTpa-IPV), `Revaxis` (dT-IPV), `Infanrix hexa` (DTPa-IPV-Hib-HBV), `FSME-Immun`, `Encepur N`, `Comirnaty`, `Spikevax`, `Vaxigrip (Tetra)`, `Efluelda` (high-dose flu), `Shingrix`/`Zona`, `Pneumovax 23` (PPV23), `Menveo`/`Mencevax` (ACWY), `Bexsero` (MenB), `Engerix-B`, `Twinrix`, `Gardasil 9`, `Priorix`/`ROR`/`MMR`. | B1–B5; README §3 ("use brand names") |
| B5 | Classify by **product, not by page section** | COVID doses written on the flu page (`Spikevax` B2 p.3; `Comirnaty LP.8.1 COVID` B3 p.4). | B2, B3 |
| B6 | Product attributes that change rules | PPV23 vs PCV13/15/20/21 (pneumococcal rules differ); adjuvanted subunit vs live zoster; high-dose flu; live vs inactivated (co-administration, contraindications). | D01 p.15–16, p.28, §5a; D02 §4.8, §4.17 |
| B7 | Language of entries DE / FR | `rappel Tétanos`, `1re dose`, `Méningocoques`, `Hépatite B`, `ROR`. | B2, B5 |
| B8 | Per-field confidence; **never guess** an unreadable entry | Faded `?.06.2013 Dukor… 2x` (B4 p.4). Return "unreadable, please confirm". | README §3; CASE |
| B9 | Flag hearsay / copied entries | `lt. Pat.` (= per patient, B3), `(recopié)` (copied, B2), entries with signature but no stamp, or neither (B3 COVID 2021). Kept, but lower trust and shown to the pharmacist. | B2, B3, B4 |
| B10 | Dose-number annotations | `1re dose` (B2), `1/2` (B5), `1.`, `2.`, `Booster` (B3). | B2, B3, B5 |
| B11 | Indication annotations | `(Reise)` = travel (B4) → no OKP, not a booster basis. | B4; D02 §2 |
| B12 | Plausibility checks | date ≥ date of birth; date ≤ today; date ≤ sticker expiry (EXP); dose interval not impossibly short; duplicate rows; age at dose plausible for the product. | derived (data quality) |
| B13 | Pharmacist confirms or corrects every flagged entry before status is computed | "Confirm one unclear entry" is part of the expected flow. | DECK slide 9–10; CASE usability criterion |
| B14 | Empty section ≠ not vaccinated | Missing FSME page (B5) means "no record found", status must say so. | README §3 ("not always complete") |

### 1.3 Recommendation and status checks per vaccine (R) — axis A

Status vocabulary required by the case: **up to date · booster due · catch-up needed · information missing** (CASE Part B). We add two internal states that map onto them for display: *series in progress* (next dose on a date) and *not indicated*.

**Influenza**
| ID | Rule | Source |
|---|---|---|
| R-FLU-1 | Recommended yearly for all ≥ 65. | D01 p.15; D02 §4.6 |
| R-FLU-2 | Risk groups ≥ 6 months: closed list of chronic conditions, pregnant or delivered < 4 weeks, nursing-home residents; plus contacts of risk persons and of infants < 6 months; health staff. | D01 p.24–25; D02 §4.6 |
| R-FLU-3 | Adults: 1 dose per season, ideally mid-October to start of the flu wave. Status = up to date if a dose exists in the current season. Season boundaries are a coded parameter. | D01 p.15, p.25 |
| R-FLU-4 | High-dose vaccine *type* preferred for ≥ 75 and 65–74 with a risk factor (type only, never a brand). | D01 p.15, p.24 |

**COVID-19**
| ID | Rule | Source |
|---|---|---|
| R-COV-1 | 1 dose each autumn/winter for all ≥ 65 (ideally mid-Oct to Dec). | D01 p.16; D02 §4.16 |
| R-COV-2 | Risk groups ≥ 16 (closed list incl. trisomy 21); pregnant women from 2nd trimester. | D01 p.29–30; D02 §4.16 |
| R-COV-3 | Earliest 6 months after last COVID dose **or** confirmed infection → ask about recent infection. | D01 p.16 |
| R-COV-4 | Independent of number of prior doses. | D01 p.16; D02 §4.16 |

**TBE (FSME)**
| ID | Rule | Source |
|---|---|---|
| R-TBE-1 | Recommended from age 3 for anyone living in or staying in a risk area (all CH except TI). | D01 p.22; D02 §4.11 |
| R-TBE-2 | Primary series 3 doses: 0, 1, 6–12 months (2nd→3rd interval per product); rapid schedule possible. | D01 p.22 |
| R-TBE-3 | Booster every 10 years after the last dose. | D01 p.22; D02 §4.11 |
| R-TBE-4 | Incomplete series → catch-up needed (complete, do not restart; product-specific details → Swissmedicinfo link). | D01 p.21 (interrupted series); L02 |

**Herpes zoster**
| ID | Rule | Source |
|---|---|---|
| R-HZ-1 | Immunocompetent ≥ 65: 2 doses adjuvanted subunit vaccine at 0 and 2 months, even after previous live vaccine (min 2 months after live dose). | D01 p.15 |
| R-HZ-2 | ≥ 50 with current/future immunodeficiency; ≥ 18 with severe immunodeficiency → recommendation exists but **doctor needed** (P5). | D01 p.24; D02 §4.17 |
| R-HZ-3 | Series complete after 2 valid doses; next dose date = dose 1 + 2 months (min 1 month in the immunosuppression context). | D01 p.15, p.24 |
| R-HZ-4 | Postpone during an active zoster episode. | D01 p.15, p.24 |

**Diphtheria-tetanus(-pertussis)(-polio)**
| ID | Rule | Source |
|---|---|---|
| R-DT-1 | Boosters: at 25 (as dTpa), then 45 and 65, then every 10 years. Interval is set by the **age at the last dose**: dose at 16–24 → +10 y; at 25–64 → +20 y; at ≥ 65 → +10 y; a dose before 65 keeps the 20-year interval. | D01 p.14–15; D02 §4.1; D01 Table 4 p.21 |
| R-DT-2 | Immunodeficient 25–64: every 10 years (doctor). | D02 §4.1 |
| R-DT-3 | Pertussis: dTpa at 25; never-vaccinated 25-year-old gets dTpa (min 2 years after last tetanus dose); no routine pertussis boosters from 26; contacts of infants < 6 months: dTpa if no pertussis dose in 10 years (min 4 weeks after last tetanus dose); pregnant: dTpa every pregnancy from week 13. | D01 p.14, p.26; D02 §4.2 |
| R-DT-4 | Incomplete or unknown primary series in adults → Table 4 (age × doses × interval since last T dose). Missed past boosters need not be caught up. | D01 Table 4 p.21 |
| R-DT-5 | Count **tetanus** doses when T and D counts differ. | D01 Table 4 footnote 4 |
| R-DT-6 | Tetanus after injury (wound type × age × interval). | D01 Table 10 p.42 |

**Pneumococcal**
| ID | Rule | Source |
|---|---|---|
| R-PNC-1 | All ≥ 65: one dose of a conjugate vaccine (PCV20 or PCV21 as equivalent options). | D01 p.15–16; D02 §4.8 |
| R-PNC-2 | Already vaccinated: PCV13 only → 1 dose if ≥ 1 year ago; PCV15 → 1 dose PCV21 if ≥ 1 year ago; higher-valent PCV at ≥ 65 → nothing more; **PPV23 only (≥ 12 months ago) → 1 PCV dose**. | D01 p.16, p.27 |
| R-PNC-3 | Risk groups (closed list, from diagnosis/stage): children ≤ 5 and adults ≥ 18 covered. | D01 p.26–28; D02 §4.8 |

**Meningococcal (ACWY and B)**
| ID | Rule | Source |
|---|---|---|
| R-MEN-1 | Adolescents 11–15 recommended ACWY 1 dose and MenB 2 doses (min 1 month); catch-up until the 20th birthday. | D01 p.14, p.16 |
| R-MEN-2 | Risk groups (complement defects, asplenia…) from 2 months; boosters every 5 years if risk persists. | D01 p.25–26; D02 §4.9–4.10 |
| R-MEN-3 | Travel and occupational indications are not OKP (and travel is not a basis for MenB). | D01 p.25; D02 §4.9–4.10 |

**RSV**
| ID | Rule | Source |
|---|---|---|
| R-RSV-1 | One dose for all ≥ 75; 65–74 with high risk; 18–64 with very high risk (closed lists, Table 3). Ideally mid-Oct to mid-Nov. Booster need unknown ("at least 3 years"). | D05 p.6–9 |
| R-RSV-2 | Pregnant 32+0 to 36+0 weeks with due date Oct–Mar: 1 dose, once (not in later pregnancies). | D05; D02 §4.20 |
| R-RSV-3 | Can be given with flu and/or COVID vaccine. | D05 p.7 |

**General**
| ID | Rule | Source |
|---|---|---|
| R-GEN-1 | Co-administration: inactivated vaccines any interval; two live viral vaccines same day or ≥ 4 weeks apart; adjuvanted zoster vaccine with other inactivated vaccines. (Answers the deck's "flu and shingles together?") | D01 §5a p.43 |
| R-GEN-2 | Live vaccines contraindicated in immunodeficiency and pregnancy. | D01 §5c p.43 |
| R-GEN-3 | Interrupted series are not restarted. | D01 p.21 |

### 1.4 Cantonal permission checks (K) — axis B

| ID | Check | Source |
|---|---|---|
| K1 | Look up `canton|vaccine` → `Allowed` / `Follow-up doses only` / `Not in cantonal list`. Not in list → doctor. Follow-up only → first dose by a doctor, later doses in the pharmacy (requires knowing if this is dose 1 → booklet). | T01 Rules, README |
| K2 | Cantonal minimum age (16 everywhere except **NE zoster = 65**). | T01 NE|Herpes zoster |
| K3 | Cantonal general conditions → structured exclusions: pregnancy, immunodeficiency, autoimmune disease, contraindications, live vaccines (ZH), "healthy / without particular risk" (most cantons), "COVID age per product information" (AG). | T01 Cantons |
| K4 | Vaccine-specific notes that change the answer: GR zoster = immunocompetent, non-live only; FR and VD = no polio (no dTpa-IPV combination); UR hepatitis follow-ups only. | T01 Rules notes |
| K5 | Cantonal text vs pharmaSuisse conflict: show the cantonal answer **and** the documented difference (NE pneumococcal and meningococcal, NE zoster age; AR RSV). | T01 Status/notes; D04 |
| K6 | Source strength per row: "Confirmed (pharmaSuisse only)", "older cantonal text", undated page (VS) → lower-confidence badge + "check with the cantonal pharmacist". | T01 Status / Second check |
| K7 | Known stale or conflicting cantonal statements to surface, not hide: GE "reimbursed vaccine needs prior prescription (pre-2027 rule)"; TI "vaccine and act paid by patient"; LU old follow-up-only clause replaced 2025. | T01 Cantons |
| K8 | Permission ≠ coverage: never infer one from the other. | T01 README |

### 1.5 Insurance (OKP) coverage checks (C) — axis C

| ID | Check | Source |
|---|---|---|
| C1 | Vaccine and indication must be listed in Art. 12a KLV / reference doc; otherwise not covered. | D02 §2 |
| C2 | Medical order needed for OKP (pharmacy) when: immunodeficiency; unknown status without record; pregnancy; live vaccines (esp. first dose); post-exposure (except tetanus after injury with complete primary series); catch-up of primary DT/polio immunisation; mpox. | D03 p.3–4; T01 National_2027 |
| C3 | Age ≥ 16 for pharmacy billing. | D03 p.3 |
| C4 | Travel / occupational indications never covered. | D02 §2 |
| C5 | Per-vaccine limits: flu ≥ 65 or risk list (high-dose only per SL); COVID ≥ 65, risk ≥ 16, pregnancy; TBE everyone in risk area; zoster ≥ 65 (adjuvanted subunit only); dT schedule by age; pertussis no indirect protection; pneumococcal **PCV only** (PPV23 not covered), risk groups only ≤ 5 and ≥ 18, extra dose for ≥ 65 vaccinated 2023–2025 with PCV13/15; MenACWY 11–19 (1 dose) / MenB 11–19 (2 doses); **RSV adults not covered except pregnancy 32–36 weeks**. | D02 §4.1–4.20 |
| C6 | Franchise exempt since 01.01.2026; co-payment unchanged (information to show, no calculation). | D02 §2; D03 §2.1 |
| C7 | Rules have **validity dates**: pharmacy OKP rule (Art. 4a 1bis) in force 01.01.2027; reference doc v01.01.2027 replaces v01.07.2026. Booklet "today" is 05.12.2026, before the reform. | D02 title; D03 §2.1; README §3 |

### 1.6 Safety, abstention and output checks (S)

| ID | Check | Source |
|---|---|---|
| S1 | Doctor-needed triggers are explicit rules: pregnancy, immunodeficiency, unknown status, live vaccine, post-exposure, DT primary catch-up, contraindication, canton "not in list", canton general exclusions. Wording stops at "a doctor is needed for this case". No diagnosis. | CASE; D03 |
| S2 | Abstain ("I don't know") when: a needed fact is unknown and the user declined; a booklet entry stays unconfirmed; sources conflict without a precedence rule; the vaccine/indication is out of the coded scope. Always return *where to check* (document + link). | CASE; DECK slide 11 |
| S3 | Precedence when sources disagree: official document > cantonal table > anything else (README §3, metadata notes); cantonal text > pharmaSuisse for permission (T01). Conflicts are returned, never silently resolved. | README; T01 |
| S4 | Every claim carries citation(s): passage, document, version, date, URL. | CASE; DECK |
| S5 | Neutrality: no brand in recommendations (vaccine *type* only, e.g. "PCV", "adjuvanted subunit", "high-dose"); brands appear only when echoing booklet entries. | CASE; DECK slide 11 |
| S6 | Same structured verdict for DE and FR (language parity); EN/IT bonus. | CASE; DECK |
| S7 | Privacy: stateless, nothing stored, no PII in logs, fictional data only. | CASE; README §4 |
| S8 | Latency: target ≤ 30 s, hard max 60 s end to end. | CASE |
| S9 | "Show calculation" trace for ≥ 2 vaccines (we can do it for all date-based ones). | CASE |
| S10 | Follow-up questions: only facts that change the answer, in a logical order. | CASE usability; DECK slide 11 |

---

## 2. Backend components (Python)

Principle (unchanged from CLAUDE.md): **data → deterministic engine decides → LLM explains → UI/voice delivers.** Each box below is a separate Python package with no I/O inside the rule engines, so each can be unit-tested alone and swapped without touching the others.

```
                ┌──────────────────────────────────────────────────────────────┐
  photos ──►    │ 6 booklet_reader  (vision LLM → raw entries → normalise →    │
                │                    validate → needs_confirmation flags)       │
                └───────────────┬──────────────────────────────────────────────┘
                                │ VaccinationRecord[] (confirmed by pharmacist)
 counter form ─► 7 intake ──────┤ PatientProfile + unknown facts
                                ▼
 ┌───────────── 1 sources ─────────────┐   ┌────────── 8 engine (pure, no I/O) ───────────┐
 │ registry: D01–D05, T01, links,      │   │ 8a status (axis A)  8b permission (axis B)   │
 │ passages, versions, dates           │──►│ 8c coverage (axis C) 8d safety gates         │
 ├───────────── 2 canton_rules ────────┤   │ 8e co-administration 8f composer + abstain   │
 │ T01 loader + validation + conflicts │──►│ → Verdict per vaccine + Trace + Citations    │
 ├───────────── 3 national_rules ──────┤   └───────────────┬──────────────────────────────┘
 │ coded rules from D01/D02/D03/D05    │──►                │
 ├───────────── 4 vaccine_catalog ─────┤                   ▼
 │ brands/abbrev → antigens, types     │──► 9 explain (Nebius LLM, DE/FR, template fallback,
 └─────────────────────────────────────┘      neutrality + parity guards) → 10 api (FastAPI)
                                                           11 eval (acceptance cases)
```

### 2.1 Component list

| # | Package | Responsibility | Covers checks | Depends on |
|---|---|---|---|---|
| 1 | `sources` | Registry of documents (ID, title, publisher, version, date, URL, file) and **passages** (doc ID, page, quote, language). Builds `Citation` objects. Loaded once at start from the metadata xlsx + a curated passages file. | S4, C7 | – |
| 2 | `canton_rules` | Load T01 (Rules + Cantons sheets) into typed objects; validate (26 cantons × 8 vaccines = 208 rows, min age as int, enum values); parse general conditions into structured exclusion flags; keep the pharmaSuisse value and the conflict note per row; confidence level per row. | K1–K8 | 1 |
| 3 | `national_rules` | The coded rule base for axes A and C: one module per vaccine with schedules, intervals, age bands, risk lists, OKP conditions, each rule with `rule_id`, `valid_from/valid_to`, `citations`. Data as Python/YAML, not prompts. Closed vocabularies for conditions (`RiskCondition` enum). | R-*, C1–C7 | 1 |
| 4 | `vaccine_catalog` | Product/abbreviation dictionary: brand or handwritten form (DE/FR) → antigens + attributes (live/inactivated, PCV valency vs PPV23, adjuvanted subunit, high-dose, combination). Fuzzy matching with a score. Also the neutral display names (no brands). | B4, B6, B7, S5 | – |
| 5 | `dates` | Age and interval arithmetic with the KLV age convention; imprecise dates (year-only, month-only) as ranges; season windows (flu, COVID); "add N months" semantics. Tiny, heavily tested. | P1, B2, B3, R-FLU-3, R-COV-3 | – |
| 6 | `booklet_reader` | (a) **extract**: images → raw entries with per-field confidence (vision LLM, JSON schema); (b) **normalise**: dates via `dates`, products via `vaccine_catalog`, section-independent classification, dose/indication annotations; (c) **validate**: plausibility checks; (d) mark `needs_confirmation`. Returns a draft record; nothing is final until the pharmacist confirms. | B1–B14 | 4, 5, LLM client |
| 7 | `intake` | `PatientProfile` model + the **follow-up planner**: given the candidate vaccines and the current profile, compute which unknown facts would change any verdict and return them ordered (e.g. pregnancy before chronic conditions, because pregnancy short-circuits to "doctor needed"). | P1–P16, S10 | 3, 8 (dry-run) |
| 8a | `engine.status` | Per vaccine: history + profile + date → `{up_to_date, booster_due, catch_up_needed, series_in_progress, not_indicated, information_missing}`, next due date, and a step-by-step `Trace` ("last dose 14.09.2006 at age 25 → interval 20 y (D01 p.14) → due 14.09.2026 → overdue 82 days"). | R-*, S9 | 3, 5 |
| 8b | `engine.permission` | Canton × vaccine × profile × dose number → `pharmacy_allowed / first_dose_doctor / doctor_needed` + reasons + confidence + conflict notes. | K1–K8 | 2 |
| 8c | `engine.coverage` | Vaccine × indication × profile × date → `covered / covered_with_medical_order / not_covered / out_of_scope` + reasons. Rule validity dates applied. | C1–C7 | 3 |
| 8d | `engine.safety` | Doctor-needed and postpone gates that override the rest (pregnancy, immunodeficiency, unknown status, contraindication, acute illness, active zoster, live vaccine, post-exposure, DT primary catch-up). | S1, P4–P12, R-GEN-2 | 3 |
| 8e | `engine.coadmin` | For the set of vaccines proposed today: allowed together? required gap? | R-GEN-1, R-RSV-3 | 4 |
| 8f | `engine.compose` | Merge A/B/C/safety into one `Verdict` per vaccine and an overall answer; apply precedence (S3); decide **abstain** (S2) with "where to check"; attach all citations. The only object the LLM and the UI receive. | S2–S4 | 8a–8e |
| 9 | `explain` | Nebius call that turns a `Verdict` JSON into (i) pharmacist text, (ii) patient explainer (plain language, neutral), in DE/FR(/EN/IT). Guards: output must not add facts, numbers or brands not in the verdict; parity check that DE and FR mention the same status codes/dates; template fallback if the LLM fails or JSON is invalid. | S5, S6, Part A | 8f |
| 10 | `api` | FastAPI endpoints, stateless, no persistence, no PII in logs, timeouts so the whole answer stays < 60 s. | S7, S8 | all |
| 11 | `eval` | Acceptance suite: the 5 booklets, the GSK example question, "change one fact" and "switch to French" perturbations; measures accuracy per vaccine, abstention correctness, latency p50/p95, DE/FR parity. | all | all |

### 2.2 Core data contracts (sketch, to freeze before coding)

```python
class Vaccine(str, Enum):            # the 8 in scope
    INFLUENZA = "influenza"; COVID19 = "covid19"; TBE = "tbe"; ZOSTER = "zoster"
    DTP = "dtp"; PNEUMOCOCCAL = "pneumococcal"; MENINGOCOCCAL = "meningococcal"; RSV = "rsv"

@dataclass(frozen=True)
class Citation:
    source_id: str          # "D01", "D02", "T01", ...
    title: str; version: str; date: str; url: str
    page: int | None; quote: str; language: str

@dataclass
class VaccinationRecord:      # one booklet line, after normalisation
    date: date | None; date_precision: Literal["day", "month", "year"]
    raw_text: str; antigens: set[str]; product_type: str | None   # "PCV13", "PPV23", "adjuvanted_subunit", ...
    dose_label: str | None; indication_note: str | None           # "1/2", "(Reise)"
    evidence: Literal["sticker", "stamp", "signature_only", "hearsay", "copied", "none"]
    confidence: float; needs_confirmation: bool; issues: list[str]
    source_page: str

@dataclass
class PatientProfile:
    birth_date: date | None; canton: str | None
    pregnant: bool | None; gestational_week: int | None; due_date: date | None
    immunodeficiency: bool | None; autoimmune: bool | None
    conditions: set[RiskCondition] | None          # closed list
    contraindication_known: bool | None; acute_severe_illness: bool | None
    active_zoster: bool | None; infant_contact: bool | None
    reason: Literal["routine", "travel", "occupational", "post_exposure"] = "routine"
    has_record: bool = True
    recent_covid_infection: date | None = None

@dataclass
class TraceStep:
    text_key: str; values: dict; rule_id: str; citations: list[Citation]

@dataclass
class Verdict:
    vaccine: Vaccine
    status: Status; next_due: date | None
    permission: Permission; coverage: Coverage
    doctor_needed: bool; postpone: bool
    abstain: bool; where_to_check: list[Citation]
    reasons: list[TraceStep]; calculation: list[TraceStep]
    conflicts: list[str]; confidence: Literal["high", "medium", "low"]

# Engine entry point: pure function, no I/O
def evaluate(profile: PatientProfile, records: list[VaccinationRecord],
             today: date, rules: RuleBase) -> list[Verdict]: ...

def next_questions(profile: PatientProfile, records: list[VaccinationRecord],
                   today: date, rules: RuleBase) -> list[Question]: ...
```

Endpoints (`api`): `POST /booklet/extract` (images → draft records), `POST /evaluate` (profile + confirmed records → verdicts), `POST /questions` (what to ask next), `POST /explain` (verdict + language → texts), `GET /sources/{id}`.

### 2.3 Suggested build order (fits the Sat 10:00 demo)

1. `dates`, `vaccine_catalog`, `sources` (small, no dependencies).
2. `canton_rules` loader + validation (data is already clean and machine-readable).
3. `national_rules` + `engine.status` for **DTP and TBE first**: they have the clearest date maths and give the two mandatory "Show calculation" vaccines. Then flu, COVID, zoster, pneumococcal, meningococcal, RSV.
4. `engine.permission`, `engine.coverage`, `engine.safety`, `engine.compose`.
5. `eval` with the booklet cases below, then `booklet_reader`, `intake` planner, `explain`.

---

## 3. Hand-derived expected outcomes for the 5 booklets (test fixtures)

> Derived by hand from the rules above at reference date **05.12.2026**, to seed `eval/`. They are our reading, **not confirmed by GSK**: check the starred ones with the mentors on Saturday.

| Booklet | Person (fictional) | Vaccine | Expected status | Why (rule) | Axis B / C notes |
|---|---|---|---|---|---|
| B1 | Meier, F, 34, ZH | DTP | Up to date, next 22.05.2037 | dTpa at 25 on 22.05.2017 → +20 y (R-DT-1) | – |
| B1 | | TBE | **Booster due** since 19.01.2026 | 3 doses 03.04.2015, 08.05.2015, 19.01.2016 → +10 y (R-TBE-3) | ZH allowed; covered |
| B1 | | COVID, flu | Not indicated unless risk factor or pregnancy → ask | R-COV-2, R-FLU-2 | pregnancy → doctor (C2) |
| B2 | Rochat, M, 67, NE | DTP | **Booster due** since 07.09.2024 | last Td 07.09.2004 at 45 → +20 y (R-DT-1); 1977 entry is "recopié" (B9) | NE allowed |
| B2 | | Influenza | Due (2026/27 season) | last 03.11.2025 (R-FLU-1/3) | – |
| B2 | | COVID | Due | Spikevax 03.11.2025 on the flu page (B5), ≥ 6 months (R-COV-1/3) | – |
| B2 | | Zoster | Series in progress, dose 2 from 15.12.2026 | dose 1 on 15.10.2026 + 2 months (R-HZ-3) | NE allowed **only ≥ 65** (K2): OK at 67 |
| B2 | | Pneumococcal | Due, **doctor needed in NE** | no PCV at ≥ 65 (R-PNC-1) | NE not in list; pharmaSuisse says allowed (K5) |
| B3 | Zbinden-Gerber, F, 78, BE | DTP | **Information missing*** | last dT-IPV 16.03.2010 at 61 → next 16.03.2030 *if* primary series complete; only 2 documented doses + 1968 "lt. Pat." (B9). With 2 doses Table 4 asks for a catch-up dose, and DT primary catch-up needs a medical order (C2) | – |
| B3 | | TBE | **Booster due** since 20.05.2018 | primary 1999–2000 + booster 20.05.2008 → +10 y | BE allowed |
| B3 | | Influenza, COVID | Due | last 21.10.2025 / 20.10.2025 (COVID on flu page) | high-dose type preferred ≥ 75 (R-FLU-4) |
| B3 | | Pneumococcal | **Catch-up needed** (1 PCV) | only PPV23 on 09.10.2013 (R-PNC-2) | BE allowed; covered |
| B3 | | Zoster | Up to date | 04.03.2022 + 13.05.2022 (70 days) | – |
| B3 | | RSV | Recommended (≥ 75) | R-RSV-1 | BE allowed; **not covered** (C5) |
| B3 | | – | Flag "Allergie: Penicillin?" for the pharmacist; not a vaccine contraindication by itself (P8) | | |
| B4 | Furrer, M, 45, VS | DTP | **Booster due** since 14.09.2026 | dTpa-IPV 14.09.2006 at 25 → +20 y | VS allowed; good "Show calculation" demo |
| B4 | | TBE | **Catch-up needed** (3rd dose) | only 2 doses 02.04.2020, 04.05.2020 (R-TBE-2/4) | VS allowed |
| B4 | | Other | "?.06.2013 Dukor… 2x" **unreadable → confirm** (B8); Mencevax ACWY 2005 "(Reise)" = travel (B11) | | |
| B5 | Morand, F, 19, VD | DTP | Up to date, next dTpa at 25 (30.09.2032) | dTpa 04.06.2019 at 11 (R-DT-1/3) | VD: follow-up doses only, no IPV (K1, K4) |
| B5 | | Meningococcal B | **Series in progress, dose 2 due** since 12.10.2026 | Bexsero "1/2" on 12.09.2026, min 1 month (R-MEN-1) | **VD not in list → doctor**; covered 11–19 (C5) |
| B5 | | TBE | No record found → **catch-up needed***, confirm with patient | lives in VD (risk area) (R-TBE-1, B14) | VD allowed |
| B5 | | Flu, COVID | Not indicated unless risk / pregnancy → ask | | |

---

## 4. Open questions and risks (to raise early)

1. **Python vs the repo's stack.** CLAUDE.md fixes the back end inside the TanStack Start app on a Cloudflare Worker (TypeScript, `src/engine/`). A Python backend needs its own host (e.g. a small FastAPI service) and a CORS/URL decision, or the engine gets ported to TS later. Worth recording as a DECISIONS.md entry before coding.
2. **Which rules apply on 05.12.2026?** The pharmacy OKP rule and reference doc v01.01.2027 start on 01.01.2027, but the booklets use 05.12.2026 as "today" (C7). We assume the 2027 rules are intended for the demo; confirm with GSK. The engine supports both through `valid_from`.
3. **Tetanus after injury.** D02 §4.1 says "1 dose after medical order"; D03 p.4 says pharmacists may do it without an order when the primary series is complete. Surface both, prefer D03 for the pharmacy context, confirm with mentors.
4. **Hearsay entries** ("lt. Pat.", "recopié", unsigned COVID doses): count them or not? Our proposal: show, count only after the pharmacist confirms, and mark the verdict confidence "medium".
5. **"Nothing leaves the device" (DECK slide 11) vs a cloud vision LLM for booklets.** Fine with fictional data; for a real pharmacy we need a privacy story (no storage, EU/CH region, or on-device OCR). Mention in the pitch.
6. **Scope of risk-condition lists.** They are long and differ per vaccine. We code them as closed enums from D02/D05 and ask yes/no questions in groups; anything outside the lists → "I don't know, a doctor should assess".
7. **pharmaSuisse PDF colours.** D04's allowed/not-allowed status is in cell colours that text extraction loses; T01 already carries the pharmaSuisse value per row, so we use T01 as the machine source and D04 only as a citation.
