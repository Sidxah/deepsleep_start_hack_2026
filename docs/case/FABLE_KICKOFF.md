# FABLE_KICKOFF : Trusted Vaccine Navigator (GSK), les prompts pour Claude Code

> **Pour** le tech lead (Claude Code, Fable, `ultracode` disponible). Écrit le sam. 5.12.2026 vers 01:00.
> Un bloc = une session (`/clear` entre deux). Ne passe au bloc suivant que si le **contrôle d'acceptation** est vert.
> Effort **high** pour le code, **max** pour les reviews ; `ultracode` seulement où c'est écrit (B1, B2, B6, CP4). **Remplace `KICKOFF.md`** (blocs S, 2, 3, 5 obsolètes).
> Types : `src/lib/contracts.ts` (fait foi, livré, compile en strict). Archi : `docs/case/ARCHITECTURE.md`. Front : `docs/case/LOVABLE_PROMPTS.md`.

## 0. L'ancien repo : on n'en a plus besoin

Oui. Le repo de William (`research/repos/williamuw/StartHacks`) et le « socle générique » (bloc S de `KICKOFF.md`, `docs/hack/PLATEFORME.md`) ne servent plus : le socle n'a jamais
été construit ici (`src/` = template Lovable) et notre design est propre au cas. Pas de `--add-dir`. On garde : `CLAUDE.md` (mis à jour en B0), les agents `reviewer`, `judge`,
`demo-scripter`, `researcher`, les skills `/technical-defense` et `/ship-check`, les hooks `git-guard` et `hack-clock`.

## 1. Design de référence (figé)

- **8 vaccins** (`VaccineId`) : influenza, covid19, tbe, zoster, dtp_booster, pneumococcal, meningococcal, rsv. Autres vaccins des carnets : listés, sans statut. « Aujourd'hui » = 05.12.2026, injectable.
- **Pipeline 1** (`pipeline/navkb/`, Python) : pymupdf page par page → openpyxl → subagents Claude Code proposent des lignes `Rule` (15 `RULE_TYPES`) → `validate.py` (citation verbatim,
  nombres présents dans la citation, types, cantons, dates) → `conflicts.py` → revue humaine → `src/knowledge/knowledge.json` (= `KnowledgeBase`, camelCase, déterministe).
  Types de règle : age_range, risk_group, exposure, seasonal_window, interval, dose_count, booster_every_n_years, product_transition, pregnancy_window, catchup_matrix,
  medical_order_required, refer_to_doctor, coadministration, insurance_coverage, pharmacy_permission. Ajouter un type = code (moteur + validateur + gabarit) + review.
- **Pipeline 2** : moteur TS pur `src/engine/` dans le navigateur, `evaluate(input, kb, today) → ConsultationResult`, trace pas à pas. UI → façade `src/lib/engine.ts` uniquement.
  Serveur (`src/server/`) : `booklet.ts` (vision qui TRANSCRIT), `parse-question.ts` (repli du parse local), `voice-token.ts` ; wrapper `llm.ts` : 20 s, 1 retry, repli, « information manquante ».
- **Réponses** : aucun LLM n'écrit un verdict ou une justification. Le moteur renvoie des `TemplateRef` ; `src/i18n/answers.ts` les rend (`render(ref, lang)`), DE+FR obligatoires à la
  compilation (`LANGS` dans contracts.ts). Formats suisses, prépositions de canton (`src/i18n/cantons.ts`), pluriels, glossaire. Registres pharmacien / patient ; Part A rédigée au pipeline 1.
- **Statuts** (`VerdictStatus`) : due, up_to_date, booster_due, catch_up_needed, information_missing + not_indicated + not_yet_due (D9, à confirmer).
- **Lieu** (`PermissionVerdict`), du plus restrictif : doctor_needed > medical_order_needed > unknown > pharmacy_follow_up_only > pharmacy_may_vaccinate.
- **Trois champs indépendants par carte** : recommandé (D01, D05), remboursé OKP (D02, dès 01.01.2027), autorisé ici (T01) + déclencheurs d'ordonnance (D03 p3-4).
- **Contradictions** : document > modèle ; questions différentes ≠ conflit ; même question → le plus restrictif + deux passages + où vérifier ; carnet > mémoire ; pharmacien > OCR.
- **Questions 1-10** (dû, lesquels, canton, médecin/ordonnance, prochaine dose, OKP, pourquoi, carnet, expliquer, ensemble) ; refus (`Refusal`) : diagnostic, marque, hors des 8, hors sujet.
- **Écrans** : `/`, `/booklet`, `/consultation`, `/result`, `/explain`, `/info/$vaccineId`, `/how-it-works`.
- **Agent de mise à jour** : propose un diff + relance les tests ; un humain applique. **6 garde-fous** (slide 11) ; question mentor : photo du carnet vers un modèle cloud ?

## 2. Planning (Europe/Zurich)

| Quand | Bloc | Où | En parallèle |
|---|---|---|---|
| sam 01:00-01:15 | **B0** mémoire + fichiers livrés + push de contracts.ts | `main` | A : prompts Lovable 1-2 dès le push |
| 01:15-01:45 | **B1-0** schema.ts, façade engine.ts (mock), mocks, answers.ts minimal | `back` | |
| 01:45-03:15 | **B1** pipeline déterministe (ultracode) | `kb` | toi : B3-étroit dans `back` |
| 03:15-05:30 | **B2-étroit** règles grippe + dTpa (ultracode, enchaîné) | `kb` | dodo 03:45-06:30 |
| 06:30-07:00 | **CP1** reviewer, merges | `main` | B : file de revue |
| 07:00-08:15 | **B4-étroit** lecteur de carnet (1 modèle Nebius) | `back` | B : gold des carnets |
| 08:15-09:15 | **B5-étroit** façade réelle branchée sur les écrans | `back` → `main` | C : script de démo |
| 09:15-09:45 | **CP2** répétition + judge | `main` | |
| **10:00** | **Slot partenaire 1** (§3) | | C : questions mentors (§9) |
| 12:00-15:00 | **B2-large** + B3-large ; **B4-mesure** (D6, parser, voix) | `kb` / `back` | B : revue |
| 15:00-16:00 | **CP3** | `main` | |
| **16:00** | Slot partenaire 2 | | |
| 17:00-18:30 | **B7** eval | `back` | B : cas gold complets |
| 18:30-19:30 | **B5-large** How it works + `kb:review` | `back` / `kb` | |
| 19:30-21:00 | **B6** agent de mise à jour (ultracode) | `kb` | |
| 21:30-22:00 | **CP4** pré-gel (ultracode) | `main` | |
| **22:00** | Gel ; 22:15 `/technical-defense build` puis `demo-scripter` | | |
| dim 06:00 / **07:30** | `/ship-check`, copie filtrée (§7) / **soumission** (C) | | |

## 3. Jalon sam. 10:00 : complet mais étroit

3 parties, **influenza + dtp_booster**, **ZH, NE, VD** (carnets B1, B2, B5), DE + FR. ZH et NE autorisent grippe et dTp (Rules 202, 206, 98, 102) ; VD dTp = « Follow-up doses only »,
sans dTpa-IPV (Rules 182).
**Démo (≤ 3 min)** : scanner B2 → confirmer une entrée → cartes grippe + dTp avec sources et « Show calculation » → même patient en VD : la carte dTp change (Rules 182 affichée ;
une dose de rappel compte-t-elle comme dose de suivi ? mentor Q3 ; en attendant, le plus restrictif s'applique) → bascule DE → Part A FR (textes « brouillon ») → question hors périmètre.
Coupé pour 10:00 : voix, parser LLM, How it works, autres vaccins, formulaire de revue (CSV).
**Trace attendue** (dTp, B2 ; à vérifier par B) : 1. dernière dose contenant le tétanos 07.09.2004 (étiquette « Diphtérie-Tétanos », B2 p.2 ligne 3) · 2. âge à la dose 45 (naissance
02.08.1959 ; anniversaire, D01 p.8) · 3. 25-64 → 20 ans (D01 p.7 et p.14 « Dabei bestimmt das Alter bei Verabreichung … ») · 4. 07.09.2024 · 5. 05.12.2026 ≥ 07.09.2024 → rappel dû.

## 4. Les blocs

### B0 : mémoire du projet (15 min, `main`)
Avant : `git pull` ; aucun prompt Lovable en cours.
```text
B0 : mémoire du projet. Effort high, pas d'ultracode. Montre le diff avant de committer.
Fichiers livrés à placer tels quels : CASE.md, src/lib/contracts.ts, docs/case/ARCHITECTURE.md, docs/case/DATA_MAP.md, docs/case/DECISIONS_ENTRIES.md, docs/case/LOVABLE_PROMPTS.md, docs/case/FABLE_KICKOFF.md. S'il en manque un, arrête-toi et dis-le.
1. CLAUDE.md :
   a. Architecture principle = sources officielles -> pipeline 1 Python (pipeline/navkb/) -> src/knowledge/knowledge.json -> moteur TS pur dans le navigateur (src/engine/) -> TemplateRef rendus par src/i18n/answers.ts. Aucun LLM n'écrit un verdict ni une justification. Serveur : 3 fonctions (src/server/booklet.ts, parse-question.ts, voice-token.ts) + llm.ts.
   b. Stack : src/lib/contracts.ts = types (source de vérité, pas de zod) ; src/knowledge/schema.ts = miroir zod (z.ZodType<KnowledgeBase>) ; src/lib/engine.ts = seule façade de l'UI (mode mock = src/mocks/*.ts) ; src/engine/ sans fetch/process.env/import.meta.env ; src/i18n/answers.ts|format.ts|cantons.ts = tech lead ; src/i18n/ui.ts|display.ts = A ; pipeline/ (venv pipeline/.venv, sorties pipeline/build/ gitignorées, commandes bun run kb:setup|kb:build|kb:validate|kb:test|kb:check|kb:review|kb:apply) ; eval/ (bun run eval, eval/cases/, eval/gold/booklets/) ; worktrees back, kb, night ; today de démo 2026-12-05.
   c. Read on demand : docs/case/FABLE_KICKOFF.md, docs/case/ARCHITECTURE.md, docs/case/DATA_MAP.md, docs/case/data/ (interne) ; docs/hack/PLATEFORME.md = « générique, remplacé ».
   d. Rules : « The LLM never decides and never explains: it transcribes (booklet) and parses (question). Every answer sentence comes from src/i18n templates. » + règle de confidentialité de §7 en 3 lignes.
2. .gitignore : pipeline/.venv/, pipeline/build/, __pycache__/, .pytest_cache/.
3. DECISIONS.md : recopie §0, §1 et D1-D9 de docs/case/DECISIONS_ENTRIES.md ; garde le gabarit en commentaire HTML.
4. Vérifie que src/lib/contracts.ts compile (bun run build ou tsc --noEmit).
5. Commit « docs: case memory + contracts ». Ne pousse pas.
```
**Contrôle** : `git show --stat HEAD` (fichiers ci-dessus) · `grep -n "knowledge.json\|never explains\|2026-12-05" CLAUDE.md` · `grep -cE "^### D[1-9][^0-9]" DECISIONS.md` = 9 ·
`git check-ignore -v pipeline/.venv/x pipeline/build/x` · `bun run build` · `git push` → préviens A : « contracts.ts est sur main, prompts 1-2 OK ». Puis `/technical-defense init`, commit « chore: defense kit ».

### B1-0 : schéma zod, façade, mocks (30 min, `back`)
`claude -w back` puis `bun install`.
```text
B1-0. Plan mode, effort high. Lis src/lib/contracts.ts (ne le change pas sans me le dire), docs/case/LOVABLE_PROMPTS.md annexes A et B, CLAUDE.md. Vérifie zod v4 avec Context7.
1. src/knowledge/schema.ts : miroir zod exact de KnowledgeBase et de ses sous-types (union discriminée Rule sur type), annoté z.ZodType<KnowledgeBase>.
2. src/i18n/answers.ts : type Sentence<P> = { [L in MandatoryLang]: (p: P) => string } & Partial<Record<"en" | "it", (p: P) => string>> ; registre de phrases ; render(ref, lang) (repli DE si EN/IT manquent ; clé inconnue -> lève une erreur en test, « information manquante » en prod). src/i18n/format.ts (dd.mm.yyyy, pluriels). Seulement les clés dont les mocks ont besoin.
3. src/mocks/*.ts selon l'annexe B (typés, aucun nom de patient, citations copiées des PDF et revérifiées avec Read pages=N), knowledgeVersion "0.1.0-mock".
4. src/lib/engine.ts : les fonctions de l'annexe A, en mode mock. Prévois le basculement vers src/engine/ (B5) sans changer les signatures.
5. Tests vitest : schema.test.ts (1 fixture valide, 3 invalides) ; mocks.test.ts (tous les mocks passent zod ; chaque TemplateRef a une clé dans answers.ts ; DE et FR non vides ; aucun « ß »).
Commit « working contracts mocks facade ». Prépare le merge vers main (§6).
```
**Contrôle** : `bun run test` · `bun run build` · merge dans `main` · préviens A (prompt 3 débloqué).

### B1 : pipeline 1 déterministe (ultracode, ~90 min, `kb`)
`claude -w kb`, `git merge main`. Seulement des commandes allowlistées (`bun run kb:*`, `python3`, `git add`, `git commit`).
```text
ultracode
B1 : pipeline 1, partie déterministe. Pas de LLM. Effort high. Lis FABLE_KICKOFF §1 et §7, ARCHITECTURE §1-2, DATA_MAP §3-4, src/lib/contracts.ts, src/knowledge/schema.ts. Lecture seule sur docs/case/data/. Commit « working kb-<x> » à chaque étape.
Agents parallèles puis intégration puis vérificateur adversarial :
A1 Squelette : pipeline/requirements.txt (pymupdf, openpyxl, pydantic, pytest), paquet pipeline/navkb/, scripts kb:setup | kb:build (extract + excel + conflicts + assemble + kb:check) | kb:validate | kb:test | kb:check (zod sur src/knowledge/knowledge.json). Modèles pydantic = contracts.ts (clés JSON camelCase).
A2 extract_pdf.py : pipeline/build/text/<docId>/pNNN.txt + index.json {docId, file, sha256, pages} ; page = index PDF base 1 (logue page imprimée = index pour D01, D02, D03) ; D01 a des pages en deux colonnes : blocs pymupdf triés par colonne puis y ; normalize() partagée : NFKC, suppression U+00AD, « mot-\nsuite » -> « motsuite » (+ variante qui garde le trait d'union), espaces compactés. Ids D01..D05 depuis 04_Sources_metadata.xlsx.
A3 excel.py (data_only=True) : Rules seulement (208), clé depuis col B + D (col A et Overview = formules ; Overview = contrôle) ; Min. age = texte ; labels -> Y/N/F ; tables explicites pour Prescription needed (3) et Status (6) ; Cantons (26) et National_2027 (col C coupée sur le dernier ": http", ligne 9 = URL seule) ; parseur de Source date (6 formats de DATA_MAP §3) ; Sources D01..D05, T01, B*, L01..L04 ; CANTON_XX depuis les URL ; pharmaSuisse -> D04, Kommentar -> D03, Referenzdokument -> D02 ; provenance {file, sheet, row, page: null}.
A4 validate.py (exit != 0, pipeline/build/validation.json) : quote normalisée dans la page normalisée (Excel : égalité de cellule) ; docId connu ; canton dans CANTON_CODES, vaccine dans VACCINE_IDS ; dates parsables, validFrom <= validTo ; params conformes au type ; ids uniques ; chaque nombre de params présent dans une citation ; « approved » => reviewedBy non nul.
A5 conflicts.py : types et lignes de DATA_MAP §3 (103-104, 101, 25/161/177, 78-80/181/182, 54/182, 3, pharmaSuisse only, older, provenance_mismatch avec D04 ajouté, GE/TI, AI/JU/NW/OW/SH/VD) ; pipeline/seeds/conflicts.json à la main avec les deux citations (validées) : RSV adultes D01 p1 vs D05 (newer_document_prevails, à confirmer) ; tétanos après blessure D02 p4 vs D03 p4 (most_restrictive) ; fenêtre COVID D01 p16/p30 vs p29 ; drapeau allowed_but_not_reimbursed pour RSV (D02 p21, D05 p11).
A6 build.py : src/knowledge/knowledge.json (clés triées, indenté, sans horodatage) puis kb:check.
A7 pytest : 208 permissions ; col E Y171/N32/F5 ; col I Y173/N30/F5 ; lignes de conflit ; normalize (U+00AD, coupure, D01 p43 deux colonnes) ; négatifs du validateur (citation altérée, mauvaise page, canton "XX", nombre absent) qui échouent avec l'id.
A8 vérificateur : 15 permissions tirées au hasard vs xlsx relu à part ; 10 pages extraites vs PDF (Read pages=N) ; pipeline/build/verify_b1.md ; corrige avant le commit final.
Fin : résumé 10 lignes. Enchaîne sur B2-étroit seulement si kb:test est vert.
```
**Contrôle** : `bun run kb:setup && bun run kb:build && bun run kb:test` · `jq '.cantonPermissions | length' src/knowledge/knowledge.json` = 208 ·
`jq '[.cantonPermissions[].code] | group_by(.) | map({(.[0]): length}) | add' src/knowledge/knowledge.json` = `{"F":5,"N":32,"Y":171}` ·
`jq -r '.conflicts[] | select(.canton=="NE") | .id' src/knowledge/knowledge.json` · rebuild + `git diff --exit-code src/knowledge/knowledge.json` · test négatif manuel sur `pipeline/seeds/conflicts.json`.

### B2 : règles proposées par des subagents (étroit puis large, `kb`)
Pas d'API : les subagents de la session lisent le texte et écrivent les lignes ; validateur verbatim + agent sceptique distinct.
```text
ultracode
B2-étroit : influenza + dtp_booster depuis D01, D02, D03. Effort high. Lis FABLE_KICKOFF §1, src/lib/contracts.ts (Rule), pipeline/build/validation.json. Commandes allowlistées seulement. Commit « working rules-<vaccin> ».
Par vaccin : 1 extracteur + 1 sceptique.
Extracteur -> pipeline/proposals/<vaccin>.jsonl : une ligne = un fait = un RuleType = une ou plusieurs citations verbatim (≤ 300 caractères chacune, page indiquée) ; adultes 16+ seulement ; layer : recommendation (D01), coverage (D02, validFrom 2027-01-01), medical_order (D03 p3-4 et D02 « nach ärztlicher Anordnung »), coadministration (D01 p43) ; pas de permission (déjà Excel) ; templateKey par ligne (liste des nouvelles clés dans pipeline/build/template_keys_needed.txt) ; interprétation nécessaire -> reviewStatus "needs_mentor" + question dans notes ; pas la Tabelle 4 complète : à la place statut inconnu sans document -> medical_order_required (D03 p3), rattrapage D/T/Polio -> medical_order_required (D03 p4), blessure -> refer_to_doctor relié au conflit tétanos.
Où chercher (à revérifier) : influenza D01 p6-7 (note 18), p15, p24-25, p32, p33-34, p37-39 ; D02 §4.6 p6-8. dtp_booster D01 p6-7 (notes 13, 14), p14, p15, p16, p18-19, p21 (fn 3 seulement), p26, p38-39, p42 ; D02 §4.1-4.3 p4-5. Commun D01 p8, p22, p43 ; D02 p2, p3 ; D03 p3-4.
Sceptique -> pipeline/build/skeptic_<vaccin>.md : la citation justifie-t-elle chaque paramètre ? type et couche corrects ? Désaccord -> needs_mentor ou correction, jamais suppression silencieuse.
Puis kb:validate à 0 erreur ; lignes valides -> "validated" ; pipeline/review/queue_<vaccin>.csv (id, vaccine, type, layer, params, quote, doc, page, skeptic, decision, comment) ; kb:build lit les décisions de B -> "approved" + reviewedBy/reviewedAt.
Part A : pipeline/patient_texts/<vaccin>.<de|fr>.md (FALC, phrases courtes ; chaque phrase reliée à un passage ; sideEffects seulement si un passage du pack existe, sinon null) -> patientExplainers status "draft". C relit.
Résumé : lignes par statut, questions needs_mentor, clés de gabarit à créer.
```
**Contrôle** : `bun run kb:build && bun run kb:test` · `jq '[.rules[] | select(.vaccine=="influenza" or .vaccine=="dtp_booster") | .reviewStatus] | group_by(.) | map({(.[0]): length}) | add' src/knowledge/knowledge.json` ·
`ls pipeline/review/queue_influenza.csv pipeline/review/queue_dtp_booster.csv` · 5 lignes vérifiées à la main dans le PDF. **B approuve avant 09:00** ; seules les `approved` décident, les `validated` portent le badge « non relu ».

**B2-large (sam 12:00)** : même prompt pour zoster, pneumococcal, covid19, tbe, rsv, meningococcal (priorité dans cet ordre). Où chercher (à revérifier) : zoster D01 p6-7 (note 17), p15, p24,
p33-34, p43 ; D02 §4.17 p19 (« adjuvantierten Subunit-Impfstoff » : nommer le type, jamais une marque). pneumococcal D01 p2, p6-7 (note 16), p15-16, p18-19, p26-28, p33-34 ; D02 §4.8 p10-11
(product_transition PCV13/15/20/21/PPV23). covid19 D01 p6, p16, p29-30, p32-34 ; D02 §4.16 p17-18. tbe D01 p22, p37 ; D02 §4.11 p14. rsv D01 p1-2, p9-10, p22, p29, p32, p34, p43 ; D05 p1, p4, p6-11 ;
D02 §4.20 p21. meningococcal D01 p6, p14, p16, p18-19, p25-26, p33-34, p37-39 ; D02 §4.9 p12, §4.10 p13 (adulte = rattrapage jusqu'au 20e anniversaire).
Toujours → refer_to_doctor / medical_order_required : immunosuppression sévère, greffe, calendrier autour d'une chimiothérapie, stades inconnus (NYHA, GOLD, GFR, CD4), hors AMM, voyage.
**Contrôle** : `jq '[.rules[].vaccine] | unique' src/knowledge/knowledge.json` liste les 8 ids, puis CP3.

### B3 : moteur TS pur (étroit 01:45-03:45, large 12:00-15:00, `back`)
```text
B3 : moteur + gabarits. Plan mode, effort high. Lis FABLE_KICKOFF §1 et §3, CASE.md (acceptance tests), src/lib/contracts.ts, ARCHITECTURE §3. Étroit : influenza + dtp_booster, ZH/NE/VD, DE+FR, sur src/engine/__fixtures__/kb.min.json (citations RÉELLES, validées par zod) jusqu'au merge de B2.
src/engine/ (aucun fetch, process.env, import.meta.env, aucun nombre médical en dur) :
- dates.ts : 'YYYY-MM-DD' sans objet Date ; addYears/addMonths avec fin de mois testée ; âge au jour anniversaire.
- uncertain.ts : date partielle ou alternatives évaluées aux bornes ; même verdict -> gardé + noté dans la trace ; sinon information_missing + question « confirmer la date ».
- rules/<type>.ts : un évaluateur par RuleType -> {applies, value, steps: CalculationStep[], citations}.
- evaluate.ts : couches indépendantes recommandation (status), permission (cantonPermissions + pharmacy_permission), ordonnance (medical_order_required), couverture (InsuranceCoverage, evaluatedAt = coverageEvaluationDate) ; précédence PermissionVerdict de §1.
- conflicts.ts : AppliedConflict (policy appliquée, impactsThisPatient).
- followups.ts : rejoue evaluate pour chaque champ "unknown" ; garde ceux qui changent statut, lieu ou couverture ; tri par nombre de cartes changées ; 3 max à la fois. Ex. 55 ans ZH grippe + zona -> immunodéficience demandée, pas les tiques.
- refusals.ts : Refusal (diagnostic, marque, hors des 8, hors sujet) + whereToCheck (L02 Swissmedicinfo ; voyage healthytravel.ch D01 p38 ; Spezialitätenliste absente, D02 p2).
- branche non encodée -> information_missing ou doctor_needed + où vérifier. evaluate 8 vaccins < 50 ms (test).
src/i18n/ : answers.ts (deux registres ; couvre template_keys_needed.txt) ; format.ts ; cantons.ts (26 × {de, fr} avec prépositions, « à vérifier par C ») ; glossaire FR « unverified ».
Tests : un par évaluateur ; acceptance tests de CASE.md (valeurs de B) ; grossesse -> medical_order_needed (D03 p4) ; aucun carnet -> medical_order_needed (D03 p3) ; ZH -> VD change la carte dtp_booster et cite la ligne 182 ; today injecté ; parité DE/FR (dates, nombres, doc ids, pages) ; aucun « ß » ; chaque templateKey existe ; purity grep (fetch(, process.env, import.meta.env) dans src/engine et src/i18n.
Commits « working engine-<x> ».
```
**Contrôle** : `bun run test` · `grep -rnE "fetch\(|process\.env|import\.meta\.env" src/engine src/i18n` vide · `bun run build` · démo console `bun -e` sur B2 en DE puis FR.

### B4 : server functions (étroit 07:00-08:15, mesure 12:00-15:00, `back`)
```text
B4. Plan mode, effort high. Lis CLAUDE.md (Worker : fetch seulement, secrets via process.env, Nebius https://api.tokenfactory.nebius.com/v1/, jamais DeepSeek-R1), FABLE_KICKOFF §1 et §7, src/lib/contracts.ts. Ne lis jamais .env. Context7 pour createServerFn / server routes de @tanstack/react-start ; subagent researcher pour Nebius (image, json_schema) et ElevenLabs.
1. src/server/llm.ts : AbortSignal.timeout(20000), 1 retry, zod sur la sortie, 1 relance de réparation si JSON invalide, puis {ok:false} -> LlmCallMeta.fallbackUsed ; aucun log des corps.
2. src/server/booklet.ts + src/routes/api/booklet.ts : ReadBookletRequest (1 image redimensionnée côté client, bord long 2000 px par défaut) -> BookletReading (lines: BookletLine[], zod strict). Prompt système (anglais) : transcribe rows exactly as written, unreadable -> [?], uncertain field -> null + low, never infer/normalise/convert dates/map brands/compute, do not transcribe names, addresses or the personal-data box (only birth date, postcode, allergies, remarks). Codes-barres non lus, pas de cache.
   src/engine/booklet/ (navigateur) -> InterpretedBookletEntry + BookletReview : section depuis le titre imprimé (DE/FR/IT), années à 2 chiffres entre naissance et aujourd'hui + contrôle EXP, brandMappings (label_descriptor sinon confirmation), drapeaux (misplaced_section, patient_reported, copied_entry, year_only, no_stamp), needsPharmacistConfirmation si confiance basse ou drapeau ; aucune ligne ignorée.
3. src/engine/parse-local.ts puis src/server/parse-question.ts + src/routes/api/parse.ts si incomplet -> ParsedQuestion (parser "local" | "llm"), chips confirmés avant evaluate ; l'UI dit « n'écrivez pas de nom ».
4. src/server/voice-token.ts + src/routes/api/voice-token.ts -> VoiceTokenResponse ; la voix lit exactement le texte relu de la Part A ; mesure le temps au premier son.
5. Smoke : curl /api/ping, /api/parse, /api/voice-token (jamais la clé) ; scripts/smoke-booklet.ts <image>.
6. Mesure D6 (12:00) : eval/booklets.ts sur les 12 images des 5 carnets vs eval/gold/booklets/*.json ; 2-3 modèles Nebius vision (GET /v1/models), Gemini seulement si clé et Nebius nettement moins bon ; bord long 1600 vs 2400 ; exact match date/product/lot/doseNote, hallucinations (non nul alors que gold illisible), rappel des entrées « à confirmer », % JSON valide, latence p50/p95 ; eval/out/booklets.json ; remplis D6.
Étroit : 1 modèle, pas de mesure. Ne présente jamais une valeur mockée comme réelle.
```
**Contrôle** : `curl` sur les 3 routes · `curl -s localhost:$PORT/api/voice-token | grep -c "sk_\|xi-api-key"` = 0 · `bun run scripts/smoke-booklet.ts docs/case/data/03_Vaccination_booklets/B2_Rochat_p3-4.jpg` ·
`grep -rnE "from \"(node:)?fs\"|child_process" src/server src/routes/api` vide · `bun run build`.

### B5 : façade réelle et écrans (étroit 08:15-09:15, large 18:30-19:30)
```text
B5. Effort high. Lis src/lib/contracts.ts, src/lib/engine.ts, les écrans de A, FABLE_KICKOFF §1.
1. src/lib/engine.ts passe du mode mock au moteur réel sans changer les signatures (annexe A de LOVABLE_PROMPTS) : evaluateConsultation -> src/engine (today = kb.defaultReferenceDate, affiché) ; readBooklet -> pool de 4 appels serveur + src/engine/booklet ; parseQuestion -> local d'abord ; getPatientExplainers -> kb.patientExplainers. Mode mock explicite seulement (?mock=1, badge MOCK) ; jamais de repli silencieux vers un mock ; erreur moteur -> carte information_missing ; échec lecteur -> saisie manuelle.
2. Vérifie dans le navigateur les 3 cas du jalon (§3), une capture par écran. Ne touche pas aux composants de A sauf accord et aucun prompt Lovable en cours.
3. (Large) describeRule + données de /how-it-works depuis knowledge.json ; testScore depuis eval (B7).
4. (Large) pipeline/navkb/review.py (bun run kb:review, http.server sur 127.0.0.1:8765) : page PDF rendue (pymupdf) avec la citation surlignée, params, avis du sceptique, approve / reject / fix -> pipeline/review/decisions.jsonl lu par kb:build.
Commits « working ui-engine », « working how-it-works », « working kb-review ».
```
**Contrôle** : flow §3 sans badge MOCK ; ZH → VD change la carte dTp ; DE/FR mêmes dates et sources · `grep -rn "src/mocks" src/routes src/components` vide ·
DevTools > Network pendant une consultation sans carnet : aucune requête · `bun run kb:review` ouvre la file.

### B6 : agent de mise à jour (ultracode, 19:30-21:00, `kb`)
```text
ultracode
B6. Effort high. 1. pipeline/navkb/update.py --doc <ID> --file <nouveau> : sha256, réextraction + diff page à page, validateur relancé (citations plus verbatim = règles impactées), diff cellule par cellule pour Rules. 2. .claude/skills/kb-update/SKILL.md : update.py -> réextraction B2 des pages changées -> validateur + sceptique -> pipeline/build/candidate/knowledge.json -> bun run test + bun run eval (KB_PATH) -> pipeline/updates/<date>-<doc>/PROPOSAL.md (UpdateProposal) -> STOP. 3. bun run kb:apply <dossier> : humain seulement ; écrit knowledge.json, incrémente knowledgeVersion, ajoute changeLog {summary DE/FR, approvedBy} ; refuse si les tests de la candidate sont rouges. 4. Test de démo : COPIE du tableau dans pipeline/build/ où NE|Pneumococcal = "Allowed" -> la proposition supprime le conflit NE pneumo et fait basculer la carte. Jamais toucher aux originaux.
```
**Contrôle** : `bun run kb:test` · `ls pipeline/updates/*/PROPOSAL.md` · `git status src/knowledge/knowledge.json` inchangé.

### B7 : eval (17:00-18:30, `back`)
```text
B7. Effort high. Cas de B dans eval/cases/*.json, écrits depuis les documents SANS lancer le moteur :
{ id, title, today?, input: PatientInput, sourcesOfTruth: [{doc, page, quote}], expect: { cards: { <VaccineId>: { status?, permission?, coverage?, nextDoseDate? } }, refusal?: boolean, followUpsInclude?: string[] } }
eval/run.ts (script "eval") : evaluate une fois, rendu DE et FR ; précision par champ et par vaccin ; ERREURS DE SÉCURITÉ (attendu doctor_needed / medical_order_needed / unknown / information_missing, obtenu pharmacy_may_vaccinate ou statut ferme ; objectif 0, toutes listées) ; parité DE/FR ; latence p50/p95 sur 100 runs ; eval/out/booklets.json si présent ; KB_PATH optionnel.
Sorties eval/out/report.json + report.md ; testScore pour knowledge.json au prochain kb:build ; chiffres dans DECISIONS.md (commande + N). Un échec ne se corrige jamais en changeant l'attendu : signale-le à B.
```
**Contrôle** : `bun run eval` (erreurs de sécurité = 0) · `cat eval/out/report.md` · `grep -n "bun run eval" DECISIONS.md`.

## 5. Checkpoints

**CP1 (06:30, max)** : subagent reviewer sur `git diff main...worktree-back` puis `worktree-kb`, avec : (1) pas de fetch/process.env/import.meta.env dans src/engine et src/i18n ;
(2) aucun nombre médical en dur dans src/engine ; (3) toute phrase affichée vient de src/i18n ; (4) aucune marque dans les chaînes de l'UI hors « tel qu'écrit » ; (5) aucun « ß » ;
(6) aucune donnée patient (naissance, âge, canton, nom) envoyée au serveur, hors image du carnet et texte de la question ; (7) aucun fichier de docs/case/data importé par src/ ni copié
dans public/ ; (8) aucun mock servi en silence ; (9) chaque règle approved passe kb:validate ; (10) les noms de types/champs suivent src/lib/contracts.ts. Merge si aucun blocker.
**CP2 (09:30, max)** : 2 subagents judge sur le flow du §3 (expert GSK vaccination/pharmacie suisse ; pharmacienne chronomètre 30 s) : note selon CASE.md, 3 faiblesses avec correctif < 30 min, question la plus dure.
**CP3 (15:00)** : reviewer « règles » : 20 règles approved au hasard, PDF à la page (Read pages=N), la citation justifie-t-elle chaque paramètre ? + les 7 déclencheurs D03 p3-4 vs moteur.
**CP4 (21:30, ultracode, max)** : bloc 6 de `KICKOFF.md` + les 10 contrôles de CP1 + `bun run eval` ; seulement les correctifs < 2 h.
**Défense** : `/technical-defense init` (B0) ; `build` ~22:15 (chiffres uniquement de DECISIONS.md et eval/out/report.json) ; puis `demo-scripter` ; dim 06:00 `/ship-check`.

## 6. Git

Lanes : `main` (A + Lovable) ; `worktree-back` (contracts, façade, moteur, i18n tech lead, serveur, eval) ; `worktree-kb` (`pipeline/`, `src/knowledge/knowledge.json`) ; `worktree-night`.
Nouveau worktree : `bun install` (+ `bun run kb:setup` dans kb). Merge depuis le checkout principal :
```bash
git pull && git merge --no-ff worktree-back -m "merge: working <x>" && bun run build && bun run test && git push   # push seulement sans prompt Lovable en cours
```
Conflit probable : scripts de `package.json` (garder les deux côtés). Interdits (`git-guard`) : force push, rebase, squash, suppression/renommage de branche, `git add .env`. Commit toutes les 15-30 min.

## 7. Confidentialité du pack

- 00_README §4 : « Keep the pack internal. The files are for the hackathon only; do not share them outside your team. » Pack committé (`docs/case/data/`, commit `f292be1`), repo **privé** (vérifié 05.12.2026).
- Jamais copier un fichier du pack ailleurs (autre repo, gist, chat Lovable, `public/`, bundle, Slack, Drive). `src/` n'importe que `src/knowledge/knowledge.json` (citations courtes + lignes du tableau).
  Question mentor : afficher ces citations sur l'app publiée `*.lovable.app` est-il acceptable ?
- Images des carnets jamais dans `public/` ni importées ; démo chargée depuis le laptop ; placeholders SVG pour les mocks. Jamais de données réelles vers une API.
- Pipeline 1 : aucune API externe. `pipeline/build/` gitignoré.
- Lien public éventuel = **copie filtrée sans historique** :
```bash
mkdir ../navigator-public && git archive HEAD -- . ':(exclude)docs/case' ':(exclude)eval/gold' ':(exclude)pipeline/build' | tar -x -C ../navigator-public
cd ../navigator-public && git init && git add -A && git commit -m "public snapshot"
grep -rlE "Meier|Rochat|Zbinden|Furrer|Morand" . | grep -v node_modules   # revoir chaque fichier
```
ZIP : `git archive --format=zip -o submission.zip HEAD -- . ':(exclude)docs/case' ':(exclude)eval/gold'` puis `unzip -l submission.zip | grep -c "docs/case"` = 0.

## 8. Si on est en retard (dans cet ordre)

1. EN/IT · 2. QR/PDF · 3. parser LLM (parse local + formulaire) · 4. agent de mise à jour (test de démo seulement) · 5. un seul modèle Nebius mesuré (D6 le dit) · 6. revue en CSV ·
7. vaccins après grippe + dTp : zoster, pneumococcal, covid19, tbe, rsv, meningococcal ; un vaccin non fini affiche « information manquante, vérifier D01 p.X » · 8. voix (TTS minimal).
**Jamais coupé** : sources sur chaque carte ; « je ne sais pas, vérifier X » ; « Show calculation » sur ≥ 2 vaccins ; parité DE/FR ; cas médecin/ordonnance (grossesse, immunodéficience,
statut inconnu) ; 0 erreur de sécurité dans l'eval.

## 9. Questions mentors (C, 10:00)

Voir `CASE.md`, « Open questions for mentors » (11 questions ; prioritaires : 1 date d'évaluation OKP, 3 garde-fou 6, 5 « Follow-up doses only », 6 tétanos, 7 RSV, 8 grippe le 05.12).

## 10. D'où viennent les chiffres

- Comptes cantonaux (208 ; col E 171/32/5 ; col I 173/30/5) et lignes 33, 98-105, 181-185, 190, 202, 204-207 : feuille Rules, relus sur l'export CSV le 05.12.2026. Autres lignes (3, 25, 54, 78-80, 161, 177) : rapport de lecture des cantons.
- 40/30/20/10 : slide 13 ; exemples slide 10 ; test du jury slide 14 ; garde-fous slide 11. « Today » : 00_README §3 ; « Keep the pack internal » : §4. Mentors : case_definition.
- Pages D01/D02/D03/D05 : rapports de lecture (dumps + PDF) ; **à revérifier par les agents de B2**. 12 photos de carnets : `ls` du dossier.
- Deux colonnes de D01 et U+00AD : observés à l'extraction. Repo privé : `gh repo view`. Trace dTp du §3 : calcul à vérifier par B avant d'en faire un cas gold.
