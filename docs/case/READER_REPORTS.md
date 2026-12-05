# Reader: cantons

# Reader report: cantonal and pharmacy permissions

Files read: the scratchpad dumps in `/private/tmp/claude-501/s/383395123983/scratchpad/gsk/` (all 208 Rules rows, Overview, Cantons, National_2027, README sheet, metadata Sources and Notes, pharmaSuisse txt). I also checked the original xlsx files in read-only mode (unzipped into the scratchpad) and rendered the pharmaSuisse PDF to read its cell colours. The text dump loses those colours, and the colours carry the allowed / not-allowed information.

**Row references.** "Rules row N" is the Excel row and also the CSV line number (row 1 is the header). The same is true for Cantons, National_2027, README, Sources and Notes. **Overview is the exception:** Excel row 28 is blank and the CSV export drops it, so the Excel count rows are 29–31 while the CSV lines are 28–30.

---

## 1. Workbook `02_Cantonal_table.xlsx`: structure

| Sheet | Excel range | Content |
|---|---|---|
| README | A1:A22 | One text column (freeze date, scope, value labels, warnings) |
| Overview | A1:K31 | One row per canton (rows 2–27), blank row 28, count rows 29–31 |
| Rules | A1:M209 | 208 rows = 26 cantons × 8 vaccines. Autofilter on `'Rules'!$A$1:$M$209` |
| Cantons | A1:H27 | 26 cantons |
| National_2027 | A1:C9 | 8 topic rows |

### Exact headers (copied)
- **Overview:** `Canton, Canton name, Influenza, COVID-19, TBE (FSME), Herpes zoster (shingles), Diphtheria-tetanus-pertussis booster (± polio), Pneumococcal, Meningococcal, RSV, Overall status`
- **Rules:** `Key, Canton, Canton name, Vaccine, Pharmacist may vaccinate, Min. age, Prescription needed, Vaccine-specific note, pharmaSuisse 11.11.2026, Status, Source, Source URL, Source date`
- **Cantons:** `Canton, Canton name, General conditions, Source, Source URL, Source date, Second check, Status`
- **National_2027:** `Topic, Rule from 01.01.2027, Source`

### Points that matter when parsing
- The 8 vaccine labels in Rules col D are spelled exactly like the Overview headers: `Influenza`, `COVID-19`, `TBE (FSME)`, `Herpes zoster (shingles)`, `Diphtheria-tetanus-pertussis booster (± polio)`, `Pneumococcal`, `Meningococcal`, `RSV`. Each appears 26 times.
- **Rules col A `Key` is a formula** (`=B2&"|"&D2`, i.e. `canton|vaccine`). **Every Overview cell C2:J27 is a formula** (`IFERROR(INDEX(Rules!$E$2:$E$209,MATCH($A2&"|"&C$1,Rules!$A$2:$A$209,0)),"")`). The counts in rows 29–31 are `COUNTIF` formulas.
  - Cached values are present, but the workbook sets `fullCalcOnLoad="1"`.
  - Recommendation: **parse Rules only**, rebuild the key from cols B and D, and treat Overview as a check. If you use openpyxl, load with `data_only=True`.
- `Min. age` is stored as **text** (inline strings `"16"` and `"65"`, or empty), not as a number.
- Source / Source URL / Source date in Rules are **the same for all 8 rows of a canton** and equal the Cantons sheet exactly (0 mismatches over 208 rows). Rules adds no per-row source.
- Source URLs are plain text in the cantonal table (no Excel hyperlinks). In `04_Sources_metadata.xlsx`, col J does have hyperlinks.
- Overview col K `Overall status` equals Cantons col H `Status` for all 26 cantons (checked mechanically).

## 2. Code meanings

**What README p1 L48 says.** `00_README.pdf` p1 L48 says: "Y = allowed in pharmacies, N = not in the cantonal list, F = follow-up doses only".

**What the file actually contains.** The xlsx has **no Y/N/F letters.** It uses three full labels. Their meanings come from the README sheet, rows 13–15.

| Label in file (Rules col E, Rules col I, Overview) | Code (from 00_README p1) | Meaning (README sheet) | Linked `Prescription needed` value (Rules col G) | Count in col E |
|---|---|---|---|---|
| `Allowed` | Y | "the cantonal text allows pharmacists to give this vaccine without a medical prescription (subject to the canton's general conditions)" (row 13) | `No, if the canton's general conditions are met (see Cantons)` | 171 |
| `Not in cantonal list` | N | "the canton's list does not include it: a doctor is needed" (row 14) | `Yes, doctor only` | 32 |
| `Follow-up doses only` | F | "first dose must be given by a doctor" (row 15) | `Yes for the first dose (doctor)` | 5 |

- Cols E and G line up one-to-one in all 208 rows (171 / 32 / 5).
- Col I (`pharmaSuisse 11.11.2026`) uses the same three labels: 173 Allowed, 30 Not in cantonal list, 5 Follow-up.

**How the other fields are expressed**
- **Min. age:** `"16"` on 175 rows, `"65"` on 1 row (NE zoster, row 101), empty on all 32 `Not in cantonal list` rows. The README sheet row 4 says this is the cantonal minimum for pharmacy vaccination, not the target group ("Who should get a vaccine … is defined in the Swiss vaccination plan").
- **Conditions:**
  - Canton-level free text sits in Cantons col C `General conditions` (pregnancy, immunodeficiency, autoimmune disease, live vaccines, and so on).
  - Row-level free text sits in Rules col H `Vaccine-specific note` (often empty).
  - None of this is structured; a script can only copy it, or keyword-tag it.
- **Medical order:** Rules col G (three fixed strings, see the table above).
- **Status values** (Rules col J; Cantons col H uses the first five):

| Status | Rows |
|---|---|
| `Confirmed` | 64 |
| `Confirmed (cantonal text + pharmaSuisse)` | 61 |
| `Confirmed (pharmaSuisse only)` | 58 |
| `Confirmed (older cantonal text + pharmaSuisse)` | 14 |
| `Confirmed (cantonal text prevails over pharmaSuisse)` | 8 |
| `Confirmed (pharmaSuisse; cantonal text is general)` | 3 |

- **Source date** comes in mixed formats, so the parser must handle several shapes:
  - `dd.mm.yyyy`
  - `05.2026`
  - `06.2026 (v5.0)`
  - `2024`
  - `21.12.2023 (in force 01.01.2024)`
  - `Undated page (checked 02.12.2026)`
- **Overview count rows (Excel 29–31)**, in vaccine order Infl, COVID, TBE, Zoster, dTp, Pneumo, Mening, RSV:

| | Infl | COVID | TBE | Zoster | dTp | Pneumo | Mening | RSV |
|---|---|---|---|---|---|---|---|---|
| Allowed | 26 | 26 | 26 | 22 | 23 | 19 | 18 | 11 |
| Follow-up doses only | 0 | 0 | 0 | 1 | 2 | 1 | 1 | 0 |
| Not in cantonal list | 0 | 0 | 0 | 3 | 1 | 6 | 7 | 15 |

## 3. Per-canton facts (Cantons sheet)

General conditions, in short. Every row is a quote or a close paraphrase of Cantons col C.
- **AG (row 2):** "Healthy persons who have completed their 16th year; no pregnant women; COVID-19 age per product information". Second check: list extended 01.03.2026.
- **AI, JU, NW, OW, SH, VD (rows 3, 12, 15, 16, 18, 24):**
  - Text: "Persons from 16 (pharmaSuisse). Cantonal general conditions not checked: assume healthy, non-pregnant persons."
  - The source is the pharmaSuisse PDF only. Second check: "no cantonal text found".
  - **The conditions for these 6 cantons are an assumption made by the table author.**
- **AR (row 4):** from 16, "national vaccination plan, non-live vaccines only"; excluded: contraindication, pregnancy (unless prescribed), immunodeficiency, autoimmune disease.
- **BE (row 5):** "Healthy persons from 16 (GesV Art. 19)". The vaccine list comes from the pharmacists' association, which Second check calls "(secondary)".
- **BL (row 6):** from 16; no pregnant persons.
- **BS (row 7):** all vaccinations in the Swiss plan, from 16. In force 5 days after publication of the decision of 21.04.2026.
- **FR (row 8):** "at least 16 without particular risk"; ordinance version 01.01.2024.
- **GE (row 9):** "if a vaccine is reimbursed, a prior doctor's prescription is needed (rule before the 2027 reform)".
- **GL (row 10):** 2020 rule. "Only the 2020 version found; may have been extended since."
- **GR (row 11):** at least 16 without particular vaccination risk; VOzGesG Art. 9, Stand 01.01.2025.
- **LU (row 13):** "Persons over 16 …; all vaccinations per current Swiss plan (since 01.05.2025)". The old "follow-up only" clause from the 2020 version was replaced.
- **NE (row 14):** at least 16, healthy. Arrêté of 05.09.2023, which differs from pharmaSuisse (see section 4).
- **SG (row 17):** from 16; excluded: contraindication, pregnancy, immunodeficiency, autoimmune disease. "Only 2021 version read; current law (Stand 01.01.2025) may add vaccines".
- **SO (row 19):** from 16, no vaccine-specific risk (in particular pregnancy).
- **SZ (row 20):** healthy, from 16; "first and follow-up doses; single or combination vaccines".
- **TG (row 21):** from 16, "with departmental permit".
- **TI (row 22):** excluded: under 16, pregnant women, immunocompromised. "Vaccine and act paid by patient". Sources are a 2024 report and a circular of 01.10.2024.
- **UR (row 23):** healthy, from 16; hepatitis follow-ups only if the first dose was given by a doctor.
- **VS (row 25):** at least 16; the page is undated (checked 02.12.2026).
- **ZG (row 26):** list of 21.12.2023, in force 01.01.2024.
- **ZH (row 27):** from 16. Not allowed: live vaccines, off-label use, contraindications, pregnancy (unless prescribed), immunodeficiency, autoimmune disease.

## 4. Rows that signal a conflict, an ambiguity or special handling (Rules sheet)

### 4a. Cantonal text differs from pharmaSuisse (Rules col E ≠ col I): 2 rows
- **Row 103 NE|Pneumococcal:** `Not in cantonal list` vs pharmaSuisse `Allowed`. Note: "Not on the cantonal list (arrêté 05.09.2023). The pharmaSuisse overview (11.11.2026) shows it as allowed; cantonal text prevails".
- **Row 104 NE|Meningococcal:** same pattern and same note.
- The pharmaSuisse PDF confirms both: the NE row is green for Meningokokken and Pneumokokken, and only RSV is red.

### 4b. Same status, different age vs pharmaSuisse: 1 row
- **Row 101 NE|Herpes zoster (shingles):** `Allowed`, Min. age **65**. Note: "Only persons over 65 (arrêté 05.09.2023); pharmaSuisse overview shows no age limit, cantonal text prevails".
- In the pharmaSuisse PDF the age column shows 16 for every canton.
- **Ambiguity:** the text says "over 65", which could mean ≥65 or >65. The column stores 65.

### 4c. Status "cantonal text is general" (decision inferred from pharmaSuisse): 3 rows
- **Row 25 AR|RSV, row 161 TG|RSV, row 177 UR|RSV:** all `Not in cantonal list`.
- Note: "The cantonal text only refers to the Swiss vaccination plan and does not name this vaccine; the pharmaSuisse overview (11.11.2026) lists it as not allowed. Treated as not allowed: refer to a doctor".
- Contrast: BE, BL, BS, LU, SO, VS, ZH have similar "per Swiss plan" wording, but their RSV is `Allowed`. The note there reads "Covered by the general cantonal rule … confirmed by pharmaSuisse". The result follows pharmaSuisse, not the wording.

### 4d. Follow-up doses only: 5 rows (all `Yes for the first dose (doctor)`, min. age 16)
- **Row 78 GR|dTp booster:** "All follow-up vaccinations per Swiss plan"
- **Row 79 GR|Pneumococcal:** "Only follow-up doses; first dose by a doctor"
- **Row 80 GR|Meningococcal:** "Only via 'all follow-up vaccinations per Swiss plan'; first dose by a doctor"
- **Row 181 VD|Herpes zoster:** "From pharmaSuisse overview only"
- **Row 182 VD|dTp booster:** "From pharmaSuisse overview only. Polio (IPV) not allowed in this canton: no dTpa-IPV combination"
- Related, **row 81 GR|RSV** = `Not in cantonal list`. Note: "Not named in Art. 9 (RSV is a single dose, so the follow-up rule does not apply)".
- Related, **row 77 GR|Herpes zoster** = `Allowed` (not follow-up). Note: "Immunocompetent persons, non-live vaccine only". pharmaSuisse agrees: green with no asterisk.

### 4e. Partial combination (polio component not allowed): 2 rows
- **Row 54 FR|dTp booster:** `Allowed`. "Ordinance names tetanus vaccines; pharmaSuisse overview confirms dTpa allowed. Polio (IPV) not allowed in this canton: no dTpa-IPV combination".
- **Row 182 VD|dTp booster:** same IPV remark (see 4d).
- In the pharmaSuisse PDF, IPV is red for FR, GL and VD. GL's dTpa is red too (row 70 GL|dTp = `Not in cantonal list`).
- The table merges dTpa and IPV into one vaccine, `Diphtheria-tetanus-pertussis booster (± polio)`, so the "± polio" part is only in the note text.

### 4f. Product-dependent age: 1 row
- **Row 3 AG|COVID-19:** Min. age `16`, note "Age per product information". The same wording is in Cantons row 2.

### 4g. Weak or old evidence (special handling, not a conflict)
- **Status `Confirmed (pharmaSuisse only)`: 58 rows.**
  - All 8 rows of AI, JU, NW, OW, SH, VD (48 rows).
  - GL rows 67, 69, 70, 71 (COVID, zoster, dTp, pneumo).
  - SG rows 125, 127 (zoster, pneumo; "Not in 2021 list; From pharmaSuisse overview only").
  - TI rows 165, 167, 168, 169 (zoster, pneumo, mening, RSV).
- **Status `Confirmed (older cantonal text + pharmaSuisse)`: 14 rows.**
  - GL rows 66, 68, 72, 73.
  - SG rows 122, 123, 124, 126, 128, 129.
  - TI rows 162, 163, 164, 166.
- **Provenance mismatch: 10 rows.** These rows are marked "pharmaSuisse only" but their `Source`/`Source URL` cells point to the cantonal text, because the source columns are filled per canton:
  - GL rows 67, 69, 70, 71 → 2020 ordinance.
  - SG rows 125, 127 → 2021 Heilmittelverordnung.
  - TI rows 165, 167, 168, 169 → 2024 report.
  - The script should set source = D04 (pharmaSuisse) for these rows, or add D04 as a second source.
- **Wording that may be out of date:** "may have been extended since" (GL, Cantons row 10) and "current law … may add vaccines" (SG, row 17). The `Not in cantonal list` rows for GL and SG may be stale.
- **Possible staleness for NE:**
  - The cantonal arrêté is dated 05.09.2023, but its URL path contains `/2025-10/`, and pharmaSuisse (11.11.2026) shows pneumo and mening as allowed.
  - The table follows the cantonal text, as its own rule says (README sheet row 16).
  - Whether NE has a newer text: **unverified**.
- **Secondary source for BE:** Cantons row 5 says the vaccine list is "taken from pharmacists' association (secondary)".
- **Wording on the age threshold:**
  - AG, BS, SG, SO say "completed their 16th year".
  - LU says "over 16".
  - Most others say "from 16" or "at least 16".
  - Rules stores 16 everywhere. Whether "over 16" in LU means >16 is **unverified** (the LU legal text was not read).

### 4h. pharmaSuisse PDF vs Rules col I
- I read every cell for the 8 case vaccines in the rendered PDF (26 rows).
- Rules col I matches the PDF in all 208 cells. Asterisks (`* Nur Folgeimpfungen erlaubt`) map to `Follow-up doses only`.
- The PDF also covers vaccines outside the case scope (Hep A/B/AB, MMR, HPV, varicella, rabies), and shows "VD HPV `>27 Jahre`". These are not in the table.
- The PDF footnote under the rabies (Tollwut) column says only pre-exposure vaccination is allowed (out of scope).

## 5. Gaps vs National_2027 and the official documents

- **Timing.** The demo date is 05.12.2026 (00_README p2 L60). The National_2027 rules apply from 01.01.2027 (BAG Kommentar p4: "Diese Änderung tritt per 1. Januar 2027 in Kraft").
  - GE (Cantons row 9) says reimbursed vaccines need a prior prescription "(rule before the 2027 reform)".
  - TI (row 22) says "Vaccine and act paid by patient".
  - On the demo date, both pre-reform statements are still current.
- **Two separate questions.** The pharmacy permission and OKP payment are separate (README sheet row 21; National_2027 row 6: "A pharmacist can only bill what the canton allows: combine with Overview").
- **RSV:**
  - Pharmacies may give it in 11 cantons (Overview row 29).
  - But D02 (KLV Referenzdokument, p21, §4.20) says: "Keine Kostenübernahme der RSV-Impfung für erwachsene Personen … ausser für schwangere Personen in der 32 0/7–36 0/7 Schwangerschaftswoche".
  - D05 (RSV Bulletin, p11) says: "Per 2026 und bis auf weiteres nicht vergütet sind die RSV-Impfungen für nicht-schwangere Personen".
  - Pregnancy itself requires a medical order for OKP (National_2027 row 5), and many cantons exclude pregnant persons (AG, BL, SG, SO, TI; AR and ZH "unless prescribed").
  - Practical result: in a pharmacy, RSV is allowed in 11 cantons but is not OKP-reimbursed for non-pregnant adults. This combination should be a coded rule.
- **Missing from National_2027:** D02 p2 L91 says "Bei beruflichen und reisemedizinischen Indikationen erfolgt keine Kostenübernahme durch die OKP". The National_2027 sheet does not include this.
- **Inconsistent descriptions of the data pack:**
  - case_definition p3 L92 says "26 cantons and the 6 core vaccines".
  - 00_README p1 and the workbook say **8** vaccines.
  - 00_README p1 L48 describes Y/N/F codes that do not appear in the file.

## 6. National_2027 (verbatim, col B, with Topic)

All rows cite the BAG Kommentar (AS 2026 336) in col C, except row 8 (D02, chapter 2) and row 9 (URL only = L04).
- **Row 2 – What changes:** "Qualified pharmacists may give prophylactic vaccinations under Art. 12a KLV (vaccine + administration) and vaccination advice to insured persons aged 16+ at the expense of OKP, without a medical order, apart from some exceptions."
- **Row 3 – Examples named by BAG:** "Influenza, COVID-19, TBE (FSME), herpes zoster and various booster vaccinations."
- **Row 4 – Minimum age:** "16 years for cost coverage."
- **Row 5 – Medical order needed for OKP cost coverage:** "Immunodeficiency; unknown vaccination status without vaccination record; pregnancy; live vaccines (especially first dose); post-exposure vaccinations (except tetanus prophylaxis after injury with complete basic immunisation); catch-up of basic immunisation against diphtheria, tetanus and/or polio; mpox."
- **Row 6 – Role of the cantons:** "Cantons grant the authorisation to vaccinate and define which vaccinations it covers (Art. 24 para. 3 HMG). A pharmacist can only bill what the canton allows: combine with Overview."
- **Row 7 – Pharmacist qualification:** "Federal diploma from 2022 or valid FPH certificate 'Impfen und Blutentnahme'."
- **Row 8 – Franchise:** "Since 01.01.2026 vaccinations under Art. 12a KLV (and the related advice) are exempt from the franchise; the co-payment (Selbstbehalt) is unchanged."
- **Row 9 – Which indications are reimbursed:** "Defined in BAG 'Art. 12a KLV Referenzdokument Prophylaktische Impfungen' (version of 01.01.2027, replaces the version of 01.07.2026). Use it for per-vaccine OKP conditions."

**Checked against the originals**
- Row 5 matches the 7 bullets of the BAG Kommentar §2.1, p3–4. The German keywords are Immunschwäche, unbekannter Impfstatus, Schwangerschaft, Lebendimpfstoffe, Postexpositionelle Impfung with the tetanus exception, Nachholimpfungen der Grundimmunisierung, and Mpox.
- Rows 2–4 and 7 match Kommentar p3.
- Row 8 matches D02 p2 L89–90 and Kommentar p3.
- Parsing: col C has the form `<title>: <url>`, except row 9 which is a bare URL. Split on the last `: http`.

## 7. Metadata `04_Sources_metadata.xlsx`

**Sheet `Sources` (A1:K23, col J hyperlinked).** Headers: `ID, Folder, File name, Title, Publisher / author, Type, Language, Date / version, What it is used for, Source URL, Retrieved on`.
- **D01** (row 2): BAG_Schweizerischer_Impfplan_2026_DE.pdf. Publisher BAG / EKIF. "Stand Februar 2026". Use: who should get which vaccine, when, how many doses, boosters, catch-up rules.
- **D02** (row 3): KLV Art. 12a Referenzdokument. Publisher BAG. "Version of 01.01.2027 (replaces version of 01.07.2026)". Use: what OKP covers from 1.1.2027, including in pharmacies, and when a medical order is needed.
- **D03** (row 4): Kommentar KLV-Änderungen (AS 2026 336). Publisher BAG. "Amendment of 09.06.2026, published 24.06.2026". Use: explains the reform, the co-payment, and the exceptions that need a medical order.
- **D04** (row 5): pharmaSuisse "Erlaubte Impfungen in der Apotheke nach Kantonen". "Stand 11.11.2026". Use: second source for the cantonal table.
- **D05** (row 6): BAG Bulletin RSV 2026. Publisher BAG / EKIF. "Published 29.09.2026". Use: RSV recommendation and reimbursement status.
- **T01** (row 7): 02_Cantonal_table.xlsx. Author "START Global, based on cantonal law and pharmaSuisse". Language EN. "Freeze date 02.12.2026". URL cell: "Cantonal sources listed per row in sheet 'Rules'".
- **B1.1–B5.2** (rows 8–19): the fictional booklets, reference date 05.12.2026.
  - B1 is ZH (3 files), B2 is NE (2 files, FR), B3 is BE (3 files), B4 is VS (2 files), B5 is VD (2 files, FR).
  - Two of these cantons are exactly where the special rows are: NE (zoster 65+, pneumo and mening conflict) and VD (follow-up only for zoster and dTp, no IPV).
- **L01–L04** (rows 20–23): Infovac, Swissmedicinfo, BAG Impfplan web page, BAG Prophylaktische Impfungen web page (= the National_2027 row 9 URL). Date "Live".
- "Retrieved on" is 02.12.2026 for everything except the booklets (03.12.2026).

**Sheet `Notes` (A1:A8).**
- Row 6: "If a document and the cantonal table disagree, the official document prevails."
- Row 5: D01–D05 are unchanged copies of the publisher's files.

**Linking sources by URL.** URL matching links everything without manual work:
- The pharmaSuisse URL in Cantons rows 3, 12, 15, 16, 18, 24 is D04.
- The Kommentar URL in National_2027 rows 2–7 is D03.
- The row 8 URL is D02.
- The row 9 URL is L04.
- The 20 distinct cantonal legal texts have **no ID** in the metadata. A script must create them (for example `CANTON_AG`).

## 8. Rules a script can apply without an LLM

All of these depend only on column values. Counts were checked on the 208 rows.

| conflict type | test | rows |
|---|---|---|
| `cantonal_vs_pharmasuisse_status` | col E ≠ col I | 103, 104 |
| `cantonal_vs_pharmasuisse_age` | Min. age not in {"", "16"} (pharmaSuisse shows 16 for all cantons, D04) | 101 |
| `inferred_from_general_text` | Status == `Confirmed (pharmaSuisse; cantonal text is general)` | 25, 161, 177 |
| `follow_up_only` | col E == `Follow-up doses only` | 78, 79, 80, 181, 182 |
| `component_excluded` | note contains `no dTpa-IPV combination` | 54, 182 |
| `age_per_product` | note contains `Age per product information` | 3 |
| `single_secondary_source` | Status contains `pharmaSuisse only` | 58 rows |
| `older_cantonal_text` | Status contains `older cantonal text` | 14 rows |
| `provenance_mismatch` | Status contains `pharmaSuisse only` AND Source URL does not contain `pharmasuisse` | 67, 69, 70, 71, 125, 127, 165, 167, 168, 169 |
| `pre_reform_statement` (canton-level) | Cantons col C matches `/reimbursed|paid by patient/i` | GE (row 9), TI (row 22) |
| `assumed_general_conditions` (canton-level) | Cantons col C contains `not checked: assume` | AI, JU, NW, OW, SH, VD |

One rule needs a hand-written entry (it crosses two documents): **RSV is allowed in the canton but OKP does not pay** (D02 p21, D05 p11).


## JSON shapes

// ===== Mapping tables in the script (exact strings from the xlsx -> codes) =====
const VACCINE_ID = {
  "Influenza": "influenza",
  "COVID-19": "covid19",
  "TBE (FSME)": "tbe",
  "Herpes zoster (shingles)": "zoster",
  "Diphtheria-tetanus-pertussis booster (± polio)": "dtp_booster",
  "Pneumococcal": "pneumococcal",
  "Meningococcal": "meningococcal",
  "RSV": "rsv"
};
const PERMISSION_CODE = {            // 00_README p1 L48 + README sheet rows 13-15
  "Allowed": "Y",
  "Not in cantonal list": "N",
  "Follow-up doses only": "F"
};
const PRESCRIPTION = {
  "No, if the canton's general conditions are met (see Cantons)": "none_if_general_conditions",
  "Yes, doctor only": "doctor_only",
  "Yes for the first dose (doctor)": "doctor_first_dose"
};
const EVIDENCE = {
  "Confirmed": "cantonal_text",
  "Confirmed (cantonal text + pharmaSuisse)": "cantonal_text+pharmasuisse",
  "Confirmed (pharmaSuisse only)": "pharmasuisse_only",
  "Confirmed (older cantonal text + pharmaSuisse)": "older_cantonal_text+pharmasuisse",
  "Confirmed (cantonal text prevails over pharmaSuisse)": "cantonal_text_prevails",
  "Confirmed (pharmaSuisse; cantonal text is general)": "pharmasuisse_over_general_text"
};

// ===== TypeScript types =====
type Code = "Y" | "N" | "F";
interface Provenance { file: string; sheet: string; row: number; }        // Excel row
interface SourceDate { raw: string; date: string | null; precision: "day"|"month"|"year"|null; in_force: string | null; version: string | null; checked_on: string | null; }

interface CantonPermission {
  key: string;                    // `${canton}|${vaccine_id}`
  canton: string; canton_name: string;
  vaccine_id: string; vaccine_label: string;
  code: Code; label: string;      // raw col E
  first_dose_in_pharmacy: boolean;   // code === "Y"
  follow_up_in_pharmacy: boolean;    // code === "Y" || code === "F"
  min_age: number | null;         // parseInt(col F) or null
  prescription: "none_if_general_conditions" | "doctor_only" | "doctor_first_dose";
  prescription_raw: string;
  note: string | null;            // col H
  pharmasuisse: { code: Code; label: string; agrees: boolean };   // col I vs col E
  evidence: string; status_raw: string;                            // col J
  source_ids: string[];           // dedup by URL; add "D04" if evidence includes pharmasuisse_only and URL is not pharmaSuisse
  source_date: SourceDate;
  conflict_ids: string[];
  provenance: Provenance;
}
interface CantonInfo {
  canton: string; name: string; general_conditions: string;
  flags: { assumed_conditions: boolean; pre_reform_statement: boolean };   // keyword tests
  status: string; second_check: string; source_id: string; source_date: SourceDate;
  provenance: Provenance;
}
interface NationalRule {
  id: string; topic: string; rule_text: string; effective_from: string | null;
  source_id: string; source_raw: string; provenance: Provenance;
  items?: { id: string; text: string }[];   // row 5 split on "; " (strip final ".")
}
interface Source {
  id: string; title: string; publisher: string | null; type: string | null; language: string | null;
  date_version_raw: string; file: string | null; url: string | null; used_for: string | null;
  retrieved_on: string | null; origin: "metadata" | "synthesized_from_cantons_sheet";
  provenance: Provenance;
}
interface Conflict {
  id: string;
  type: "cantonal_vs_pharmasuisse_status" | "cantonal_vs_pharmasuisse_age" | "inferred_from_general_text"
      | "follow_up_only" | "component_excluded" | "age_per_product" | "single_secondary_source"
      | "older_cantonal_text" | "provenance_mismatch" | "pre_reform_statement" | "assumed_general_conditions"
      | "allowed_but_not_reimbursed";
  severity: "high" | "medium" | "info";
  key: string | null; canton: string; vaccine_id: string | null;
  values: { source_id: string; field: string; value: string }[];
  resolution: string;          // what the engine uses
  resolution_rule: string;     // where that rule is written
  note_raw: string | null;
  provenance: Provenance;
}

// Source-date parser: regexes tried in order
//   /^(\d{2})\.(\d{2})\.(\d{4})/ -> day | /^(\d{2})\.(\d{4})/ -> month | /^(\d{4})$/ -> year
//   /in force (\d{2}\.\d{2}\.\d{4})/ -> in_force | /\((v[\d.]+)\)/ -> version | /checked (\d{2}\.\d{2}\.\d{4})/ -> checked_on

// ===== Example 1: canton_permissions.json (3 real rows) =====
{
  "meta": { "file": "02_Cantonal_table.xlsx", "sheet": "Rules", "freeze_date": "2026-12-02", "rows": 208,
            "pharmasuisse_version": "2026-11-11", "precedence": "cantonal text prevails over pharmaSuisse (README sheet row 16)" },
  "permissions": {
    "NE|zoster": {
      "key": "NE|zoster", "canton": "NE", "canton_name": "Neuchâtel",
      "vaccine_id": "zoster", "vaccine_label": "Herpes zoster (shingles)",
      "code": "Y", "label": "Allowed", "first_dose_in_pharmacy": true, "follow_up_in_pharmacy": true,
      "min_age": 65,
      "prescription": "none_if_general_conditions",
      "prescription_raw": "No, if the canton's general conditions are met (see Cantons)",
      "note": "Only persons over 65 (arrêté 05.09.2023); pharmaSuisse overview shows no age limit, cantonal text prevails",
      "pharmasuisse": { "code": "Y", "label": "Allowed", "agrees": true },
      "evidence": "cantonal_text_prevails", "status_raw": "Confirmed (cantonal text prevails over pharmaSuisse)",
      "source_ids": ["CANTON_NE"],
      "source_date": { "raw": "05.09.2023", "date": "2023-09-05", "precision": "day", "in_force": null, "version": null, "checked_on": null },
      "conflict_ids": ["C-NE-zoster-age"],
      "provenance": { "file": "02_Cantonal_table.xlsx", "sheet": "Rules", "row": 101 }
    },
    "GR|pneumococcal": {
      "key": "GR|pneumococcal", "canton": "GR", "canton_name": "Graubünden",
      "vaccine_id": "pneumococcal", "vaccine_label": "Pneumococcal",
      "code": "F", "label": "Follow-up doses only", "first_dose_in_pharmacy": false, "follow_up_in_pharmacy": true,
      "min_age": 16,
      "prescription": "doctor_first_dose", "prescription_raw": "Yes for the first dose (doctor)",
      "note": "Only follow-up doses; first dose by a doctor",
      "pharmasuisse": { "code": "F", "label": "Follow-up doses only", "agrees": true },
      "evidence": "cantonal_text", "status_raw": "Confirmed",
      "source_ids": ["CANTON_GR"],
      "source_date": { "raw": "01.01.2025", "date": "2025-01-01", "precision": "day", "in_force": null, "version": null, "checked_on": null },
      "conflict_ids": ["C-GR-pneumococcal-followup"],
      "provenance": { "file": "02_Cantonal_table.xlsx", "sheet": "Rules", "row": 79 }
    },
    "AR|rsv": {
      "key": "AR|rsv", "canton": "AR", "canton_name": "Appenzell Ausserrhoden",
      "vaccine_id": "rsv", "vaccine_label": "RSV",
      "code": "N", "label": "Not in cantonal list", "first_dose_in_pharmacy": false, "follow_up_in_pharmacy": false,
      "min_age": null,
      "prescription": "doctor_only", "prescription_raw": "Yes, doctor only",
      "note": "The cantonal text only refers to the Swiss vaccination plan and does not name this vaccine; the pharmaSuisse overview (11.11.2026) lists it as not allowed. Treated as not allowed: refer to a doctor",
      "pharmasuisse": { "code": "N", "label": "Not in cantonal list", "agrees": true },
      "evidence": "pharmasuisse_over_general_text", "status_raw": "Confirmed (pharmaSuisse; cantonal text is general)",
      "source_ids": ["CANTON_AR", "D04"],
      "source_date": { "raw": "06.2026 (v5.0)", "date": "2026-06", "precision": "month", "in_force": null, "version": "v5.0", "checked_on": null },
      "conflict_ids": ["C-AR-rsv-general"],
      "provenance": { "file": "02_Cantonal_table.xlsx", "sheet": "Rules", "row": 25 }
    }
  }
}

// ===== Example 2: cantons.json (1 row) =====
{ "NE": { "canton": "NE", "name": "Neuchâtel",
  "general_conditions": "Persons at least 16 without particular risks (healthy).",
  "flags": { "assumed_conditions": false, "pre_reform_statement": false },
  "status": "Confirmed (cantonal text prevails over pharmaSuisse)",
  "second_check": "Cross-checked with second copy of the arrêté (ne.ch) and pharmaSuisse overview 11.11.2026, which differs on pneumococcal and meningococcal (shown as allowed) and shingles (no age limit); the cantonal text is used",
  "source_id": "CANTON_NE",
  "source_date": { "raw": "05.09.2023", "date": "2023-09-05", "precision": "day", "in_force": null, "version": null, "checked_on": null },
  "provenance": { "file": "02_Cantonal_table.xlsx", "sheet": "Cantons", "row": 14 } } }

// ===== Example 3: national_rules.json =====
[
  { "id": "N-min-age", "topic": "Minimum age", "rule_text": "16 years for cost coverage.",
    "effective_from": "2027-01-01", "source_id": "D03",
    "source_raw": "BAG – Kommentar zu den Änderungen der KLV vom 9. Juni 2026 (AS 2026 336): https://www.bag.admin.ch/dam/it/sd-web/hB7uwEMylr2J/Kommentar%20zu%20den%20%C3%84nderungen%20der%20KLV%20per%201.7.2026%20und%201.1.2027.pdf",
    "provenance": { "file": "02_Cantonal_table.xlsx", "sheet": "National_2027", "row": 4 } },
  { "id": "N-medical-order", "topic": "Medical order needed for OKP cost coverage",
    "rule_text": "Immunodeficiency; unknown vaccination status without vaccination record; pregnancy; live vaccines (especially first dose); post-exposure vaccinations (except tetanus prophylaxis after injury with complete basic immunisation); catch-up of basic immunisation against diphtheria, tetanus and/or polio; mpox.",
    "effective_from": "2027-01-01", "source_id": "D03", "source_raw": "BAG – Kommentar … (AS 2026 336): https://www.bag.admin.ch/dam/it/sd-web/hB7uwEMylr2J/…",
    "items": [
      { "id": "immunodeficiency", "text": "Immunodeficiency" },
      { "id": "unknown_status_no_record", "text": "unknown vaccination status without vaccination record" },
      { "id": "pregnancy", "text": "pregnancy" },
      { "id": "live_vaccine", "text": "live vaccines (especially first dose)" },
      { "id": "post_exposure", "text": "post-exposure vaccinations (except tetanus prophylaxis after injury with complete basic immunisation)" },
      { "id": "catch_up_basic_dtp_polio", "text": "catch-up of basic immunisation against diphtheria, tetanus and/or polio" },
      { "id": "mpox", "text": "mpox" }
    ],
    "provenance": { "file": "02_Cantonal_table.xlsx", "sheet": "National_2027", "row": 5 } },
  { "id": "N-franchise", "topic": "Franchise",
    "rule_text": "Since 01.01.2026 vaccinations under Art. 12a KLV (and the related advice) are exempt from the franchise; the co-payment (Selbstbehalt) is unchanged.",
    "effective_from": "2026-01-01", "source_id": "D02", "source_raw": "BAG – Referenzdokument Prophylaktische Impfungen vom 1. Januar 2027, chapter 2: https://www.bag.admin.ch/dam/de/sd-web/i47oc0NkmKhD/…",
    "provenance": { "file": "02_Cantonal_table.xlsx", "sheet": "National_2027", "row": 8 } }
]
// item ids come from a small hand-written list of 7 slugs, matched in order after splitting col B on "; ".
// effective_from: "2027-01-01" from the col B header "Rule from 01.01.2027". Override when the text starts with "Since dd.mm.yyyy".

// ===== Example 4: sources.json =====
[
  { "id": "D04", "title": "Erlaubte Impfungen in der Apotheke nach Kantonen", "publisher": "pharmaSuisse",
    "type": "Industry overview (PDF, 1 p.)", "language": "DE", "date_version_raw": "Stand 11.11.2026",
    "file": "01_Official_documents/pharmaSuisse_Erlaubte_Impfungen_Apotheke_Kantone_2026-11-11.pdf",
    "url": "https://pharmasuisse.org/system/files/media/documents/2026-11/261111_Erlaubte%20Impfungen%20in%20der%20Apotheke%20nach%20Kantonen.pdf",
    "used_for": "Overview of which vaccines pharmacies may give in each canton. Second source for the cantonal table.",
    "retrieved_on": "2026-12-02", "origin": "metadata",
    "provenance": { "file": "04_Sources_metadata.xlsx", "sheet": "Sources", "row": 5 } },
  { "id": "CANTON_NE", "title": "Arrêté fixant la liste des vaccins pouvant être administrés par les pharmaciens (05.09.2023)",
    "publisher": null, "type": null, "language": null, "date_version_raw": "05.09.2023", "file": null,
    "url": "https://www.ne.ch/sites/default/files/2025-10/ArreteCE_ListeVaccinsAutorises.pdf",
    "used_for": "Cantonal pharmacy vaccination permissions (NE)", "retrieved_on": null,
    "origin": "synthesized_from_cantons_sheet",
    "provenance": { "file": "02_Cantonal_table.xlsx", "sheet": "Cantons", "row": 14 } }
]
// Matching by URL: the pharmaSuisse URL used for AI/JU/NW/OW/SH/VD resolves to D04, the Kommentar URL to D03, the Referenzdokument URL to D02, and https://www.bag.admin.ch/de/prophylaktische-impfungen to L04.

// ===== Example 5: conflicts.json =====
[
  { "id": "C-NE-pneumococcal-status", "type": "cantonal_vs_pharmasuisse_status", "severity": "high",
    "key": "NE|pneumococcal", "canton": "NE", "vaccine_id": "pneumococcal",
    "values": [ { "source_id": "CANTON_NE", "field": "Pharmacist may vaccinate", "value": "Not in cantonal list" },
                { "source_id": "D04", "field": "pharmaSuisse 11.11.2026", "value": "Allowed" } ],
    "resolution": "N (doctor only)", "resolution_rule": "README sheet row 16: cantonal text is used",
    "note_raw": "Not on the cantonal list (arrêté 05.09.2023). The pharmaSuisse overview (11.11.2026) shows it as allowed; cantonal text prevails",
    "provenance": { "file": "02_Cantonal_table.xlsx", "sheet": "Rules", "row": 103 } },
  { "id": "C-NE-zoster-age", "type": "cantonal_vs_pharmasuisse_age", "severity": "high",
    "key": "NE|zoster", "canton": "NE", "vaccine_id": "zoster",
    "values": [ { "source_id": "CANTON_NE", "field": "Min. age", "value": "65" },
                { "source_id": "D04", "field": "Alter [Jahre]", "value": "16" } ],
    "resolution": "min_age 65", "resolution_rule": "README sheet row 16: cantonal text is used",
    "note_raw": "Only persons over 65 (arrêté 05.09.2023); pharmaSuisse overview shows no age limit, cantonal text prevails",
    "provenance": { "file": "02_Cantonal_table.xlsx", "sheet": "Rules", "row": 101 } },
  { "id": "C-VD-dtp_booster-component", "type": "component_excluded", "severity": "medium",
    "key": "VD|dtp_booster", "canton": "VD", "vaccine_id": "dtp_booster",
    "values": [ { "source_id": "D04", "field": "dTpa", "value": "Follow-up doses only" },
                { "source_id": "D04", "field": "IPV", "value": "nicht erlaubt" } ],
    "resolution": "F; no dTpa-IPV combination in pharmacy", "resolution_rule": "Rules col H note",
    "note_raw": "From pharmaSuisse overview only. Polio (IPV) not allowed in this canton: no dTpa-IPV combination",
    "provenance": { "file": "02_Cantonal_table.xlsx", "sheet": "Rules", "row": 182 } }
]


## Open questions
- Neuchâtel: the cantonal arrêté of 05.09.2023 leaves out pneumococcal and meningococcal (Rules rows 103-104), but pharmaSuisse (11.11.2026) shows both as allowed, and the arrêté's URL path says 2025-10. Is there a newer NE text? Should the tool show 'doctor only' (cantonal text, per the table rule) or flag the case as uncertain?
- Neuchâtel shingles (Rules row 101): does 'only persons over 65' mean 65 and older, or strictly older than 65? And should an 18-64 person in a shingles risk group in NE always be sent to a doctor?
- 00_README p1 says the Overview uses Y/N/F codes, but the xlsx contains 'Allowed' / 'Not in cantonal list' / 'Follow-up doses only'. Can you confirm these three labels are the complete value set and that the README codes are just shorthand?
- case_definition p3 says '26 cantons and the 6 core vaccines', while 00_README and the workbook say 8 vaccines. Which set will the jury test?
- The demo 'today' is 05.12.2026, but the National_2027 rules only apply from 01.01.2027. Should the tool apply the 2027 OKP rules (no medical order from 16+), or the rules valid today? Two cantonal texts are pre-reform: GE says a reimbursed vaccine needs a prior prescription, TI says the patient pays.
- 'Follow-up doses only' (GR dTp, pneumo, mening; VD zoster, dTp): what counts as the 'first dose'? Is a routine dTp booster in an adult with complete basic immunisation a follow-up dose that the pharmacy may give in GR and VD? Does a second zoster dose in VD need proof that a doctor gave the first?
- dTp ± polio: FR and VD do not allow the IPV component in pharmacies (Rules rows 54, 182). If the vaccination plan calls for a polio-containing booster, should the tool refer to a doctor, or suggest the dTpa-only booster?
- RSV: pharmacies may give it in 11 cantons, but D02 (p21) and the RSV bulletin (p11) say it is not reimbursed for non-pregnant adults. Pregnancy also needs a medical order for OKP, and several cantons exclude pregnant persons. Should the tool show 'allowed in pharmacy, self-pay'?
- AI, JU, NW, OW, SH, VD have no cantonal text, and their general conditions are described as 'not checked: assume healthy, non-pregnant persons'. Is that assumption acceptable for the demo, or should these cantons carry a visible 'lower confidence' label?
- AG COVID-19 (Rules row 3) says 'Age per product information' next to min. age 16. Which one should the engine enforce?
- GL (2020 text) and SG (2021 text) may have been extended since. Should their 'Not in cantonal list' rows (GL zoster, dTp, pneumo, mening, RSV; SG zoster, pneumo, mening, RSV) be shown as firm 'doctor only' or as 'possibly outdated'?
- Luzern's general conditions say 'persons over 16' while other cantons say 'from 16' or 'completed their 16th year'. Is LU's threshold the same 16-year cut-off as elsewhere?
- D02 p2 says occupational and travel indications are never paid by OKP, but the National_2027 sheet does not mention this. Should the counter assistant ask for the reason for vaccination (occupational / travel) before showing coverage?

# Reader: plan

# Map of vaccination rules for adults (16+): the 8 case vaccines

## 0. Sources and how to read them

- **D01 = Schweizerischer Impfplan 2026** (BAG/EKIF, "Stand Februar 2026"). The page numbers printed in the document match the PDF page index and the `\f` page breaks in the text dump. All "p." references below are D01 unless marked otherwise.
  - PDF: `/Users/sidahmedbouamama/Projects/deepsleep_start_hack_2026/docs/case/data/01_Official_documents/BAG_Schweizerischer_Impfplan_2026_DE.pdf`
  - Dump: `/private/tmp/claude-501/s/383395123983/scratchpad/gsk/BAG_Schweizerischer_Impfplan_2026_DE.txt`
- **D05 = BAG Bulletin "RSV, Update 2026"**, published 29.09.2026 (date from metadata__Sources.csv row D05; the bulletin header also says so). Web print, 12 pages. References are "Bull. p.X".
- I made one extra reading-order dump for the two-column pages. It is a scratch file: `/private/tmp/claude-501/s/383395123983/scratchpad/gsk_plain/impfplan.txt`.
- **How ages are counted (p8):** "Alter 12 Monate bedeutet ab 1. Geburtstag bis einen Tag vor dem Alter von 13 Monaten". "Bis zum 20. Geburtstag" therefore means age < 20.
- **Risk groups also get the routine vaccines** (p22): "Alle empfohlenen Basis- und ergänzenden Impfungen sind auch bei Risikogruppen zu berücksichtigen". Table 5 (p33) adds that when a person has several risks, each risk must be checked on its own.
- **Contraindications for every vaccine** (p43, §5c):
  - Anaphylaxis to an earlier dose or to a vaccine component.
  - Severe acute illness: postpone.
  - Live vaccines: not in immunodeficiency, and contraindicated in pregnancy.
  - Inactivated vaccines in pregnancy: no particular risk, but give them only with a clear indication.
  - Shingrix is an inactivated adjuvanted subunit vaccine (p15, p43). None of the 8 vaccines as recommended for adults is live; Zostavax is live but is not recommended (p15).
- **Spacing between vaccines** (p43 §5a): inactivated vaccines need no minimum gap. Shingrix can be given at the same time as other vaccines. RSV can be given at the same time as, before or after flu or COVID-19 (Bull. p7).
- **Anticoagulation** (p43 §5b): give IM with a 25G needle in the deltoid, compress for at least 2 minutes, do not aspirate.
- **Not in the Impfplan:**
  - Travel vaccines: these come from healthytravel.ch (p38 §3.3a).
  - Separate guidelines exist for malignancy, solid organ transplant (SOT), stem cell transplant (HSCT), asplenia and IMID (p32). If one of these applies, the system should refer the person to the specialist guideline or a doctor.

---

## 1. Influenza (seasonal)

**Where it is written**
- Table 1 p6, row "Influenza: jährlich", footnote 18 on p7.
- §1.5c p15: ≥ 65, ergänzende Impfung.
- §3.1e p24–25: risk groups, schedule and the high-dose vaccine.
- Table 5 p33–34, Influenza column.
- Table 8 p37: healthcare workers (BiG), contacts of infants < 6 months, family of high-risk persons, nursing homes, dialysis.
- §3.3b p38 and Table 9 p39 (BiG).
- Pregnancy: p32 ("gegen die Grippe (1., 2. oder 3. Trimester)") and Table 5b p34.

**What the decision needs**
- Age:
  - ≥ 65: recommended to everyone.
  - ≥ 75: high-dose vaccine preferred.
  - 65–74 with an additional risk factor: high-dose vaccine preferred.
- Chronic conditions (p25):
  - heart disease;
  - lung disease, especially asthma;
  - metabolic disorders that affect heart, lung or kidney function (for example diabetes, or morbid obesity with BMI ≥ 40);
  - neurological or musculoskeletal disease that affects heart, lung or kidney function;
  - liver disease (hepatopathy);
  - kidney failure;
  - asplenia or spleen dysfunction, including haemoglobinopathies;
  - immunodeficiency (HIV, cancer, immunosuppressive therapy).
- Pregnancy, or delivery in the last 4 weeks (p25).
- Living in a nursing home or a home for people with chronic illness (p25).
- Work or contact (p25):
  - medical, nursing and paramedical staff; staff of crèches, day care centres and old-age or nursing homes, including students and interns;
  - regular contact (family, private or work) with the risk persons above or with infants < 6 months;
  - regular or work contact with domestic poultry or wild birds.
- Anyone who wants to lower their risk "kann ... in Betracht gezogen werden" (p25).
- Today's date and the season, and whether a dose has already been given this season.

**Doses and boosters**
- Adults and children from 9 years: 1 dose, repeated every year (p25).
- Preferred timing is mid-October until the start of the flu wave (p15, p25).
- There is no booster beyond the yearly dose.

**Catch-up**
- None is defined. The Impfplan gives no hard end of season. Whether a dose is still recommended on 5 Dec 2026 is unverified (see the open questions).

**Doctor referral**
- Nothing specific to flu. The general contraindications in p43 apply.

**Key passages**
- p25: «Impfung jährlich wiederholen, vorzugsweise zwischen Mitte Oktober und dem Beginn der Grippewelle.»
- p7 footnote 18: «... ist der Hochdosis-Grippeimpfstoff vorzuziehen.» The text reads "≥ -75-Jährigen"; this is a typo in the source.

---

## 2. COVID-19

**Where it is written**
- Table 1 p6, row "Covid-19: jährlich" in the ≥ 65 column.
- §1.5e p16.
- §3.1k p29–30: risk list and the "Impfschemata" box on p30.
- Table 5 p33–34.
- Pregnancy: p32 and Table 5b p34.

**What the decision needs**
- Age ≥ 65.
- Age ≥ 16 with one of the conditions listed on p29 (right column):
  - Heart and blood vessels:
    - at least 2 cardiovascular risk factors, one of them diabetes or high blood pressure;
    - earlier stroke or symptomatic vasculopathy;
    - high blood pressure with end-organ damage, or high blood pressure that does not respond to treatment;
    - pulmonary arterial hypertension;
    - heart attack in the last 12 months, or chronic coronary syndrome with symptoms despite treatment;
    - heart failure NYHA II–IV with NT-proBNP > 125 pg/ml, or cardiomyopathy of any cause;
    - atrial fibrillation with CHA2DS2-VASc ≥ 2;
    - congenital heart disease, as judged by the treating cardiologist.
  - Lungs:
    - COPD GOLD II–IV;
    - emphysema;
    - uncontrolled asthma, especially severe asthma;
    - interstitial lung disease or lung fibrosis;
    - pulmonary vascular disease;
    - active sarcoidosis;
    - cystic fibrosis;
    - chronic lung infections;
    - ventilated patients;
    - severely reduced lung capacity.
  - Liver, kidney, metabolism:
    - liver cirrhosis;
    - chronic kidney failure with GFR < 60;
    - diabetes with late complications, or HbA1c ≥ 8 %;
    - BMI ≥ 35.
  - Weakened immune system:
    - cancer under treatment;
    - HSCT or SOT recipient, or on a transplant waiting list;
    - severe immunosuppression, including HIV with CD4 < 200/µl;
    - neutropenia < 1000/µl for at least 1 week;
    - lymphocytopenia < 200/µl;
    - hereditary immune defects;
    - immunosuppressive drugs (for example glucocorticoids > 20 mg/day prednisolone equivalent);
    - AL amyloidosis;
    - sickle cell disease.
- Trisomy 21 at age ≥ 16.
- Pregnancy in the 2nd or 3rd trimester.
- Date of the last COVID-19 dose, and date of the last confirmed infection.
- HSCT status.

**Doses and boosters**
- 1 dose, whatever the number of earlier doses or infections.
- At least 6 months after the last vaccination or the last confirmed infection.
- Repeated every year in autumn/winter, ideally mid-October to December (p16, p30). p29 says "zwischen Oktober und Dezember"; this is a small inconsistency inside the source.
- A vaccine adapted to the current variants is preferred.

**Catch-up**
- None.

**Doctor referral**
- After stem cell transplant: 3 doses plus 1 booster, with a delay in these cases:
  - GvHD grade III–IV;
  - anti-CD20 or other B-cell depletion in the last 6 months;
  - CAR-T therapy;
  - ATG or alemtuzumab.
- The timing should be set «in enger Zusammenarbeit mit dem betreuenden Spezialärztinnen und Spezialärzten» (p30).

**Key passages**
- p30: «Minimalabstand von 6 Monaten zur letzten Impfung oder bestätigten Covid-19-Infektion»
- p16: «Die Empfehlung gilt unabhängig von der Anzahl bereits erhaltener Impfdosen»

---

## 3. FSME / TBE

**Where it is written**
- §3.1a p22 only.
- Table 8 p37, row "Erwachsene und Kinder (im Allgemeinen ab 3 J.), die in einem Risikogebiet wohnen oder sich zeitweise dort aufhalten und Zecken-exponiert sind".
- FSME is **not** in Table 1. p6 notes that a separate public calendar "inklusive FSME" exists.

**What the decision needs**
- Where the person lives, or stays from time to time, in a risk area. The whole of Switzerland is a risk area except canton Ticino.
- Exposure to ticks. p22: «Eine Impfung erübrigt sich für Personen, welche kein Expositionsrisiko haben.»
- Age: generally from 3 years, so every adult qualifies on age.
- Number of doses already given, their dates, and the product. The gap between dose 2 and dose 3, and the dose strength, depend on the product licence.

**Doses and boosters**
- 3 doses at 0, 1 and 6–12 months. The gap between dose 2 and dose 3 follows the licence of the product used.
- Accelerated schedule: the gap between doses 1 and 2 can be shortened to 14 days, for both products available today.
- Booster every 10 years.

**Catch-up**
- The Impfplan does not cover an interrupted series or an overdue booster. Status: unverified (probably the product information).

**Doctor referral**
- None specific.

**Key passages**
- p22: «Die ganze Schweiz, mit Ausnahme des Kantons Tessin, gilt als FSME-Risikogebiet»
- p22: «Eine Auffrischimpfung wird alle 10 Jahre empfohlen.»

---

## 4. Herpes zoster (shingles)

**Where it is written**
- Table 1 p6, row HZ (≥ 65); footnote 17 p7 ("2 Dosen (Zeitpunkte 0 und 2 Monate) mit dem adjuvantierten Subunit-Impfstoff").
- §1.5b p15.
- §3.1d p24: risk groups.
- Table 5 p33–34, Herpes Zoster column. Marked for: COPD*, severe asthma, kidney failure*, diabetes affecting organs, neoplasia, transplants, autoimmune disease or drug immunosuppression, HIV (both CD4 strata), congenital immunodeficiency.
- p43: can be given at the same time as other vaccines.

**What the decision has to check, in three tiers**
1. **Age ≥ 65 and immunocompetent.** Applies whether or not the person had varicella or zoster before, and also after Zostavax.
2. **Age ≥ 50 with a current or future (especially cellular) immunodeficiency** linked to a raised, but not the highest, zoster risk (p24). Examples:
   - HIV;
   - end-stage kidney disease or dialysis;
   - biologics, azathioprine, low-dose methotrexate, low-dose corticosteroid maintenance;
   - rheumatoid arthritis, severe asthma or COPD, poorly controlled type 1 diabetes, other autoimmune diseases.
3. **Age ≥ 18 with severe immunodeficiency, or current or foreseeable strong immunosuppression** (p24). Examples:
   - before or during cytotoxic cancer therapy;
   - HSCT or SOT recipients;
   - JAK inhibitors or intensive immunosuppression;
   - HIV with CD4 < 200/µl or < 15 %.

**Other inputs**
- Shingrix doses already given, with dates.
- Zostavax given before, with date.
- An active zoster episode.
- Planned start date of chemotherapy or immunosuppression.
- No serology is needed (p15).

**Doses and boosters**
- Tiers 1 and 2: 2 doses at 0 and 2 months.
- Tier 3: 2 doses at 0 and (1–)2 months, the 2nd ideally within 6 months.
- During chemotherapy or immunosuppression the minimum gap is 1 month.
- After Zostavax: at least 2 months before the first Shingrix dose (p15).
- No booster is defined.

**Catch-up**
- If the 2nd dose is late, finish the series; do not restart. p24: «Wenn nicht anders möglich soll die Impfung mit einer 2. Dosis auch zu einem späteren Zeitpunkt komplettiert werden.»

**Doctor referral and postponement**
- Timing around treatment:
  - 1st dose ideally ≥ 2 weeks before chemotherapy starts;
  - ≥ 4 weeks before severe immunosuppression starts;
  - these dates need the treating physician.
- Active zoster: postpone until it has healed (p15, p24).
- All of tier 3 is in practice a specialist case.

**Key passages**
- p15: «Immunkompetente Personen im Alter von 65 Jahren und älter: 2 Dosen ... zu den Zeitpunkten 0 und 2 Monate.»
- p15: «Es ist nicht notwendig, vor der Impfung gegen Herpes Zoster serologisch die Immunität ... zu testen.»

---

## 5. dT / dTpa ± IPV (diphtheria, tetanus, pertussis ± polio)

**Where it is written**
- Table 1 p6, rows DTP and Polio; footnotes 13 and 14 on p7.
- §1.4a p14 (age 16–64).
- §1.5a p15 (age ≥ 65).
- Chapter 2 p16: catch-up for unvaccinated people by age at first dose. Bullets "11–25 Jahre" and "≥ 26 Jahre".
- Table 2 p18, with footnotes 5, 6, 7 on p19.
- §2.3 and **Table 4 p21**: incompletely vaccinated adults or unknown status.
- §3.1g p26: pregnancy and contacts of infants.
- §3.3b p38 and Table 9 p39 (BiG).
- §3.3c and **Table 10 p42**: tetanus prophylaxis after an injury.
- Table 11 p45: anti-tetanus toxoid < 100 IU/l = no protection, ≥ 100 = some protection, ≥ 1000 = long-term protection.
- dT vaccine shortage: p7 footnote 13, p16, p21. A plain dT vaccine is not available; use dTpa, dTpa-IPV or dT-IPV as the replacement guidance says.

**What the decision needs**
- Current age band: 16–24, 25, 26–64, ≥ 65.
- **Age at each earlier dose.** It sets the gap to the next booster.
- Number of tetanus doses on record. If the diphtheria and tetanus counts differ, use the tetanus count (Table 4 footnote 4).
- Age at the first dose: < 1 year, 1–6 years or > 6 years (the rows of Table 4).
- Time since the last tetanus-containing dose.
- Date of the last pertussis dose.
- Regular contact with infants < 6 months.
- Pregnancy and pregnancy week.
- Immunodeficiency.
- Healthcare worker (BiG).
- Travel or other diphtheria or polio exposure; laboratory work with polioviruses.
- Number of IPV doses.
- Unknown status, or "probably vaccinated but not documented".
- For the injury path: type of wound.

**Booster logic**
- Standard booster ages: 25 (dTpa), 45, 65, then every 10 years (p14, p15).
- The age when the booster is given sets the gap to the next one:
  - dose given at 16–24 → next in 10 years;
  - dose given at 25–64 → next in 20 years;
  - dose given at ≥ 65 → next in 10 years;
  - dose given before 65 → 20-year gap, even when the person turns 65 in between (p15).
- Immunodeficiency: dT every 10 years (p7 footnote 13).
- Risk situations (diphtheria exposure, endemic area, poor access to care) may justify shorter gaps, case by case (p7, p14).
- Boosters missed in the past do **not** need to be caught up (p19 footnote 5; Table 4 "**").

**Pertussis logic**
- One dTpa dose at age 25. A 25-year-old never vaccinated against pertussis also gets dTpa, at least 2 years after the last tetanus dose, or sooner in a risk situation (p14).
- From age 26: no routine pertussis boosters (p14).
- Any age, with regular contact with infants < 6 months: dTpa if the last pertussis vaccination, or a PCR/culture-confirmed infection, was more than 10 years ago. Minimum gap to the last tetanus vaccine: 4 weeks (p26; p7 footnote 14).
- Pregnancy: dTpa **in every pregnancy** from the 2nd trimester (week 13), ideally by week 26, possible up to 14 days before the due date. Given whatever the last pertussis dose was. Minimum gap: 4 weeks after a previous tetanus-containing vaccine (p26).
- BiG with regular infant contact: dTpa every 10 years (p38).

**IPV logic**
- Extra polio boosters only with exposure: travel to polio-endemic countries, or lab work with polioviruses (p19 footnote 7, p21 footnote 2).
- Unvaccinated people aged ≥ 11: 3 IPV doses at 0, 2 and 8 months (Table 2).

**Catch-up for unvaccinated people**
- Age 11–25: 0 (dTpa-IPV), 2 and 8 months (dT-IPV) (p16).
- Age ≥ 26: 0, 2 and 8 months with dT(pa)-IPV. The first dose is dTpa-IPV if there is contact with infants < 6 months (p16).
- Next booster after catch-up (Table 2 p18):
  - catch-up at 11–24 → booster at 25 (dTpa);
  - catch-up at 25 → booster at 45;
  - catch-up at 26–64 → booster at 65;
  - catch-up at ≥ 65 → every 10 years.

**Catch-up for incompletely vaccinated people (Table 4 p21)**
- Lookup on: age band × age at first dose × dose count × time since the last tetanus dose.
- Example, age 26–64, first dose < 1 year:
  - ≥ 6 doses: < 20 years since last dose → 0; ≥ 20 years → 1× dT;
  - 3 doses → 2× dT-IPV;
  - 0–2 doses → 3× dT-IPV.
- Example, age 25, ≥ 6 doses: < 2 years → 0; ≥ 2 years → 1× dTpa.
- Gaps: 2 doses at 0 and 6 months; 3 doses at 0, 2 and 8 months (Table 4 footnote 1).

**Unknown status (Table 4 footnote 3)**
- Give 1 dose: dT-IPV, or dTpa-IPV at age 25.
- Measure tetanus antibodies 4 weeks later and add 0, 1 or 2 doses.
- Alternative: treat the person as unvaccinated (3 doses).

**Doctor referral**
- Unknown status that needs serology (lab).
- Injury management (Table 10 p42):
  - Tetanus immunoglobulin for tetanus-prone wounds if < 3 doses, unknown status, or significant humoral immunodeficiency or immunosuppression.
  - Booster thresholds:

    | Age | Clean, superficial wound | High-risk wound |
    |---|---|---|
    | 16–25 | ≥ 10 years | ≥ 5 years |
    | 26–64 | ≥ 20 years | ≥ 10 years |
    | ≥ 65 | ≥ 10 years | ≥ 5 years |

  - Table 10 writes "≥", while the text on p42 says "mehr als".
- Travellers: go to healthytravel.ch.

**Key passages**
- p14: «Dabei bestimmt das Alter bei Verabreichung einer Auffrischimpfung das Intervall zur nächsten Impfung»
- p26: «in jeder Schwangerschaft ab dem 2. Trimenon (13. SSW) empfohlen, unabhängig vom Zeitpunkt der letzten Pertussis-Impfung»

---

## 6. Pneumococcal

**Where it is written**
- Table 1 p6, row Pneumokokken (PCV at ≥ 65); footnote 16 p7.
- "Neuerungen" point 4, p2.
- §1.5d p15–16, with the schedule box on p16.
- Chapter 2 p16; Table 2 p18 with footnote 13 p19.
- "Pneumokokken-Nachholimpfung bei ≥ 65-Jährigen", p19.
- §3.1h p26–28: risk list, schedules, vaccine choice by age, gaps.
- Table 5 p33–34.

**What the decision needs**
- Age band: 18–64 (risk groups only) or ≥ 65 (everyone).
- Risk condition, **with the stage or timing at which it starts to count** (p26–27):
  - heart failure NYHA III/IV, or worsening;
  - COPD GOLD 3, or worsening;
  - severe asthma (long or frequent oral steroids);
  - bronchiectasis caused by antibody deficiency;
  - liver cirrhosis;
  - asplenia, including sickle cell disease;
  - kidney failure from stage 4 (GFR < 30);
  - nephrotic syndrome;
  - diabetes that affects heart, lung or kidney function;
  - coeliac disease newly diagnosed in an adult;
  - lymphoma, leukaemia or myeloma during maintenance therapy;
  - solid tumour under active cytotoxic chemotherapy;
  - SOT: from listing, and after transplant (2 doses in total);
  - HSCT: from 3 months after transplant (4 doses in total);
  - autoimmune disease needing immunosuppression: before treatment starts;
  - drug immunosuppression, including long-term systemic corticosteroids and radiotherapy;
  - HIV with CD4 ≥ 15 % / ≥ 200/µl: 1 dose;
  - HIV with CD4 < 15 % / < 200/µl: 2 doses, one at diagnosis and one after immune reconstitution;
  - congenital immunodeficiency or CVID;
  - complement deficiency, MBL deficiency, poor response to polysaccharides;
  - cochlear implant;
  - skull base fracture or CSF leak.
- **Product history with dates:** none, PCV13, PCV15, PCV20, PCV21, or PPV23 only. Also the age at which a higher-valent PCV was given.

**Doses (no booster)**
- At ≥ 65:
  - never had a PCV → 1 dose PCV20 or PCV21;
  - PCV13 only, ≥ 1 year ago → PCV21 or PCV20;
  - PCV15, ≥ 1 year ago → PCV21;
  - a PCV higher than PCV15 already given at ≥ 65 → nothing more;
  - PPV23 only, ≥ 12 months ago → 1 higher-valent PCV.
- Risk groups aged 18–64:
  - PCV20 (outside the age licence) or PCV21, 1 dose;
  - PCV13 only → PCV21 or PCV20;
  - PCV15 → PCV21.
- Gap to the last PCV13 or PCV15 dose: 1 year. A minimum of 6 months can be used in special cases, for example new immunosuppression about to start, or being on a transplant waiting list (p28).
- Transplant schedules (p27):
  - HSCT: 3 doses 4 weeks apart from 3 months after transplant, plus a booster 12 months after transplant.
  - SOT: 1 dose once on the waiting list, then 1 dose 12 months after transplant. If never vaccinated: 1 dose at 6 months and 1 at 12 months after transplant.
- The extra dose is given to cover more serotypes, «nicht als Auffrischimpfung» (p16, p28).
- PCV15 is no longer an option for adults (p2, p28).

**Catch-up**
- ≥ 65 not yet vaccinated with a higher-valent conjugate vaccine (p16).
- Age 5–64 without a risk factor: not indicated (Table 2 footnote 13).

**Doctor referral**
- Transplant cases.
- HIV with low CD4: the dose depends on immune reconstitution.
- Staging needs medical data (NYHA, GOLD, GFR).
- PCV20 off-label at 18–64.
- Cost: OKP coverage of PCV21 for 18–64 is still "in Abklärung" (p2, p28).

**Key passages**
- p16: «Bereits mit PCV15 geimpft: 1 Dosis mit PCV21, wenn die PCV15-Impfdosis ≥ 1 Jahr zurückliegt.»
- p16: «Bereits höher valenter PCV als PCV15 im Alter von ≥ 65 Jahren erhalten: aktuell keine weitere PCV-Impfdosis empfohlen.»

---

## 7. Meningococcal (ACWY and B)

**Where it is written**
- Table 1 p6, rows Men. B and Men. ACWY, footnote 7.
- §1.3d p14: adolescents aged 11–15.
- Chapter 2 p16.
- Table 2 p18:
  - 16–19 years, MenB: 2 doses at 0 and 1 month;
  - 16–19 years, ACWY: 1 dose.
- "Meningokokken-Nachholimpfung", p19.
- §3.1f p25–26: risk groups and schedules.
- Table 5 p33–34: asplenia, complement deficiency, MBL deficiency, poor polysaccharide response.
- Table 8 p37: lab staff, close contacts, recruits.
- §3.3b p38 and Table 9 p39: lab BiG.

**What the decision needs**
- Age:
  - catch-up only until the 20th birthday;
  - risk schedules apply from 24 months;
  - MenB from 25 years is off-label.
- ACWY and B doses received in adolescence. The adolescent series does not depend on the infant series.
- Medical risk (p25):
  - deficits of the terminal complement factors;
  - complement-inhibiting drugs (eculizumab, ravulizumab);
  - defects of the alternative complement pathway;
  - homozygous protein S or protein C deficiency;
  - functional or anatomic asplenia;
  - poor response to polysaccharides;
  - MBL deficiency;
  - recovered from invasive meningococcal disease (IME) and never vaccinated.
- Exposure (p25):
  - lab staff working with meningococci;
  - close contact with an IME case of group A, C, W or Y (post-exposure prophylaxis);
  - recruits;
  - travel to endemic areas for > 1 month, or to epidemic areas. Travel is ACWY only.
- Product: Menveo or MenQuadfi; 4CMenB = Bexsero.
- Date of the last dose, and whether the risk continues.

**Doses and boosters**
- Catch-up at 16–19:
  - ACWY: 1 dose;
  - MenB: 2 doses at least 1 month apart (p14, Table 2).
- People at risk of invasive disease, ACWY, from 7 months: 2 doses at least 1–2 months apart.
- People with exposure risk, ACWY, from 24 months: 1 dose (p26, footnote **).
- MenB from 24 months: 2 doses 2 months apart (minimum 1 month).
- Booster every 5 years while the risk continues, for both ACWY and B (p26, p38).
- MenB is **not** given to contacts of a single MenB case, and not for travel (p25).

**Doctor referral**
- Complement inhibitors and asplenia (there are separate asplenia guidelines, p32).
- Post-exposure prophylaxis follows a separate document ("Empfehlung zum Vorgehen nach Kontakt ..." p25).
- Travel.
- MenB off-label from 25 years.

**Key passages**
- p19: «Nachholimpfungen betreffen deshalb nur die jeweilige Altersgruppe, unabhängig von früher erfolgten Impfungen.»
- p25: «Der MenB-Impfstoff wird für Risikopersonen ab dem Alter von 25 Jahren ausserhalb der Zulassung empfohlen.»

---

## 8. RSV

**Where it is written**
- **D01:**
  - p1, "Neuerungen" point 1a: maternal vaccination.
  - p1 box: the adult RSV recommendation was not put into the plan because OKP coverage was refused.
  - p2 bottom and p22: published separately, "Stand September 2025".
  - p9–10: §1.1a and Figure 1 (maternal vaccination versus mAb).
  - p29 §3.1j.
  - p32: pregnancy, once only.
  - Table 5b p34: "RSV ×*" for passive immunisation of the newborn.
  - p43 §4.
  - The RSV column in Table 5a (p33–34) is empty.
- **D05 (Bulletin):**
  - Bull. p1: summary and reimbursement.
  - Bull. p4: maternal vaccination box.
  - **Bull. p6: adult box.**
  - Bull. p7: timing.
  - **Bull. p7–9: Tabelle 3, risk lists by age band.**
  - Bull. p10–11: Tabelle 5, products. Abrysvo from 18 including pregnancy; Arexvy (GSK) from 18; mResvia from 18.
  - Bull. p11: not reimbursed for people who are not pregnant.

**What the decision needs, for non-pregnant adults (D05)**
- Age ≥ 75: everyone (ergänzende Impfung).
- Age 65–74 with high risk (Bull. Tabelle 3, right column):
  - heart failure from NYHA II;
  - symptomatic chronic ischaemic heart disease despite treatment;
  - after a heart attack;
  - high blood pressure that resists treatment (> 160 mmHg) or with end-organ damage;
  - COPD GOLD 2, or from GOLD 1 with frequent exacerbations;
  - asthma under continuous treatment (steroids or biologics) or with past exacerbations;
  - severe emphysema, severe bronchiectasis, cystic fibrosis, interstitial lung disease or fibrosis, severely reduced lung capacity;
  - kidney failure from stage 4 (GFR < 30 ml/min/1.73 m²);
  - neuromuscular disease limiting breathing; after a stroke (CVI);
  - diabetes with end-organ damage;
  - leukaemia, lymphoma, myeloma, or cancer under active therapy;
  - SOT candidates (from waiting list) and recipients; HSCT candidates or recipients;
  - long-term immunosuppression: high-dose corticosteroids (> 20 mg/day prednisolone equivalent), CAR-T, steroid-sparing therapies, biologics, combination therapy;
  - HIV with CD4 < 200/µL;
  - severe congenital immunodeficiency (for example CVID);
  - frail people, and people living in nursing homes or long-term care.
- Age 18–64 with very high risk (Bull. Tabelle 3, left column). The list is narrower:
  - heart failure from **NYHA III**;
  - symptomatic chronic ischaemic heart disease despite treatment;
  - COPD **GOLD 3**, or from GOLD 1 with frequent exacerbations;
  - asthma under continuous treatment or with past exacerbations;
  - severe emphysema, severe bronchiectasis, cystic fibrosis, interstitial lung disease, severely reduced lung capacity;
  - kidney failure from stage 4;
  - neuromuscular disease limiting breathing; after a stroke;
  - leukaemia, lymphoma, myeloma;
  - SOT or HSCT candidates and recipients;
  - **intensive** long-term immunosuppression (high-dose steroids, CAR-T) or combination therapy;
  - HIV with CD4 < 200;
  - severe congenital immunodeficiency.
  - **No diabetes, and no frailty or nursing home criterion, in this age band.**
- Any earlier RSV vaccine dose, with date.

**What the decision needs, in pregnancy (D01 p1, p9–10; Bull. p4)**
- Age ≥ 18.
- Pregnancy week.
- Expected due date between early October and end of March.
- No RSV vaccine in an earlier pregnancy.
- The newborn is not already planned to get an mAb.

**Doses and boosters**
- Non-pregnant adults: 1 single dose, preferably before or at the start of the RSV wave. Ideally mid-October to mid-November, and if possible before the season starts in October (Bull. p6–7).
- A dose works for at least 3 years. Whether a booster is needed is not yet known (Bull. p6).
- Any vaccine licensed from 18 can be used, with no preference (Bull. p7).
- No serology (Bull. p7).
- Pregnancy: 1 dose of Abrysvo between weeks 32+0 and 36+0, at least 14 days (ideally ≥ 5 weeks) before the due date. Only once in a lifetime (D01 p10; Bull. p4).

**Catch-up**
- None is defined.

**Doctor referral and cost**
- The choice between maternal vaccination and mAb for the baby is made by the gynaecologist, midwife or paediatrician (Bull. p2).
- If the mother is immunosuppressed, the baby needs an mAb anyway (D01 p10).
- Placing someone in a risk tier needs clinical data: NYHA, GOLD, GFR, CD4.
- **No OKP coverage for people who are not pregnant** (Bull. p1, p11). This matters for what a pharmacy can bill.

**Conflict between the sources (must be resolved)**
- D01 p1 says the adult recommendation covers «Risikopersonen im Alter 60–74 Jahre und für alle Personen ab Alter 75 Jahre». This is the September 2025 version.
- D05 (29.09.2026) says: everyone ≥ 75, high risk 65–74, very high risk 18–64.
- D05 is newer and is the document that actually contains the adult recommendation.

**Key passages**
- Bull. p6: «Eine einzelne Dosis mit einem zugelassenen Impfstoff gegen RSV, präferentiell vor oder zu Beginn einer RSV-Welle.»
- D01 p9: «Die RSV-Impfung für Schwangere wird aktuell einmalig und nicht in jeder Schwangerschaft empfohlen.»

---

## 9. Generic rule types (each one becomes a data row)

| # | Rule type | Parameters | Used by |
|---|---|---|---|
| R1 | AGE_GATE | min_age, max_age_exclusive (birthday-based, p8), unit | all 8: ≥65 flu/COVID/HZ/PCV; ≥75 RSV, flu high-dose; <20 Men catch-up; ≥18 RSV maternal, HZ tier 3; ≥16 COVID risk; ≥25 MenB off-label |
| R2 | RISK_CONDITION_GATE | condition_codes (any of), age band, severity threshold (NYHA, GOLD, GFR, CD4, BMI, HbA1c, prednisolone mg/day), "applies from" (diagnosis, listing, before immunosuppression, maintenance phase) | flu, COVID, pneumo, Men, HZ, RSV |
| R3 | AGE_TIERED_RISK_LIST | ordered tiers: age band → condition list (or "all") | RSV (18–64 very high / 65–74 high / ≥75 all), HZ (≥18 severe / ≥50 immunodeficient / ≥65 all) |
| R4 | SEASONAL_ANNUAL | season start, preferred end, hard end (unknown), 1 dose per season, season key | flu (mid-Oct to start of flu wave), COVID (mid-Oct to Dec), RSV preferred window (mid-Oct to mid-Nov) |
| R5 | MIN_INTERVAL_SINCE_EVENT | event (last dose of same vaccine, confirmed infection, last tetanus-containing dose, earlier product such as Zostavax, PPV23, PCV13 or PCV15), min_interval, optional exception interval + reason | COVID 6 months; pneumo 1 year (6 months in exceptions), PPV23 12 months; dTpa 4 weeks (infant contact, pregnancy) or 2 years (at 25); Shingrix 2 months after Zostavax |
| R6 | PRIMARY_SERIES | doses[], recommended gaps, minimum gaps, accelerated variant, "complete, don't restart" flag | FSME (0, 1, 6–12 months; 14-day accelerated), HZ (0, 2 or 0, 1–2), MenB (0, 1–2), dT-IPV catch-up (0, 2, 8), pneumo transplant schedules |
| R7 | RECURRING_BOOSTER | base interval, interval as a function of **age at last dose**, modifiers (immunodeficiency → 10 years; continued risk needed), no catch-up of missed boosters | dT (10/20/10 years), FSME (10 years), Men ACWY/B (5 years if risk continues) |
| R8 | ONE_TIME_DOSE | scope (lifetime, per pregnancy, per age milestone), "done if" predicate | pneumo ≥65, RSV adult (single dose, booster unknown), dTpa at 25, RSV maternal (once in a lifetime) |
| R9 | PRODUCT_HISTORY_TRANSITION | prior product set, age at prior dose, min interval → next product(s) or "none" | pneumo (PCV13 → PCV20/21; PCV15 → PCV21; > PCV15 at ≥65 → none; PPV23 only → PCV), HZ (Zostavax → Shingrix) |
| R10 | PREGNANCY_WINDOW | gestational-week window (ideal and latest), per-pregnancy vs once-ever, due-date-month condition, min age | dTpa (each pregnancy, week 13 onward, ideally by 26, up to due date − 14 days), flu (any trimester; postpartum ≤ 4 weeks counts as risk), COVID (2nd/3rd trimester), RSV maternal (32+0–36+0, due date Oct–Mar, ≥18, once ever) |
| R11 | EXPOSURE_GATE | exposure type (residence or stay area, occupation, household contact, travel, lab), area list, lookback | FSME (all of CH except TI, tick exposure), dTpa (infant < 6 months contact, last pertussis ≥ 10 years), flu (BiG, poultry, contacts), Men (lab, recruits, PEP, travel), IPV (travel or lab) |
| R12 | CATCHUP_MATRIX_LOOKUP | keys (age band, age at first dose, dose count, interval since last T dose) → action string | dT(pa)-IPV Table 4 p21; Table 2 p18 for unvaccinated people |
| R13 | UNKNOWN_STATUS_POLICY | action A (1 dose + serology after 4 weeks + 0–2 doses), action B (treat as unvaccinated) | dT(pa)-IPV (Table 4 footnote 3); general: illegible booklet entry → say so (README) |
| R14 | CONTRAINDICATION_OR_DEFER | trigger (anaphylaxis, acute severe illness, active HZ, live vaccine + immunodeficiency or pregnancy), effect (block or postpone) | all (p43); HZ active episode (p15, p24) |
| R15 | REFER_TO_DOCTOR | trigger, reason code, source | severe immunosuppression or chemo timing (HZ, COVID-HSCT, pneumo transplant), dT serology, wound + tetanus Ig (Table 10), staging unknown (NYHA, GOLD, GFR, CD4), off-label use (MenB ≥25, PCV20 18–64), travel, specialist guidelines (p32) |
| R16 | PRODUCT_SELECTION | age, risk → preferred or allowed product(s), off-label flag, reimbursement note | flu high-dose (≥75; 65–74 + risk), pneumo (PCV20/21; PCV15 dropped), RSV (any ≥18; Abrysvo only in pregnancy), dT shortage substitution, Men (Menveo / MenQuadfi / Bexsero) |
| R17 | COMPONENT_COUNTING | combined product → components counted (T, d, pa, IPV); brand → antigen | dT(pa)-IPV (count tetanus doses, Table 4 footnote 4); needed for reading booklets (brand names) |

---

## 10. The 3 hardest and most error-prone vaccines

1. **dT / dTpa ± IPV.** It needs a 4-key matrix lookup (Table 4).
   - The next booster depends on the **age at the last dose**, not the current age. A dose at 64 means the next one is due at 84; a dose at 65 means 75.
   - Boosters missed in the past are not caught up.
   - Pertussis has its own logic: 25-year milestone, infant contact with a 10-year lookback, every pregnancy.
   - IPV is conditional on exposure.
   - Unknown status needs serology.
   - The wound path (Table 10) uses different thresholds.
   - The dT shortage changes which product is named.
   - Booklets use brand names of combined vaccines, so components must be counted.
2. **Pneumococcal.** It depends on the product history with dates and on the age at that dose.
   - About 25 adult risk conditions, each with its own start trigger and stage threshold: GOLD 3, NYHA III/IV, GFR < 30, CD4 strata.
   - Some special schedules need 2 or 4 doses (HIV < 200, transplant).
   - Rules on 1-year versus 6-month gaps.
   - Off-label and coverage questions for 18–64.
   - Rows for PCV13, PCV15, PCV20, PCV21 and PPV23 must stay consistent.
3. **RSV.**
   - The two official documents disagree on adult age bands (D01 p1 versus D05 p6).
   - Two different risk lists by age band with similar wording (NYHA II vs III, GOLD 2 vs 3; diabetes and frailty only at 65–74).
   - The pregnancy branch depends on due-date month, pregnancy week, once-in-a-lifetime and the mAb choice for the baby.
   - No booster interval is defined.
   - No OKP coverage for people who are not pregnant.

Runners-up:
- **Meningococcal:** adolescent catch-up ends at the 20th birthday, the adolescent series is independent of the infant series, risk versus exposure dose counts differ by product, MenB is off-label from 25, and boosters every 5 years depend on whether the risk continues.
- **HZ:** three immunosuppression tiers, timing relative to therapy, and the gap after Zostavax.

## 11. Other inconsistencies and traps

- COVID window: "Mitte Oktober und Dezember" on p16 and p30, but "Oktober und Dezember" on p29.
- Table 10 uses "≥ X Jahren", while the text on p42 says "mehr als".
- Table 1 footnote 18 contains the typo "≥ -75".
- Flu: "Beginn der Grippewelle" has no fixed date, so it needs a configurable parameter.
- FSME: the risk area is based on where the person lives or stays, not on the canton alone. Ticino is the exception.
- The pharmacy permission and medical-order rules (KLV and cantonal) are **not** in D01 or D05. They are in the other documents (D02, D03, the cantonal table).


## JSON shapes

// ---------- Core row shape (one row = one encodable rule) ----------
type Source = { doc: "D01_Impfplan_2026" | "D05_RSV_Bulletin_2026"; page: number; section?: string; table?: string; quote_de?: string };
type Rule = {
  rule_id: string;
  vaccine: "influenza" | "covid19" | "fsme" | "herpes_zoster" | "dtpa_ipv" | "pneumococcal" | "meningococcal" | "rsv";
  rule_type: "AGE_GATE" | "RISK_CONDITION_GATE" | "AGE_TIERED_RISK_LIST" | "SEASONAL_ANNUAL" | "MIN_INTERVAL_SINCE_EVENT" | "PRIMARY_SERIES" | "RECURRING_BOOSTER" | "ONE_TIME_DOSE" | "PRODUCT_HISTORY_TRANSITION" | "PREGNANCY_WINDOW" | "EXPOSURE_GATE" | "CATCHUP_MATRIX_LOOKUP" | "UNKNOWN_STATUS_POLICY" | "CONTRAINDICATION_OR_DEFER" | "REFER_TO_DOCTOR" | "PRODUCT_SELECTION" | "COMPONENT_COUNTING";
  params: Record<string, unknown>;
  outcome?: { status: "recommended" | "due" | "not_indicated" | "defer" | "refer"; action?: string; products?: string[]; off_label?: boolean };
  source: Source;
  priority?: number;
};

// ---------- Real filled examples ----------
[
 { "rule_id":"FLU-AGE-65", "vaccine":"influenza", "rule_type":"AGE_GATE",
   "params":{"min_age_years":65},
   "outcome":{"status":"recommended","action":"1 Dosis jährlich"},
   "source":{"doc":"D01_Impfplan_2026","page":15,"section":"1.5c"} },

 { "rule_id":"FLU-SEASON", "vaccine":"influenza", "rule_type":"SEASONAL_ANNUAL",
   "params":{"preferred_start":"10-15","preferred_end":"start_of_flu_wave","hard_end":null,"doses_per_season_adult":1},
   "source":{"doc":"D01_Impfplan_2026","page":25,"section":"3.1e","quote_de":"Impfung jährlich wiederholen, vorzugsweise zwischen Mitte Oktober und dem Beginn der Grippewelle."} },

 { "rule_id":"FLU-HD-PRODUCT", "vaccine":"influenza", "rule_type":"PRODUCT_SELECTION",
   "params":{"any_of":[{"min_age_years":75},{"min_age_years":65,"max_age_years_excl":75,"requires_risk_factor":true}]},
   "outcome":{"status":"recommended","products":["influenza_high_dose"]},
   "source":{"doc":"D01_Impfplan_2026","page":15,"section":"1.5c"} },

 { "rule_id":"COV-MININT", "vaccine":"covid19", "rule_type":"MIN_INTERVAL_SINCE_EVENT",
   "params":{"events":["last_covid_dose","confirmed_covid_infection"],"min_interval":{"months":6}},
   "source":{"doc":"D01_Impfplan_2026","page":30,"table":"Impfschemata Covid-19","quote_de":"Minimalabstand von 6 Monaten zur letzten Impfung oder bestätigten Covid-19-Infektion"} },

 { "rule_id":"COV-RISK-16", "vaccine":"covid19", "rule_type":"RISK_CONDITION_GATE",
   "params":{"min_age_years":16,"conditions_any":["ckd_gfr_lt_60","diabetes_late_compl_or_hba1c_ge_8","bmi_ge_35","trisomy_21","copd_gold_2_4","hiv_cd4_lt_200","heart_failure_nyha2_4_ntprobnp_gt125"]},
   "outcome":{"status":"recommended","action":"1 Dosis, jährlich Herbst/Winter"},
   "source":{"doc":"D01_Impfplan_2026","page":29,"section":"3.1k"} },

 { "rule_id":"FSME-EXPO", "vaccine":"fsme", "rule_type":"EXPOSURE_GATE",
   "params":{"exposure":"lives_or_stays_in_risk_area_and_tick_exposed","risk_area":"CH_all_cantons_except","excluded_cantons":["TI"],"min_age_years":3},
   "source":{"doc":"D01_Impfplan_2026","page":22,"section":"3.1a","quote_de":"Die ganze Schweiz, mit Ausnahme des Kantons Tessin, gilt als FSME-Risikogebiet"} },

 { "rule_id":"FSME-SERIES", "vaccine":"fsme", "rule_type":"PRIMARY_SERIES",
   "params":{"doses":3,"schedule_months":[0,1,"6-12"],"dose3_interval":"per_product_licence","accelerated":{"dose1_to_2_days":14}},
   "source":{"doc":"D01_Impfplan_2026","page":22,"section":"3.1a"} },

 { "rule_id":"FSME-BOOST", "vaccine":"fsme", "rule_type":"RECURRING_BOOSTER",
   "params":{"interval_years":10},
   "source":{"doc":"D01_Impfplan_2026","page":22,"quote_de":"Eine Auffrischimpfung wird alle 10 Jahre empfohlen."} },

 { "rule_id":"HZ-TIERS", "vaccine":"herpes_zoster", "rule_type":"AGE_TIERED_RISK_LIST",
   "params":{"tiers":[
     {"min_age_years":65,"requires":"immunocompetent","schedule_months":[0,2]},
     {"min_age_years":50,"requires_any":["hiv","esrd_dialysis","biologics","azathioprine","low_dose_mtx","low_dose_steroid_maintenance","rheumatoid_arthritis","severe_asthma_copd","t1d_poorly_controlled"],"schedule_months":[0,2]},
     {"min_age_years":18,"requires_any":["cytotoxic_onc_therapy","hsct_or_sot_recipient","jak_inhibitor_or_intensive_is","hiv_cd4_lt_200_or_lt_15pct"],"schedule_months":[0,"1-2"],"dose2_ideally_within_months":6,"refer":true}]},
   "outcome":{"products":["Shingrix"]},
   "source":{"doc":"D01_Impfplan_2026","page":24,"section":"3.1d"} },

 { "rule_id":"HZ-AFTER-ZOSTAVAX", "vaccine":"herpes_zoster", "rule_type":"MIN_INTERVAL_SINCE_EVENT",
   "params":{"events":["zostavax_dose"],"min_interval":{"months":2}},
   "source":{"doc":"D01_Impfplan_2026","page":15,"section":"1.5b"} },

 { "rule_id":"DT-BOOST-AGE-AT-DOSE", "vaccine":"dtpa_ipv", "rule_type":"RECURRING_BOOSTER",
   "params":{"interval_by_age_at_last_dose":[{"from":16,"to_excl":25,"years":10},{"from":25,"to_excl":65,"years":20},{"from":65,"to_excl":null,"years":10}],
             "modifiers":[{"if":"immunodeficiency","years":10}],"catch_up_missed_boosters":false},
   "source":{"doc":"D01_Impfplan_2026","page":14,"section":"1.4a","quote_de":"Dabei bestimmt das Alter bei Verabreichung einer Auffrischimpfung das Intervall zur nächsten Impfung"} },

 { "rule_id":"DTPA-INFANT-CONTACT", "vaccine":"dtpa_ipv", "rule_type":"EXPOSURE_GATE",
   "params":{"exposure":"regular_contact_infant_lt_6m","last_pertussis_dose_or_confirmed_infection_older_than_years":10,"min_interval_since_last_tetanus":{"weeks":4}},
   "outcome":{"status":"recommended","products":["dTpa"]},
   "source":{"doc":"D01_Impfplan_2026","page":26,"section":"3.1g"} },

 { "rule_id":"DTPA-PREGNANCY", "vaccine":"dtpa_ipv", "rule_type":"PREGNANCY_WINDOW",
   "params":{"scope":"every_pregnancy","from_ssw":13,"ideal_until_ssw":26,"latest":"due_date_minus_14_days","ignore_last_pertussis":true,"min_interval_since_last_tetanus":{"weeks":4}},
   "source":{"doc":"D01_Impfplan_2026","page":26,"section":"3.1g"} },

 { "rule_id":"DT-T4-26-64-LT1Y-GE6", "vaccine":"dtpa_ipv", "rule_type":"CATCHUP_MATRIX_LOOKUP",
   "params":{"age_band":"26-64","age_at_first_dose":"<1y","tetanus_doses":">=6","interval_since_last_T":{"lt_years":20,"action":"0"},"else":{"action":"1x dT"}},
   "source":{"doc":"D01_Impfplan_2026","page":21,"table":"Tabelle 4"} },

 { "rule_id":"DT-UNKNOWN", "vaccine":"dtpa_ipv", "rule_type":"UNKNOWN_STATUS_POLICY",
   "params":{"option_a":"1 Dosis dT(pa)-IPV, Tetanustoxin-AK nach 4 Wochen, dann +0/1/2 Dosen","option_b":"als ungeimpft: 1x dT(pa)-IPV + 2x dT-IPV (0,2,8 Mt)","age_25_first_dose":"dTpa-IPV"},
   "outcome":{"status":"refer"},
   "source":{"doc":"D01_Impfplan_2026","page":21,"table":"Tabelle 4, Fn 3"} },

 { "rule_id":"PCV-65-HIST", "vaccine":"pneumococcal", "rule_type":"PRODUCT_HISTORY_TRANSITION",
   "params":{"min_age_years":65,"transitions":[
     {"prior":"none","next":["PCV20","PCV21"]},
     {"prior":"PCV13_only","min_interval":{"years":1},"next":["PCV21","PCV20"]},
     {"prior":"PCV15","min_interval":{"years":1},"next":["PCV21"]},
     {"prior":"PCV_gt15_at_age_ge65","next":[]},
     {"prior":"PPV23_only","min_interval":{"months":12},"next":["higher_valent_PCV"]}]},
   "source":{"doc":"D01_Impfplan_2026","page":16,"section":"1.5d","quote_de":"Bereits mit PCV15 geimpft: 1 Dosis mit PCV21, wenn die PCV15-Impfdosis ≥ 1 Jahr zurückliegt."} },

 { "rule_id":"PCV-RISK-18-64", "vaccine":"pneumococcal", "rule_type":"RISK_CONDITION_GATE",
   "params":{"min_age_years":18,"max_age_years_excl":65,"conditions_any":[{"code":"copd","threshold":"GOLD>=3_or_worsening"},{"code":"ckd","threshold":"stage>=4_gfr_lt_30"},{"code":"heart_failure","threshold":"NYHA_III_IV_or_worsening"},{"code":"asplenia"},{"code":"cochlear_implant"}]},
   "outcome":{"status":"recommended","products":["PCV20","PCV21"],"off_label":true},
   "source":{"doc":"D01_Impfplan_2026","page":27,"section":"3.1h"} },

 { "rule_id":"MEN-CATCHUP-16-19", "vaccine":"meningococcal", "rule_type":"AGE_GATE",
   "params":{"min_age_years":16,"max_age_years_excl":20,"acwy":{"doses":1},"menb":{"doses":2,"schedule_months":[0,1]}},
   "source":{"doc":"D01_Impfplan_2026","page":18,"table":"Tabelle 2"} },

 { "rule_id":"MEN-BOOST-RISK", "vaccine":"meningococcal", "rule_type":"RECURRING_BOOSTER",
   "params":{"interval_years":5,"requires":"persisting_risk_or_exposure","applies_to":["MCV-ACWY","4CMenB"]},
   "source":{"doc":"D01_Impfplan_2026","page":26,"section":"3.1f"} },

 { "rule_id":"RSV-ADULT-TIERS", "vaccine":"rsv", "rule_type":"AGE_TIERED_RISK_LIST",
   "params":{"tiers":[
     {"min_age_years":75,"requires":"none"},
     {"min_age_years":65,"max_age_years_excl":75,"requires_any":["heart_failure_nyha_ge2","copd_gold_ge2_or_gold1_freq_exac","ckd_stage_ge4","diabetes_end_organ","frail_or_nursing_home","hiv_cd4_lt_200"]},
     {"min_age_years":18,"max_age_years_excl":65,"requires_any":["heart_failure_nyha_ge3","copd_gold_ge3_or_gold1_freq_exac","ckd_stage_ge4","leukemia_lymphoma_myeloma","sot_or_hsct_candidate_or_recipient","hiv_cd4_lt_200"]}],
     "doses":1,"booster":"unknown_under_evaluation","reimbursed_non_pregnant":false},
   "source":{"doc":"D05_RSV_Bulletin_2026","page":6,"table":"Tabelle 3 (p7-9)","quote_de":"Eine einzelne Dosis mit einem zugelassenen Impfstoff gegen RSV, präferentiell vor oder zu Beginn einer RSV-Welle."} },

 { "rule_id":"RSV-MATERNAL", "vaccine":"rsv", "rule_type":"PREGNANCY_WINDOW",
   "params":{"min_age_years":18,"ssw_from":"32+0","ssw_to":"36+0","due_date_months":[10,11,12,1,2,3],"min_days_before_due":14,"ideal_weeks_before_due":5,"scope":"once_ever","exclude_if":"rsv_vaccine_in_previous_pregnancy"},
   "outcome":{"products":["Abrysvo"]},
   "source":{"doc":"D01_Impfplan_2026","page":10,"section":"1.1a"} },

 { "rule_id":"GEN-CI-ANAPHYLAXIS", "vaccine":"influenza", "rule_type":"CONTRAINDICATION_OR_DEFER",
   "params":{"trigger":"anaphylaxis_to_prior_dose_or_component","applies_to_all_vaccines":true},
   "outcome":{"status":"not_indicated"},
   "source":{"doc":"D01_Impfplan_2026","page":43,"section":"5c"} },

 { "rule_id":"DT-WOUND-REFER", "vaccine":"dtpa_ipv", "rule_type":"REFER_TO_DOCTOR",
   "params":{"trigger":"injury","tetanus_ig_if":["tetanus_doses_lt_3","status_unknown","humoral_immunodeficiency_or_drug_is"]},
   "outcome":{"status":"refer"},
   "source":{"doc":"D01_Impfplan_2026","page":42,"table":"Tabelle 10"} }
]

// ---------- Condition dictionary (shared across vaccines) ----------
type Condition = { code: string; label_de: string; threshold?: string; used_by: { vaccine: string; source_page: number; doc: string }[] };
// example
{ "code":"ckd", "label_de":"Niereninsuffizienz",
  "used_by":[
    {"vaccine":"pneumococcal","threshold":"ab Stadium 4 (GFR < 30 ml/min)","source_page":27,"doc":"D01"},
    {"vaccine":"covid19","threshold":"ab GFR < 60 ml/min","source_page":29,"doc":"D01"},
    {"vaccine":"rsv","threshold":"ab Stadium 4 (GFR < 30 ml/min/1,73m²)","source_page":8,"doc":"D05"},
    {"vaccine":"influenza","threshold":"Niereninsuffizienz (no stage given)","source_page":25,"doc":"D01"} ] }

## Open questions
- RSV adults: the Impfplan 2026 (p1) says risk persons 60–74 plus everyone ≥75 (the Sept 2025 version). The BAG Bulletin of 29.09.2026 says everyone ≥75, high risk 65–74, very high risk 18–64. Should we follow the Bulletin?
- Season cut-offs: the Impfplan gives a preferred window (flu: mid-October until the start of the flu wave; COVID: mid-October to December) but no hard end. On 'today' = 5 Dec 2026, should flu and COVID show as 'due', 'still possible', or 'outside the ideal window'? Is there a fixed date for the 'start of the flu wave'?
- FSME: should we decide exposure from the canton of residence alone (all of Switzerland except TI), or must the pharmacist also ask about stays and tick exposure? How do we handle a Ticino resident who stays north of the Alps?
- FSME: the Impfplan does not cover an interrupted primary series or a booster overdue by more than 10 years. Should we use the product information, or refer to a doctor?
- dT/dTpa: must the assistant encode the full Table 4 matrix (age band × age at first dose × dose count × time since last dose)? Or is it acceptable to handle the regular boosters and send incomplete or unknown status (which needs tetanus serology) to a doctor?
- Booklet brand names: will a brand-to-antigen mapping be provided (for example Boostrix / Boostrix Polio, Prevenar 13, Encepur / FSME-Immun, Shingrix, Menveo / MenQuadfi / Bexsero, Abrysvo / Arexvy), or should we build it ourselves?
- Pneumococcal at 18–64 with a risk factor: PCV20 is off-label and OKP coverage of PCV21 is 'in Abklärung'. Should the assistant recommend the vaccine, flag it as 'recommended but coverage unclear', or refer to a doctor?
- Disease stage thresholds (NYHA, GOLD, GFR, CD4, HbA1c, BMI, steroid dose): may the pharmacy record what the patient says, or must the assistant refer to a doctor when the stage is unknown?
- Severe immunosuppression cases (HZ tier ≥18, COVID after stem cell transplant, pneumococcal transplant schedules, timing before chemotherapy): should these always end in 'refer to doctor', even when the plan gives a schedule?
- Pregnancy: is it in scope for the pharmacy flow (dTpa in every pregnancy from week 13, flu, COVID in the 2nd/3rd trimester, RSV maternal at weeks 32–36)? If yes, should we ask for the pregnancy week and due date as inputs?
- Meningococcal for adults: beyond catch-up until the 20th birthday, are the risk and exposure indications (complement inhibitors, asplenia, lab staff, recruits, MenB off-label from 25) expected in our scope?
- How should due dates be calculated: from exact dates (date of last dose + 10 or 20 years), or from the birthday or year when only an age milestone is given (25 / 45 / 65)? And what do we do when a booklet entry has only a year?
- Tetanus prophylaxis after injuries (Table 10): in scope or out of scope? We plan to treat it as 'refer'.

# Reader: insurance

# Reader report: insurance (OKP) and medical order

Files read (text dumps in /private/tmp/claude-501/s/383395123983/scratchpad/gsk/):
- `BAG_KLV_Art12a_Referenzdokument_Impfungen_2027-01-01.txt` (called **D02** below)
- `BAG_Kommentar_KLV_Aenderungen_2026-07-01_2027-01-01.txt` (**D03**)
- `cantonal__National_2027.csv` (**NAT**)
- `case_definition.txt` (**CASE**)
- `presentation.txt` (**PPT**)
- `00_README.txt` (**README**)

I also checked these to answer question 4 and to get version strings: `BAG_Schweizerischer_Impfplan_2026_DE.txt` (**D01**), `BAG_Bulletin_2026_RSV_Impfempfehlung.txt` (**D05**), `metadata__Sources.csv`, `cantonal__Overview.csv`, `cantonal__README.csv` and `cantonal__Rules.csv`.

**Page numbers.** I mapped the form-feeds in each dump to PDF pages. For D02 and D03 the PDF page equals the printed page ("N/21" and "Seite N von 7"). For D01 I opened page 43 of the PDF to confirm that printed page 43 is PDF page 43. NAT row numbers are CSV line numbers, with line 1 as the header.

---

## 1. Case requirements, as written

### 1.1 Lead question and the three deliverables (CASE, "Deep dive")
- LEAD QUESTION: "How can a pharmacist find out, in under 30 seconds and without any doubt, whether a person is due for a vaccination, which one, and whether the pharmacy may give it in this canton?"
- "WHAT YOU BUILD (all three parts are mandatory for every team)"
  1. "Counter assistant (core): the pharmacist enters the person's situation (age, canton, health conditions, vaccination history). The tool asks the right follow-up questions, then answers: due or not, which vaccine, allowed in this pharmacy or doctor needed, and why."
  2. "Part A - Patient explainer: a short, neutral explanation the pharmacist can show or give to the patient, in plain language." PPT slide 9 adds: "what the vaccine protects against, why it is recommended, side effects. QR code or PDF is a bonus".
  3. "Part B - Booklet reader: … The tool reads it, lists the vaccinations found and gives a status per vaccine: up to date, booster due, catch-up needed, or information missing."

### 1.2 Must-have requirements (CASE, "MUST-HAVE REQUIREMENTS"; verbatim)
- "Sources for every answer: show the exact passage, document, version and date it comes from."
- "\"I don't know\": if the data does not answer the question, say so and tell the pharmacist where to check. A wrong answer is worse than no answer."
- "Show the calculation: for at least two vaccines, a \"Show calculation\" button explains how the next dose date was calculated."
- "Explicit rules: age limits, intervals, cantonal permissions and insurance rules must be coded as clear rules, not left to a language model to guess. Plain RAG on PDFs is not enough."
- "Speed: target answer time 30 seconds, never more than 1 minute."
- "Languages: the same correct answer in German and French. English and Italian are a bonus."
- "Neutrality: no brand recommendation, no promotion. The tool informs, the pharmacist decides."
- "No diagnosis, no medical referral decisions beyond \"a doctor is needed for this case\"."
- "Privacy: work only with the fictional data provided. Nothing is stored."

### 1.3 Data and pitch (CASE)
- "DATA PROVIDED (frozen on 2 December 2026, nothing is added during the hack)".
- "Some cantonal texts differ from each other: this is real, and your tool must handle it."
- PITCH: "Show a live demo on a real counter situation, not slides only. Explain how your rules are built and how you handle missing or conflicting information."

### 1.4 Judging criteria and weights
CASE "What the judges look for" says: "Guidance to aim for. These are not scored individually." PPT slide 13 gives the weights.

| Criterion | Weight | Key lines |
|---|---|---|
| Accuracy & sourcing | **40%** | "Every answer is correct for the person's age, health situation, vaccination history and canton." "Every answer shows its source: the exact passage, the document, its version and date." "When the data does not answer the question, the tool says \"I don't know\" and points to where to check, instead of guessing." "The same correct answer comes out in German and in French." |
| Safety & feasibility | **30%** | "Medical and legal rules (age limits, intervals, cantonal permissions, cases needing a doctor) are coded as explicit, traceable rules". "The tool recognises the cases where a doctor is needed (e.g. pregnancy, immunodeficiency, unknown vaccination status) and says so clearly." "The tool still works when a fact changes or information is missing or contradictory, and the team can explain how it would be kept up to date and deployed in a real pharmacy." |
| Pharmacist usability | **20%** | "about 30 seconds, never more than one minute"; "asks only the follow-up questions that matter, in a logical order"; "due or not, which vaccine, allowed here or doctor needed, and why." |
| Creativity | **10%** | "messy handwriting, incomplete booklets, conflicting cantonal rules, multilingual answers"; extras: "more vaccines, English or Italian, reminders for the next dose, a patient-friendly format". |

PPT slide 13 also says: "Accuracy and safety carry 70% of the score: a correct, sourced answer matters more than a polished interface."

### 1.5 Final presentation (PPT slide 14)
- "Live demo: The full flow: booklet scan, vaccination status, counter questions and patient explanation, with sources shown"
- "Live test: The jury uses the same unseen cases for every team: 2–3 pharmacist questions and one booklet, then changes one fact or switches to French"
- "Pitch: Benefits for pharmacists and patients, how a partner could adopt and run it, technical design and safety approach (accuracy test results if possible)"

### 1.6 Guardrails: "Six non-negotiables" (PPT slide 11)
1. "Cited answers: Every statement cites the exact passage, with link, version and date"
2. "Honest limits: Says 'I don't know, check X'; asks only for facts that change the answer"
3. "Neutral: Never prefers one product or brand over another"
4. "General information: No diagnoses; refers to a doctor when sources say so. The pharmacist decides"
5. "Multilingual: German and French with identical results; English and Italian a bonus"
6. "Private by design: Fictional data only; nothing is stored, nothing leaves the device"

PPT slide 12 adds: "Canton and schedule rules must be explicit, not left to the model".

### 1.7 Example questions (PPT slide 10)
- "Patient, 55 years old, wants flu and shingles vaccines today. Allowed together? Covered? Can I give it in my canton?"
- "Booklet: a patient brings a paper vaccination booklet. The pharmacist scans it, confirms one unclear entry and gets the status: what is up to date, which boosters are due and when."

### 1.8 Vaccine scope: the three sources do not agree
- **CASE:** "Core (status and calculation mandatory): influenza, COVID-19, tick-borne encephalitis (FSME/TBE), shingles (herpes zoster), diphtheria-tetanus boosters (with or without pertussis), pneumococcal." That is 6 vaccines. It adds: "The final list is confirmed at the kick-off."
- **README section 1:** "The 8 vaccines your solution must cover". The list adds **Meningococcal** and **RSV**.
- **PPT slide 12:** "Mandatory (detailed status and calculation): Shingles, RSV, Influenza, COVID-19, FSME, Tetanus/Diphtheria, Pertussis, with or without Polio, Pneumococcal, Meningococcal".
- **Conclusion:** use the 8 vaccines.

### 1.9 README rules
- "Use 5 December 2026 as \"today\" when you work out what is due."
- "If an entry cannot be read with certainty, your assistant should say so rather than guess."
- "If anything in this pack, in a model's answer or in your own logic disagrees with them, the official document wins."
- "Where the cantonal text and pharmaSuisse differ, the cantonal text was used."
- "Keep the pack internal."

### 1.10 Warning about the slides
PPT slides 5 and 6 say: "From January 2027, vaccinations and the service fee in Swiss pharmacies are covered by basic health insurance (OKP) for everyone aged 16 and over." That is a simplification. D02 limits coverage to the listed indications: "Es erfolgt keine Kostenübernahme für andere Impfungen oder Impfindikationen ausserhalb der Regelung von Artikel 12a KLV" (D02 p.2). Per the README, the official document wins.

---

## 2. Federal framework from 1 January 2027

**Pharmacist without a medical order, age 16+.** D03 p.3, section 2.1: "Mit diesen KLV-Änderungen dürfen entsprechend qualifizierte Apothekerinnen und Apotheker, von einzelnen Ausnahmen abgesehen bei Versicherten ab 16 Jahren ohne ärztliche Anordnung prophylaktische Impfungen (Impfstoff und Verimpfung) und die Impfberatung nach Artikel 12a KLV zulasten der OKP durchführen. Dies betrifft zum Beispiel die Impfung gegen Grippe, Covid-19, FSME oder Herpes Zoster und diverse Auffrischimpfungen." NAT line 2 has the same rule.

**Age 16+ rule.** D03 p.3: "Für die Kostenübernahme gilt das Mindestalter der Versicherten von 16 Jahren. Dies entspricht dem derzeit in den Kantonen geltenden Mindestalter. Bei jüngeren Versicherten überprüfen Kinderärztinnen und Schulärzte im Rahmen der Vorsorgeuntersuchungen den Impfstatus und führen Impfungen durch." NAT line 4: "16 years for cost coverage."

**How ages are counted.** D02 p.3, "Altersangaben": "ab 65 Jahren = ab dem 65. Geburtstag" and "Alter 4–7 Jahre = ab dem 4. Geburtstag bis zum Tag vor dem 8. Geburtstag". So "16+" means from the 16th birthday. The 16 example is my reading by analogy; the document only gives the 65 example.

**Who may give a covered vaccination.** D02 p.2, Einleitung: "Die Kostenübernahme der vergütungsfähigen Impfungen ist eingeschränkt auf die Durchführung oder Anordnung durch einen Arzt oder eine Ärztin sowie auf die Durchführung durch einen Apotheker oder eine Apothekerin nach Massgabe von Artikel 26 KVG und Artikel 4a Absatz 1 Buchstabe e und Absatz 1bis KLV."

**General conditions for coverage (D02 p.2, "2. Grundsatz").**
- (1) The vaccination is listed in Art. 12a KLV.
- (2) "Der Impfstoff ist in der Spezialitätenliste aufgeführt … In der SL festgelegte Limitierungen eines Impfstoffs sind zusätzlich zu berücksichtigen".
- "Bei beruflichen und reisemedizinischen Indikationen erfolgt keine Kostenübernahme durch die OKP. Wenn eine Leistungspflicht der Militär- oder Unfallversicherung besteht, geht diese vor."
- The Spezialitätenliste (SL) itself is **not in the pack**. The tool must answer "check the SL" for anything that depends on it.

**Franchise.** D02 p.2: "Seit dem 1. Januar 2026 sind die Impfungen nach Artikel 12a KLV und die dazugehörige Beratung von der Franchise befreit. Der Selbstbehalt für die Versicherten bleibt unverändert." See also NAT line 8 and D03 p.3.

**The canton is a separate check.** D03 p.3: "Basierend auf Artikel 24 Absatz 3 des Heilmittelgesetztes … erteilen die Kantone den Apothekerinnen und Apothekern die Bewilligung zum Impfen und bezeichnen, welche Impfungen dies im jeweiligen Kanton betrifft." NAT line 6: "A pharmacist can only bill what the canton allows: combine with Overview." cantonal__README.csv: "This table describes whether a pharmacist MAY vaccinate. Whether the OKP pays from 2027 is a separate question: see National_2027."

**Pharmacist qualification.** D03 p.3: "Als Kompetenznachweis gelten ein eidgenössischer Titel ab 2022 oder ein gültiger Fähigkeitsausweis FPH Impfen und Blutentnahme der Fachgesellschaft Offizin." NAT line 7 has the same.

**Logic for the engine.** "Pharmacy may give it and the OKP pays" = canton allows it (Rules.csv) **AND** age is 16 or over **AND** a D02 indication matches **AND** no medical-order trigger from section 3 below applies **AND** it is not an occupational or travel indication. The SL condition is shown to the pharmacist as "check the SL".

---

## 2b. Per vaccine: OKP coverage in a pharmacy from 1.1.2027

"No order" means a qualified pharmacist may give it at OKP cost without a medical order, provided the canton allows it and the person is 16 or over. Any indication that falls under a section 3 trigger needs a **medical order**.

### 2b.1 Influenza: D02 section 4.6, pp.6–8 (Art. 12a Abs. 1 Bst. f)
- **Covered, no order:**
  - "Personen ab 65 Jahren | 1 Dosis jährlich zur Abdeckung der Grippesaison | Hochdosisimpfstoff nur gemäss Spezialitätenliste" (p.6).
  - Risk groups (pp.7–8): "Bewohnende und Patientinnen und Patienten in Pflegeheimen und in Einrichtungen für Personen mit chronischen Erkrankungen".
  - "Personen ab 6 Monaten aufgrund einer der folgenden Indikationen". This covers cardiovascular, lung, liver, spleen, kidney, neuromuscular, diabetes with organ effects, "Adipositas ab BMI ≥40" and neoplasias. For pharmacy use the age floor is 16.
  - Schedule for adults: "Kinder ab 9 Jahren und Erwachsene: 1 Dosis zur Abdeckung der jährlichen Grippesaison".
- **Needs a medical order:**
  - "Schwangere Personen und Personen, die in den letzten 4 Wochen entbunden haben" (p.7). The pregnancy part needs an order. Whether the 4-weeks-postpartum part counts as "Schwangerschaft" is **unverified**.
  - The "Immunstörungen" and "Transplantationen" sub-lists (p.8), for example HIV, immunosuppressive therapy, congenital immune defects. These fall under the Immunschwäche trigger.
  - "Lymphom, Leukämie, Myelom" (p.8). Matches the D03 example of Immunschwäche.
- **Not covered:**
  - A healthy adult under 65. D01 p.25 says the vaccination "kann auch für alle Personen in Betracht gezogen werden, die ihr Risiko für eine Grippe aus privaten [Gründen reduzieren möchten]", but D02 has no such indication. So it is recommended but not covered.
  - Occupational indications are excluded (D02 p.2).

### 2b.2 COVID-19: D02 section 4.16, pp.17–18 (Bst. p)
- **Covered, no order:**
  - "Personen ab 65 Jahren | 1 Dosis im Herbst/Winter" (p.17).
  - "Personen ab 16 Jahren aufgrund einer der folgenden Indikationen: | 1 Dosis im Herbst/Winter (unabhängig von vorgängiger Anzahl Dosen / Erkrankungen)" (p.17). This covers cardiovascular, lung, liver, kidney and metabolic conditions, BMI ≥35 and Trisomie 21.
- **Needs a medical order:**
  - "Schwangere Frauen | 1 Dosis in jeder Schwangerschaft ab dem 2. Trimenon" (p.17).
  - The p.18 block "Neoplasien, Transplantationen, weitere Erkrankungen/Therapien, die das Immunsystem schwächen", for example "Schwere Immunsuppression (inkl. HIV-Infektion …)" and "Hereditäre Immundefekte".
  - "Ungeimpfte Personen ab 6 Monaten bis 15 Jahren mit schwerer Immundefizienz | … gemäss ärztlicher Verordnung".
  - "Personen nach Blutstammzelltransplantation | … Zeitpunkt nach ärztlicher Verordnung" (p.18).
- **Not covered:** a healthy adult aged 16 to 64.

### 2b.3 TBE / FSME: D02 section 4.11, p.14 (Bst. k)
- **Covered, no order:** "Personen ab 3 Jahren (ab 1 Jahr bei erhöhtem Risiko einer Zeckenexposition im Einzelfall), die in einem FSME-Risikogebiet wohnen oder sich dort zeitweise aufhalten. | 3 Dosen zur Grundimmunisierung, bei immundefizienten Personen ggf. eine 4. Dosis | danach Auffrischimpfung alle 10 Jahre".
- Risk area: "Als FSME-Risikogebiet gilt die ganze Schweiz mit Ausnahme des Kantons Tessin. Die Impfung ist aber auch indiziert bei Personen aus dem Kanton Tessin, die sich zeitweise in einem Risikogebiet aufhalten."
- **Needs a medical order:** an immunodeficient person (the possible 4th dose), under the Immunschwäche trigger.
- **Not covered:** "Keine Kostenübernahme bei beruflicher Indikation." (p.14).

### 2b.4 Herpes zoster: D02 section 4.17, p.19 (Bst. q)
- **Specific limitation:** "Kostenübernahme nur bei Verwendung des adjuvantierten Subunit-Impfstoffs". The tool must name the vaccine type only, never a brand.
- **Covered, no order:** "Personen ab 65 Jahren | 2 Dosen im Abstand von 2 Monaten".
- **Needs a medical order:**
  - "Personen ab 50 Jahren mit einer aktuellen oder zukünftigen (insbesondere zellulären) Immunschwäche … | 2 Dosen im Abstand von 2 Monaten".
  - "Personen ab 18 Jahren, die derzeit an einer schweren Immunschwäche leiden … | 2 Dosen idealerweise innerhalb 6 Monate".
  - Both risk indications are defined by Immunschwäche, which triggers Art. 4a Abs. 1bis. So the **only no-order pharmacy indication is age 65 and over**.
  - "Zukünftige" (future) immunodeficiency is not obviously covered by the D03 wording. That case is **unverified**.
- **Not covered:** an immunocompetent adult aged 50 to 64.

### 2b.5 Diphtheria, tetanus, pertussis booster (± polio): D02 sections 4.1 (p.4), 4.2 (p.5), 4.3 (p.5)

**dT (section 4.1, p.4). Covered, no order:**
- "Alter 16–24 Jahre: Auffrischimpfung | 1 Dosis alle 10 Jahre (nach letzter Dosis)"
- "Alter 25 Jahre: Auffrischimpfung | 1 Dosis"
- "Alter 25–64 Jahre: Auffrischimpfung | 1 Dosis alle 20 Jahre (nach letzter Dosis)"
- "Personen ab 65 Jahren: Auffrischimpfung | 1 Dosis alle 10 Jahre (nach letzter Dosis)"

**dT. Needs a medical order:**
- "Nachholimpfungen für ungeimpfte, unvollständig oder verspätet geimpfte Personen oder bei unbekanntem Impfstatus". Triggers: catch-up of basic immunisation, and unknown status.
- "Alter 25–64 Jahre mit Immundefizienz: … 1 Dosis alle 10 Jahre".
- "Impfung bei individuell erhöhtem Risiko, z.B. nach Exposition mit einem Diphtheriefall | 1 Dosis nach ärztlicher Anordnung".

**CONFLICT: tetanus after an injury.**
- D02 p.4: "Tetanus-Prophylaxe bei Verletzungen: Auffrischimpfung gemäss klinischer Indikation | 1 Dosis nach ärztlicher Anordnung".
- D03 p.4: "Ausnahme: Die Tetanus-Prophylaxe nach Verletzungen bei Personen mit vollständiger Grundimmunisierung kann ohne ärztliche Anordnung von Apothekerinnen und Apotheker zulasten OKP durchgeführt werden, zum Beispiel im Rahmen einer Wundversorgung in der Apotheke."
- NAT line 5 follows D03.
- The tool should show both passages and say "doctor or check". Ask the mentors.

**Pertussis (section 4.2, p.5).**
- Specific limitation: "Keine Kostenübernahme zum indirekten Schutz von anderen Personen (Familie, Beruf)". Note: "Keine Kostenübernahme bei beruflicher Indikation."
- Covered, no order: "Alter 25 Jahre: Auffrischimpfung | 1 Dosis"; "Nachholimpfungen für ungeimpfte oder unvollständig geimpfte Personen bis 25 Jahre". The catch-up is **unverified**: pertussis is not named in the D03 catch-up trigger, but in practice it is given together with dT.
- Needs a medical order: "Schwangere zum transplazentaren Schutz des Neugeborenen | 1 Dosis in jeder Schwangerschaft".
- Not covered: a pertussis booster for an adult over 25 who is not pregnant. How this works with combination vaccines depends on the SL, which is not in the pack: **unverified**.

**Polio (section 4.3, p.5).**
- The only adult indication is "Nachholimpfungen für ungeimpfte oder unvollständig geimpfte Personen in jedem Alter". That is a catch-up, so it needs a **medical order**.
- There is no routine adult polio booster in D02.

### 2b.6 Pneumococcal: D02 section 4.8, pp.10–11 (Bst. h)
- **Specific limitations (p.10):** "Kostenübernahme der Impfung bei Personen mit einem erhöhten Risiko nur bei Kindern bis 5 Jahre sowie bei Personen ab 18 Jahren." and "Kostenübernahme nur bei Verwenden eines Pneumokokken-Konjugatimpfstoffs (PCV)."
- **Covered, no order:**
  - "Personen ab 65 Jahren | Einmalig 1 Dosis eines möglichst hochvalenten konjugierten PCV-Pneumokokken-Erwachsenen-Impfstoffs".
  - "Zusatzimpfung für Personen ab 65 Jahren, die sich seit dem 01.01.2023 bis 31.12.2025 mit einem 13- oder 15-valenten PCV-Impfstoff impfen liessen. | Einmalig 1 Dosis …" (p.10).
  - Risk conditions "Personen bis 5 Jahre und ab 18 Jahren" (p.11) that are not immune-related, for example "Herzinsuffizienz ab NYHA III/IV", "Chronisch obstruktive Pneumopathie ab GOLD Stadium 3", "Leberzirrhose", "Niereninsuffizienz ab Stadium 3 (GFR < 60 ml/min)", "Zöliakie", "Cochleaimplantat, in situ oder geplant". Adult schedule: "1 Dosis bei Impfbeginn ab 2 Jahren".
- **Needs a medical order:**
  - "Blutstammzelltransplantation" and "Solidorgantransplantation".
  - Lymphom/Leukämie/Myelom, "Medikamentöse Immunsuppression", "HIV-Infektion", "Angeborene Immundefizienz …".
  - Unclear, to ask the mentors: whether "Asplenie", "Bronchiektasien bei Antikörpermangel" and "Schweres Asthma bei … oralen Steroiden" count as Immunschwäche.
- **Not covered:** age 16 or 17 with a risk condition, because risk-group coverage applies only from 18.

### 2b.7 Meningococcal: D02 section 4.9 (ACWY, p.12) and section 4.10 (B, p.13) (Bst. i, j)
- **Covered, no order:** "Jugendliche 11-19 Jahre | 1 Dosis" (ACWY, p.12) and "Jugendliche 11–19 Jahre | 2 Dosen" (B, p.13). In a pharmacy that means ages **16 to 19** only.
- **Needs a medical order:**
  - "Postexpositionsprophylaxe nach einem engen Kontakt …" (pp.12–13). Post-exposure is a trigger.
  - Risk groups "Personen ab 2 Monaten" with complement deficiencies, asplenia and similar. These are probably Immunschwäche, but that is my interpretation and **unverified**.
- **Not covered:** "Keine Kostenübernahme bei reisemedizinischer Indikation." and "Keine Kostenübernahme bei beruflicher Indikation." (pp.12–13). Also any healthy adult aged 20 or over.

### 2b.8 RSV: D02 section 4.20, p.21 (Bst. t)
- **Specific limitation:** "Keine Kostenübernahme der RSV-Impfung für erwachsene Personen - unabhängig vom Alter und von Risikofaktoren - ausser für schwangere Personen in der 32 0/7–36 0/7 Schwangerschaftswoche".
- **The only indication:** "Schwangere Personen im Gestationsalter von 32 0/7 bis und mit 36 0/7 Schwangerschaftswochen zur transplazentaren Immunisierung des Neugeborenen mit Geburtstermin Oktober–März (RSV-Saison) | 1 Dosis (einmalig)". This is pregnancy, so it needs a **medical order**.
- **Result:** RSV is **never OKP-covered when given by a pharmacist without an order**.
- **Recommended but not covered.** D05 (p.6–7 of the web print) recommends a single dose "für alle Personen ab 75 Jahren", for 65 to 74 with high risk, and for 18 to 64 with very high risk. Its metadata row states "not reimbursed for non-pregnant persons for now".
- **Canton:** RSV is allowed in 11 cantons (cantonal__Overview.csv, Count row). The tool can say "the canton allows it, the OKP does not pay". Self-pay rules are not in the pack: **unverified**.

---

## 3. Cases that need a medical order or a doctor

### 3.1 Federal triggers for OKP coverage (D03 pp.3–4, new Art. 4a Abs. 1bis KLV, in force 1.1.2027; NAT line 5)
- D03 p.3: "In bestimmten Situationen übernimmt die OKP die Kosten für Impfungen durch Apothekerinnen und Apotheker nur auf ärztliche Anordnung."

| Trigger | Verbatim (D03) | Page |
|---|---|---|
| Immunodeficiency | "Versicherte mit Immunschwäche (z.B. angeborene Immundefekte oder bei Krankheiten wie Leukämie, Lymphom, oder HIV oder bei immunsuppressiven Therapien wie Chemotherapie)." | p.3 |
| Unknown status | "Versicherte mit unbekanntem Impfstatus: wenn kein Impfausweis oder sonstige Dokumentation vorliegt, benötigt es eine medizinische Abklärung, eventuell Laboranalysen sowie deren Interpretation." | p.3 |
| Pregnancy | "Schwangerschaft: … sollen Impfungen bei Schwangeren ärztlich angeordnet werden." | p.4 |
| Live vaccines | "Lebendimpfstoffe erfordern wegen möglicher Risiken eine sorgfältige medizinische Prüfung, insbesondere bei der ersten Impfung." | p.4 |
| Post-exposure | "Postexpositionelle Impfung: … Vorgängig sind eine medizinische Risikoabschätzung und gegebenenfalls weitere Massnahmen nötig." Exception: tetanus after an injury with complete basic immunisation (see the conflict in 2b.5). | p.4 |
| Catch-up of basic immunisation | "Nachholimpfungen der Grundimmunisierung gegen Diphtherie, Tetanus und/oder Poliomyelitis erfordern eine strukturierte medizinische Beurteilung …" | p.4 |
| Mpox | "Mpox-Impfung: … Die Indikationsstellung umfasst eine Beratung durch eine spezialisierte ärztliche Fachperson." | p.4 |

### 3.2 Other "doctor needed" outcomes from the pack
- **Under 16.** D03 p.3: younger people are seen by "Kinderärztinnen und Schulärzte".
- **Canton does not list the vaccine.** cantonal__README.csv: "Not in cantonal list – … a doctor is needed."; "Follow-up doses only – first dose must be given by a doctor." Example: VD | Herpes zoster = "Follow-up doses only", "Yes for the first dose (doctor)" (Rules.csv line 181).
- **D02 entries that say "nach ärztlicher Anordnung" or "ärztlicher Verordnung".** Diphtheria exposure and tetanus after an injury (p.4); the COVID-19 severe-immunodeficiency and stem-cell-transplant schedules (p.18).
- **Clinical contraindications (D01 p.43, 5c).** "Kontraindikationen für alle Impfungen: anaphylaktische Reaktion auf eine frühere Impfung oder einen Impfstoffbestandteil. Bei einer schweren, akuten Erkrankung ist die Impfung zu verschieben." The tool should show this as a flag to refer or postpone, not as a diagnosis.

### 3.3 Mapping the triggers to the 8 vaccines
Answer "doctor needed" when any of these hold:
- pregnancy (flu, COVID-19, pertussis, RSV);
- an immunodeficiency indication (risk groups for flu, COVID-19 and pneumococcal; zoster at 50+ and 18+; dT at 25–64; meningococcal risk groups as interpreted; the possible 4th FSME dose);
- no booklet or documentation at all;
- a post-exposure situation (meningococcal PEP, diphtheria exposure, tetanus wound as per the conflict);
- catch-up of basic immunisation for D, T or Polio;
- age under 16;
- the canton marks the vaccine "Not in cantonal list", or it is the first dose under "Follow-up doses only".

---

## 4. Giving vaccines together ("allowed together?")

**D02, D03 and NAT do not say anything about giving vaccines at the same time.** D02 p.4 only says that indications for combination vaccines are repeated in each chapter. The pack does contain co-administration statements in two other documents.

**D01, Schweizerischer Impfplan 2026 (Stand Februar 2026), p.43, section "5. Allgemeine Hinweise – a) Zeitlicher Abstand zwischen den Impfungen":**
- "Die gleichzeitige Verabreichung verschiedener Impfstoffe in einem bestimmten Alter ist aus immunologischer Sicht ohne signifikante Erhöhung der Nebenwirkungsrate möglich."
- "Die verschiedenen Impfstoffe, welche nicht schon als kombinierte Produkte verfügbar sind, müssen an verschiedenen Stellen appliziert und dürfen keinesfalls gemischt werden."
- "Werden zwei verschiedene virale Lebendimpfstoffe verabreicht (MMR, VZV, Gelbfieber), können sie gleichzeitig oder mit einem Mindestabstand von 4 Wochen verabreicht werden."
- "Bei inaktivierten Impfstoffen oder sequentieller Gabe von inaktivierten und Lebendimpfstoffen ist ein solcher Abstand nicht nötig, falls ein Intervall gewünscht ist, kann es beliebig gewählt werden."
- "Die Impfung gegen Herpes Zoster mit dem adjuvantierten Subunit-Impfstoff kann gleichzeitig mit anderen inaktivierten Lebendimpfstoffen verabreicht werden, möglichst an unterschiedlichen Körperstellen." This is printed as is: "inaktivier-ten Lebendimpfstoffen" is probably a typo for "inaktivierten oder Lebendimpfstoffen". Quote it exactly.

**D05, BAG Bulletin RSV, published 29.09.2026, web-print p.7:** "Die RSV-Impfung kann gleichzeitig mit, vor oder nach einer Grippe- und/oder Covid-19-Impfung erfolgen."

**D01 p.15, zoster schedule:** "Empfohlener Mindestabstand zwischen einer früheren Dosis des attenuierten Lebendimpfstoffes und der ersten Dosis des inaktivierten adjuvantierten Subunit-Impfstoffs: 2 Monate." Also: "Eine aktive Herpes Zoster-Episode sollte abgeheilt sein, bevor man mit der Impfung … beginnt."

**Answer to the slide 10 example (55-year-old, flu + shingles, same day):**
- **Together:** yes. Source: D01 p.43, the general rule plus the zoster sentence, "möglichst an unterschiedlichen Körperstellen".
- **Covered:** no for both if the person is healthy.
  - Flu is covered only from 65 or for a risk group (D02 p.6–8).
  - Zoster is covered at 50–64 only with immunodeficiency, which needs a medical order (D02 p.19; D03 p.3).
- **Canton:** look it up in Rules.csv. For example, ZH allows both (lines 202 and 205). VD allows zoster as follow-up doses only (line 181).
- **Influenza vaccine type:** the pack never says whether the flu vaccine is inactivated. Do not claim it; cite the general statement instead.
- **Combinations not in the pack:** no specific statement exists for COVID-19 + zoster, pneumococcal + flu, and so on. For these, rely on the D01 p.43 general rule or answer "check Swissmedicinfo product information" (metadata row L02, live link only).

---

## 5. Version and date strings to cite (from metadata__Sources.csv and the document headers)

- **D02:** "Referenzdokument Prophylaktische Impfungen vom 1. Januar 2027" – BAG. Header: "(Die Version vom 1. Januar 2027 ersetzt die Version vom 1. Juli 2026. Davor wurde in Artikel 12a KLV auf die Version vom 1.1.2026 referenziert.)" Footer: "Art. 12a KLV Referenzdokument Prophylaktische Impfungen vom 1. Januar 2027". 21 pages. Metadata: "Version of 01.01.2027 (replaces version of 01.07.2026)". URL in metadata row D02.
- **D03:** "Kommentar zu den Änderungen der KLV vom 9. Juni 2026 per 1. Juli 2026 und 1. Januar 2027 (AS 2026 336 vom 24. Juni 2026)" – BAG, Direktionsbereich Kranken- und Unfallversicherung. 7 pages. Metadata: "Amendment of 09.06.2026, published 24.06.2026". The Art. 4a Abs. 1bis change: "Diese Änderung tritt per 1. Januar 2027 in Kraft." (p.4).
- **D01:** "Schweizerischer Impfplan 2026" – BAG / EKIF. "Stand Februar 2026" (page margin "Februar 2026"). 50 pages.
- **D05:** "Empfehlungen zur Impfung und Immunisierung gegen das Respiratorische Synzytial-Virus (RSV), Update 2026 (BAG Bulletin 2026, 1, 36–88)". "Veröffentlicht am 29. September 2026". Web print of 12 pages, printed 12/3/26.
- **D04:** pharmaSuisse "Erlaubte Impfungen in der Apotheke nach Kantonen (Stand: 11.11.2026)".
- **Cantonal table:** "Freeze date 02.12.2026". Each row has its own Source and Source date, for example ZH: "zh.ch – Arzneimittel (MedBV § 24 Abs. 3)", 22.09.2026.
- **NAT:** cites D03 for lines 2–7 and D02 chapter 2 for line 8 (Franchise).
- **Retrieved on:** 02.12.2026 for all official files (metadata).

---

## 6. Gaps, conflicts and design notes for the engine

1. **Tetanus after an injury:** D02 p.4 and D03 p.4 disagree. Show both passages and return "doctor / verify".
2. **Spezialitätenliste:** referenced everywhere (high-dose flu, PCV, adjuvanted zoster vaccine, SL limitations) but not in the pack. Always add "SL limitations to check".
3. **Which conditions count as "Immunschwäche":** D03 gives only examples. Asplenia, complement deficiency, antibody deficiency, oral-steroid asthma and "zukünftige" immunodeficiency are not settled. Tag these "doctor recommended (interpretation)" until the mentors confirm.
4. **Unknown status vs incomplete booklet:** D03 defines the trigger as "wenn kein Impfausweis oder sonstige Dokumentation vorliegt". A booklet with gaps is not automatically "unknown". But catch-up of D/T/Polio basic immunisation is its own trigger.
5. **Timing:** "today" is 5.12.2026, but the pharmacy OKP rule takes effect on 1.1.2027 (D03 p.4). The tool should state which date it evaluates against.
6. **Recommended vs covered:** D01 and D05 recommend vaccinations that D02 does not cover (flu at any age for private reasons; RSV for adults; zoster at 50–64 without immunodeficiency). The output needs three separate fields: recommended, OKP-covered, allowed in the canton.


## JSON shapes

// ===== TypeScript shape: insurance (OKP) and medical-order rules =====
// The rules engine evaluates three independent layers and combines them:
//   canton_permission (Rules.csv)  AND  okp_indication (D02)  AND  NOT medical_order_trigger (D03 / Art. 4a Abs. 1bis)
// Each layer's outcome carries its own source, so every answer can show its passage.

type VaccineId = "influenza" | "covid19" | "tbe" | "herpes_zoster" | "dtp_booster" | "pneumococcal" | "meningococcal_acwy" | "meningococcal_b" | "rsv";

interface SourceRef {
  doc_id: "D01" | "D02" | "D03" | "D04" | "D05" | "T01" | "NAT";
  title: string;            // exact title
  version: string;          // exact version string
  date: string;             // ISO date of the version
  page: number | null;
  section: string | null;   // e.g. "4.17"
  quote_de: string;         // verbatim passage (shown under "Source")
  url: string;
}

interface Condition {        // every condition is a test on one fact, so it can be shown and checked
  fact: "age_years" | "pregnant" | "postpartum_weeks" | "immunodeficiency" | "risk_conditions" |
        "has_vaccination_record" | "post_exposure" | "indication_type" | "canton" | "prior_doses" | "nursing_home_resident";
  op: ">=" | "<=" | "==" | "!=" | "in" | "not_in" | "intersects";
  value: number | boolean | string | string[];
}

interface OkpIndicationRule {
  rule_id: string;
  kind: "okp_indication";
  vaccine: VaccineId;
  valid_from: string;                 // "2027-01-01"
  valid_to: string | null;
  setting: "pharmacy_without_order" | "medical_order_only" | "not_covered";
  when_all: Condition[];
  schedule: { doses: number; interval?: string; repeat?: string; season?: string } | null;
  limitations: { text_de: string; source: SourceRef }[];  // e.g. "nur adjuvantierter Subunit-Impfstoff"
  sl_check_required: boolean;          // the Spezialitätenliste is not in the pack, so tell the pharmacist to check it
  source: SourceRef;
  i18n_key: string;                    // the same key is used for DE/FR/EN/IT, so the logic is identical across languages
}

interface MedicalOrderTrigger {
  rule_id: string;
  kind: "medical_order_trigger";
  valid_from: string;
  when_any: Condition[];
  exceptions: { when_all: Condition[]; note_de: string; source: SourceRef }[];
  result: "doctor_needed_for_okp";
  source: SourceRef;
  i18n_key: string;
}

interface SourceConflict {             // conflicts are first-class objects: the tool never silently picks one side
  conflict_id: string;
  kind: "source_conflict";
  topic: string;
  sources: SourceRef[];
  engine_behaviour: "show_both_and_answer_doctor_or_verify";
}

// ===== Example 1: herpes zoster, age 65+, pharmacy without order =====
{
  "rule_id": "OKP.HZ.AGE65",
  "kind": "okp_indication",
  "vaccine": "herpes_zoster",
  "valid_from": "2027-01-01",
  "valid_to": null,
  "setting": "pharmacy_without_order",
  "when_all": [
    { "fact": "age_years", "op": ">=", "value": 65 },
    { "fact": "immunodeficiency", "op": "==", "value": false },
    { "fact": "pregnant", "op": "==", "value": false }
  ],
  "schedule": { "doses": 2, "interval": "P2M" },
  "limitations": [
    {
      "text_de": "Kostenübernahme nur bei Verwendung des adjuvantierten Subunit-Impfstoffs",
      "source": {
        "doc_id": "D02",
        "title": "Referenzdokument Prophylaktische Impfungen (Art. 12a KLV)",
        "version": "Version vom 1. Januar 2027 (ersetzt Version vom 1. Juli 2026)",
        "date": "2027-01-01", "page": 19, "section": "4.17",
        "quote_de": "Kostenübernahme nur bei Verwendung des adjuvantierten Subunit-Impfstoffs",
        "url": "https://www.bag.admin.ch/dam/de/sd-web/i47oc0NkmKhD/KLV_Art.%2012a_Referenzdokument%20Prophylaktische%20Impfungen%20vom%201.%20Januar%202027.pdf"
      }
    }
  ],
  "sl_check_required": true,
  "source": {
    "doc_id": "D02",
    "title": "Referenzdokument Prophylaktische Impfungen (Art. 12a KLV)",
    "version": "Version vom 1. Januar 2027 (ersetzt Version vom 1. Juli 2026)",
    "date": "2027-01-01", "page": 19, "section": "4.17",
    "quote_de": "Personen ab 65 Jahren | 2 Dosen im Abstand von 2 Monaten",
    "url": "https://www.bag.admin.ch/dam/de/sd-web/i47oc0NkmKhD/KLV_Art.%2012a_Referenzdokument%20Prophylaktische%20Impfungen%20vom%201.%20Januar%202027.pdf"
  },
  "i18n_key": "okp.hz.age65"
}
// The companion rule OKP.HZ.AGE50_IMMUNODEF uses setting "medical_order_only", when_all [age_years >= 50, immunodeficiency == true]
// and quote "Personen ab 50 Jahren mit einer aktuellen oder zukünftigen (insbesondere zellulären) Immunschwäche ..." (D02 p.19).

// ===== Example 2: medical-order trigger, pregnancy (applies across vaccines) =====
{
  "rule_id": "MO.PREGNANCY",
  "kind": "medical_order_trigger",
  "valid_from": "2027-01-01",
  "when_any": [ { "fact": "pregnant", "op": "==", "value": true } ],
  "exceptions": [],
  "result": "doctor_needed_for_okp",
  "source": {
    "doc_id": "D03",
    "title": "Kommentar zu den Änderungen der KLV vom 9. Juni 2026 per 1. Juli 2026 und 1. Januar 2027",
    "version": "AS 2026 336 vom 24. Juni 2026",
    "date": "2026-06-24", "page": 4, "section": "2.1 (Art. 4a Abs. 1bis KLV)",
    "quote_de": "Schwangerschaft: Schwangere sind in der Schweiz engmaschig ärztlich betreut. Im Hinblick auf die Kohärenz der Versorgung sollen Impfungen bei Schwangeren ärztlich angeordnet werden.",
    "url": "https://www.bag.admin.ch/dam/it/sd-web/hB7uwEMylr2J/Kommentar%20zu%20den%20%C3%84nderungen%20der%20KLV%20per%201.7.2026%20und%201.1.2027.pdf"
  },
  "i18n_key": "mo.pregnancy"
}
// The same shape covers MO.IMMUNODEFICIENCY, MO.UNKNOWN_STATUS (has_vaccination_record == false), MO.LIVE_VACCINE,
// MO.CATCHUP_DTPOLIO, MO.MPOX, and MO.POST_EXPOSURE. MO.POST_EXPOSURE carries an exception:
//   { when_all:[{fact:"indication_type",op:"==",value:"tetanus_wound"},{fact:"prior_doses",op:">=",value:"complete_basic_immunisation"}],
//     note_de:"Ausnahme: Die Tetanus-Prophylaxe nach Verletzungen bei Personen mit vollständiger Grundimmunisierung kann ohne ärztliche Anordnung ... durchgeführt werden" (D03 p.4) }
// That exception is linked to CONFLICT.TETANUS_WOUND below.

// ===== Example 3: RSV adult, not covered (recommended elsewhere, canton may allow) =====
{
  "rule_id": "OKP.RSV.ADULT_NOT_COVERED",
  "kind": "okp_indication",
  "vaccine": "rsv",
  "valid_from": "2027-01-01",
  "valid_to": null,
  "setting": "not_covered",
  "when_all": [
    { "fact": "age_years", "op": ">=", "value": 16 },
    { "fact": "pregnant", "op": "==", "value": false }
  ],
  "schedule": null,
  "limitations": [],
  "sl_check_required": false,
  "source": {
    "doc_id": "D02",
    "title": "Referenzdokument Prophylaktische Impfungen (Art. 12a KLV)",
    "version": "Version vom 1. Januar 2027 (ersetzt Version vom 1. Juli 2026)",
    "date": "2027-01-01", "page": 21, "section": "4.20",
    "quote_de": "Keine Kostenübernahme der RSV-Impfung für erwachsene Personen - unabhängig vom Alter und von Risikofaktoren - ausser für schwangere Personen in der 32 0/7–36 0/7 Schwangerschaftswoche",
    "url": "https://www.bag.admin.ch/dam/de/sd-web/i47oc0NkmKhD/KLV_Art.%2012a_Referenzdokument%20Prophylaktische%20Impfungen%20vom%201.%20Januar%202027.pdf"
  },
  "i18n_key": "okp.rsv.adult_not_covered"
}
// The companion rule OKP.RSV.PREGNANT_32_36 uses setting "medical_order_only" (pregnancy trigger), when_all [pregnant==true, gestational week 32+0..36+0, due date Oct–Mar], 1 dose.

// ===== Conflict object (tetanus after an injury) =====
{
  "conflict_id": "CONFLICT.TETANUS_WOUND",
  "kind": "source_conflict",
  "topic": "Tetanus prophylaxis after injury in pharmacy: medical order or not?",
  "sources": [
    { "doc_id": "D02", "title": "Referenzdokument Prophylaktische Impfungen (Art. 12a KLV)", "version": "Version vom 1. Januar 2027", "date": "2027-01-01", "page": 4, "section": "4.1",
      "quote_de": "Tetanus-Prophylaxe bei Verletzungen: Auffrischimpfung gemäss klinischer Indikation | 1 Dosis nach ärztlicher Anordnung", "url": "https://www.bag.admin.ch/dam/de/sd-web/i47oc0NkmKhD/KLV_Art.%2012a_Referenzdokument%20Prophylaktische%20Impfungen%20vom%201.%20Januar%202027.pdf" },
    { "doc_id": "D03", "title": "Kommentar zu den Änderungen der KLV vom 9. Juni 2026", "version": "AS 2026 336 vom 24. Juni 2026", "date": "2026-06-24", "page": 4, "section": "2.1",
      "quote_de": "Ausnahme: Die Tetanus-Prophylaxe nach Verletzungen bei Personen mit vollständiger Grundimmunisierung kann ohne ärztliche Anordnung von Apothekerinnen und Apotheker zulasten OKP durchgeführt werden", "url": "https://www.bag.admin.ch/dam/it/sd-web/hB7uwEMylr2J/Kommentar%20zu%20den%20%C3%84nderungen%20der%20KLV%20per%201.7.2026%20und%201.1.2027.pdf" }
  ],
  "engine_behaviour": "show_both_and_answer_doctor_or_verify"
}

// ===== Optional: co-administration fact (not an OKP rule, but the slide 10 question asks for it) =====
{
  "rule_id": "COADMIN.HZ_SUBUNIT.WITH_OTHERS",
  "kind": "coadministration",
  "vaccines": ["herpes_zoster", "*"],
  "same_day_allowed": true,
  "note_de": "möglichst an unterschiedlichen Körperstellen",
  "source": { "doc_id": "D01", "title": "Schweizerischer Impfplan 2026", "version": "Stand Februar 2026", "date": "2026-02-01", "page": 43, "section": "5a",
    "quote_de": "Die Impfung gegen Herpes Zoster mit dem adjuvantierten Subunit-Impfstoff kann gleichzeitig mit anderen inaktivierten Lebendimpfstoffen verabreicht werden, möglichst an unterschiedlichen Körperstellen.",
    "url": "https://www.bag.admin.ch/dam/de/sd-web/Oj0BSN-w-Ggs/Schweizerischer%20Impfplan_2026_DE_Web_final%20(3).pdf" }
}
// The "2026-02-01" date is a normalisation of "Stand Februar 2026"; the exact day is not given in the document.

## Open questions
- Tetanus after an injury: D02 p.4 (KLV reference doc 1.1.2027) says '1 Dosis nach ärztlicher Anordnung', but D03 p.4 (BAG Kommentar) and the cantonal National_2027 sheet say a pharmacist may give it at OKP cost without an order if basic immunisation is complete. Which one should the tool apply?
- Final vaccine list: the case page lists 6 core vaccines, while the README and slide 12 list 8 (adding meningococcal and RSV, plus pertussis ± polio). Are all 8 confirmed as mandatory?
- Reference date: the README sets 'today' = 5 Dec 2026, but pharmacy vaccination at OKP cost only starts on 1 Jan 2027. For counter questions, should the tool evaluate coverage as of 5 Dec 2026 or under the 2027 rules?
- Scope of 'Immunschwäche' in Art. 4a Abs. 1bis: do asplenia, complement deficiencies, antibody deficiency, severe asthma on oral steroids, and 'zukünftige Immunschwäche' (zoster age 50+) all require a medical order?
- Influenza for people within 4 weeks after giving birth (D02 p.7): does this count as 'Schwangerschaft' (medical order), or can a pharmacist give it without an order?
- Risk-group indications (e.g. COPD GOLD 3 for pneumococcal, diabetes for COVID-19): may the pharmacist rely on the patient's statement, or is documentation of the condition needed for OKP billing?
- Unknown vaccination status: does an incomplete or partly unreadable booklet count as 'unbekannter Impfstatus' (medical order), or only the case where no booklet or documentation exists at all?
- Pertussis for adults over 25 (not pregnant) is not in D02. How should the tool answer when only a dTpa combination vaccine would be used? The Spezialitätenliste is not in the pack.
- RSV for adults aged 75+ is recommended (BAG Bulletin 29.09.2026) and allowed by 11 cantons, but not OKP-covered. Should the tool explicitly say 'allowed here, self-pay', given that the pack contains no self-pay rules?
- The Spezialitätenliste (high-dose flu, PCV, adjuvanted zoster vaccine limitations) is referenced throughout D02 but not provided. Is 'check the SL' an acceptable answer, or will the jury test SL-specific limits?
- Co-administration: the only general statement is in the Impfplan 2026 p.43 (plus the RSV Bulletin for RSV with flu/COVID-19). Is citing it enough for 'allowed together?', and does the zoster sentence ('anderen inaktivierten Lebendimpfstoffen') have an official corrected wording?
- In the jury live test ('changes one fact'), which kinds of facts will change: age, canton, pregnancy, immunodeficiency, or a booklet date? This tells us which follow-up questions to prioritise.

# Reader: booklets

# Part B: vaccination booklet gold reference (B1 to B5)

## How this was read
- I opened all 13 JPGs in `/Users/sidahmedbouamama/Projects/deepsleep_start_hack_2026/docs/case/data/03_Vaccination_booklets/` with the Read tool. For every handwritten date or label that was not clear, I made a zoomed crop (2x to 5x).
- Crops and the crop script are in `/private/tmp/claude-501/s/383395123983/scratchpad/crops/` and `/private/tmp/claude-501/s/383395123983/scratchpad/crop.py`. The repo was not changed.
- Context checked: `00_README.txt` (booklets section, lines 56-63), `case_definition.txt` (lines 62-70) and `metadata__Sources.csv` (rows B1.1 to B5.2).
  - The README says to use **5 December 2026 as "today"**.
  - It also says: "If an entry cannot be read with certainty, your assistant should say so rather than guess."
- **Notation used in the tables:**
  - `[?]` means a character I cannot read. `[??]` means several.
  - "p2" means the page number printed in the booklet, not the file name. Row numbers count from the top of the table on that page.
  - "label" means a printed sticker. "hw" means handwritten.
- I give an ISO date only where it is unambiguous. Two-digit years are expanded only where the century is obvious (birth year, or the label's EXP date).

## Booklet summary
| ID | File(s) | Name as written | Birth date | Sex | Address (canton) | Entry language | Pages / sections shown |
|---|---|---|---|---|---|---|---|
| B1 | B1_Meier_p1-2, p3-4, p5-6 | Meier, Laura | 14.03.1992 | w | Hardstrasse 117, 8003 Zürich (ZH) | DE | p1 personal; p2 DTP+Polio; p3 MMR; p4 FSME; p5 Andere Impfungen; p6 Grippe (**empty**) |
| B2 | B2_Rochat_p1-2, p3-4 | Rochat, Pierre-Alain | 02.08.1959 | m | Rue de la Côte 52, 2000 Neuchâtel (NE) | FR (French form) | p1 Données personnelles; p2 Diphtérie-Tétanos-Coqueluche-Poliomyélite; p3 Grippe saisonnière; p4 Autres vaccinations. No MMR page and no FSME page in the photos |
| B3 | B3_Zbinden_p1-2, p3-4, p5-6 | Zbinden-Gerber, Margrit | 11.06.1948 | w | Scheibenstrasse 33, 3014 Bern (BE) | DE | p1 personal (Allergien: "Penicillin?"); p2 DTP+Polio; p3 FSME; p4 Grippe; p5 Andere; p6 MMR (**empty**) |
| B4 | B4_Furrer_p1-2, p3-4 | Furrer, Daniel | 23.01.1981 | m | Furkastrasse 64, 3900 Brig (VS) | DE | p1 personal; p2 DTP+Polio; p3 FSME; p4 Andere. No Grippe page and no MMR page in the photos |
| B5 | B5_Morand_p1-2, p3-4 | Morand, Léa | 30.09.2007 | F | Chemin de Montelly 11, 1007 Lausanne (VD) | FR (French form) | p1 Données personnelles; p2 DTP+Polio; p3 Rougeole-Oreillons-Rubéole; p4 Autres vaccinations |

**Canton:** no booklet writes the canton. It comes from the postcode and town, and it matches `metadata__Sources.csv` (B1 ZH, B2 NE, B3 BE, B4 VS, B5 VD; entries DE/FR). Allergy and remarks boxes are empty in every booklet except B3 (allergy box: "Penicillin?").

**Common form layout:**
- Each page has a trilingual heading (DE / FR / IT) and a 3-column table.
- DE column headers: `Datum | Impfstoff / Handelsname / Ch.-B. | Stempel und Unterschrift`.
- FR column headers: `Date | Vaccin / nom commercial / lot | Timbre et signature`.
- Section order differs between booklets: FSME is p4 in B1 and p3 in B3/B4; Grippe is p6 in B1, p3 in B2, p4 in B3. **So the reader must classify the section from the printed heading, never from the page number.**
- Every page footer reads "FICTIONAL - START Hack League Zurich 2026 - not a real document".

---
## B1 Meier (ZH, DE)
| # | Pg/section | Date as written | Vaccine as written | Source | Lot / EXP | Stamp / signature | Conf. | Unclear |
|---|---|---|---|---|---|---|---|---|
| B1-01 | p2 DTP r1 | 16.6.92 | DiTePer + Polio | hw | - | Dr. med. R. Hohlweg, Kinder- und Jugendmedizin FMH, Wehntalerstr. 418, 8046 Zürich + sig | high | - |
| B1-02 | p2 r2 | 20.8.92 | DiTePer + Polio | hw | - | Hohlweg stamp + sig "H. Hoh[?]" | high | - |
| B1-03 | p2 r3 | 22.10.92 (written "2210.92") | DiTePer + Polio | hw | - | Hohlweg stamp + sig | high | first dot faint |
| B1-04 | p2 r4 | 5.11.93 (written "5ll.93") | DTP-Polio | hw | - | Hohlweg stamp + sig "Hohlweg" | medium | "11" drawn as two strokes like "ll"; small low dot after the 5 |
| B1-05 | p2 r5 | 12.9.97 | DTPa-[?]PV | hw | - | Hohlweg stamp + sig | medium | 1st letter after the hyphen is a looped glyph (like "d" or "l"). Probably "I" (IPV), **unverified** |
| B1-06 | p2 r6 | 03.10.2006 | dT | hw | - | Hohlweg stamp + sig | high | - |
| B1-07 | p2 r7 | 22.05.2017 | Boostrix® / dTpa | label | Lot AC37B514BA, EXP 11.2018 | Dr. med. Annina Brunner, Allgemeine Innere Medizin FMH, Seefeldstrasse [92, obscured], 8008 Zürich + sig "Brunner" | high | - |
| B1-08 | p3 MMR r1 | 28.5.93 | MMR-[??] | hw | - | Hohlweg stamp + sig | medium (date high) | suffix after "MMR-" cannot be read. Its glyphs look like the "I" in B1-05, so it could be "MMR-II", **unverified** |
| B1-09 | p3 r2 | 12.9.97 | MMR | hw | - | Hohlweg stamp + sig | high | same day as B1-05 |
| B1-10 | p4 FSME r1 | 3.4.15 | FSME-Immun® 0,5 ml / Erwachsene | label | Lot VR2Q41, EXP 08.2016 | Brunner stamp + sig "B. Br[?]" | high | - |
| B1-11 | p4 r2 | 08.05.2015 | FSME-Immun® 0,5 ml / Erwachsene | label | Lot VR2Q41, EXP 08.2016 (same lot as r1) | Brunner stamp + sig "B. Bru" | high | - |
| B1-12 | p4 r3 | **19/11.16** (strokes: "19", a slanted stroke, a short stroke, ".16") | FSME Immun | hw | none | Brunner stamp + sig "Brunner" | **low (date)** / high (product) | **The month is ambiguous: 19.11.2016 (slash read as a sloppy "1", separator missing) or 19.01.2016 (slash read as a separator).** No lot. |
| B1-13 | p5 Andere r1 | 14.6.2004 | Engerix®-B 20 / Hepatitis B | label | Lot AHBVB611AE, EXP 02.2006 | Hohlweg stamp + sig "Hohlweg" | high | - |
| B1-14 | p5 r2 | 13.12.2004 | Engerix®-B 20 / Hepatitis B | label | Lot AHBVB698AB, EXP 07.2006 | Hohlweg stamp + sig | high | - |
| B1-15 | p5 r3 | 12.06.21 | Comirnaty Ch. FE2083 | hw (lot handwritten after "Ch.") | FE2083 | red stamp "Impfzentrum Zürich-West, COVID-19 Impfung, 80[?]5 Zürich" + sig "O. Ott"[?] | high (date/product), medium (lot) | stamp postcode partly hidden by the signature |
| B1-16 | p5 r4 | 10.07.21 | Comirnaty Ch. FF0680 | hw | FF0680 (or FFO680: O vs 0) | same stamp + sig | high / medium (lot) | 0 vs O in the lot |

p6 Grippe: empty (no flu entries).

## B2 Rochat (NE, FR)
| # | Pg/section | Date as written | Vaccine as written | Source | Lot / EXP | Stamp / signature | Conf. | Unclear |
|---|---|---|---|---|---|---|---|---|
| B2-01 | p2 DTP r1 | 1977 (year only) | rappel Tétanos (recopié) | hw | - | **no stamp**; sig "J. J[?]g" | high (text) / low (evidential value) | year only; "recopié" = copied from another record |
| B2-02 | p2 r2 | 14.5.84 | Td | hw | - | Dr P.-Y. Vuillème, Médecine générale FMH, Rue des Parcs 61, 2000 Neuchâtel (partly hidden) + sig "V. Vui[?]" | high | - |
| B2-03 | p2 r3 | 07.09.2004 | Td-pur® / Diphtérie-Tétanos | label | Lot 4402312C, EXP 06.2006 | Vuillème stamp + sig | high | - |
| B2-04 | p3 Grippe r1 | 21.10.2024 | Vaxigrip Tetra® / Grippe 2024/25 | label | Lot X3K521V, EXP 06.2025 | red stamp "Pharmacie du Seyon SA, Rue du Seyon 27, 2000 Neuchâtel" + sig "M. Per[?]" | high | - |
| B2-05 | p3 r2 | 03.11.2025 | Vaxigrip® / Grippe 2025/26 | label | Lot Y1M207V, EXP 06.2026 | Pharmacie du Seyon SA + sig | high | - |
| B2-06 | p3 r3 | 03.11.2025 | Spikevax LP.8.1 lot 3008471 | hw | 3008471 | Pharmacie du Seyon SA + sig "M. M. P[?]" | high | **COVID entry written in the flu section** |
| B2-07 | p4 Autres r1 | 15.10.2026, "1re dose" | Shingrix® / Zona (Herpès zoster) | label | Lot AZOSE21BB, EXP 03.2028 | Vuillème stamp + sig "Vuillème" | high | the booklet records **only dose 1** |

## B3 Zbinden-Gerber (BE, DE)
| # | Pg/section | Date as written | Vaccine as written | Source | Lot / EXP | Stamp / signature | Conf. | Unclear |
|---|---|---|---|---|---|---|---|---|
| B3-01 | p2 DTP r1 | 1968 (year only) | Tetanus  "lt. Pat." | hw | - | **no stamp, no signature** | high (text) / low (evidential value) | "lt. Pat." = laut Patient (patient-reported) |
| B3-02 | p2 r2 | 2.7.1990 (written "2.71990") | Td | hw | - | red stamp "Dr. med. H. Siegenthaler, Arzt für Allgemeinmedizin, 3000 Bern" + sig "Siegenthaler" | high | 2nd dot faint |
| B3-03 | p2 r3 | 16.03.2010 | Revaxis® / dT-IPV | label | Lot E0291-1, EXP 09.2011 | purple stamp "Gemeinschaftspraxis Breitenrain, Dres. med. M. Aebi & S. Kunz, Moserstrasse 14, 3014 Bern" + sig "A. Ae[?]" | high | - |
| B3-04 | p3 FSME r1 | 12.4.99 | Encepur® N / FSME | label | Lot 128011, EXP 03.2000 | Siegenthaler stamp + sig | high | - |
| B3-05 | p3 r2 | 17.5.99 | Encepur® N / FSME | label | Lot 128011, EXP 03.2000 (same lot) | Siegenthaler stamp + sig "S. Siegen[?]" | high | - |
| B3-06 | p3 r3 | 6.3.2000 | Encepur | hw | none | Siegenthaler stamp + sig | high | no lot |
| B3-07 | p3 r4 | 20.05.2008 | FSME-Immun® 0,5 ml / Auffrischung | label | Lot VNR1F03A, EXP 11.2009 | Breitenrain stamp + sig | high | brand switches from Encepur to FSME-Immun |
| B3-08 | p4 Grippe r1 | 24.10.23 (written "2410.23") | Efluelda® / Grippe Hochdosis | label | Lot W5J33, EXP 06.2024 | red stamp "Apotheke am Viktoriaplatz, Kornhausstrasse 3, 3013 Bern" + sig "R. Wyss" | high | - |
| B3-09 | p4 r2 | 29.10.24 | Efluelda® / Grippe Hochdosis | label | Lot X2C81, EXP 06.2025 | Viktoriaplatz + sig "R. Wyss" | high | - |
| B3-10 | p4 r3 | 21.10.25 | Efluelda® / Grippe Hochdosis | label | Lot Y0P46, EXP 06.2026 | Viktoriaplatz + sig | high | 0 vs O in the lot |
| B3-11 | p4 r4 | 20.10.25 | Comirnaty LP.81 / COVID | hw | none | Viktoriaplatz + sig | high | **COVID entry in the flu section**; written "LP.81" (dot missing vs "LP.8.1" in B2); one day before B3-10 |
| B3-12 | p5 Andere r1 | 09.10.2013 | Pneumovax® 23 / Pneumokokken PPV23 | label | Lot K011378, EXP 05.2015 | Breitenrain stamp + sig "Aebi" | high | - |
| B3-13 | p5 r2 | 04.03.2022 | Shingrix® / Herpes zoster | label | Lot AZOSE11AA, EXP 10.2024 | Breitenrain + sig | high | - |
| B3-14 | p5 r3 | 13.05.2022 | Shingrix® / Herpes zoster | label | Lot AZOSE17AB, EXP 01.2025 | Breitenrain + sig | high | - |
| B3-15 | p5 r4 | 28.4.21 | Covid Comirnaty  "1." | hw | none | **no stamp, no signature** | high (text) | unsigned |
| B3-16 | p5 r5 | 26.5.21 | Covid Comirnaty  "2." | hw | none | **none** | high (text) | unsigned |
| B3-17 | p5 r6 | 15.12.21 | Covid Comirnaty Booster | hw | none | **none** | high (text) | unsigned |

p6 MMR: empty.

## B4 Furrer (VS, DE)
| # | Pg/section | Date as written | Vaccine as written | Source | Lot / EXP | Stamp / signature | Conf. | Unclear |
|---|---|---|---|---|---|---|---|---|
| B4-01 | p2 DTP r1 | 3.4.81 | DiTe Per Polio | hw (old cursive) | - | **no stamp**; sig "Bürgi" | medium | faint dots; cursive "D/T/P" glyphs |
| B4-02 | p2 r2 | 8.6.81 | DiTe Per Polio | hw | - | sig "B. Bür[?]" | medium | as above |
| B4-03 | p2 r3 | 10.8.81 (written "10 8.81") | DiTe Per Polio | hw | - | sig "Bürgi" | medium | faint 1st separator |
| B4-04 | p2 r4 | 2.5.86 (written "25.86") | DiTe Polio | hw | - | sig "H. H[?]" | medium | separator after "2" barely visible; read as day 2, month 5 |
| B4-05 | p2 r5 | 1996 (year only) | dT | hw | - | stamp "Dr. med. B. Imboden, Allgemeinmedizin FMH, Bahnhofstrasse 9, 3900 Brig" + sig | high (text) | year only |
| B4-06 | p2 r6 | 14.09.2006 | Boostrix® Polio / dTpa-IPV | label | Lot AC20B027AB, EXP 04.2008 | Imboden stamp + sig "Imboden" | high | - |
| B4-07 | p3 FSME r1 | 02.04.2020 | Encepur® N / FSME / TBE | label | Lot 309741D, EXP 10.2021 | stamp "Rhone-Apotheke Brig, Sebastiansplatz 2, 3900 Brig" + sig "C. Zen[?]" | high | - |
| B4-08 | p3 r2 | 04.05.2020 | Encepur® N / FSME / TBE | label | Lot 309741D, EXP 10.2021 (same lot) | Rhone-Apotheke + sig "C. Zenklusen" | high | only 2 FSME doses recorded |
| B4-09 | p4 Andere r1 | 11.3.02 | Twinrix® 720/20 / Hepatitis A+B | label | Lot AHABB204AE, EXP 05.2004 | Imboden stamp + sig | high (date medium: faint dot after "11") | - |
| B4-10 | p4 r2 | 15.4.02 | Twinrix | hw | none | Imboden stamp + sig "Imboden" | high | no lot |
| B4-11 | p4 r3 | 7.10.02 | Twinrix | hw | none | Imboden stamp + sig | high | no lot |
| B4-12 | p4 r4 | 22.6.05 | Mencevax ACWY (Reise) | hw | none | stamp "Reisemedizin Oberwallis, Impf- und Beratungsstelle, 3930 [?]" + sig "K. Kalbe[?]" | high (text) | stamp town hidden |
| B4-13 | p4 r5 | **[?].06.2013** | **Dukor[?].. 2x** | hw, **blurred/faded** | none | Reisemedizin Oberwallis stamp + struck-through sig "[?]matten" | **low** | day unreadable; product name cut off ("Dukor" + dots); "2x" written on one line |
| B4-14 | p4 r6 | 29.5.21 | Spikevax | hw | none | **no stamp**; sig "Bürgi" | high (text) | no lot, no stamp |
| B4-15 | p4 r7 | 26.6.21 | Spikevax | hw | none | **no stamp**; sig "Huber" | high (text) | no lot, no stamp |

## B5 Morand (VD, FR)
| # | Pg/section | Date as written | Vaccine as written | Source | Lot / EXP | Stamp / signature | Conf. | Unclear |
|---|---|---|---|---|---|---|---|---|
| B5-01 | p2 DTP r1 | 30.11.07 | Infanrix hexa® / DTPa-IPV-Hib-HBV | label | Lot A21CA376A, EXP 05.2009 | stamp "Dresse L. Jaquier-Pittet, Pédiatrie FMH, Av. de Béthusy 40, 1005 Lausanne" + sig | high | - |
| B5-02 | p2 r2 | 31.01.08 | Infanrix hexa® / DTPa-IPV-Hib-HBV | label | Lot A21CA376A, EXP 05.2009 (same lot as r1) | Jaquier-Pittet + sig | high | - |
| B5-03 | p2 r3 | 28.03.08 | Infanrix hexa® / DTPa-IPV-Hib-HBV | label | Lot A21CA412B, EXP 08.2009 | Jaquier-Pittet + sig | high | - |
| B5-04 | p2 r4 | 15.10.08 | Infanrix hexa® / DTPa-IPV-Hib-HBV | label | Lot A21CA458A, EXP 12.2009 | Jaquier-Pittet + sig | high | - |
| B5-05 | p2 r5 | 12.10.11 | Infanrix DTPa-IPV | label | Lot AC14B102AA, EXP 03.2013 | Jaquier-Pittet + sig | high | - |
| B5-06 | p2 r6 | 04.06.19 | Boostrix® / dTpa | label | Lot AC37B781AD, EXP 02.2021 | purple stamp "Service de santé scolaire, Établissement secondaire, 1004 Lausanne" + initials "N. N. F"[?] | high | - |
| B5-07 | p3 ROR r1 | 02.10.08 | Priorix® / ROR | label | Lot A69CB540A, EXP 06.2010 | Jaquier-Pittet + sig | high | - |
| B5-08 | p3 r2 | 08.01.09 | Priorix® / ROR | label | Lot A69CB566C, EXP 09.2010 | Jaquier-Pittet + sig | high | - |
| B5-09 | p4 Autres r1 | 04.06.19 | Menveo® / Méningocoques ACWY | label | Lot M18036, EXP 01.2021 | Service de santé scolaire + sig | high | - |
| B5-10 | p4 r2 | 04.06.19 | Gardasil® 9 / HPV | label | Lot S014597, EXP 07.2021 | Service de santé scolaire + sig "N. Fa[?]" | high | - |
| B5-11 | p4 r3 | 10.12.19 | Gardasil® 9 / HPV | label | Lot S016022, EXP 11.2021 | Service de santé scolaire + sig | high | - |
| B5-12 | p4 r4 | 10.12.19 | Engerix®-B 20 / Hépatite B | label | Lot AHBVC421AF, EXP 09.2021 | Service de santé scolaire + sig "N. N. F" | high | - |
| B5-13 | p4 r5 | 12.09.2026, "1/2" | Bexsero® / Méningocoques B | label | Lot AB4K29, EXP 07.2028 | stamp "Cabinet médical Riponne, Dr F. Corthésy, Place de [?], 1005 Lausanne" + sig "Corthésy" | high | "1/2" = dose 1 of 2; dose 2 not recorded |

**Total: 68 entries** (B1 16, B2 7, B3 17, B4 15, B5 13).

---
## Brand and product names seen, and what the booklet itself says about the antigen
| Name as seen | Booklet(s) | Antigen text printed in the booklet | Mapping status |
|---|---|---|---|
| Boostrix® | B1-07, B5-06 | "dTpa" | label says dTpa; abbreviation → antigens needs mapping table |
| Boostrix® Polio | B4-06 | "dTpa-IPV" | same |
| Revaxis® | B3-03 | "dT-IPV" | same |
| Td-pur® | B2-03 | "Diphtérie-Tétanos" | obvious: diphtheria + tetanus |
| Infanrix hexa® | B5-01..04 | "DTPa-IPV-Hib-HBV" | abbreviations → needs mapping table |
| Infanrix DTPa-IPV | B5-05 | (in the name) | needs mapping table |
| Engerix®-B 20 | B1-13/14, B5-12 | "Hepatitis B" / "Hépatite B" | obvious: hepatitis B |
| Twinrix® 720/20 | B4-09 (label), B4-10/11 (hw "Twinrix") | "Hepatitis A+B" (label only) | obvious from the label; the handwritten rows depend on the label row |
| FSME-Immun® 0,5 ml | B1-10/11, B3-07; hw "FSME Immun" B1-12 | "Erwachsene" / "Auffrischung"; FSME section | FSME/TBE: obvious from the name and section |
| Encepur® N | B3-04/05, B4-07/08; hw "Encepur" B3-06 | "FSME", "FSME / TBE" | obvious: TBE |
| Vaxigrip Tetra® | B2-04 | "Grippe 2024/25" | obvious: influenza (season printed) |
| Vaxigrip® | B2-05 | "Grippe 2025/26" | obvious: influenza |
| Efluelda® | B3-08..10 | "Grippe Hochdosis" | obvious: influenza (high dose) |
| Shingrix® | B2-07, B3-13/14 | "Zona (Herpès zoster)" / "Herpes zoster" | obvious: herpes zoster |
| Pneumovax® 23 | B3-12 | "Pneumokokken PPV23" | obvious: pneumococcal (PPV23) |
| Priorix® | B5-07/08 | "ROR"; ROR section | ROR = rougeole-oreillons-rubéole from the section heading |
| Menveo® | B5-09 | "Méningocoques ACWY" | obvious |
| Gardasil® 9 | B5-10/11 | "HPV" | obvious |
| Bexsero® | B5-13 | "Méningocoques B" | obvious |
| Comirnaty (hw) | B1-15/16, B3-11, B3-15..17 | B3 writes "Covid"/"COVID"; B1 stamp says "COVID-19 Impfung" | COVID-19 from context; strictly, needs mapping table |
| Spikevax (hw) | B2-06, B4-14/15 | none ("LP.8.1" in B2) | **needs mapping table** |
| Mencevax ACWY (hw) | B4-12 | "ACWY", "(Reise)" | meningococcal ACWY implied; needs mapping table |
| "Dukor[?].." (hw, blurred) | B4-13 | none | **unreadable + needs mapping table; do not resolve automatically** |
| MMR-[??] / MMR (hw) | B1-08/09 | MMR section | MMR from the section heading |
| DiTePer + Polio, DTP-Polio, DTPa-[?]PV, dT, Td, DiTe Per Polio, DiTe Polio, rappel Tétanos, Tetanus (hw abbreviations) | B1, B2, B3, B4 p2 | only the DTP section heading | **needs abbreviation mapping table** (case matters: dT/Td vs DT) |

**Data-pack gap:** I searched the pack's text dumps for each brand name. Only Twinrix, Shingrix, Menveo, Gardasil, Bexsero and Comirnaty appear, in `BAG_Schweizerischer_Impfplan_2026_DE.txt`; Shingrix and Spikevax also appear in the RSV bulletin dump. **Boostrix, Revaxis, Td-pur, Infanrix, Engerix, FSME-Immun, Encepur, Vaxigrip, Efluelda, Pneumovax, Priorix, Mencevax and Dukoral are not found in any dump.** A sourced brand-to-antigen table therefore has to be built and cited separately.

## Reading difficulties (to test the reader against)
1. **Date formats are mixed:** `d.m.yy` (16.6.92), `dd.mm.yy` (12.06.21), `dd.mm.yyyy` (03.10.2006) and year only (1977, 1968, 1996). Two-digit years cross the century (81, 92, 99 vs 02, 05, 21, 25).
2. **Missing or faint separators:** "2210.92", "2.71990", "2410.23", "25.86", "10 8.81". There is a **genuinely ambiguous date in B1-12 (19.11.16 vs 19.01.16).** The "11" is drawn as "ll" (B1-04).
3. **Year-only and hearsay entries:** "(recopié)" (B2-01), "lt. Pat." with no signature (B3-01).
4. **Unsigned or unstamped entries:**
   - B3-15..17 COVID: no stamp and no signature.
   - B4-01..04 and B4-14/15: signature only, no stamp.
5. **Misfiled entries:** COVID written in the influenza section (B2-06, B3-11).
6. **Blur or fading:** B4-13 is faded or out of focus. The day is unreadable and the product name is cut off.
7. **Old cursive handwriting:** B4 p2 "DiTe Per Polio", and the unknown suffix glyphs in B1-05 and B1-08.
8. **Stamps and signatures overlap printed text:** stamp postcodes and street numbers are hidden (B1-07, B1-15, B4-12, B5-13). Signatures are crossed through stamps and can only be partly read.
9. **Mixed FR/DE wording:**
   - FR terms: "rappel", "recopié", "1re dose", "ROR", "Hépatite", "Méningocoques".
   - DE terms: "Auffrischung", "Erwachsene", "Hochdosis", "lt. Pat.", "Ch." (Charge = lot).
   - The FSME section headings are trilingual.
10. **Dose-number notations:** "1re dose", "1/2", "1." / "2.", "Booster", "Auffrischung", "2x". A reader must capture these raw.
11. **Lot ambiguity:** O vs 0 (FF0680, Y0P46). Some lots are handwritten after "Ch." or "lot".
12. **Barcodes are decoys:** I checked the 13-digit numbers printed under the 36 label barcodes with the EAN-13 check-digit rule. Only 3 of 36 pass, about the rate you would expect from random digits. **Do not decode barcodes or use them to identify products.** Use the printed label text.
13. **Label EXP works as a sanity check:** on every labelled row, the date given is before the label's EXP month (checked for all labelled rows). This helps confirm the century of two-digit years and catch misreads.
14. **Same lot on consecutive doses:** B1-10/11, B3-04/05, B4-07/08, B5-01/02. This is normal; it is not a duplicate entry.
15. **Empty sections and missing pages:** B1 Grippe and B3 MMR are empty. B2 and B4 photos have no MMR page and no Grippe/FSME page respectively. **"Section not shown" is different from "section empty",** and the reader should report "information missing" for it.

## Entries a pharmacist would need to confirm
| Entry | Why |
|---|---|
| B1-12 FSME "19/11.16" | month ambiguous (Jan vs Nov 2016), no lot. This sets the base date for the next FSME dose |
| B1-08 "MMR-[??]" | suffix unreadable (MMR antigen is clear from the section) |
| B1-05 "DTPa-[?]PV" | whether it is IPV (polio) is not certain |
| B1-04 date 5.11.93 | separator and "ll" ambiguity (low impact) |
| B1-15/16 lots | O vs 0 (low impact) |
| B2-01 "1977 rappel Tétanos (recopié)" | year only, copied record, no stamp |
| B2-06 Spikevax LP.8.1 in the flu section | confirm it is a COVID dose, not a flu dose |
| B3-01 "1968 Tetanus lt. Pat." | patient-reported, unsigned |
| B3-06 "Encepur" 6.3.2000 | handwritten, no lot (stamp present) |
| B3-11 Comirnaty "LP.81" in the flu section | COVID in the flu section; no lot |
| B3-15..17 Covid Comirnaty 2021 | no stamp, no signature, no lot |
| B3 allergy "Penicillin?" | uncertain allergy (not a vaccine entry, but shown to the pharmacist) |
| B4-01..04 | old cursive, faint separators, signature only |
| B4-05 "1996 dT" | year only (stamped) |
| B4-13 "[?].06.2013 Dukor[?].. 2x" | unreadable day, truncated product, "2x" on one line. **Must not be auto-resolved** |
| B4-14/15 Spikevax 2021 | signature only, no lot |
| B4-10/11 Twinrix (hw), B4-12 Mencevax | handwritten, no lots (stamped) |
| Status-relevant (not reading issues) | B2-07 Shingrix "1re dose" only; B5-13 Bexsero "1/2" only; B4 only 2 FSME doses. The rules engine decides; the reader only reports "dose 1 recorded" |

**Design note for the backend:** the vision model should return only raw text plus confidence. Section classification, date normalisation, brand-to-antigen mapping and due dates should be deterministic code with sourced tables. `presentation.txt` line 156 says "Canton and schedule rules must be explicit, not left to the model".

## JSON shapes

// ===== 1. Strict JSON Schema for ONE transcribed booklet line (vision model output) =====
// Principle: the model transcribes; it does NOT map antigens or compute status.
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "booklet_line.v1",
  "type": "object",
  "additionalProperties": false,
  "required": ["booklet_id","image_file","page_number","section_heading_raw","section_type","row_index",
               "date_raw","date_iso","date_precision","date_alternatives",
               "product_raw","entry_source","label","lot_raw","lot_source","dose_note_raw",
               "stamp_present","stamp_text_raw","signature_present","signature_raw","struck_through",
               "flags","confidence","unclear_notes","needs_pharmacist_confirmation"],
  "properties": {
    "booklet_id":         {"type":"string"},
    "image_file":         {"type":"string"},
    "page_number":        {"type":["integer","null"], "description":"printed page number"},
    "section_heading_raw":{"type":"string", "description":"printed heading, verbatim"},
    "section_type":       {"enum":["dtp_polio","mmr","tbe","influenza","other","unknown"]},
    "row_index":          {"type":"integer","minimum":1},
    "date_raw":           {"type":"string", "description":"exactly as written; unreadable chars as [?]"},
    "date_iso":           {"type":["string","null"], "pattern":"^\\d{4}(-\\d{2}(-\\d{2})?)?$",
                           "description":"null if ambiguous; YYYY or YYYY-MM allowed only with matching precision"},
    "date_precision":     {"enum":["day","month","year","unknown"]},
    "date_alternatives":  {"type":"array","items":{"type":"string"}, "description":"plausible ISO readings when ambiguous"},
    "product_raw":        {"type":"string", "description":"vaccine text verbatim incl. [?]"},
    "entry_source":       {"enum":["printed_label","handwritten","mixed"]},
    "label": {"type":["object","null"], "additionalProperties":false,
      "required":["brand_raw","descriptor_raw","lot_raw","exp_raw"],
      "properties":{
        "brand_raw":      {"type":"string"},
        "descriptor_raw": {"type":["string","null"], "description":"2nd label line, e.g. 'dTpa', 'Grippe 2024/25'"},
        "lot_raw":        {"type":["string","null"]},
        "exp_raw":        {"type":["string","null"], "description":"as printed, e.g. '11.2018'"}}},
    "lot_raw":            {"type":["string","null"]},
    "lot_source":         {"enum":["label","handwritten","none"]},
    "dose_note_raw":      {"type":["string","null"], "description":"e.g. '1re dose','1/2','2.','Booster','Auffrischung','2x','lt. Pat.','(recopié)','(Reise)'"},
    "stamp_present":      {"type":"boolean"},
    "stamp_text_raw":     {"type":["string","null"]},
    "signature_present":  {"type":"boolean"},
    "signature_raw":      {"type":["string","null"]},
    "struck_through":     {"type":"boolean", "description":"entry itself crossed out (not the signature)"},
    "flags": {"type":"array","uniqueItems":true,"items":{"enum":[
      "two_digit_year","year_only","faint_or_missing_separator","ambiguous_date","cursive",
      "blurred","obscured_by_stamp","misplaced_section","no_stamp","no_signature",
      "patient_reported","copied_entry","no_lot","truncated_text"]}},
    "confidence": {"type":"object","additionalProperties":false,
      "required":["date","product","lot","overall"],
      "properties":{
        "date":   {"enum":["high","medium","low"]},
        "product":{"enum":["high","medium","low"]},
        "lot":    {"enum":["high","medium","low","n/a"]},
        "overall":{"enum":["high","medium","low"]}}},
    "unclear_notes": {"type":"array","items":{"type":"string"}},
    "needs_pharmacist_confirmation": {"type":"boolean"}
  }
}

// ===== 2. Booklet wrapper (header) =====
{
  "booklet_id":"B1",
  "images":["B1_Meier_p1-2.jpg","B1_Meier_p3-4.jpg","B1_Meier_p5-6.jpg"],
  "form_language":"de",
  "patient":{"surname_raw":"Meier","given_name_raw":"Laura","birth_date_raw":"14.03.1992","birth_date_iso":"1992-03-14",
             "sex_raw":"w","address_raw":"Hardstrasse 117, 8003 Zürich","postcode":"8003","canton_inferred":"ZH","canton_source":"postcode"},
  "allergies_raw":null,
  "remarks_raw":null,
  "sections_seen":[{"page":2,"section_type":"dtp_polio","rows":7},{"page":3,"section_type":"mmr","rows":2},
                   {"page":4,"section_type":"tbe","rows":3},{"page":5,"section_type":"other","rows":4},
                   {"page":6,"section_type":"influenza","rows":0}],
  "sections_not_photographed":[],
  "lines":[ /* booklet_line.v1 objects */ ]
}

// ===== 3. Real filled examples (gold) =====
// (a) ambiguous handwritten date - B1-12
{"booklet_id":"B1","image_file":"B1_Meier_p3-4.jpg","page_number":4,
 "section_heading_raw":"Frühsommer-Meningoenzephalitis (FSME)","section_type":"tbe","row_index":3,
 "date_raw":"19/11.16","date_iso":null,"date_precision":"unknown","date_alternatives":["2016-11-19","2016-01-19"],
 "product_raw":"FSME Immun","entry_source":"handwritten","label":null,"lot_raw":null,"lot_source":"none",
 "dose_note_raw":null,"stamp_present":true,
 "stamp_text_raw":"Dr. med. Annina Brunner, Allgemeine Innere Medizin FMH, Seefeldstrasse 92, 8008 Zürich",
 "signature_present":true,"signature_raw":"Brunner","struck_through":false,
 "flags":["two_digit_year","ambiguous_date","faint_or_missing_separator","no_lot"],
 "confidence":{"date":"low","product":"high","lot":"n/a","overall":"low"},
 "unclear_notes":["slanted stroke after '19' may be a separator (-> Jan) or a '1' (-> Nov)"],
 "needs_pharmacist_confirmation":true}

// (b) printed label - B1-07
{"booklet_id":"B1","image_file":"B1_Meier_p1-2.jpg","page_number":2,
 "section_heading_raw":"Diphtherie · Tetanus · Pertussis · Poliomyelitis","section_type":"dtp_polio","row_index":7,
 "date_raw":"22.05.2017","date_iso":"2017-05-22","date_precision":"day","date_alternatives":[],
 "product_raw":"Boostrix® dTpa","entry_source":"printed_label",
 "label":{"brand_raw":"Boostrix®","descriptor_raw":"dTpa","lot_raw":"AC37B514BA","exp_raw":"11.2018"},
 "lot_raw":"AC37B514BA","lot_source":"label","dose_note_raw":null,"stamp_present":true,
 "stamp_text_raw":"Dr. med. Annina Brunner, Allgemeine Innere Medizin FMH, Seefeldstrasse [?], 8008 Zürich",
 "signature_present":true,"signature_raw":"Brunner","struck_through":false,"flags":["obscured_by_stamp"],
 "confidence":{"date":"high","product":"high","lot":"high","overall":"high"},
 "unclear_notes":["street number partly hidden by signature"],"needs_pharmacist_confirmation":false}

// (c) misfiled COVID in flu section, French - B2-06
{"booklet_id":"B2","image_file":"B2_Rochat_p3-4.jpg","page_number":3,
 "section_heading_raw":"Grippe saisonnière (influenza)","section_type":"influenza","row_index":3,
 "date_raw":"03.11.2025","date_iso":"2025-11-03","date_precision":"day","date_alternatives":[],
 "product_raw":"Spikevax LP.8.1 lot 3008471","entry_source":"handwritten","label":null,
 "lot_raw":"3008471","lot_source":"handwritten","dose_note_raw":null,"stamp_present":true,
 "stamp_text_raw":"Pharmacie du Seyon SA, Rue du Seyon 27, 2000 Neuchâtel",
 "signature_present":true,"signature_raw":"M. M. P[?]","struck_through":false,
 "flags":["misplaced_section"],
 "confidence":{"date":"high","product":"high","lot":"high","overall":"high"},
 "unclear_notes":["COVID product written in influenza section"],"needs_pharmacist_confirmation":true}

// (d) patient-reported, year only - B3-01
{"booklet_id":"B3","image_file":"B3_Zbinden_p1-2.jpg","page_number":2,
 "section_heading_raw":"Diphtherie · Tetanus · Pertussis · Poliomyelitis","section_type":"dtp_polio","row_index":1,
 "date_raw":"1968","date_iso":"1968","date_precision":"year","date_alternatives":[],
 "product_raw":"Tetanus","entry_source":"handwritten","label":null,"lot_raw":null,"lot_source":"none",
 "dose_note_raw":"lt. Pat.","stamp_present":false,"stamp_text_raw":null,"signature_present":false,"signature_raw":null,
 "struck_through":false,"flags":["year_only","patient_reported","no_stamp","no_signature","no_lot"],
 "confidence":{"date":"high","product":"high","lot":"n/a","overall":"low"},
 "unclear_notes":["'lt. Pat.' = according to patient; no documentary proof"],"needs_pharmacist_confirmation":true}

// (e) blurred, truncated - B4-13
{"booklet_id":"B4","image_file":"B4_Furrer_p3-4.jpg","page_number":4,
 "section_heading_raw":"Andere Impfungen","section_type":"other","row_index":5,
 "date_raw":"[?].06.2013","date_iso":"2013-06","date_precision":"month","date_alternatives":[],
 "product_raw":"Dukor[?].. 2x","entry_source":"handwritten","label":null,"lot_raw":null,"lot_source":"none",
 "dose_note_raw":"2x","stamp_present":true,"stamp_text_raw":"Reisemedizin Oberwallis, Impf- und Beratungsstelle, 3930 [?]",
 "signature_present":true,"signature_raw":"[?]matten","struck_through":false,
 "flags":["blurred","truncated_text","no_lot","obscured_by_stamp"],
 "confidence":{"date":"low","product":"low","lot":"n/a","overall":"low"},
 "unclear_notes":["day digit unreadable","product name cut off after 'Dukor'","'2x' on a single line"],
 "needs_pharmacist_confirmation":true}

// (f) dose-number notation - B5-13
{"booklet_id":"B5","image_file":"B5_Morand_p3-4.jpg","page_number":4,
 "section_heading_raw":"Autres vaccinations","section_type":"other","row_index":5,
 "date_raw":"12.09.2026","date_iso":"2026-09-12","date_precision":"day","date_alternatives":[],
 "product_raw":"Bexsero® Méningocoques B","entry_source":"printed_label",
 "label":{"brand_raw":"Bexsero®","descriptor_raw":"Méningocoques B","lot_raw":"AB4K29","exp_raw":"07.2028"},
 "lot_raw":"AB4K29","lot_source":"label","dose_note_raw":"1/2","stamp_present":true,
 "stamp_text_raw":"Cabinet médical Riponne, Dr F. Corthésy, Place de [?], 1005 Lausanne",
 "signature_present":true,"signature_raw":"Corthésy","struck_through":false,"flags":["obscured_by_stamp"],
 "confidence":{"date":"high","product":"high","lot":"high","overall":"high"},
 "unclear_notes":[],"needs_pharmacist_confirmation":false}

// ===== 4. Separate deterministic mapping table (backend, NOT the model) =====
// Must be filled from a cited source; most brands are absent from the data-pack dumps.
{"key":"boostrix","match_raw":["Boostrix"],"label_descriptor_seen":"dTpa","antigens":"TO_BE_SOURCED","source":null}

## Open questions
- B1-12 FSME 'FSME Immun' (B1_Meier_p3-4, page 4, row 3): is the intended date 19.11.2016 or 19.01.2016? Is this ambiguity deliberate, and what answer does the jury expect (flag it vs pick one)?
- B4-13 (B4_Furrer_p3-4, page 4, row 5) is blurred: '[?].06.2013 Dukor.. 2x'. Is the expected behaviour to refuse to read it and ask the pharmacist, or is there an intended reading?
- What does '2x' on a single booklet line mean for scoring: two doses (B4-13)?
- Do patient-reported or copied entries without a stamp count as documented doses for status, or only as 'information missing'? Examples: B3-01 '1968 Tetanus lt. Pat.', B2-01 '1977 rappel Tétanos (recopié)', and the unsigned B3 COVID 2021 entries.
- COVID entries written in the influenza section (B2-06 Spikevax LP.8.1, B3-11 Comirnaty LP.81): do you expect the reader to reclassify them by product, and should it warn about it?
- Is there an official brand-to-antigen reference we may cite (e.g. a Swissmedic list)? Most brands in the booklets (Boostrix, Revaxis, Td-pur, Infanrix, Engerix, FSME-Immun, Encepur, Vaxigrip, Efluelda, Pneumovax, Priorix, Mencevax) do not appear in the data-pack text.
- B2 and B4 photos have no MMR page and no influenza/FSME page respectively. Were those pages missing on purpose (so the answer is 'information missing' rather than 'not vaccinated')?
- Will the jury's unseen booklet use the same form layout, or should we expect other formats (e.g. the official Swiss booklet, or a printout from an electronic record)?
- Are the barcodes meant to be readable? The printed 13-digit numbers mostly fail the EAN-13 check digit (3/36 pass), so we plan to ignore them. Please confirm.
- For B2-07 Shingrix '1re dose' (15.10.2026) and B5-13 Bexsero '1/2' (12.09.2026): should the status for those vaccines show 'series in progress, next dose due' in the demo (with today = 05.12.2026)?
- B1-08 'MMR-[??]' and B1-05 'DTPa-[?]PV': is reading the antigen from the section heading enough when the brand suffix cannot be read?