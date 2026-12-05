# Rapport de nuit, lane `back`, bloc B3 (sam. 5 déc., 04:45)

Branche `worktree-back`, poussée. Rien n'a été écrit sur `main` ni sur `worktree-kb`.
Plan suivi : `docs/night-plan-b3.md`. Décision : **D18** dans `DECISIONS.md` (D16 sur la branche, renumérotée à la fusion) (voir « À décider », point 1).

## 1. Ce qui est fait

**Moteur TS pur étroit** (`src/engine/`) : influenza + dtp_booster, tous cantons du tableau (testé sur ZH, NE, VD, VS), DE + FR.
- Un évaluateur par type de règle (`src/engine/rules/`), quatre couches par carte : statut, permission, ordonnance médicale, prise en charge OKP.
- Règles médicales : `src/engine/__fixtures__/kb.min.json`, produit par `eval/kb_min.py`, citations recopiées des PDF et passées au validateur du pipeline.
- Permissions, conflits, sources : le vrai `src/knowledge/knowledge.json`.
- Trace dT du carnet B2 conforme à FABLE_KICKOFF §3 : 07.09.2004 → 45 ans → 20 ans → 07.09.2024 → dû.

**Façade** (`src/lib/engine.ts`) : signatures inchangées. `realBackend` (moteur seul) et `hybridBackend` (actif) : moteur pour influenza + dtp_booster, cartes mock pour les six autres, `knowledgeVersion` = `2026-12-05.1+b3-narrow.1+partial-mock`, donc le badge MOCK reste.

**Les six défauts de la tablette**

| # | Défaut | État | Où |
|---|---|---|---|
| 1 | Phrase de co-administration en minuscule | corrigé, DE + FR, testé | `src/i18n/answers.ts` (`capitalizeFirst`) |
| 2 | Questions de suivi hors vaccins demandés | corrigé : rejeu de l'évaluation, une question n'est posée que si une carte demandée change | `src/engine/followups.ts` |
| 3 | Côté pharmaSuisse cité depuis la cellule Excel | corrigé côté moteur : cité depuis D04 p1 (légende) | `src/engine/conflicts.ts`. Correction à la source à faire dans le pipeline (lane kb) |
| 4 | Codes bruts dans les en-têtes de conflit | donnée fournie (`AppliedConflict.valueLabels`, champ optionnel) ; **l'écran ne l'affiche pas encore** | une ligne à changer par A, ci-dessous |
| 5 | Clés `check.cantonal_authority`, `check.official_document` | ajoutées DE + FR ; les 108 conflits se rendent dans les deux langues | `src/i18n/answers.ts` |
| 6 | `knowledge.json` dans le bundle d'accueil | corrigé : import dynamique, chunk séparé | `src/lib/engine.ts` (`loadKnowledge`) |

Ligne pour A, `src/components/verdict/ConflictBanner.tsx` ligne 15 : remplacer `{entry.sourceId}` par
`{valueLabels?.[i] ? render(valueLabels[i], lang) : entry.sourceId}` (`valueLabels` est sur le même objet que `conflict` et `applied`).
Résultat : « Kanton Neuenburg (NE) » / « canton de Neuchâtel (NE) », ou le titre du document. À côté, `entry.value` affiche encore le libellé anglais du tableau (« Allowed », « Not in cantonal list ») : pas dans la liste des six, non traité.

**Ajouts hors liste, faits parce qu'ils cassaient la fusion ou l'affichage**
- Le temps de calcul n'est plus écrit dans le résultat (`computedInMs` = 0) ; il se lit avec `lastEvaluationMs()`. Sinon un test de A sur `main` échoue (comparaison profonde de deux résultats).
- La phrase « médecin » du statut inconnu n'apparaît plus deux fois sur la carte.
- `eval/demo-b2.ts` : la démo console du carnet B2, DE puis FR.

## 2. Ce qui est testé (mesuré cette nuit)

| Contrôle | Résultat |
|---|---|
| `bun run test` | 142/142, 11 fichiers (73 existants + 69 nouveaux) |
| Pureté : `grep -rnE "fetch\(\|process\.env\|import\.meta\.env" src/engine src/i18n` | vide |
| `bunx tsc --noEmit` | 0 erreur |
| `bun run build` | OK. Chunk principal 651.89 kB (204.71 gzip) ; `knowledge` 343.27 kB (23.11 gzip) et `kb.min` 57.31 kB (7.28 gzip) en chunks séparés, chargés à la demande |
| Fixture | 30 règles, 82 citations, 0 erreur du validateur (238 citations contrôlées sur la base fusionnée) |
| Démo console B2 (`bun run eval/demo-b2.ts`) | dT : rappel dû depuis le 07.09.2024, 5 étapes ; grippe : due (dernière dose 03.11.2025) ; mêmes dates en DE et FR ; première évaluation à froid 16.84 ms |
| **Fusion d'essai avec `main` (ac73cb4)** dans un worktree jetable, supprimé ensuite | 164/164 tests (13 fichiers), tsc OK, build OK. Un seul conflit : `DECISIONS.md` |
| Navigateur, sur cette fusion d'essai (serveur de dev, 1024×768) | question « rappel tétanos, 67 ans, NE » : 2 questions, toutes deux pour la carte demandée ; réponse « pas de carnet » → « Médecin nécessaire » avec passages D01 et D03 ; bascule FR : même carte ; 0 erreur console |

Tests d'acceptation de CASE.md couverts par le moteur étroit : 1 (partie grippe), 2 (dTpa B1), 5 (dT B4), 6 (dTpa B5), 8, 9, plus B2 dT et le passage ZH → VD.

## 3. Ce qui n'est PAS vérifié

- **Tablette réelle** : rien testé sur tablette. Le contrôle navigateur a porté sur un seul parcours (question tétanos NE), pas sur le parcours carnet B2 à l'écran (B2 n'est vérifié que par la console et par les tests de façade).
- **Publication Lovable / Worker Cloudflare** : seul le build local passe. Le chargement du chunk `knowledge` sur `*.lovable.app` n'est pas vérifié.
- **Avant l'arrivée du chunk** : `evaluateConsultation` lève « knowledge base is still loading » et le badge affiche la version mock (`0.1.0-mock`), sans se mettre à jour ensuite sur l'écran Consultation. Le chargement démarre au premier appel de la façade ; sur réseau lent, un clic très rapide peut tomber sur l'erreur. Ni le comportement de l'écran dans ce cas ni le délai sur réseau lent n'ont été vérifiés.
- **Validation zod de la base fusionnée** : faite dans les tests, pas à l'exécution dans le navigateur.
- **Les six autres vaccins** : toujours des cartes mock. L'analyseur de question et le lecteur de carnet sont toujours les mocks (la « dernière dose 2004 » de l'exemple n'est pas extraite de la phrase).
- **Noms de cantons** (`src/i18n/cantons.ts`) : noms usuels, pas tirés du pack ; à relire par C.
- **Français des nouveaux gabarits** : écrit par moi, non relu par un pharmacien francophone.
- Le chiffre « 604 kB avant » du chunk principal vient d'un build fait plus tôt dans la nuit, je ne l'ai pas remesuré.

## 4. Choix pris sans validation (à confirmer ou défaire)

1. Lignes « Follow-up doses only » (VD dT, ligne 182) → **médecin** : un rappel n'est pas compté comme dose de suivi (question mentor 5).
2. « Statut vaccinal inconnu sans document » (D03 p3) → ordonnance médicale pour **tous** les vaccins, grippe comprise (lecture littérale).
3. Prise en charge OKP évaluée au **01.01.2027** (question mentor 1), avec l'avertissement affiché.
4. Grippe : début de la période « mi-octobre » codé **15.10** ; une dose plus tôt dans la même année civile → « information manquante, confirmer la saison » (question mentor 8).
5. La couche « ordonnance médicale » ne s'applique que si une indication OKP correspond ou si un renvoi au médecin existe.
6. Grossesse et blessure ne sont jamais demandées d'office ; au plus 3 questions rejouées à la fois (les maladies chroniques arrivent donc progressivement).
7. Toutes les cartes du moteur portent le badge « règle pas encore relue » : les lignes de la fixture sont validées par le validateur, pas approuvées par un humain.

## 5. À décider le matin

1. **Numéro de décision.** Le brief demandait D15, mais `main` a déjà un D15 (front, provenance du carnet). J'ai pris **D16**. Il reste un doublon D14 (`main` : relecture du carnet ; ici : pipeline 1) à renuméroter.
2. **Fusion dans `main`.** `git merge --no-ff worktree-back` depuis `main` : un seul conflit, `DECISIONS.md` ; garder les deux côtés (D14, D15 de `main` + D14 pipeline et D16 d'ici). Après fusion : 164 tests attendus.
3. **Arrivée des règles B2.** La fixture n'est utilisée que tant que `knowledge.json` a 0 règle. Dès qu'il en contient une seule, la fixture entière est ignorée : si B2 livre d'abord d'autres vaccins, grippe et dT perdent leurs règles. Livrer les règles grippe + dT en premier, ou me dire de fusionner par vaccin.
4. **Conventions que les règles B2 doivent respecter** pour que le moteur les lise : `templateKey` existant dans `src/i18n/answers.ts` ; pour un `risk_group`, `citations[0]` = l'en-tête puis une citation par condition, dans l'ordre ; pour un rappel, les passages des modificateurs en dernier, dans l'ordre de `modifiers`.
5. **Défaut 3 à la source** : dans le pipeline (lane kb), citer D04 p1 pour le côté pharmaSuisse des conflits au lieu de la cellule Excel ; le contournement dans `conflicts.ts` pourra alors partir.
6. **Bascule complète** : passer `ACTIVE` de `"hybrid"` à `"real"` dans `src/lib/engine.ts` quand les huit vaccins ont leurs règles (B5).

## 6. Commandes

```bash
bun run test
```
```bash
bun run eval/demo-b2.ts
```
```bash
PYTHONPATH=pipeline pipeline/.venv/bin/python eval/kb_min.py
```
