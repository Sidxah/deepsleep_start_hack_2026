# KICKOFF — les prompts à donner à Claude Code (Fable), phase par phase

> Copie-colle chaque bloc dans Claude Code, **dans le repo du hack** une fois le kit installé (`hack-kit/install.sh`).
> Modèle : Fable. Effort : **high** pour le code, **xhigh/max** pour l'idéation et la review. Ajoute **`ultracode`** dans le prompt seulement là où c'est indiqué.
> Une session = une phase. Fais `/clear` entre deux phases. Le contexte durable vit dans CLAUDE.md, CASE.md et DECISIONS.md, pas dans l'historique.

---

## 0. Vendredi avant 18:00 : onboarding (sans code produit)

```
Tu vas être mon binôme technique pour START Hack League Zürich 2026 (36 h, du vendredi 20:00 au dimanche 08:00).
Lis entièrement, dans cet ordre :
1. CLAUDE.md
2. docs/hack/PLAYBOOK_START_HACK_2026.md (en entier, c'est notre stratégie)
3. docs/hack/EQUIPE.md (les rôles : je suis le tech lead, A front, B data/éval/recherche, C pitch/partenaire) et docs/hack/PLATEFORME.md (la plateforme générique à construire)
4. .claude/skills/technical-defense/SKILL.md
5. docs/hack/research_bank.md (survole les thèmes)
6. CASE.md et DECISIONS.md (encore vides : le cas sera révélé à 19:00)

Ne code rien. Rends-moi :
(a) en 10 puces, ta compréhension de la méthode gagnante et des règles de ce repo ;
(b) les risques techniques à dérisquer dès 20:00, par ordre de priorité ;
(c) la liste des comptes, clés et variables d'environnement à avoir prêts (sans jamais me demander les valeurs) ;
(d) tes questions si quelque chose est ambigu.
Ensuite, vérifie que les MCP Context7 et Lovable répondent : pour Lovable, `get_me` et `list_projects`, gratuits, n'envoie aucun message. Puis, avec Context7, en récupérant la doc actuelle de @elevenlabs/react (useConversation, clientTools), et résume les 5 lignes qui comptent.
```

## S. Vendredi après-midi : construire le socle (effort high, plan mode d'abord)

Lance la session avec l'accès en lecture au code de William : `claude --add-dir "/Users/sidahmedbouamama/START HACK 2026/research/repos/williamuw/StartHacks"` (ou `/add-dir` dans une session ouverte). À lancer juste après le bloc 0, dans le repo créé par Lovable (voir le dry run dans `docs/hack/EQUIPE.md` §2bis, Infra).

```
ultrathink
Construis le socle générique décrit dans docs/hack/PLATEFORME.md §4. Ce doit être un socle SANS aucune logique de cas : le cas sera révélé ce soir.
Contraintes :
- L'app est en TanStack Start (le template Lovable, lis src/routes/README.md et la section « Stack & commands » de CLAUDE.md, garde sa structure). Front et back dans la même app : pas de Vercel, pas de VITE_API_BASE.
- Le back = des server functions (createServerFn) dans src/server/ (ingest, analyze, explain, voiceToken, report) que l'UI appelle, avec un fallback automatique sur src/mocks/ si elles échouent ; plus des server routes src/routes/api/ping.ts et src/routes/api/explain.ts pour curl et les webhooks ElevenLabs. Les secrets sont lus uniquement via process.env côté serveur. Le code serveur tourne sur un Cloudflare Worker : fetch seulement, pas de fs ni de modules natifs.
- src/engine/ contient des règles déclaratives (id, label, condition, poids, sévérité) qui produisent une Decision avec la trace des règles déclenchées et les preuves. Mapping de colonnes configurable pour CSV / XLSX / JSON. Audit log.
- Le LLM (Nebius) explique, il ne décide jamais. Sortie en JSON validé (zod), template de fallback.
- La voix passe par un VoiceDock ElevenLabs avec les client tools open_item, show_why, highlight, generate_report, escalate, filter. Vérifie la doc actuelle via Context7 avant d'écrire le code.
- Les écrans : dashboard trié par priorité, fiche élément + panneau « Pourquoi », thinking steps animés, centre de notifications, barre d'actions, zone d'upload. Thème sombre pro, avec des tokens de couleur faciles à changer pour le partenaire.
- William (START Hack 2025) nous a autorisés à réutiliser son code. Reprends sa LOGIQUE (routeur par mots-clés, thinking steps, génération Excel/PPT, proxies), pas son look : l'UI visible sera régénérée par Lovable à partir de captures de son app. Porte depuis research/repos/williamuw/StartHacks (chemin absolu : /Users/sidahmedbouamama/START HACK 2026/research/repos/williamuw/StartHacks) les éléments listés dans docs/hack/PLATEFORME.md §5 : agent-interface (thinking steps), routeur par mots-clés de processUserMessage puis LLM en dernier recours, notification-center, dashboard/client-list/charts, excel-preview/powerpoint-integration, thème. Convertis Next.js → TanStack Start (retire "use client" et next/*, ses pages deviennent des routes src/routes/*.tsx, ses routes app/api deviennent des server functions src/server/ ou des server routes src/routes/api/), et remplace les données SIX codées en dur par nos contrats et nos mocks. Ne reprends PAS : les clés côté client, ignoreBuildErrors, les mocks présentés comme live. Ajoute dans le README la ligne de crédit à William.
- eval/run.ts mesure précision, latence p50 et taux de JSON valide sur des exemples.
- Un domaine générique de démo avec 20 « clients » fictifs suffit pour tester.
Fais d'abord un plan (fichiers, ordre, smoke-tests), j'approuve, puis implémente par étapes avec un commit "working X" chacune. Vérifie les server routes avec curl sur bun run dev, et l'ensemble avec bun run build.
À la fin : README avec la section « Built on our generic starter », puis le tag git starter-v0. Liste-moi ce qui est réel et ce qui est mocké.
```

Ensuite : `git tag starter-v0 && git push --tags`. Puis dans Lovable : **Secrets** → ajoute `NEBIUS_API_KEY`, `NEBIUS_MODEL`, `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID` (tu les saisis toi-même, jamais dans le chat), puis **Publish**, et vérifie `https://<projet>.lovable.app/api/ping`. En local, les mêmes noms vont dans `.env` (gitignoré).

## 1. Vendredi 19:30-20:45 : idéation (ultracode, effort max)

**En parallèle**, lance le second avis à l'aveugle dans ton Claude Pro sur Chrome (prompt court dans `docs/hack/EQUIPE.md` §2ter). Colle sa réponse dans `docs/case/second-opinion.md`, et Fable la comparera.

D'abord, mets les photos des slides du cas dans `docs/case/`, et les notes de B et C (matchmaking) dans `docs/case/notes.md`.

```
ultracode
/ideate Cas : <nom du partenaire et du cas>. Repo/API : <url>. Notes : docs/case/notes.md, slides : docs/case/.
Contexte : 4 personnes, 36 h, il faut gagner le cas ET le prix « Best Project Built with ElevenLabs ». Si docs/case/second-opinion.md existe, compare ton top 2 avec ce second avis indépendant : convergences, divergences, et ce qu'il dit que les autres équipes vont faire. Respecte la timebox de 45 min de la skill et arrête-toi à la recommandation top 2.
```

Puis, une fois que l'équipe a choisi :

```
On part sur l'idée <X>. Complète CASE.md (persona, flow, produit, sponsors), écris D1 dans DECISIONS.md, et mets les autres idées dans LATER.md.
```

## 2. Vendredi 20:45-21:15 : adapter le socle au cas (plan mode, effort high)

```
Passe en plan mode. Objectif : débloquer A (front) en 30 min. Le socle (tag starter-v0) existe déjà : adapte-le au cas au lieu de repartir de zéro.
1. Lis CASE.md. Adapte src/lib/contracts.ts : les types TypeScript de chaque réponse API dont le flow a besoin (le résultat du moteur de règles, l'explication LLM, les événements des client tools de l'agent vocal).
2. Propose src/mocks/*.json : des données réalistes conformes aux contrats, qui couvrent tout le flow de la persona et l'état « intéressant » de la démo.
3. Propose l'arborescence back (server functions dans src/server/ : ingest, analyze, explain, voiceToken ; server routes src/routes/api/ pour curl et les webhooks), et le plan des smoke-tests.
4. Mets à jour la section « Stack & commands » de CLAUDE.md.
Montre le plan, j'approuve, puis implémente contrats et mocks seulement. Commit : "chore: contracts + mocks".
```

## 3. Vendredi 21:15-01:30 : intégrations (worktree `back`, effort high)

Lance cette session avec `claude -w back` (Claude crée le worktree `.claude/worktrees/back`), puis lance `bun install` dans ce worktree.

```
Dans ce worktree, une intégration à la fois, chacune comme suit : route smoke-test, vérification (curl), commit "working <x>".
1. Nebius : appel chat en JSON depuis une route serveur. Récupère GET /v1/models et choisis un modèle instruct qui supporte les tools (PAS DeepSeek-R1). Mesure la latence p50 sur 10 appels, puis écris D2 dans DECISIONS.md avec le tableau des modèles testés.
2. Données du partenaire : brancher les vraies données sur le widget le plus visible du flow (l'ingestion doit accepter n'importe quel fichier au schéma du cas).
3. ElevenLabs : route de signed URL ou token. Teste en 10 min l'agent avec Custom LLM = Nebius. Si ça échoue, plan B : LLM intégré + webhook tool vers notre server route /api/explain (sur l'URL publiée *.lovable.app, pas localhost). Écris D3.
Utilise Context7 avant chaque SDK. Ne lis pas .env. À la fin, dis-moi ce qui marche vraiment et ce qui est encore mocké.
```

Avant de dormir (01:30), lance une tâche longue et sans risque :

```
Pendant que je dors (session lancée avec `claude -w night`) : écris les tests du moteur de règles à partir des acceptance tests de CASE.md, fais passer `bun run build` sans erreur de type, et prépare eval/run (script qui passe les questions du cas dans le pipeline et sort précision, latence p50 et taux de JSON valide). Pas de changement de comportement. Commit à chaque étape. Écris un résumé dans docs/night-report.md.
```

## 4. Samedi 06:30 : review du matin

```
Lance le subagent reviewer sur main et sur la branche worktree-back. Merge worktree-night dans main si la review est OK (merge commit). Lis docs/night-report.md. Donne-moi les 5 actions de 06:30 à 10:00 pour que le flow complet marche devant le partenaire à 10:00.
```

## 5. Samedi 12:00-18:00 : retour du partenaire, moteur, voix, wow

```
Retour du partenaire au slot 1 : <coller les notes de C>. Mets à jour CASE.md (scope verrouillé, 80/20).
Puis, dans l'ordre :
(1) moteur de règles complet avec panneau « Pourquoi » (trace des règles déclenchées) ;
(2) l'agent vocal pilote l'UI par client tools (open / highlight / generate) pendant qu'il parle ;
(3) upload générique, testé sur un fichier qu'on n'a jamais vu ;
(4) fallback sans LLM.
Après chaque étape : vérification, commit "working X" et entrée dans DECISIONS.md si une décision a été prise. Lance `eval/` à la fin et note les chiffres dans la section 3 de DECISIONS.md.
```

## 6. Samedi 21:30-22:30 : gel et review pré-démo (ultracode, effort max)

```
ultracode
Gel des features à 22:00. Fais une review pré-démo avec un panel :
le subagent reviewer (robustesse du flow, secrets, le LLM ne décide jamais, hard-coding) et 3 judges (partenaire, investisseur, UX) sur le flow réel et docs/pitch/ s'il existe.
Vérifie de manière adversariale chaque problème trouvé, puis donne-moi uniquement les correctifs qui tiennent en moins de 2 h, classés.
```

Puis :

```
/technical-defense build
```

et

```
Lance le subagent demo-scripter. Les chiffres viennent uniquement de DECISIONS.md et de eval/.
```

## 7. Samedi 23:00 et dimanche 06:00 : gate de soumission

```
/ship-check
```

## Rappels pour toi

- **Effort.** `/effort` pour changer en cours de route : high pour le code courant, max pour l'idéation et la review. Un effort trop élevé sur des petits fixes coûte du temps.
- **`/clear`** entre deux phases. **`/compact`** si une phase longue sature le contexte.
- **Esc** pour interrompre dès que Fable part dans la mauvaise direction, puis corriger en une phrase.
- **Ne donne jamais une clé API dans le chat.** Elles vont dans `.env`, que Claude n'a pas le droit de lire.
