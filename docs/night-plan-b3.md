# Plan de nuit B3 : moteur TS pur, étroit (sam. 05.12.2026, ~04:00)

Branche `worktree-back`. Pas de Workflow, pas de ronde de subagents. Aucune question posée : les choix sont notés ici et dans `docs/night-report-back.md`.

## Périmètre
- Vaccins réels : `influenza`, `dtp_booster`. Les six autres restent sur les mocks (badge MOCK).
- Cantons testés : ZH, NE, VD. DE + FR.
- Permissions, conflits, sources : le vrai `src/knowledge/knowledge.json` (208 / 108 / 30).
- Règles médicales : `src/engine/__fixtures__/kb.min.json`, citations recopiées des PDF et passées au validateur du pipeline (`validate_kb`), puis zod. Statut `validated` (non relu) : badge « non relu ». Remplacé par les règles B2.

## Étapes
1. **Fixture** `kb.min.json` : règles grippe (âge 65, groupes à risque étroits, fenêtre saisonnière, « peut être envisagée », OKP 65+ et risque), dT (intervalle selon l'âge à la dernière dose, immunodéficience, OKP), ordonnance (D03 : immunodéficience, statut inconnu, grossesse, tétanos après blessure), conditions générales ZH/NE/VD, co-administration, indications prof./voyage non remboursées. Entrées de glossaire pour la légende D04. Script `eval/validate_kb_min.py` (validateur du pipeline + fusion avec le vrai knowledge.json).
2. **Moteur** `src/engine/` : `dates.ts`, `uncertain.ts`, `conditions.ts`, `rules/<type>.ts`, `permission.ts`, `coverage.ts`, `conflicts.ts`, `followups.ts`, `refusals.ts`, `evaluate.ts`, `booklet.ts` (carnet relu -> historique). Sortie = `TemplateRef` seulement. Branche non encodée -> `information_missing` + où vérifier.
3. **Gabarits** `src/i18n/answers.ts` (clés du moteur, DE + FR) et `src/i18n/cantons.ts`.
4. **Façade** `src/lib/engine.ts` : `realBackend` + backend hybride (réel pour grippe + dT, mock pour le reste), mêmes signatures ; `loadKnowledge()` ajouté.
5. **Tests** : dates, incertain, un par évaluateur, tests d'acceptation étroits, parité DE/FR, pureté, < 50 ms, trace dT du carnet B2 (FABLE_KICKOFF §3).
6. **Contrôle** : `bun run test`, grep de pureté, `bun run build`, démo `bun -e` B2 en DE puis FR.
7. `DECISIONS.md` D15, `docs/night-report-back.md`, commit + push `worktree-back`.

## Les six défauts tablette
| # | Défaut | Correctif prévu |
|---|---|---|
| 1 | Phrase de co-administration en minuscule | majuscule en tête de phrase dans le gabarit (DE et FR), test |
| 2 | Questions de suivi citant des vaccins non demandés | `followups.ts` rejoue l'évaluation ; ne garde que les questions qui changent une carte **demandée** ; `affectsVaccines` / `whyAsked` limités à ces cartes |
| 3 | Côté pharmaSuisse cité depuis l'Excel | le moteur remplace la citation de la valeur pharmaSuisse par une citation du PDF D04 (légende, p. 1). Le correctif de fond est dans le pipeline (lane kb) : signalé au rapport |
| 4 | Codes bruts `CANTON_NE`, `D04` | champ optionnel `AppliedConflict.valueLabels` (un `TemplateRef` par valeur) ; l'affichage est dans un composant de A : patch d'une ligne donné au rapport |
| 5 | Clés `check.cantonal_authority`, `check.official_document` | ajoutées dans `answers.ts` |
| 6 | knowledge.json (508 Ko) dans le bundle d'accueil | import dynamique dans la façade ; vérifié sur les chunks du build |

## Choix pris sans validation (à revoir le matin)
- VD, dT « Follow-up doses only » : un rappel n'est pas traité comme dose de suivi tant que les mentors n'ont pas répondu (le plus restrictif : médecin).
- « Statut inconnu sans document » (D03 p3) appliqué à tous les vaccins, y compris la grippe (lecture littérale).
- Date d'évaluation OKP = entrée en vigueur des règles de couverture (`validFrom`, 01.01.2027).
- Grippe : une dose compte pour la saison en cours si elle est postérieure au dernier « mi-octobre » ; « mi-octobre » = 15.10 (interprétation, notée dans la règle).
