# ARCHITECTURE — Trusted Vaccine Navigator (cas GSK)

> Pour l'équipe. Produit : `CASE.md`. Types (source de vérité) : `src/lib/contracts.ts`. Données : `docs/case/DATA_MAP.md`. Prompts : `docs/case/FABLE_KICKOFF.md`, `docs/case/LOVABLE_PROMPTS.md`.
> Règle d'or : **le LLM lit (écriture manuscrite, question libre), il ne décide jamais et n'explique jamais.** Verdicts, dates et phrases viennent
> de règles vérifiées + d'un moteur déterministe + de gabarits écrits à la main (`src/i18n/answers.ts`).
> **À VÉRIFIER** = non confirmé : ne jamais le présenter comme un fait (UI, pitch, défense).

## 0. Vue d'ensemble

```
PIPELINE 1 (hors ligne, Python, pipeline/navkb/)                  PIPELINE 2 (l'app, Lovable / TanStack Start)
docs/case/data/*.pdf ──pymupdf (page par page)──┐                ┌──────────────── NAVIGATEUR ──────────────────┐
02_Cantonal_table.xlsx ──openpyxl───────────────┤                │ src/knowledge/knowledge.json (import statique)│
04_Sources_metadata.xlsx ───────────────────────┤                │ src/engine/ (TS pur) ─► ConsultationResult    │
                                                ▼                │ src/i18n/answers.ts render(TemplateRef, lang) │
  propositions (subagents Claude Code, lignes JSON) ─► validate  │ src/lib/engine.ts = façade importée par l'UI  │
  (citation VERBATIM, types, cantons, dates, nombres) ─► conflits│ écrans : / /booklet /consultation /result     │
  ─► revue humaine (CSV puis kb:review) ─► kb:build ─► json ────►│ /explain /info/$vaccineId /how-it-works       │
                                                                 │ données patient : mémoire React seulement     │
                                                                 └──────┬────────────────────────────────────────┘
                                                                        │ 3 appels seulement (server functions)
                                                                 ┌──────▼──────── SERVEUR (Worker, fetch) ───────┐
                                                                 │ src/server/booklet.ts  → vision Nebius (Gemini?)│
                                                                 │ src/server/parse-question.ts → Nebius (repli)  │
                                                                 │ src/server/voice.ts → ElevenLabs                │
                                                                 │ src/server/llm.ts : 20 s, 1 retry, repli        │
                                                                 └─────────────────────────────────────────────────┘
```

Répartition : tech lead = `pipeline/`, `src/engine/`, `src/server/`, `src/lib/contracts.ts`, `src/lib/engine.ts`, `src/mocks/`, `src/knowledge/`,
`src/i18n/answers.ts|format.ts|cantons.ts`. A = UI Lovable (`src/routes/*.tsx` hors `api/`, `src/components/`, `src/i18n/ui.ts`, `src/i18n/display.ts`, `src/styles.css`, `public/`).
B = cas gold (`eval/cases/`, `eval/gold/booklets/`), revue des règles, défense technique. C = textes Part A DE/FR, relecture FR des gabarits, script voix, pitch, questions mentors.

## 1. Pipeline 1 — construire la base de connaissances (hors ligne)

Code : `pipeline/navkb/` (Python 3.11, venv `pipeline/.venv`, sorties de travail dans `pipeline/build/`, gitignoré). Jamais déployé.
Commandes (via bun) : `kb:setup`, `kb:build`, `kb:validate`, `kb:test`, `kb:check`, `kb:review`.

| Étape | Module | Entrée | Sortie | LLM ? |
|---|---|---|---|---|
| 1. Extraction texte | `extract_pdf.py` | 5 PDF officiels (texte, pas d'OCR) | `pipeline/build/text/<docId>/pNNN.txt` + `index.json` (sha256) | non |
| 2. Lecture Excel | `excel.py` | `02_Cantonal_table.xlsx` (Rules, Cantons, National_2027), `04_Sources_metadata.xlsx` | `cantonPermissions`, `cantons`, `nationalRules`, `sources` | **non** |
| 3. Propositions | subagents Claude Code (FABLE B2) | texte D01, D02, D03, D05 + type `Rule` | `pipeline/proposals/<vaccin>.jsonl` (`reviewStatus: "proposed"`) | oui, au build, aucune API externe |
| 4. Validation | `validate.py` | propositions + texte des pages | `validated` ou rejet motivé (`pipeline/build/validation.json`) | non |
| 5. Conflits | `conflicts.py` + `pipeline/seeds/conflicts.json` | tout ce qui précède | `conflicts` | non |
| 6. Revue humaine | CSV `pipeline/review/queue_<vaccin>.csv`, puis `review.py` (127.0.0.1) | lignes validées + avis du sceptique | `approved` / `rejected` / `needs_mentor` | non |
| 7. Build | `build.py` | lignes + tables | `src/knowledge/knowledge.json` (déterministe, sans horodatage) + `changeLog` | non |
| 8. Tests | `bun run test`, `bun run eval` | knowledge.json + cas gold de B | `testScore` sur « How it works » | non |

**Points clés**
- **Excel lu par Python.** Clé `canton|vaccin` reconstruite depuis les colonnes B et D de Rules (col A et feuille Overview = formules ; `data_only=True`). Overview = contrôle.
- **Format** : knowledge.json = type `KnowledgeBase` de `contracts.ts` (camelCase). `src/knowledge/schema.ts` (zod) en est le miroir et sert de porte finale (`kb:check`).
- **Validateur** : (1) `citation.quote` apparaît **verbatim** sur la page citée ; normalisation autorisée seulement : NFKC, suppression U+00AD, espaces et retours à la ligne
  → un espace, césure de fin de ligne recollée, guillemets typographiques ; (2) types et énumérations (`VaccineId`, `CantonCode`, `RuleType`) ; (3) chaque nombre de
  `params` apparaît dans une citation ; (4) `version`/`date` = celles de `04_Sources_metadata.xlsx` ; (5) `validFrom` cohérent (D02/D03 pharmacie : 2027-01-01 ;
  franchise : 2026-01-01, National_2027 ligne 8) ; (6) toute ligne `approved` a `reviewedBy`.
- **Conflits** (sans LLM) : tests de `DATA_MAP.md` §3, plus conflits documentaires semés à la main (tétanos après blessure D02 p4 vs D03 p4 ; RSV D01 p1 vs D05 ;
  fenêtre COVID D01 p16/p30 vs p29) et le drapeau `allowed_but_not_reimbursed` (RSV, D02 p21, D05 p11).
- **Versionnement** : `knowledgeVersion` = date + compteur (ex. `2026-12-05.3`) ; chaque build ajoute une entrée `changeLog`. Fichier commité, importé statiquement.
- **Textes Part A** (C) : rédigés à ce moment-là en DE et FR, relus, stockés dans `patientExplainers`. Effets secondaires **absents** de D01–D05 :
  `sideEffects: null` → phrase « demandez à votre pharmacien », renvoi Swissmedicinfo (L02, lien live). Source à valider avec les mentors.

## 2. `knowledge.json` (type `KnowledgeBase`)

`schemaVersion, knowledgeVersion, sourcesSha256, dataFreezeDate "2026-12-02", defaultReferenceDate "2026-12-05", sources, rules, cantonPermissions (208, clé "NE|zoster"),
cantons, nationalRules, conflicts, brandMappings (TO_BE_SOURCED tant que non sourcé), glossary, patientExplainers, changeLog, testScore (null = pas mesuré)`.

**Les 15 types de règles** (liste fermée `RULE_TYPES`) : `age_range`, `risk_group` (paliers : zona, RSV), `exposure` (FSME, contact nourrisson), `seasonal_window`,
`interval` (COVID 6 mois, PCV 1 an, 2 mois après l'ancien vaccin vivant contre le zona), `dose_count`, `booster_every_n_years` (dT selon l'âge **à la dernière dose**,
FSME 10 ans, méningo 5 ans si risque persistant), `product_transition` (pneumocoque, zona), `pregnancy_window`, `catchup_matrix` (Tabelle 4 D01 p21, renvoi médecin en v1),
`medical_order_required` (7 déclencheurs D03), `refer_to_doctor`, `coadministration`, `insurance_coverage` (D02), `pharmacy_permission` (conditions générales cantonales).
Chaque ligne porte aussi une **couche** (`layer`) : recommendation / coverage / permission / medical_order / safety / coadministration.

## 3. Le moteur (navigateur, TypeScript pur, `src/engine/`)

Aucune I/O, aucun `fetch`/`process.env`/`import.meta.env`, aucun nombre médical en dur. `evaluate(input: PatientInput, kb: KnowledgeBase, today) → ConsultationResult`.
Même entrée → même sortie (la date de référence est un paramètre, 05.12.2026 par défaut). Le moteur ne renvoie que des `TemplateRef`.
Pour chaque vaccin, chaque étape ajoute des `CalculationStep` :
1. **Âge** en années révolues (D01 p8 ; D02 p3 « ab 65 Jahren = ab dem 65. Geburtstag »).
2. **Recommandation** (D01/D05) → `not_indicated` ou indiqué.
3. **Historique** : antigènes comptés depuis les produits combinés ; une date à plusieurs lectures est calculée **pour chaque lecture** ; même verdict → pas de question ; sinon → question.
4. **Prochaine dose** → `nextDoseDate` + `VerdictStatus` (`due`, `up_to_date`, `booster_due`, `catch_up_needed`, `information_missing`, `not_indicated`, `not_yet_due`).
5. **Canton** : `cantonPermissions[canton|vaccin]` (Y/N/F, âge min.) + règles `pharmacy_permission` → `PermissionVerdict`.
6. **Ordonnance** (OKP) : 7 déclencheurs D03 (immunodéficience, statut inconnu sans carnet, grossesse, vaccin vivant, post-exposition, rattrapage D/T/Polio, mpox).
7. **Remboursement OKP** : `InsuranceCoverage` (`covered` / `covered_with_medical_order` / `not_covered` / `unknown`) + « vérifier la LS » (Spezialitätenliste absente du pack).
8. **Conflits** (`AppliedConflict`, politique §8), `needsDoctor`, `doctorReasons`.
9. **Questions de suivi** : pour chaque fait `"unknown"`, on évalue avec chaque valeur ; question posée **seulement si** un verdict change ; tri par nombre de cartes changées.

**Règles tri-état (T04, décision du sam. 09:20)** : chaque règle est une fonction (lecture du carnet + saisies du pharmacien) → `Tri` = `-1` (indéfini : un fait manque), `0` (faux), `1` (vrai), type défini dans `contracts.ts` (`triOf` pour les réponses oui/non/inconnu).
ET = un `0` donne `0`, sinon un `-1` donne `-1`, sinon `1` ; OU = un `1` donne `1`, sinon un `-1` donne `-1`, sinon `0` (`triAnd`/`triOr`, `src/engine/conditions.ts`).
Une carte décidée par une règle à `-1` donne `information_missing` ou une question de suivi, jamais un statut ferme. La ligne de règle garde sa citation : la preuve affichée ; la fonction décide.
Chaque `CalculationStep` porte `result: Tri` (ce que l'étape a trouvé), rendu par le gabarit `calc.tri` (« ja / nein / unbekannt », « oui / non / inconnu »).

Précédence des lieux (du plus restrictif) : `doctor_needed` > `medical_order_needed` > `unknown` > `pharmacy_follow_up_only` > `pharmacy_may_vaccinate`.
Dates : chaînes `YYYY-MM-DD`, pas d'objet `Date` ; `addMonths`/`addYears` avec règle de fin de mois testée ; dates partielles évaluées aux bornes.
« Show calculation » obligatoire pour ≥ 2 vaccins (cas) : fait pour tous ceux qui ont une date. Performance : < 50 ms pour 8 vaccins (À MESURER).
**Date de couverture** : les règles OKP pharmacie entrent en vigueur le 01.01.2027 (D03 p4), « aujourd'hui » = 05.12.2026 → `coverageEvaluationDate` affiché, défaut À DÉCIDER (mentors Q1).

## 4. Façade UI `src/lib/engine.ts`

Seule porte d'entrée de l'UI : `getKnowledgeBase`, `render`, `describeRule`, `newPatientInput`, `applyAnswer`, `parseQuestion`, `getFollowUpQuestions`,
`evaluateConsultation`, `getDemoBooklets`, `readBooklet`, `evaluateBooklet`, `getPatientExplainers` (signatures : `LOVABLE_PROMPTS.md`, annexe A).
Phase mock : renvoie `src/mocks/*.ts` (`knowledgeVersion` finissant par `-mock` → badge MOCK). Phase réelle : appelle `src/engine/` et les server functions.
Jamais de repli silencieux d'un verdict réel vers un mock.

## 5. Fonctions serveur (`src/server/`, routes curl dans `src/routes/api/`)

Le serveur ne voit **jamais** l'âge, le canton ou l'historique saisis. Trois fonctions :

| Fichier | Entrée | Sortie | Modèle |
|---|---|---|---|
| `booklet.ts` (`readBooklet`) | `ReadBookletRequest` (1 page par appel, 4 en parallèle côté client) | `BookletReading` | vision Nebius (Gemini si mesuré meilleur, D6) |
| `parse-question.ts` (`parseQuestionOnServer`, route `/api/parse`) | `ParseQuestionRequest` | `{ fields, model }` (champs fixes, le navigateur fusionne) | Nebius, seulement si le parse local (`src/engine/parse-local.ts`) ne reconnaît rien (D30) |
| `voice.ts` (`speak`, route `POST /api/tts`) | `{ vaccines, lang }` | `audio/mpeg` of the stored explainer text | ElevenLabs |

**Lecteur de carnet** : le modèle **transcrit** (`[?]` pour un caractère illisible, `null` si illisible), confiance par champ, drapeaux, lectures alternatives, `bbox`.
Il ne mappe pas les marques, ne normalise pas les dates, ne calcule rien. Il transcrit **le nom et l'adresse** tels qu'écrits pour pré-remplir l'écran de relecture (D20) : en mémoire seulement, jamais stockés ni journalisés ; ils voyagent dans `BookletReview` mais le moteur ne les lit jamais.
Avertissements par champ : le serveur pose `fieldWarnings` (`unreadable_chars`, `low_confidence`, `multiple_readings`), **dérivés par le code** du texte (`[?]`), de `confidence` et de `dateReadingsRaw`, jamais écrits par le modèle ; l'interprétation ajoute `warnings` (`unknown_section`, `misplaced_section`, `copied_or_no_stamp`, `century_conflict`, `unknown_brand`). L'en-tête a ses propres `headerWarnings` (date de naissance ou NPA douteux : ils fixent l'âge et le canton). `needsPharmacistConfirmation` reste le seul verrou ; `bbox` peut être `null` (page entière). Ensuite `src/engine/booklet/` (navigateur) produit
`InterpretedBookletEntry` : section depuis l'en-tête imprimé (jamais le numéro de page), siècle des années à 2 chiffres contrôlé par l'EXP, marque → antigènes via
`brandMappings` (descripteur de l'étiquette sinon confirmation). Codes-barres ignorés (3/36 seulement passent le contrôle EAN-13). Le tout forme un `BookletReview`.
**`src/server/llm.ts`** : timeout 20 s, 1 retry, 1 relance de réparation si JSON invalide, puis `fallbackUsed: true` → « information manquante » + saisie manuelle.
Secrets via `process.env` seulement, jamais de log des corps.

## 6. Gabarits et i18n

- `src/i18n/answers.ts` (tech lead) : une fonction par phrase ; `Sentence<P> = { [L in MandatoryLang]: (p: P) => string }` + EN/IT optionnels ; ajouter "en" à `LANGS`
  dans `contracts.ts` casse la compilation tant qu'une phrase manque. `render(ref, lang)`. Deux registres : pharmacien (bref, sourcé) et patient.
- `src/i18n/format.ts` (tech lead, gabarits) ; `src/i18n/cantons.ts` (noms + prépositions, FR/IT À VÉRIFIER par C).
- `src/i18n/ui.ts` + `src/i18n/display.ts` (A) : libellés d'écran DE/FR obligatoires, `formatDateCH`.
- **Test de parité** (vitest) : mêmes dates, nombres, doc ids, pages en DE et FR ; pas de « ß » ; dates `dd.mm.yyyy`.
- **Glossaire** : termes DE tirés des documents officiels. Le pack n'a **aucun** document officiel en français : équivalents FR à valider (C + mentors).
  Les citations restent en DE (`quoteLang: "de"`) même en UI FR.
- **Neutralité** : jamais de marque dans une phrase générée ; classes génériques (« vaccin à sous-unité adjuvanté », « vaccin conjugué contre les pneumocoques »).
  Les marques lues dans un carnet n'apparaissent que dans la colonne « tel qu'écrit » de l'écran de relecture.

## 7. Écrans et types de questions

Home `/` → Relecture carnet `/booklet` | Consultation `/consultation` | barre de question → Résultat `/result` → Part A `/explain` (QR → `/info/$vaccineId?lang=`, sans donnée
personnelle). Page publique `/how-it-works` (sources, règles + citations, conflits, score, journal).

| # | Question | Champ du résultat |
|---|---|---|
| 1 | Dû ? | `status` |
| 2 | Quels vaccins ? | les 8 cartes (ordre du moteur) |
| 3 | Pharmacie autorisée ici ? | `permission`, `cantonPermission` |
| 4 | Médecin / ordonnance ? | `needsDoctor`, `doctorReasons` |
| 5 | Prochaine dose ? | `nextDoseDate` + `calculation` |
| 6 | Remboursé OKP ? | `insuranceCoverage` (date d'évaluation affichée) |
| 7 | Pourquoi ? | `reasons` + `citations` |
| 8 | Statut du carnet ? | flux carnet → résultat |
| 9 | Expliquer au patient | `PatientExplainer` |
| 10 | Ensemble ? | `coadministration` (D01 p43 §5a ; D05 p7 pour RSV + grippe/COVID) |

**Refus** (`Refusal`) : diagnostic, choix de marque, vaccin hors des 8 (« je ne sais pas, vérifier X » : voyage → healthytravel.ch, D01 p38 §3.3a ; produit → Swissmedicinfo L02),
sujet hors vaccination.

## 8. Politique de contradictions (jamais de choix silencieux)

| Situation | Règle | Affichage |
|---|---|---|
| Modèle vs document officiel | le document gagne (00_README ; metadata Notes ligne 6) | — |
| Questions différentes (plan = recommandé, KLV = remboursé, canton = autorisé ici) | **pas un conflit** : trois champs | ex. RSV ≥ 75 : recommandé, autorisé à BE, non remboursé |
| Même question (canton + vaccin + champ ; canton vs fédéral ; DE vs FR) | **le plus restrictif** | deux passages côte à côte + « où vérifier » |
| Texte cantonal vs pharmaSuisse | texte cantonal (feuille README ligne 16), aussi le plus restrictif sur NE | idem |
| Carnet vs mémoire du patient | carnet | « déclaré » |
| OCR vs correction du pharmacien | pharmacien | « corrigé par le pharmacien » |

Cas connus : NE pneumo/méningo (N vs Y, Rules 103-104) → médecin ; NE zona (65 vs 16, Rules 101) → 65, « over 65 » (65 ou > 65 ?) À VÉRIFIER ; tétanos après blessure
→ ordonnance (plus restrictif) ; RSV adultes : D01 p1 renvoie à une publication séparée, D05 (29.09.2026) est cette publication → D05 utilisé, D01 montré
(À VÉRIFIER : ce n'est pas la règle « plus restrictive »). Lignes à preuve faible (`pharmaSuisse only`, textes anciens GL/SG, conditions supposées AI/JU/NW/OW/SH/VD) :
badge « confiance réduite », verdict inchangé.

## 9. Agent de mise à jour (humain dans la boucle)

`pipeline/navkb/update.py` + skill `kb-update` : détecte un changement (sha256, diff de page, diff de cellule), relance validateur + extraction sur les pages touchées,
construit une KB candidate, relance tests et eval (`KB_PATH`), écrit `pipeline/updates/<date>-<doc>/PROPOSAL.md` (type `UpdateProposal`), puis s'arrête.
`bun run kb:apply` (humain seulement) écrit knowledge.json + `changeLog`. Démo : copie du tableau où NE|Pneumococcal = "Allowed" → le conflit disparaît.

## 10. Erreurs, vie privée

- Aucune règle pour un cas → « je ne sais pas, vérifier <source> ». Fait inconnu qui change le verdict → question, jamais d'hypothèse silencieuse.
- Données fictives uniquement. Moteur dans le navigateur ; âge, canton, situations et historique ne quittent pas l'appareil. Exception (D30) : si le parse local ne reconnaît rien, le texte libre de la question part vers `/api/parse` et Nebius (il peut contenir un âge, un lieu ou un fait de santé) ; ni stocké ni journalisé. Rien n'est stocké (pas de `localStorage`
  pour les données patient ; seuls langue et canton de la pharmacie). Server functions sans état, sans log des contenus.
- **Question ouverte (garde-fou 6)** : photo du carnet vers un modèle de vision cloud ? Mitigations : carnets fictifs ; nom et adresse transcrits pour le pré-remplissage mais gardés en mémoire seulement, jamais stockés ni journalisés (D20) ; serveur sans état ; saisie manuelle toujours disponible.

## 11. Réel vs simulé, par jalon

| Jalon | Réel | Simulé / reporté |
|---|---|---|
| **Sam 10:00** (étroit) | 3 parties de bout en bout ; grippe + dTpa ; ZH, NE, VD ; DE + FR ; citations verbatim ; « Show calculation » dT | lecture de carnet éventuellement sur une sortie pré-enregistrée (B2) — **dit comme tel** ; parseur LLM remplacé par le parse local + formulaire ; voix : texte seulement |
| **Sam 22:00** (gel) | 8 vaccins ; 208 lignes ; conflits ; questions calculées ; vision réelle (D6) ; ElevenLabs TTS DE/FR ; « How it works » avec score | agent de mise à jour sur une copie ; EN/IT ; QR/PDF |
| **Dim 07:30** | tout ce qui précède, figé ; score de tests dans DECISIONS.md | rien de nouveau après le gel |

Hors périmètre v1 : Tabelle 4 complète (→ médecin), schémas de transplantation, prophylaxie tétanos après blessure (→ médecin), vaccins de voyage.
