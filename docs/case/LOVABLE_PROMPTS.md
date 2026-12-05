# Prompts Lovable pour le front (A)

> Pour **A** (front, Lovable). Explications en français, **prompts en anglais** (copier chaque bloc `text` tel quel).
> Types : `src/lib/contracts.ts` (fait foi). Façade : `src/lib/engine.ts` (annexe A). Aucune donnée réelle : tout est fictif (pack START Hack).

## 0. Mode d'emploi

1. **Un prompt = un écran.** Colle le prompt entier, une fois. Petite retouche → ton Claude Code en local (gratuit). Écran cassé → **Restore** dans Lovable, puis recolle.
2. Pas de questions à Lovable (le chat consomme). Jamais de PDF, photo de carnet ou contenu du pack dans Lovable.
3. Avant le prompt 1 : colle le bloc **Constraints** (§2) dans Lovable → Knowledge, et vérifie que `src/lib/contracts.ts` est sur `main` (poussé par le tech lead en B0).
4. Avant le prompt 3 : `src/lib/engine.ts`, `src/mocks/*.ts`, `src/i18n/answers.ts` doivent être sur `main` (tech lead, B1-0). Sinon, attends et préviens.

**Pourquoi** : le moteur tourne dans le navigateur (données patient sur l'appareil, garde-fou 6). Les composants **affichent** ce que le moteur renvoie et ne calculent
ni statut, ni date, ni autorisation. Le moteur renvoie des `TemplateRef` ; l'UI appelle `render(ref, lang)` → DE et FR viennent du même résultat. Aucun LLM dans le front.

## 1. Ordre, routes, jalons

| # | Écran | Route | Besoin de `engine.ts` ? | Cible |
|---|---|---|---|---|
| 1 | Design system + coquille | stubs des routes | non (contracts.ts oui) | sam. ~02:00 |
| 2 | Accueil | `/` | non | sam. ~03:00 |
| 3 | Consultation | `/consultation` | oui | sam. 08:00 |
| 4 | Résultat | `/result` | oui | sam. 09:00 |
| 5 | Carnet | `/booklet` | oui | sam. 10:00 |
| 6 | Part A | `/explain`, `/info/$vaccineId` | oui | sam. 10:00 |
| 7 | « How it works » | `/how-it-works` | oui | sam. après-midi |
| 8 | Finition, états | toutes | oui | sam. 22:00 (gel) |

Jalon 10:00 : prompts 1-6 sur les mocks. Flux : Accueil → [Scanner] / [Nouvelle consultation] / [Question] → relecture carnet → consultation → **résultat** → [Expliquer au patient].

## 2. Bloc « Constraints » (Knowledge + fin de chaque prompt)

```text
Constraints (always apply):
- TanStack Start app (React 19, TypeScript strict, Tailwind v4, shadcn/ui in src/components/ui). Pages are file routes in src/routes/*.tsx (src/routes/info/$vaccineId.tsx -> /info/:vaccineId). Never create src/pages/ or app/. Keep <Outlet /> in src/routes/__root.tsx. Never edit src/routeTree.gen.ts. Use Link/useNavigate from @tanstack/react-router.
- Types come ONLY from src/lib/contracts.ts (PatientInput, ConsultationResult, VaccineVerdict, Citation, CalculationStep, Conflict, AppliedConflict, FollowUpQuestion, ParsedQuestion, Refusal, BookletReview, BookletReading, BookletLine, InterpretedBookletEntry, PatientExplainer, KnowledgeBase, TemplateRef, Lang, VaccineId, CantonCode, VerdictStatus, PermissionVerdict). Open it first: if a name in my prompt differs, the file wins.
- Data and engine text come ONLY from functions exported by src/lib/engine.ts. Any engine sentence (TemplateRef) is displayed with render(ref, lang) from src/lib/engine.ts. Never import src/mocks/, src/engine/ or src/server/ in components.
- Do NOT edit: src/lib/contracts.ts, src/lib/engine.ts, src/mocks/*, src/engine/, src/server/, src/knowledge/, src/i18n/answers.ts, src/i18n/format.ts, src/i18n/cantons.ts, src/routes/api/, src/start.ts, vite.config.ts, package.json (except the one dependency a prompt allows). Missing field -> `// CONTRACT-REQUEST: <field> needed by <component>` + neutral fallback.
- Components never compute verdicts, due dates, intervals, ages, permissions or coverage. Formatting an ISO date as dd.mm.yyyy (formatDateCH) and parsing a typed dd.mm.yyyy into ISO (parseDateCH) are allowed, in src/i18n/display.ts only. Never use new Date() to decide anything.
- Every UI label goes through src/i18n/ui.ts with BOTH "de" and "fr" (TypeScript must fail if one is missing). Swiss: dd.mm.yyyy, "ss" never "ß", Swiss French. Verbatim quotes and booklet text are never translated (small tag "Original DE").
- No AI: no LLM call, no Lovable AI, no Lovable Cloud, no Supabase, no auth, no database, no analytics, no external fetch, no external fonts or CDNs.
- Privacy: patient data only in React memory state. Never in localStorage, sessionStorage, cookies or URLs. Only the UI language and the pharmacy canton may be saved in localStorage. No patient name is ever shown.
- Neutral: generic vaccine names only; brand names may appear only in the "read as written" column of the booklet review. No partner or pharma branding, no logos, no orange brand colour.
- Tablet first (1024x768, 768x1024, then desktop): touch targets >= 48px, base font 18px, WCAG AA, a status is never shown by colour alone (icon + text).
```

## 3. Les prompts

### Prompt 1 : design system et coquille

```text
Build the design system and app shell for a Swiss pharmacy counter assistant for vaccinations (tablet at the counter, answer in under 30 seconds). Calm, clinical, high contrast, generous spacing, no decoration, no stock photos, no branding.

1) Tokens in src/styles.css (keep the Tailwind v4 / shadcn structure; change CSS variables only): cool-grey background, white cards, near-black text, one calm blue primary, system fonts, base 18px, focus ring always visible. Status tokens (AA): --status-due, --status-booster, --status-catchup (amber shades), --status-ok (green), --status-missing (grey, dashed border), --status-not-indicated (slate), --status-not-yet (blue-grey); --perm-allowed (green), --perm-followup (amber), --perm-doctor and --perm-order (purple); --conflict (amber), --doctor (purple).
2) src/components/verdict/meta.ts exporting statusMeta (keys = VerdictStatus: due, up_to_date, booster_due, catch_up_needed, information_missing, not_indicated, not_yet_due), permissionMeta (keys = PermissionVerdict: pharmacy_may_vaccinate, pharmacy_follow_up_only, doctor_needed, medical_order_needed, unknown) and coverageMeta (covered, covered_with_medical_order, not_covered, unknown): i18n key + lucide icon + CSS token. Type the maps with Record<VerdictStatus, ...> etc. from src/lib/contracts.ts.
3) src/i18n/ui.ts: object `ui` of { de: string; fr: string } declared with `satisfies Record<string, { de: string; fr: string }>`; export `type UiKey` and hook `useT()` -> t(key, vars?) with {placeholder}. src/i18n/display.ts: formatDateCH(iso) (YYYY-MM-DD -> dd.mm.yyyy, YYYY-MM -> mm.yyyy, YYYY -> yyyy, else unchanged) and parseDateCH(text) (dd.mm.yyyy -> YYYY-MM-DD or null; syntax only).
Seed keys (de / fr):
- app.name "Impf-Navigator" / "Navigateur vaccinal"; app.demoNotice "Demo mit fiktiven Daten – nichts wird gespeichert" / "Démo avec données fictives – rien n'est enregistré"
- header.canton "Kanton der Apotheke" / "Canton de la pharmacie"; header.ask.placeholder "Frage stellen, z. B. «55 Jahre, Grippe und Gürtelrose heute, Kanton ZH?»" / "Poser une question, p. ex. « 55 ans, grippe et zona aujourd'hui, canton ZH ? »"; header.ask.submit "Fragen" / "Demander"; nav.home "Start" / "Accueil"; nav.howItWorks "So funktioniert es" / "Comment ça marche"
- status.due "Fällig" / "À faire"; status.up_to_date "Aktuell" / "À jour"; status.booster_due "Auffrischung fällig" / "Rappel à faire"; status.catch_up_needed "Nachholimpfung nötig" / "Rattrapage nécessaire"; status.information_missing "Angaben fehlen" / "Information manquante"; status.not_indicated "Keine Empfehlung für dieses Profil" / "Pas de recommandation pour ce profil"; status.not_yet_due "Noch nicht fällig" / "Pas encore à faire"
- perm.pharmacy_may_vaccinate "Apotheke darf impfen" / "La pharmacie peut vacciner"; perm.pharmacy_follow_up_only "Apotheke: nur Folgedosen" / "Pharmacie : doses de suivi seulement"; perm.doctor_needed "Arzt/Ärztin nötig" / "Médecin nécessaire"; perm.medical_order_needed "Ärztliche Anordnung nötig" / "Ordonnance médicale nécessaire"; perm.unknown "Unklar – bitte prüfen" / "Incertain – à vérifier"
- cov.covered "Grundversicherung zahlt" / "Pris en charge par l'assurance de base"; cov.covered_with_medical_order "Bezahlt nur mit ärztlicher Anordnung" / "Remboursé seulement sur ordonnance médicale"; cov.not_covered "Nicht von der Grundversicherung bezahlt" / "Non remboursé par l'assurance de base"; cov.unknown "Kostenübernahme unklar" / "Prise en charge incertaine"
- vaccine.influenza "Grippe (Influenza)" / "Grippe (influenza)"; vaccine.covid19 "Covid-19" / "COVID-19"; vaccine.tbe "FSME (Zeckenenzephalitis)" / "Encéphalite à tiques (FSME)"; vaccine.zoster "Herpes zoster (Gürtelrose)" / "Zona (herpès zoster)"; vaccine.dtp_booster "Diphtherie-Tetanus-Pertussis (± Polio), Auffrischung" / "Diphtérie-tétanos-coqueluche (± polio), rappel"; vaccine.pneumococcal "Pneumokokken" / "Pneumocoques"; vaccine.meningococcal "Meningokokken" / "Méningocoques"; vaccine.rsv "RSV" / "VRS (virus respiratoire syncytial)"
- canton.<CODE> for every code of CANTON_CODES (import from src/lib/contracts.ts): AG Aargau/Argovie, AI Appenzell Innerrhoden/Appenzell Rhodes-Intérieures, AR Appenzell Ausserrhoden/Appenzell Rhodes-Extérieures, BE Bern/Berne, BL Basel-Landschaft/Bâle-Campagne, BS Basel-Stadt/Bâle-Ville, FR Freiburg/Fribourg, GE Genf/Genève, GL Glarus/Glaris, GR Graubünden/Grisons, JU Jura/Jura, LU Luzern/Lucerne, NE Neuenburg/Neuchâtel, NW Nidwalden/Nidwald, OW Obwalden/Obwald, SG St. Gallen/Saint-Gall, SH Schaffhausen/Schaffhouse, SO Solothurn/Soleure, SZ Schwyz/Schwytz, TG Thurgau/Thurgovie, TI Tessin/Tessin, UR Uri/Uri, VD Waadt/Vaud, VS Wallis/Valais, ZG Zug/Zoug, ZH Zürich/Zurich.
4) src/components/app/AppState.tsx: React context with lang ("de" | "fr"), pharmacyCanton (CantonCode | null), pendingQuestion (string | null), patientInput (PatientInput | null), result (ConsultationResult | null), bookletReview (BookletReview | null), selectedVaccines (VaccineId[]), and resetAll(). Only lang and pharmacyCanton persist in localStorage. Wrap <Outlet /> in __root.tsx; set <html lang>.
5) AppHeader / AppFooter in __root.tsx: row 1 = app name (link /), canton Select ("ZH – Zürich" / "ZH – Zurich"), large DE | FR toggle, link How it works; row 2 = full-width ask bar (Enter submits): store text in pendingQuestion, navigate to /consultation, nothing else. Hide the ask bar on /explain and /info/*. Footer: app.demoNotice + "New consultation" button calling resetAll().
6) Placeholder routes with only a title: /consultation, /result, /booklet, /explain, /how-it-works, /info/$vaccineId.
[paste the Constraints block]
```

**Definition of done** : DE/FR change tout sans recharger · canton et langue gardés après rechargement · question + Entrée → `/consultation` · 6 routes sans erreur console, pas de `src/pages/` · rien ne déborde en 1024×768 et 768×1024 · aucun fichier « Do NOT edit » modifié · aucun « ß ».

### Prompt 2 : accueil

```text
Build the Home page at src/routes/index.tsx (replace content).
- Title home.title "Wer ist heute fällig – und darf die Apotheke impfen?" / "Qui doit être vacciné aujourd'hui – et la pharmacie peut-elle le faire ?"; subtitle home.subtitle "Antwort mit Quelle, Version und Datum." / "Réponse avec source, version et date."
- Two very large clickable cards (side by side landscape, stacked portrait, >= 160px): home.scan.title "Impfausweis scannen" / "Scanner le carnet de vaccination", home.scan.desc "Foto aufnehmen, Einträge prüfen, Status pro Impfung" / "Prendre une photo, vérifier les entrées, statut par vaccin" -> /booklet; home.new.title "Neue Beratung" / "Nouvelle consultation", home.new.desc "Alter, Kanton, Situation – nur die nötigen Fragen" / "Âge, canton, situation – seulement les questions utiles" -> /consultation.
- Three example chips; click = set pendingQuestion + navigate to /consultation:
  home.ex1 "Patientin, 55 Jahre, möchte heute Grippe- und Gürtelrose-Impfung. Zusammen möglich? Bezahlt? Darf ich im Kanton ZH?" / "Patiente de 55 ans, veut aujourd'hui les vaccins contre la grippe et le zona. Ensemble ? Remboursés ? Puis-je le faire dans le canton de Zurich ?"
  home.ex2 "Ist eine Auffrischung gegen Starrkrampf fällig? Letzte Dosis 2004, Patient 67 Jahre, Kanton NE." / "Un rappel contre le tétanos est-il dû ? Dernière dose en 2004, patient de 67 ans, canton NE."
  home.ex3 "Darf die Apotheke im Kanton NE gegen Pneumokokken impfen?" / "La pharmacie peut-elle vacciner contre les pneumocoques dans le canton NE ?"
- If no pharmacy canton: inline notice home.noCanton "Bitte zuerst den Kanton der Apotheke wählen (oben rechts)." / "Choisissez d'abord le canton de la pharmacie (en haut à droite)." with a button focusing the header select. Cards still work.
- Small link to /how-it-works. No marketing text.
[paste the Constraints block]
```

**Definition of done** : les cartes mènent à `/booklet` et `/consultation` · un exemple ouvre `/consultation` sans texte dans l'URL · en FR les exemples sont en français · le message canton apparaît/disparaît.

### Prompt 3 : consultation

```text
Build src/routes/consultation.tsx. Read src/lib/contracts.ts and src/lib/engine.ts first.
Engine functions: newPatientInput(), applyAnswer(input, question, value), parseQuestion(text, lang) (async, ParsedQuestion), getFollowUpQuestions(input) (FollowUpQuestion[]), evaluateConsultation(input) (ConsultationResult), render(ref, lang). The component never decides which questions to ask or what the answer is.

1. On arrival, input = AppState.patientInput ?? newPatientInput(), with pharmacyCanton from AppState. If pendingQuestion is set: loading card, await parseQuestion(pendingQuestion, lang), clear pendingQuestion.
   - status "ok" and refusal null: prefill ageYears, pharmacyCanton (parsed.canton), requestedVaccines (parsed.vaccines), situations (parsed.situations). Banner "Verstanden:" / "Compris :" with removable chips built from those fields (labels from ui.ts) and from parsed.types (labels qtype.<name>).
   - refusal not null: refusal card with render(refusal.message) and render(refusal.whereToCheck) if present, button "Fill in manually". Never a partial answer.
   - status "timeout" or "error": consult.parseFailed with Retry and Fill in manually.
2. Basic facts card: age stepper (0–120, sets ageYears) or toggle "date of birth" (dd.mm.yyyy -> parseDateCH -> birthDate; the engine computes the age); pharmacy canton select; 8 toggle chips "vaccines asked for today" (requestedVaccines, labels vaccine.<id>).
3. Follow-ups: after every change call getFollowUpQuestions(input); render in returned order: render(q.question); muted line consult.askedBecause + vaccine labels of q.affectsVaccines + render(q.whyAsked); answers by q.answerType (yes_no_unknown -> Yes / No / Don't know, values "yes" | "no" | "unknown"; number; choice with render(choice.label); canton). Update with input = applyAnswer(input, q, value). Answered questions collapse to one line with Edit.
4. Sticky bar: consult.showResult, enabled when (ageYears or birthDate) and pharmacyCanton are set. Click: store input and evaluateConsultation(input) in AppState, navigate to /result.
Strings (de / fr): consult.title "Beratung" / "Consultation"; consult.age "Alter (Jahre)" / "Âge (ans)"; consult.dob "Geburtsdatum (TT.MM.JJJJ)" / "Date de naissance (JJ.MM.AAAA)"; consult.requested "Heute gewünschte Impfungen" / "Vaccins demandés aujourd'hui"; consult.askedBecause "Gefragt, weil es die Antwort ändern kann:" / "Demandé parce que cela peut changer la réponse :"; answer.yes "Ja" / "Oui"; answer.no "Nein" / "Non"; answer.unknown "Weiss nicht" / "Je ne sais pas"; consult.showResult "Ergebnis anzeigen" / "Voir le résultat"; consult.parseFailed "Frage nicht lesbar. Bitte das Formular ausfüllen." / "Question illisible. Merci de remplir le formulaire."; consult.fillManually "Manuell ausfüllen" / "Remplir à la main"; common.retry "Erneut versuchen" / "Réessayer"; qtype.<QuestionTypeName> labels for all 10 names.
Mock check: home example 1 prefills 55, ZH, influenza + zoster and returns follow-ups immunodeficiency, chronic_lung_disease, hasVaccinationRecord.
[paste the Constraints block]
```

**Definition of done** : exemple 1 → « Compris : » 55 ans, ZH, grippe, zona · questions du mock avec « Demandé parce que… », « Je ne sais pas » accepté · « Voir le résultat » → `/result` · DE/FR garde les réponses · rien dans l'URL ni localStorage · aucun import de `src/mocks`.

### Prompt 4 : résultat (cœur de la démo)

```text
Build src/routes/result.tsx and components in src/components/verdict/. Read src/lib/contracts.ts first.
- Read AppState.result (ConsultationResult). None -> empty state with buttons to /consultation and /booklet. Never compute anything; render verdicts in the engine's order (a display filter "requested only" is fine). Every engine sentence: render(ref, lang).
1. Patient strip (sticky): age (input.ageYears), canton label, tag "from booklet" if input.fromBookletId (never a name), result.evaluatedOn: "Berechnet am {date}" with formatDateCH(result.referenceDate), coverage date formatDateCH(result.coverageEvaluationDate), knowledgeVersion; MOCK badge if knowledgeVersion ends with "-mock". Button "Change a fact" -> shadcn Sheet (age, canton, answers via applyAnswer) -> Apply = evaluateConsultation(newInput) replaces the result; cards whose status or permission code changed get a short highlight + tag "changed" (compare codes only).
2. generalWarnings as a calm info list. refusal (if not null) as a refusal card instead of cards.
3. If coadministration: card result.together with allowed (true / false / null -> "unknown"), render(reason), CitationChips.
4. VerdictCard per VaccineVerdict (1 col portrait, 2 landscape): header = vaccine.<id> label, StatusBadge(status), PermissionBadge(permission), CoverageBadge(insuranceCoverage.status, render(insuranceCoverage.reason) in a popover, "check the Spezialitätenliste" note if slCheckRequired), tag requested, tag "not reviewed" if unreviewedRules. Reason line render(reasons[0]). nextDoseDate -> "Next dose from dd.mm.yyyy" (large); if nextDoseDateAlternatives non-empty show them all.
   - CitationChip per citation: chip = title + date; popover = title, version, date, location (page / section / provenance.sheet + row), verbatim quote in a blockquote with tag "Original {quoteLang}", link if url. Never translate or shorten the quote.
   - DoctorBanner if needsDoctor: purple, stethoscope, title from permission, each doctorReasons[i] rendered with its CitationChip.
   - ConflictBanner per AppliedConflict: amber, "Sources disagree", conflict.values side by side (value as written + CitationChip), "Applied:" render(applied) + rule label policy.<ConflictPolicy>, "Where to check:" render(conflict.whereToCheck). If impactsThisPatient is false: collapsed info line result.noImpact, expandable.
   - "Show calculation" Collapsible (only if calculation has steps): numbered steps, render(step.text), formatDateCH(step.outputDate) in monospace, CitationChip; isResult step highlighted; footer result.calcFooter.
   - whereToCheck (if not null): result.dontKnow + render(whereToCheck).
   - Checkbox result.includeInSheet (default on for due, booster_due, catch_up_needed, not_yet_due) -> AppState.selectedVaccines.
5. Sticky bar: "Explain to patient" (/explain, disabled if none selected) and "New consultation" (resetAll).
Strings (de / fr): result.evaluatedOn "Berechnet am {date}" / "Calculé le {date}"; result.coverageOn "Kostenregeln Stand {date}" / "Règles de remboursement au {date}"; result.changeFact "Angabe ändern" / "Modifier une donnée"; result.nextDose "Nächste Dosis ab {date}" / "Prochaine dose dès le {date}"; result.showCalc "Berechnung anzeigen" / "Afficher le calcul"; result.calcFooter "Regeln auf diesem Gerät berechnet. Keine KI entscheidet." / "Règles calculées sur cet appareil. Aucune IA ne décide."; result.sourcesDisagree "Quellen widersprechen sich" / "Les sources se contredisent"; result.applied "Angewendet:" / "Appliqué :"; result.whereToCheck "Wo prüfen:" / "Où vérifier :"; result.noImpact "Quellen unterschiedlich – für diese Person ohne Auswirkung" / "Sources différentes – sans effet pour cette personne"; policy.most_restrictive "strengste Antwort" / "réponse la plus restrictive"; policy.cantonal_text_prevails "kantonaler Text gilt" / "le texte cantonal prévaut"; policy.official_document_prevails "offizielles Dokument gilt" / "le document officiel prévaut"; policy.newer_document_prevails "neueres Dokument gilt" / "le document le plus récent prévaut"; policy.show_both_refer "beide gezeigt – bitte prüfen" / "les deux affichés – à vérifier"; policy.info_only "nur Information" / "information seulement"; result.dontKnow "Weiss ich nicht – bitte prüfen:" / "Je ne sais pas – vérifier :"; result.together "Heute zusammen?" / "Ensemble aujourd'hui ?"; result.includeInSheet "Ins Patientenblatt" / "Dans la fiche patient"; result.explain "Dem Patienten erklären" / "Expliquer au patient"; result.notReviewed "Regel noch nicht geprüft" / "Règle pas encore relue"; citation.open "Quelle öffnen" / "Ouvrir la source"; citation.original "Original {lang}" / "Original {lang}".
Mock check: "67 years, canton NE" -> pneumococcal "Doctor needed" + expanded conflict; zoster "Not yet due" + "Next dose from 15.12.2026" + collapsed conflict; dTp booster calculation ends on 07.09.2024. Changing the canton to ZH flips pneumococcal to "Pharmacy may vaccinate".
[paste the Constraints block]
```

**Definition of done** : NE 67 ans → pneumocoques « Médecin nécessaire » + deux passages côte à côte · zona « Pas encore à faire », « dès le 15.12.2026 », conflit replié · calcul dTp numéroté, dernière étape en avant · chip source → citation **en allemand** même en FR · NE → ZH : pneumocoques change, tag « modifié » · DE/FR mêmes statuts et dates · pas de `new Date` ni `addMonths` dans `src/components`.

### Prompt 5 : carnet (photo → relecture → statut)

```text
Build src/routes/booklet.tsx and src/components/booklet/. Reuse src/components/verdict for nothing here; the status is shown on /result.
Engine functions: getDemoBooklets() (BookletReview[]), readBooklet(files: File[]) (Promise<BookletReview>), evaluateBooklet(review, input) (ConsultationResult), newPatientInput(), render.
Pharmacist review = data entry on entries: confirmation "confirmed" | "corrected" | "unreadable" and correction { dateIso, vaccine, antigens } (immutable updates of AppState.bookletReview). The engine applies them in evaluateBooklet.
Step 1 Capture: "Take photo" (input accept="image/*" capture="environment"), "Upload images" (multiple), thumbnails (object URLs revoked on unmount), "Read booklet". Below, demo cards from getDemoBooklets(): "Demo booklet {bookletId} · {canton label} · {n} entries" (no names) -> straight to step 3. Privacy line booklet.privacy "Nur fiktive Demo-Ausweise. Das Bild wird nur zum Lesen der Einträge verwendet und von dieser App nicht gespeichert. Namen und Adressen werden nicht gelesen." / "Uniquement des carnets fictifs de démo. L'image sert seulement à lire les entrées et n'est pas enregistrée par cette app. Les noms et adresses ne sont pas lus."
Step 2 Reading: card booklet.reading with indeterminate progress and Cancel. reading.status "timeout" | "error": booklet.failed + Retry + "Use a demo booklet" + "Continue with consultation only". "partial": go on with a warning.
Step 3 Review: strip = birth date as read (reading.header.birthDateRaw) + formatDateCH(review.birthDate), canton reading.cantonInferred with tag "from postcode" (editable select). Warnings per reading.sectionsNotPhotographed (booklet.notPhotographed) and reading.sectionsEmpty (booklet.sectionEmpty), labels section.<BookletSectionType>.
Table (cards in portrait), entries needing confirmation or low confidence first:
 1. Crop: reading.images[entry.line.imageIndex] positioned by entry.line.bbox (fractions 0..1); no bbox -> "no crop"; tap to enlarge.
 2. Read as written: line.dateRaw, line.productRaw, line.doseNoteRaw in monospace exactly (keep "[?]"). Only place for brand names.
 3. Interpreted: vaccine.<id> label, or antigen.<Antigen> labels if vaccine is null; formatDateCH(dateIso); if dateIso null and dateAlternatives: booklet.ambiguous with the alternatives.
 4. Confidence: line.confidence.overall icon + text + colour; flags as tags flag.<BookletFlag>.
 5. Action: Confirm / Correct (Dialog: vaccine select 8 + "other" + "unreadable", date dd.mm.yyyy via parseDateCH or one-tap alternatives). Corrected rows: tag booklet.correctedTag, original reading struck through.
"Confirm all high-confidence rows". Section booklet.others: entries with vaccine null and known antigens, with date, no status.
"Compute status" disabled while an entry has needsPharmacistConfirmation and confirmation "pending" (tooltip names them). Click: input = { ...newPatientInput(), birthDate: review.birthDate, pharmacyCanton: AppState.pharmacyCanton ?? reading.cantonInferred, fromBookletId: reading.bookletId }; result = evaluateBooklet(review, input); store review, input, result; navigate to /result.
Strings (de / fr): booklet.title "Impfausweis" / "Carnet de vaccination"; booklet.photo "Foto aufnehmen" / "Prendre une photo"; booklet.upload "Bilder hochladen" / "Importer des images"; booklet.read "Ausweis lesen" / "Lire le carnet"; booklet.demo "Demo-Ausweise" / "Carnets de démo"; booklet.reading "Ausweis wird gelesen… (max. 20 s)" / "Lecture du carnet… (max. 20 s)"; booklet.failed "Lesen hat zu lange gedauert oder ist fehlgeschlagen." / "La lecture a pris trop de temps ou a échoué."; booklet.col.crop "Bild" / "Image"; booklet.col.raw "So geschrieben" / "Tel qu'écrit"; booklet.col.interpreted "Interpretiert" / "Interprété"; booklet.col.confidence "Sicherheit" / "Confiance"; booklet.col.action "Prüfen" / "Vérifier"; conf.high "hoch" / "élevée"; conf.medium "mittel" / "moyenne"; conf.low "tief – bitte prüfen" / "faible – à vérifier"; booklet.confirm "Bestätigen" / "Confirmer"; booklet.correct "Korrigieren" / "Corriger"; booklet.correctedTag "von Apotheker/in korrigiert" / "corrigé par le pharmacien"; booklet.ambiguous "Mehrdeutig: {a} oder {b}" / "Ambigu : {a} ou {b}"; booklet.notPhotographed "Seite nicht fotografiert: {section} – Angaben fehlen (nicht «nicht geimpft»)" / "Page non photographiée : {section} – information manquante (pas « non vacciné »)"; booklet.sectionEmpty "Seite im Ausweis leer: {section}" / "Page vide dans le carnet : {section}"; booklet.others "Weitere gefundene Impfungen (nicht bewertet)" / "Autres vaccins trouvés (non évalués)"; booklet.compute "Status berechnen" / "Calculer le statut"; plus antigen.<Antigen>, flag.<BookletFlag>, section.<BookletSectionType> for every value of those types.
Demo images are SVG placeholders in public/mock/ (create simple ones if missing: light page, table header, handwritten-looking rows; no real document, no logos).
Mock check: demo booklet B1 (ZH): TBE row "19/11.16" first, low, "Ambiguous: 19.01.2016 or 19.11.2016"; after confirming either date, the result shows TBE "Booster due".
[paste the Constraints block]
```

**Definition of done** : caméra arrière sur tablette · carnet démo B1 : ligne FSME « 19/11.16 » en haut, rouge, « Ambigu », « Calculer » grisé tant qu'elle n'est pas traitée · correction → tag + ancienne lecture barrée · vaccins hors des 8 listés à part · résultat « depuis le carnet » · page non photographiée = « information manquante » · aucune marque hors « Tel qu'écrit », aucun nom de patient.

### Prompt 6 : explication au patient (Part A)

```text
Build src/routes/explain.tsx and src/routes/info/$vaccineId.tsx, components in src/components/patient/.
Data: getPatientExplainers(vaccines) returns PatientExplainer[] (pre-written, reviewed LocalizedText: protectsAgainst, whyRecommended, nextStep | null, sideEffects | null, citations, status). Never generate, shorten or rewrite these texts.
/explain: uses AppState.selectedVaccines and AppState.result (only for each verdict's nextDoseDate via formatDateCH). Nothing selected -> empty state back to /result. Top bar: large "Back to pharmacist view" and a very large DE | FR toggle local to this page (initialised from app lang). One section per vaccine: title vaccine.<id> (28px+), blocks with icons: patient.protects, patient.why, patient.next (nextStep text + the date very large if any), patient.sideEffects (if sideEffects is null show patient.sideEffectsAsk). Body 22px+, max 60 characters per line. status "draft" -> small tag patient.draft (hidden in print). Source line: citation titles + dates; fixed sentence patient.general.
"Read aloud" button per section: call an onReadAloud(text, lang) prop that shows a toast "Voice will be connected"; comment `// TODO(tech lead): ElevenLabs`. No audio library, no API call.
"QR code" Dialog (add npm package qrcode.react only) encoding the absolute URL /info/<vaccineId>?lang=<lang>, text patient.qrHint. "Print / PDF" = window.print() with print CSS (A4, no header/buttons, black on white, canton name + "Evaluated on dd.mm.yyyy" at top, sources + patient.general at bottom).
/info/$vaccineId: the same explainer for one vaccine, NO personal data (no date, age, name); lang from search param lang (de | fr, default de). Only vaccineId and lang ever appear in that URL.
Strings (de / fr): patient.back "Zurück zur Apothekenansicht" / "Retour à la vue pharmacien"; patient.protects "Wogegen schützt die Impfung?" / "Contre quoi protège ce vaccin ?"; patient.why "Warum für Sie empfohlen?" / "Pourquoi est-ce recommandé pour vous ?"; patient.next "Nächster Schritt" / "Prochaine étape"; patient.sideEffects "Mögliche Nebenwirkungen" / "Effets secondaires possibles"; patient.sideEffectsAsk "Fragen Sie Ihre Apothekerin oder Ihren Apotheker." / "Demandez à votre pharmacien·ne."; patient.readAloud "Vorlesen" / "Lire à voix haute"; patient.qr "QR-Code" / "Code QR"; patient.qrHint "Scannen, um es zu Hause nochmals zu lesen" / "Scannez pour le relire à la maison"; patient.print "Drucken / PDF" / "Imprimer / PDF"; patient.draft "Entwurf – noch nicht geprüft" / "Brouillon – pas encore relu"; patient.general "Allgemeine Information, keine Diagnose. Ihre Apothekerin oder Ihr Apotheker entscheidet mit Ihnen." / "Information générale, pas un diagnostic. Votre pharmacien·ne décide avec vous."
[paste the Constraints block; the only new dependency allowed is qrcode.react]
```

**Definition of done** : depuis NE 67 ans → grippe, dTp, zona en gros · bascule DE/FR locale · QR → `/info/zoster?lang=fr` sans date ni âge ni nom · impression A4 propre · « Lire à voix haute » = toast + TODO · tag « Brouillon » visible à l'écran, masqué à l'impression.

### Prompt 7 : « How it works »

```text
Build src/routes/how-it-works.tsx and src/components/kb/. Reuse CitationChip and ConflictBanner (static mode: no patient impact).
Data: getKnowledgeBase() (KnowledgeBase) and describeRule(rule) (TemplateRef) from src/lib/engine.ts. Display only.
1. "How an answer is built": 5 static steps (official documents -> rules as data rows with the exact passage -> automatic word-for-word check -> human review and versioned release -> rules run on this device, no AI decides; AI only reads a booklet photo or a typed question and the pharmacist confirms) + privacy block.
2. Sources table: id, title, publisher, dateVersionRaw, formatDateCH(versionDate), retrievedOn, link.
3. Rules: filters vaccine (8 + all), type (ruleType.<RuleType>), layer, text search on quotes; row = vaccine label, type label, render(describeRule(rule)), reviewStatus tag, verbatim quote(s) with CitationChips; count "n rules".
4. Conflicts: one ConflictBanner per conflict, expanded, with policy and render(whereToCheck).
5. Test score: testScore null -> "Not measured yet" (never a placeholder number); else passed/total, deFrIdentical if not null, runAt.
6. Change log: version, date, summary[lang], approvedBy or "pending approval".
7. Six guardrails: cited answers; honest limits; neutral; general information (no diagnosis, the pharmacist decides); DE and FR identical; private by design.
Footer "Knowledge version {version}". Add every label to src/i18n/ui.ts (de + fr). No claim or number that is not in the KnowledgeBase.
[paste the Constraints block]
```

**Definition of done** : D01-D05 + T01 avec version et date · filtre « Zona » · recherche « 20 Jahre » trouve la règle dT · conflits NE et tétanos affichés · score « Pas encore mesuré » tant que `null` · accessible en lien direct.

### Prompt 8 : finition et états

```text
Polish pass. Do not change any data flow or src/lib/engine.ts.
1) src/components/states/: InformationMissing, IDontKnow ("A wrong answer is worse than no answer." + render(whereToCheck)), ModelTimeout (after 20 s without result show it even if the promise has not settled; Retry + manual alternative), Refusal (render(message), render(whereToCheck)), LoadingSkeleton (verdict card, booklet row, rule row), PageError (route errorComponent, Retry + Back to start, no stack trace), EmptyState. Replace ad-hoc versions on all routes.
2) Badges only via statusMeta / permissionMeta / coverageMeta; dates only via formatDateCH; move any hard-coded string to src/i18n/ui.ts (de + fr); demo notice on every pharmacist page.
3) Accessibility: >= 48px targets, visible focus, Tab follows visual order, aria-live="polite" on result list and booklet reading status, aria-labels on icon buttons, Dialog/Sheet trap focus and close on Escape; no horizontal scroll at 1024x768, 768x1024, 1440x900; respect prefers-reduced-motion.
4) Remove unused code and console logs. No new features.
Strings (de / fr): state.missing "Angaben fehlen" / "Information manquante"; state.dontKnow "Weiss ich nicht" / "Je ne sais pas"; state.dontKnowSub "Eine falsche Antwort ist schlimmer als keine Antwort." / "Une mauvaise réponse est pire que pas de réponse."; state.check "Bitte prüfen:" / "À vérifier :"; state.timeout "Das hat zu lange gedauert (über 20 s)." / "Cela a pris trop de temps (plus de 20 s)."; state.refusal "Ausserhalb dessen, was dieses Tool beantwortet" / "Hors de ce que cet outil traite"; state.pageError "Auf dieser Seite ist etwas schiefgelaufen." / "Un problème est survenu sur cette page."; state.backToStart "Zurück zum Start" / "Retour à l'accueil".
[paste the Constraints block]
```

**Definition of done** : Wi-Fi coupé + vraie lecture → écran « trop long » ≤ 20 s · question « Quel vaccin de marque est le meilleur ? » → refus, sans réponse partielle · cartes « information manquante » identiques · clavier complet, Escape ferme · console vide sur toutes les routes · tout en FR, plus d'allemand ou d'anglais résiduel.

## 4. Règles git pour A

Lovable pousse sur `main` ; le tech lead merge `worktree-back` / `worktree-kb` dans `main` toutes les 1-2 h.
1. Avant chaque prompt : pas de « MERGE EN COURS » dans le groupe ; le dernier commit de `main` est visible dans Lovable.
2. En local : `git pull`, puis commit `working <x>` et `git push` tout de suite ; jamais pendant qu'un prompt Lovable tourne.
3. Jamais : renommer/supprimer une branche, `push --force`, rebase, squash, amend d'un commit poussé, `package-lock.json`, `.env`.
4. Après chaque prompt : le commit ne touche à aucun fichier « Do NOT edit » (sinon Restore + prévenir).
5. Ta zone : `src/components/`, `src/routes/*.tsx` (pas `api/`), `src/i18n/ui.ts`, `src/i18n/display.ts`, `src/styles.css`, `public/`.
6. Gel sam. 22:00 : seulement des corrections du flux de démo validées par le tech lead.

## 5. Retours au tech lead

Un message par prompt dans le fil « front » : numéro du prompt + hash du commit ; 2 captures 1024×768 (`p<N>-<écran>-de.png`, `-fr.png`) ; cases de la « Definition of done »
qui échouent ; erreurs console en texte. Données fictives uniquement, aucune clé à l'écran. Le tech lead peut lire le code via le MCP Lovable.

## Annexe A : façade `src/lib/engine.ts` (types de `src/lib/contracts.ts`)

```ts
getKnowledgeBase(): KnowledgeBase
render(ref: TemplateRef, lang: Lang): string                       // re-export of src/i18n/answers.ts
describeRule(rule: Rule): TemplateRef
newPatientInput(): PatientInput                                    // referenceDate = kb.defaultReferenceDate, everything else empty/"unknown"
applyAnswer(input: PatientInput, q: FollowUpQuestion, value: string | number | null): PatientInput
parseQuestion(text: string, lang: Lang): Promise<ParsedQuestion>   // local parser first, then server fn (20 s, 1 retry)
getFollowUpQuestions(input: PatientInput): FollowUpQuestion[]      // = evaluateConsultation(input).followUps
evaluateConsultation(input: PatientInput): ConsultationResult
getDemoBooklets(): BookletReview[]
readBooklet(files: File[]): Promise<BookletReview>                 // server fn per page (max 4 in parallel) + src/engine/booklet
evaluateBooklet(review: BookletReview, input: PatientInput): ConsultationResult
getPatientExplainers(vaccines: VaccineId[]): PatientExplainer[]
```
Phase mock : ces fonctions renvoient `src/mocks/*.ts` et `knowledgeVersion` finit par `-mock`.

## Annexe B : spécification des mocks (Claude Code, pas Lovable)

> Le tech lead (B1-0) crée `src/mocks/knowledge.ts`, `consultation.ts`, `booklets.ts`, `explainers.ts`, `questions.ts`, typés avec `contracts.ts`. Toutes les phrases
> sont des `TemplateRef` dont les clés existent dans `src/i18n/answers.ts`. Mocks ≠ réponses validées. Aucun nom de patient dans les mocks.

**B.1 Sources** (metadata, feuille Sources) : D01 « Schweizerischer Impfplan 2026 », BAG / EKIF, « Stand Februar 2026 » ; D02 « Referenzdokument Prophylaktische Impfungen (KLV Art. 12a) », BAG,
« Version of 01.01.2027 (replaces version of 01.07.2026) » ; D03 « Kommentar zu den Änderungen der KLV vom 9. Juni 2026 … (AS 2026 336) », BAG, « Amendment of 09.06.2026,
published 24.06.2026 » ; D04 « Erlaubte Impfungen in der Apotheke nach Kantonen », pharmaSuisse, « Stand 11.11.2026 » ; D05 « Empfehlungen … RSV, Update 2026 », BAG / EKIF,
« Published 29.09.2026 » ; T01 cantonal table, START Global, « Freeze date 02.12.2026 ». Retrieved 02.12.2026. URL : colonne « Source URL ». `testScore: null`.
`changeLog: [{ version: "0.1.0-mock", date: "2026-12-05", summary: { de: "Mock-Wissensbasis für die UI", fr: "Base de connaissances fictive pour l'UI" }, approvedBy: null, ... }]`.

**B.2 Citations vérifiées** (dumps texte, césures recollées) :
| id | source | citation exacte |
|---|---|---|
| Q-FLU-SEASON | D01 p.25 | « Impfung jährlich wiederholen, vorzugsweise zwischen Mitte Oktober und dem Beginn der Grippewelle. » |
| Q-FLU-PRIVATE | D01 p.25 | « Die Grippeimpfung kann auch für alle Personen in Betracht gezogen werden, die ihr Risiko für eine Grippe aus privaten und / oder beruflichen Gründen vermindern möchten. » |
| Q-FLU-OKP65 | D02 p.6 | « Personen ab 65 Jahren \| 1 Dosis jährlich zur Abdeckung der Grippesaison » |
| Q-COV-INTERVAL | D01 p.30 | « Minimalabstand von 6 Monaten zur letzten Impfung oder bestätigten Covid-19-Infektion » |
| Q-COV-OKP65 | D02 p.17 | « Personen ab 65 Jahren \| 1 Dosis im Herbst/Winter » |
| Q-DT-INTERVAL | D01 p.7 | « Zwischen 25 – 64 Jahren werden dT-Auffrischimpfungen im Intervall von 20 Jahren empfohlen, ab 65 Jahren im Intervall von 10 Jahren. Dabei bestimmt das Alter bei Verabreichung einer Auffrischimpfung das Intervall zur nächsten Auffrischimpfung. » |
| Q-DT-OKP65 | D02 p.4 | « Personen ab 65 Jahren: Auffrischimpfung \| 1 Dosis alle 10 Jahre (nach letzter Dosis) » |
| Q-DT-OKP25 | D02 p.4 | « Alter 25–64 Jahre: Auffrischimpfung \| 1 Dosis alle 20 Jahre (nach letzter Dosis) » |
| Q-HZ-OKP65 | D02 p.19 | « Personen ab 65 Jahren \| 2 Dosen im Abstand von 2 Monaten » |
| Q-HZ-SUBUNIT | D02 p.19 | « Kostenübernahme nur bei Verwendung des adjuvantierten Subunit-Impfstoffs » |
| Q-HZ-COADMIN | D01 p.43 | « Die Impfung gegen Herpes Zoster mit dem adjuvantierten Subunit-Impfstoff kann gleichzeitig mit anderen inaktivierten Lebendimpfstoffen verabreicht werden, möglichst an unterschiedlichen Körperstellen. » (tel qu'imprimé) |
| Q-COADMIN | D01 p.43 | « Die gleichzeitige Verabreichung verschiedener Impfstoffe in einem bestimmten Alter ist aus immunologischer Sicht ohne signifikante Erhöhung der Nebenwirkungsrate möglich. » |
| Q-TBE-AREA | D01 p.22 | « Die ganze Schweiz, mit Ausnahme des Kantons Tessin, gilt als FSME-Risikogebiet » |
| Q-TBE-BOOST | D01 p.22 | « Eine Auffrischimpfung wird alle 10 Jahre empfohlen. » |
| Q-PCV-OKP65 | D02 p.10 | « Personen ab 65 Jahren \| Einmalig 1 Dosis eines möglichst hochvalenten konjugierten PCV-Pneumokokken-Erwachsenen-Impfstoffs » |
| Q-RSV-NOOKP | D02 p.21 | « Keine Kostenübernahme der RSV-Impfung für erwachsene Personen - unabhängig vom Alter und von Risikofaktoren - ausser für schwangere Personen in der 32 0/7–36 0/7 Schwangerschaftswoche » |
| Q-RSV-DOSE | D05 p.6 | « Eine einzelne Dosis mit einem zugelassenen Impfstoff gegen RSV, präferentiell vor oder zu Beginn einer RSV-Welle. » |
| Q-MIN16 | D03 p.3 | « Für die Kostenübernahme gilt das Mindestalter der Versicherten von 16 Jahren. » |
| Q-TET-D02 | D02 p.4 | « Tetanus-Prophylaxe bei Verletzungen: Auffrischimpfung gemäss klinischer Indikation \| 1 Dosis nach ärztlicher Anordnung » |
| Q-TET-D03 | D03 p.4 | « Ausnahme: Die Tetanus-Prophylaxe nach Verletzungen bei Personen mit vollständiger Grundimmunisierung kann ohne ärztliche Anordnung von Apothekerinnen und Apotheker zulasten OKP durchgeführt werden » |
| Q-NE-ZOSTER | T01 Rules 101 (note) | « Only persons over 65 (arrêté 05.09.2023); pharmaSuisse overview shows no age limit, cantonal text prevails » |
| Q-NE-PNEUMO | T01 Rules 103 (note) | « Not on the cantonal list (arrêté 05.09.2023). The pharmaSuisse overview (11.11.2026) shows it as allowed; cantonal text prevails » |
| Q-ZH-ROWS | T01 Rules 202, 204, 205, 206, 207 | « Allowed » (col E et col I) |

**B.3 Scénario NE 67 ans (inspiré de B2)** : `input = { ageYears: 67, birthDate: "1959-08-02", pharmacyCanton: "NE", fromBookletId: "B2", history: Td 2004-09-07 (tetanus, diphtheria), grippe 2025-11-03,
COVID 2025-11-03, zona dose 1 2026-10-15 }`. Ordre : dtp_booster, influenza, covid19, zoster, pneumococcal, tbe, rsv, meningococcal.
| vaccin | status | permission (T01) | couverture | calcul / conflit |
|---|---|---|---|---|
| dtp_booster | booster_due | pharmacy_may_vaccinate (102) | covered, Q-DT-OKP65 | 1. dernière dose 07.09.2004 · 2. âge 45 · 3. 25–64 → 20 ans (Q-DT-INTERVAL) · 4. **07.09.2024** (isResult) · 5. < 05.12.2026 → rappel dû |
| influenza | due | pharmacy_may_vaccinate (98) | covered, Q-FLU-OKP65 | dernière dose 03.11.2025 ; saison (Q-FLU-SEASON) ; aucune dose 2026/27 |
| covid19 | due | pharmacy_may_vaccinate (99) | covered, Q-COV-OKP65 | 03.11.2025 + 6 mois = 03.05.2026 ≤ 05.12.2026 (Q-COV-INTERVAL) |
| zoster | **not_yet_due**, nextDoseDate 2026-12-15 | pharmacy_may_vaccinate (101, âge min. 65) | covered, Q-HZ-OKP65 + Q-HZ-SUBUNIT | 15.10.2026 + 2 mois = **15.12.2026** ; C-NE-zoster-age, impactsThisPatient false |
| pneumococcal | due | **doctor_needed** (103) | covered, Q-PCV-OKP65 | C-NE-pneumococcal-status, impactsThisPatient true ; needsDoctor |
| tbe | information_missing | pharmacy_may_vaccinate (100) | unknown | page FSME absente ; whereToCheck |
| rsv | information_missing | doctor_needed (105) | not_covered, Q-RSV-NOOKP | 65–74 : seulement si risque élevé (D05) |
| meningococcal | not_indicated | doctor_needed (104) | unknown | C-NE-meningococcal-status, impactsThisPatient false |

Conflit `C-NE-pneumococcal-status` : type `cantonal_vs_pharmasuisse_status`, severity high, policy `cantonal_text_prevails` ; values = [CANTON_NE « Not in cantonal list » (Q-NE-PNEUMO),
D04 « Allowed » (citation : T01 row 103 col « pharmaSuisse 11.11.2026 » ; la cellule du PDF n'est qu'une couleur)] ; whereToCheck « arrêté NE du 05.09.2023 (ne.ch) ».
`C-NE-zoster-age` : CANTON_NE 65 vs D04 16, policy `cantonal_text_prevails`. Si `pharmacyCanton` = ZH : pneumococcal `pharmacy_may_vaccinate` (row 207), conflit retiré ; autres
permissions ZH rows 202-206.

**B.4 Scénario 55 ans ZH (slide 10)** : `parseQuestion` (ex. 1, DE ou FR) → ageYears 55, canton ZH, vaccines [influenza, zoster], types [10 coadministration, 6 okp_covered,
3 pharmacy_allowed_in_canton], parser "local". Texte avec « Marke », « marque », « Diagnose », « diagnostic » → `refusal` (brand_choice / diagnosis).
Follow-ups : `immunodeficiency` (affects zoster, influenza, covid19, pneumococcal), `chronic_lung_disease` (influenza, covid19, pneumococcal, rsv), `hasVaccinationRecord` (tous).
Verdicts : influenza not_indicated (Q-FLU-PRIVATE ; pharmacy_may_vaccinate row 202 ; not_covered) ; zoster not_indicated (pharmacy_may_vaccinate row 205 ; not_covered ;
si immunodeficiency = "yes" → medical_order_needed + doctorReasons) ; coadministration allowed true, citations [Q-COADMIN, Q-HZ-COADMIN] ; 6 autres information_missing.
Changer pour NE à 55 ans → zoster doctor_needed (row 101, âge min. 65).

**B.5 Carnet démo B1 (ZH)** : `reading = { bookletId: "B1", status: "ok", images: ["/mock/booklet-b1-p2.svg", "/mock/booklet-b1-p4.svg", "/mock/booklet-b1-p5.svg"],
header.birthDateRaw "14.03.1992", postcodeRaw "8003", cantonInferred "ZH", sectionsEmpty ["influenza"], sectionsNotPhotographed [] }` ; `birthDate "1992-03-14"`.
Entrées : B1-06 dT 03.10.2006 (dtp_booster) · B1-07 « Boostrix® dTpa » 22.05.2017 (dtp_booster) · B1-10/11 « FSME-Immun® 0,5 ml Erwachsene » 03.04.2015, 08.05.2015 (tbe) ·
**B1-12 « 19/11.16 » « FSME Immun », dateIso null, alternatives 2016-01-19 / 2016-11-19, low, flags ambiguous_date + no_lot, needsPharmacistConfirmation** ·
B1-15/16 « Comirnaty » 12.06.2021, 10.07.2021 (covid19) · B1-08 « MMR-[??] » 28.05.1993 (vaccine null, antigens measles/mumps/rubella) · B1-13 « Engerix®-B 20 » 14.06.2004 (hepatitis_b).
`evaluateBooklet` : tbe booster_due sous les deux lectures (19.01.2026 ou 19.11.2026, Q-TBE-BOOST), pharmacy_may_vaccinate (row 204) ; dtp_booster up_to_date, nextDoseDate 2037-05-22
(dose à 25 ans → 20 ans, Q-DT-INTERVAL) ; les 6 autres information_missing (« demander les facteurs de risque »). Bonus : carnet démo B2 (ligne COVID dans la section grippe, `misplaced_section`).

**B.6 Explications patient** : influenza, dtp_booster, zoster, `status: "draft"`, champs = « [Entwurf – Text folgt (C)] » / « [Brouillon – texte à venir (C)] », `sideEffects: null`.
`nextStep` zona : « 2 Dosen im Abstand von 2 Monaten » / « 2 doses à 2 mois d'intervalle » (Q-HZ-OKP65). **Aucun fait médical inventé.**

## Annexe C : points à confirmer
1. Statuts `not_indicated` et `not_yet_due` (DECISIONS D9). 2. Termes FR proposés, absents du pack : « ordonnance médicale », « assurance de base », « VRS » (C valide).
3. Phrase de confidentialité du carnet après réponse des mentors (garde-fou 6). 4. Date d'évaluation du remboursement (05.12.2026 ou 01.01.2027) : affichée, le moteur tranche.
