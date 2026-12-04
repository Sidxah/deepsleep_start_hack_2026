# PLAYBOOK — START Hack League Zürich 2026 (ven 4 → dim 6 déc.)

> Basé sur l'analyse des repos de William Wang (WilliamUW) qui ont gagné de gros prix, sur les cas START Hack publics et sur les gagnants 2026. Légende utilisée partout : **[VÉRIFIÉ]** = constaté dans un fichier, l'API GitHub ou une page officielle. **[PROBABLE]** = source secondaire, par exemple un extrait LinkedIn. **[INFÉRENCE]** = notre déduction. **[RÉFUTÉ/CORRIGÉ]** = affirmation initiale corrigée par la vérification.
> Logistique **[VÉRIFIÉ, guidebook officiel]** : **Umwelt Arena, Türliackerstrasse 4, 8957 Spreitenbach**, tram 20 arrêt « Umwelt Arena », environ 30 min depuis Zürich HB. **Pièce d'identité obligatoire** pour le bracelet. Portes à 17:00. Équipes de 2 à 4, plus de 100 builders, **CHF 2'000** pour l'équipe gagnante, et des **points League** comptés pour le Grand Finale de St. Gallen. Dortoirs basiques ouverts dès minuit (apporte sac de couchage et matelas), douches 07:00-09:30 et 18:00-22:00, WiFi « UWA Guest ». Guidebook : https://startglobal1920.notion.site/Hacker-guidebook-START-Hack-League-Z-rich-2026-41b4da13be32806eb60cc113125b55dd
> ✅ **Sponsors confirmés par le guidebook (Tech Goodies)** : **ElevenLabs** offre 1 mois Creator à chaque participant, avec un **prix « Best Project Built with ElevenLabs »** (3 mois Scale par membre, 897 $ chacun). L'équipe gagnante reçoit aussi 3 mois Pro par membre. **Lovable** offre 100 crédits Pro par participant, code à activer avant la fin de l'event. Nebius est co-host. **Organisation des 4 personnes : voir `EQUIPE.md`.**

---

## 1. TL;DR — les 10 règles de la méthode gagnante

1. **Lis la grille de notation avant d'écrire une ligne de code.** Recopie les pondérations du cas et construis uniquement pour les deux critères les plus lourds. Pour SIX 2025 : Design + Présentation = 40 %, Faisabilité = 10 %.
2. **Aie une UI polie dès la première heure.** William a importé une UI v0.dev de 14 708 lignes en un seul commit à 02:53. Ici, l'équivalent est Lovable ou un starter shadcn.
3. **Branche les vraies données du partenaire sur les widgets les plus visibles**, comme les graphiques et les KPI, avant samedi midi. Le reste peut être mocké.
4. **Une persona nommée, un seul parcours scripté de bout en bout, qui se termine par une action.** Chez William : Jane Appleseed, vendre, virer, puis générer le deck client.
5. **Ajoute un effet « wow » multimodal.** La voix en entrée et en sortie lui a coûté environ une heure.
6. **« Instead of making humans adapt to tools, make tools adapt to humans. »** Va à la rencontre de l'utilisateur dans son workflow existant : Excel, PowerPoint, voix, alertes proactives.
7. **Va au-delà de la réponse évidente.** Demande-toi ce qui vient après la détection : qui agit, avec quelle décision, avec quelle explication. L'IA explique, et une couche déterministe décide (gagnants 2026).
8. **Fais des commits « working X » toutes les 15 à 30 minutes.** Pour chaque API, commence par une route smoke-test, puis seulement ensuite l'UI.
9. **Gèle les features la veille au soir.** Le dernier commit de William est tombé environ 10 h avant la soumission. Les dernières heures servent au script de démo, au branding, à la vidéo et à la répétition du pitch.
10. **Rédige le README et les fichiers sponsor comme un pitch pour les juges.** Reprends les mots exacts du partenaire et ajoute des permaliens vers le code et des clips vidéo.

---

## 2. Qui est William Wang : palmarès chiffré

| Fait | Statut | Source |
|---|---|---|
| GitHub **WilliamUW**, CS UWaterloo, se présente avec « 71x hackathon wins, 180K+ prizes », incoming Meta | auto-déclaré | `research/docs/williamuw_profile_readme.md` |
| **START Hack 2025**, équipe **Hackurai**, cas SIX, voir §4 | nom et victoire mentionnés sur une source START officielle (légende « START Hack 2026 Winner: HACKURAI » sur startglobal.org, l'année est probablement erronée). Les **10 000 CHF et le vote public** ne reposent que sur des extraits LinkedIn | startglobal.org/start-hack, extraits LinkedIn de V. Patel et B. Martin |
| Le prix du **cas** SIX 2025 n'était **pas** 10k : bon Digitec de CHF 300 + lingot d'or de 1 g par personne + pitch au CEO de SIX FI | [VÉRIFIÉ] | `research/repos/others/SIX_STARTHACK25/README.md` l. 69-74 |
| **ETHDenver 2024** (BeFit, « BeReal but with pushups »), « Winner $17,500 CAD » | [PROBABLE] : le montant cumule les 2 coéquipiers et les tickets VIP. Environ 6,5k USD par personne, dont un ticket de 2,5k | description du repo, cs.uwaterloo.ca news |
| **ETHDenver 2025** (FaceBuddy, « pay anyone with their face »), environ 21k USD sur 7-8 prix, 1er au vote communautaire | [VÉRIFIÉ] (presse UWaterloo) | cs.uwaterloo.ca/news/waterloo-students-win-nearly-100k-usd-ethdenver-2025 |
| **ETHNYC 2023** (Reputable), CA$4K répartis sur 9 prix sponsors | [VÉRIFIÉ] (description du repo) | `research/repos/williamuw/ETHNYC` |
| **ETHWaterloo 2023** (Goose.ai), CA$10K, 3 premières places + 4 prix sponsors | [VÉRIFIÉ] (description du repo) | `research/repos/williamuw/ETHWaterloo` |
| Partenaire récurrent pour les gros gains : **Xavier D'Mello**, en équipe de 2. Les équipes de 3 à 5 servaient aux balayages de prix sponsors | [VÉRIFIÉ] | git log, articles UWaterloo |

**Ce qui est vraiment « sa méthode » et ce qui ne l'est pas.** **[RÉFUTÉ/CORRIGÉ]** Les fichiers agents de `ethdenver2026` (CLAUDE.md, AGENTS.md, le sous-agent grumpy-carlos, les skills, `.mcp.json`) sont **identiques octet pour octet au template Scaffold-ETH 2** (diff contre scaffold-eth-2@e12009ab). Ses seules modifications ont **désactivé** le lint et le precommit (`"next:lint": "echo ..."`). Il n'a donc **pas** de setup IA personnel à copier. Son seul trailer d'outil IA est `Co-authored-by: Cursor` (ethdenver2026, 2026-02-17T05:32:33Z). Aucune trace de Claude Code.

Ce qui est réellement à lui : l'UI tirée d'un template ou de v0 dès l'heure 1, les checkpoints « working X », les vraies données sponsor dans les widgets visibles, la voix comme effet wow, une persona avec un parcours scripté, et les write-ups par sponsor ou track rédigés tard.

---

## 3. Sa méthode décortiquée

### 3.1 Idéation et scoping
- **Les prix d'abord** [VÉRIFIÉ]. Sur ETHWaterloo, 12 minutes après le commit initial (commit `3d2b3602`, 2023-06-24T01:46:30Z), le README n'était pas un pitch. C'était la liste des pool prizes et bounties, avec ✅ à côté de la feature qui qualifie pour chacun.
- **Une boucle cœur filmable** [VÉRIFIÉ] : 10 pompes puis un NFT (BeFit), scanner un visage puis payer (FaceBuddy), minter un POAP par chat (Goose.ai). Les intégrations sponsors se greffent autour.
- **Nommage** [VÉRIFIÉ] : marque connue + fonction (BeFit = BeReal + fit, NearIP, RippleMatch), une tagline « X but for Y », un logo dans les 2 premières heures. Son dernier commit sur FaceBuddy s'appelle « best logo ».
- **Recyclage d'idées et de squelettes** [VÉRIFIÉ] : RippleMatch (2023) est devenu FaceBuddy (2025, environ 21k). Il réutilise un squelette d'extension Chrome, des bots Voiceflow, des dashboards Streamlit et des quickstarts sponsors.
- **Démo participative** [VÉRIFIÉ] : les 650 hackers pouvaient minter leur POAP, et un juge a fait 10 burpees sur scène. Il vise aussi le vote communautaire.
- **Les cas START diffèrent des hackathons à bounties** [INFÉRENCE]. Le repo START Hack 2025 n'a ni dossier `sponsors/` ni pitch dans le README, qui tient en une ligne : `npm i --legacy-peer-deps && npm run dev`. En cas de hackathon à cas, il gagne par l'adéquation au cas, le produit et le pitch.

### 3.2 Timeline reconstruite de START Hack 2025 (repo `WilliamUW/StartHacks`, 53 commits, heures CET) [VÉRIFIÉ via `gh api`]
3 committers : William 34 commits, Varun Patel 13, BenEliasMartin 6. **[CORRIGÉ]** « Srishti » n'est pas un committer. C'est un nom de persona de démo.

| Heure (jeu 20/03/2025) | Commit | Phase |
|---|---|---|
| mer. fin d'après-midi | kickoff, cas révélé (heure exacte non vérifiée) | idéation, ≈8-10 h sans commit |
| **02:53** | `Initial commit` : **96 fichiers, +14 708 lignes, export v0.dev**, `app/page.tsx` ≈2 200 lignes | squelette d'UI complet |
| 03:38 | `working build` | ça compile, puis sommeil |
| 12:04-12:52 | Ben : « dark financial terminal theme », charts, « Fix thinking steps with UUID » | polish visuel |
| 12:56 | README | |
| **13:19** | `working actual stock price` (`app/api/stock/route.ts` → SIX `/ohlcv`) | **vraies données** |
| 13:55 / 14:48 / 15:48 | `working correct prices` / `working company summary integration` / `working summary call` | fondamentaux réels |
| 16:15 | Varun : « Added routes for LLM » | LLM |
| **16:20 / 17:14** | `working voice` / `wokring speak` | **effet wow voix (≈1 h)** |
| 16:58 | « LLM support works for /client and /stock » | |
| 19:58 → 20:21 | `replace john with srishti` → `change to jane` | **réglage du script de démo** |
| 20:11-21:25 | « Allows LLM for transactions », « Updated for user flow », « working target », « Added transfer » | fin du parcours de démo |
| 21:59 / **22:00** | `capitalize six` / dernier commit | branding, **gel**. Aucun commit le jour du pitch |

Leçon : **squelette pendant la nuit 1, vraies données vers midi, LLM et voix l'après-midi, script de démo le soir, gel la veille du pitch.**

### 3.3 Stack et templates réutilisés [VÉRIFIÉ]
- START Hack 2025 : Next.js 15.1 App Router, React 19, Tailwind, shadcn/Radix, Recharts, framer-motion, uuid, déployé sur Vercel. Traces de v0 : `package.json` `"name": "my-v0-project"` et `app/layout.tsx` `generator: 'v0.dev'`. `next.config.mjs` a `eslint.ignoreDuringBuilds` et `typescript.ignoreBuildErrors` à `true`. Aucune base de données, seulement 4 routes proxy dans `app/api/{stock,companydatasearch,llm,summary}`.
- **Hackathons ETH** : Scaffold-ETH 2 (via `create-eth`) et les starters sponsors (flare-foundry-starter, vlayer simple-web-proof).
- **audrey-ai** : template Vercel ai-chatbot, construit en environ 3 h. Le README affirme « Fine-tuned GPT » alors que c'est un simple prompt système, donc il survend.

### 3.4 Ce qui est réel et ce qui est mocké dans le gagnant SIX [VÉRIFIÉ]
- **Réel** : `/api/stock` appelle SIX `/ohlcv` (1D→5Y) et alimente `components/stock-chart.tsx`. `/api/companydatasearch` fournit EPS, dividende et earnings.
- **LLM** : uniquement celui fourni par SIX (`POST {SIX}/llm`, dans `app/api/llm/route.ts`), utilisé comme **routeur d'intention en dernier recours** qui renvoie `{endpoint, args}`. Le routage se fait d'abord par mots-clés dans `processUserMessage` (`'portfolio'`, `'buy'`, `'excel'`, `'transfer'`, `'jane'`, `'aapl'`…), ce qui rend la démo impossible à casser.
- **Voix** : Web Speech API gratuite du navigateur (`webkitSpeechRecognition` et `SpeechSynthesisUtterance`, `app/page.tsx` l. 313-398).
- **Mocké** : `app/api/summary/route.ts` contient `// Mock data for demonstration` et renvoie toujours Apple. Les « thinking steps » sont des animations `setTimeout` codées en dur (« Portfolio up 13.2% YTD… », « 72% match with Jane Appleseed's preferences »). Les transactions sont des chaînes fixes. Excel et PowerPoint (`components/powerpoint-integration.tsx`, 1 126 lignes) sont des aperçus sans fichier produit. La notification center est statique.
- **Mon avis** : le mock visible et scénarisé est la norme. Même le projet Belimo 2026 `smart-actuator-insight` a un `SimulatorOverlay.tsx` pour piloter la démo. En revanche, **ne prétends jamais qu'un chiffre mocké est live**, car les juges 2026 posent des questions pointues.

### 3.5 Outils IA
- **Réellement utilisés** : v0.dev (START Hack), Cursor (un seul trailer), raw `fetch` vers l'API REST du provider avec un gros prompt en sortie JSON. Dans ethdenver2026 (`app/passport/page.tsx`), `callGemini()` appelle en fait `api.openai.com` avec `gpt-4.1-nano`, `response_format: json_object` et un champ « VERY DETAILED and BEAUTIFULLY FORMATTED Markdown summary » prévu pour la démo.
- **À ne PAS copier** : la clé exposée côté client (`NEXT_PUBLIC_GEMINI_API_KEY`) et le lint désactivé.
- **À copier depuis le template SE-2**, parce que c'est bien fait et pas parce que William l'a fait : un AGENTS.md concret avec les commandes exactes, une carte des fichiers, des lignes « use X — NOT ~~Y~~ » (`useScaffoldReadContract - NOT ~~useScaffoldContractRead~~`), des exemples « ✅ Good / ❌ Avoid », le MCP Context7 et un sous-agent reviewer. Le CLAUDE.md se résume à `@AGENTS.md`, et les skills sont symlinkées depuis `.agents/skills`.

### 3.6 Stratégie sponsors et tracks [VÉRIFIÉ]
- Un fichier par sponsor dans `sponsors/` ou `bounties/` (ETHNYC en a 21 plus un `_template.md`, ETHDenver2024 en a 12, dont 3 stubs vides). Le template contient :
  1. l'exigence du prix collée mot pour mot ;
  2. « why we're applicable » en 2-3 phrases avec le vocabulaire du sponsor ;
  3. des **permaliens épinglés à un commit** (`blob/<sha>#L107-L114`) ;
  4. une vidéo walkthrough dédiée ;
  5. « How easy is the API? 10 🌟 ».
- Il réutilise un même déploiement pour plusieurs prix (BeFit.sol revendiqué pour Arbitrum, Base et Solana, avec le hello-world Solana officiel copié).
- La rédaction se fait **tard** : `ethdenver2026/tracks.md` est le dernier commit (2026-02-21T05:36Z), et les `sponsors/*.md` de Buenos datent d'environ 30 minutes avant le push final. Sur ETHNYC, une coéquipière a consacré 69 de ses 77 commits à la doc.
- Pour Zürich [INFÉRENCE] : il n'y a qu'un prix public (CHF 2 000) et Nebius comme seul co-host confirmé. Le stacking se réduit donc à **utiliser visiblement les outils sponsors** et à rédiger un court `SPONSORS.md`. Ne passe pas 10 h sur la doc.

### 3.7 README-pitch [VÉRIFIÉ]
Squelette stable depuis 2023 (ETHWaterloo, ETHNYC, ETHDenver2024) :
1. emoji + nom, puis une promesse en une ligne ;
2. `Mission:` ;
3. `💡 Inspiration` : une affirmation forte et 2-3 chiffres sourcés ;
4. `❓ What it does` : le parcours utilisateur numéroté ;
5. `🚧 How we built it` : chaque techno en **gras**, avec un lien vers son fichier sponsor ;
6. captures d'écran, vidéo de démo et deck Canva ;
7. « The Team ».

ethdenver2026 ajoute « Hi, I'm William from Toronto! », une histoire personnelle et une section **« Hackathon Bingo »** qui coche chaque critère de jugement (Deployed MVP, Personal story, Clean UI/UX…). Le tout a été réécrit dans les 4 dernières heures.

### 3.8 Démo vidéo et pitch
- Il fait plusieurs **clips courts numérotés** comme les features du README (`ETHNYC/Demos/1. Log in with WorldCoin.mov` … `8 + 9. UMA_Dispute…`), plus une vidéo principale sur YouTube.
- La vidéo et le deck Hackurai **n'ont pas été retrouvés**. LinkedIn bloque l'accès automatisé et `start-hacks.vercel.app` renvoie 404. La structure de son pitch START est donc **[INFÉRENCE]**.

---

## 4. Le cas START Hack 2025 (Hackurai / SIX), le retour d'expérience 2026 et la grille de jugement

### 4.1 Le brief SIX 2025 [VÉRIFIÉ] (`research/repos/others/SIX_STARTHACK25/README.md`)
- **Thème** : « Innovative Human-AI Interaction for Financial Data Insight » pour les wealth managers. Il faut aller au-delà du chatbot texte, avec « voice-based interactions, visual dashboards, bilateral communication tools, or multimodal interfaces ».
- **Minimum attendu** : des maquettes cliquables. **Idéal** : un LLM fonctionnel sur des données temps réel, via l'API `idchat-api-…azurecontainerapps.io` (`/llm`, `/ohlcv`, `/companydatasearch`).
- **Grille** : Créativité & Innovation 30 %, Viabilité 20 %, Présentation 20 %, Design 20 %, Faisabilité 10 %. **70 % de non-technique.**
- Le texte du cas était commité le 2025-03-06, les slides le 2025-03-12 et le lien API le 19/03 à 15:04 CET. On ne sait pas si le repo était public avant l'événement.

### 4.2 Pourquoi ça a gagné [INFÉRENCE étayée]
Le projet colle presque ligne à ligne au brief :
- voix en entrée et en sortie, dashboards, « thinking » transparent ;
- le **LLM et les données du sponsor lui-même**, et un nom de produit **« Terminal SIX AI »** (dernier commit : `capitalize six`) ;
- le message « make tools adapt to humans » illustré par Excel, PowerPoint, la voix et des alertes proactives ;
- un parcours unique autour de Jane Appleseed.

Ensuite, selon des extraits LinkedIn [PROBABLE], le projet a gagné le cas face à 27 équipes, puis le **vote public** entre les 8 gagnants de cas, ce qui a donné « Best of all Hack Teams » et CHF 10 000.

### 4.3 START Hack 2026 : Runtime Terrors (substack + HSG) [VÉRIFIÉ]
- **Gagnant global** : cas Belimo, 4 personnes (ETH + ZNTU), pour la plupart à leur premier hackathon.
- **Point de bascule** : le jeudi, ils réalisent que tout le monde fait de la détection d'anomalies. Après avoir parlé à Belimo, ils reformulent le cas en **« que se passe-t-il après la détection ? »** : un arbre de décision qui dit quoi et pourquoi, une couche « stakeholders » qui décide qui notifier et avec quel message, et une carte 3D du bâtiment.
- **Feedback des juges** : « We thought end to end », une stack qui « made actual sense », une approche **80/20** avec peu de features et une **UI traitée comme critique**.
- **Outils** : Antigravity/Gemini, VS Code, IntelliJ, **Claude Code**.
- **Critères cités par leur mentor** : *functionality, completeness, usability, storytelling*, avec un accent sur l'applicabilité pratique. Les attentes des partenaires ont augmenté.
- **Imprévus** : le pitch est passé de 10 à 5 minutes la veille, ils ont dû re-pitcher sans préavis devant environ 600 hackers, et le micro a coupé 3 secondes en finale. Une autre équipe a perdu plus de 30 secondes à cause d'une vidéo intégrée aux slides qui n'a pas démarré.
- **Autre gagnant de cas 2026, AuditChain (Chain IQ)** : le LLM **parse et explique mais ne décide jamais**. Sur 13 étapes, 11 sont déterministes (règles, scoring flou, confidence gating, audit trail).

**Enseignement 2026** : une IA explicable et auditable, plus le parcours complet jusqu'à l'action, plus une UI soignée.

### 4.4 Comment on gagne à la League [VÉRIFIÉ, sauf mention]
- **hackleague.org** : « Case partners pick a winner for each case. Organisers confirm the podium, sometimes after a community vote. »
- **Plateforme starthack.eu** (bundle Flutter), en 3 phases :
  1. chaque partenaire choisit un gagnant pour son cas ;
  2. vote de tous les participants, **auto-vote autorisé** ;
  3. le top N passe devant un jury offline.

  On ne sait pas si Zürich utilise cette plateforme.
- **Format de pitch probable** [INFÉRENCE] d'après Munich et Varsovie 2026 : **3 min de pitch + 2 min de Q&A** en salle par cas (9-11 h), puis quelques gagnants de cas en finale (13:15). Prépare une version de 3 min **et** une de 5 min.
- Les gros prix de la League mènent au Grand Finale de St. Gallen (17-19 mars 2027, CHF 10 000).

### 4.5 Grille de jugement générique (synthèse de 9 cas START 2023-2025)
| Critère | Fourchette observée | Ce qui fait marquer des points |
|---|---|---|
| Créativité / Nouveauté | 10-50 % (≈28 % en moyenne) | dépasser la réponse évidente, « surprise effect » (Belimo25) |
| Design / UX | 20-30 % (dans 6 cas sur 9) | UI pro aux couleurs du partenaire, parcours fluide |
| Faisabilité / exactitude technique | 10-40 %, en hausse depuis 2025 | vraies données, robustesse sur **données inconnues** (Viseca 2026 : « Do not hard-code decisions to scenario names… ») |
| Viabilité / business | 0-30 % | ROI, go-to-market, modèle de revenus |
| Présentation | 0-20 % | histoire, persona, démo sans accroc |

Si l'**ETH Entrepreneurs Club** pose ou juge un cas [PROBABLE], attends-toi à leur grille 2024 : Problem & Solution 20 %, Business Model 20 %, puis 10 % chacun pour market size, competitors, roadmap, impact, GTM et projections financières.

---

## 5. Les sponsors de cette édition

> **Statut [VÉRIFIÉ guidebook]** : ElevenLabs (prix dédié **Best Project Built with ElevenLabs**, coupons Creator à récupérer via Discord ElevenLabs → `#coupon-codes`), Lovable (100 crédits par personne, donc 400 pour l'équipe), Nebius (co-host, crédits à demander sur place). → Le prix ElevenLabs est un **2e prix accessible** : l'agent vocal doit être **central** dans la démo, pas décoratif.

### 5.1 Nebius Token Factory (ex-AI Studio) [VÉRIFIÉ]
- API compatible OpenAI. Base URL : `https://api.tokenfactory.nebius.com/v1/`. Variable d'env : `NEBIUS_API_KEY`. Les clés se créent sur tokenfactory.nebius.com. Le domaine `api.studio.nebius.com` est legacy.
- Fonctionnalités : chat, function calling, JSON et structured output, embeddings, vision, images (`black-forest-labs/flux-schnell`, `stability-ai/sdxl` via `/v1/images/generations`, images non conservées donc à sauvegarder tout de suite) et fine-tuning LoRA. Liste des modèles : `GET /v1/models`.
```ts
// app/api/llm/route.ts  (côté serveur uniquement)
import OpenAI from "openai";
const nebius = new OpenAI({ baseURL: "https://api.tokenfactory.nebius.com/v1/", apiKey: process.env.NEBIUS_API_KEY });
const r = await nebius.chat.completions.create({
  model: process.env.NEBIUS_MODEL!,            // choisir via GET /v1/models : instruct + tools
  response_format: { type: "json_object" },
  messages: [{ role: "system", content: SYSTEM }, { role: "user", content: input }],
});
```
- **Comment gagner un « best use »** [INFÉRENCE] : en faire le cerveau **visible** (« open models, European GPU cloud », un argument de souveraineté européenne et suisse) et lui confier au moins 2 capacités, par exemple LLM + embeddings/RAG sur les données du cas, ou vision ou FLUX pour un visuel généré.

### 5.2 ElevenLabs [VÉRIFIÉ, sauf mention]
- **Modèles** : TTS `eleven_v4` (qualité), `eleven_v4_turbo` / `eleven_flash_v2_5` (≈100 ms, temps réel), `eleven_v3` (expressif, audio tags). STT `scribe_v3` / `scribe_v3_live`. Voice design `eleven_ttv_v3`. Les modèles `eleven_turbo_v2*` sont dépréciés.
- **Intégration la plus rapide**, un agent vocal ElevenAgents dans React :
```tsx
// npm i @elevenlabs/react
<ConversationProvider>…</ConversationProvider>
const c = useConversation({
  clientTools: { showClient: ({ name }) => { setClient(name); return "shown"; } }, // noms = ceux du dashboard, tool en "blocking"
});
await navigator.mediaDevices.getUserMedia({ audio: true });
await c.startSession({ agentId: process.env.NEXT_PUBLIC_EL_AGENT_ID! }); // agent public pour la démo
c.sendContextualUpdate("user opened client Jane");                     // à chaque changement d'UI
```
  Pour un agent privé, une route serveur appelle `GET https://api.elevenlabs.io/v1/convai/conversation/get-signed-url?agent_id=…` avec l'en-tête `xi-api-key` (WebSocket), ou `/v1/convai/conversation/token` (WebRTC). **Ne mets jamais `xi-api-key` côté client.**
- **Le combo à trois sponsors** : un agent ElevenLabs avec **Custom LLM = Nebius**. Server URL `https://api.tokenfactory.nebius.com/v1`, l'ID du modèle Nebius, et le secret nommé `OPENAI_API_KEY` contenant la clé Nebius. Il faut du SSE et du function calling, et ce n'est pas combinable avec les modèles Realtime.
  **⚠️ Piège [VÉRIFIÉ]** : « your endpoint must return reasoning separately from the final answer ». **N'utilise PAS DeepSeek-R1**, le modèle du quickstart, qui est un modèle de raisonnement. Prends un modèle instruct non-raisonnant compatible tools et **teste-le en 10 minutes dans la première heure**. Plan B : le LLM intégré d'ElevenLabs avec un webhook tool qui appelle ta route Nebius.
- **TTS REST simple** [non re-vérifié] : `POST /v1/text-to-speech/{voice_id}` avec l'en-tête `xi-api-key` et le body `{text, model_id}`. SDK serveur : `@elevenlabs/elevenlabs-js`.
- **Économiser les crédits** : développe en `overrides.conversation.textOnly` et ne passe à la voix que pour les répétitions.
- **Pattern des gagnants ElevenLabs** [VÉRIFIÉ] : un agent vocal qui **agit** (appelle, pilote l'UI), souvent voix + vision, avec un moment viral. Exemple : GibberLink, des agents qui passent à un protocole audio quand ils se reconnaissent entre eux.

### 5.3 Lovable [VÉRIFIÉ]
- Génère du Vite + React + TS + shadcn/Tailwind. Le backend est Lovable Cloud (DB, auth, storage, edge functions Deno) ou ton propre Supabase. Les secrets vont dans More > Settings > Secrets et sont injectés dans les edge functions. **Jamais dans une variable `VITE_`.**
- Choisis la **région avant** d'activer Cloud, elle ne peut plus être changée ensuite.
- **Sync GitHub, règles critiques** :
  1. La première connexion **crée toujours un nouveau repo**. Il est impossible de l'attacher à un repo existant. Un starter préparé à l'avance doit être importé via « Upload code » (ZIP) **avant** la sync.
  2. Une seule branche est synchronisée (main).
  3. Les pushes depuis Claude Code passent par un webhook. Si Lovable reste en retard : `git commit --allow-empty -m sync && git push`.
  4. Si une branche `lovable-sync` apparaît, fusionne-la avec un **merge commit**, jamais en squash ou rebase.
  5. Ne supprime et ne renomme aucune branche. Aucun fichier de plus de 100 Mo, donc les vidéos restent hors du repo.
  6. **Alterne** : jamais un prompt Lovable et un push Claude Code au même moment. Fais toujours `git pull` avant de lancer Claude Code.
- **Précédent START 2026** [VÉRIFIÉ] : `Fiston-pro/smart-actuator-insight` montre 9 commits `gpt-engineer-app[bot]` en environ 20 minutes (le 19/03/2026, entre 12:41 et 13:01Z) pour l'échafaudage, puis la suite en local (Gemini, ML, VisionGuide).
- **« Best use »** [INFÉRENCE] : l'URL live `*.lovable.app` dans la démo et les commits du bot visibles dans le repo.
- **MCP Lovable officiel [VÉRIFIÉ, docs.lovable.dev/integrations/lovable-mcp-server]** : `claude mcp add --transport http lovable "https://mcp.lovable.dev"` (OAuth). Claude Code peut créer un projet, envoyer des prompts (payant en crédits), lire les fichiers et le diff (gratuit), et publier.
- **Crédits [VÉRIFIÉ]** : par workspace, et un collaborateur consomme ceux du propriétaire. Un projet peut être **déplacé** gratuitement vers le workspace d'un coéquipier, qui paie ensuite. Un push GitHub ne redéploie **pas** les edge functions, ni le site publié. Infra retenue : voir `EQUIPE.md` §2bis (back sur Vercel `api/`, front Lovable).

### 5.4 Combo à fort effet wow [INFÉRENCE]
L'app Lovable est le produit visible. L'agent ElevenLabs en est l'interface principale, et ses **client tools modifient l'UI en direct pendant qu'il parle** : il ouvre la fiche client, surligne un graphique, remplit un formulaire, génère le rapport. Nebius est le cerveau (Custom LLM) et sert aussi aux embeddings et au visuel.
→ Chaque sponsor voit son outil jouer un rôle central dans les 30 premières secondes. C'est la version 2026 de « Terminal SIX AI ».

---

## 6. Archétypes de cas probables à Zürich, avec une démo prête pour chacun

Contexte [VÉRIFIÉ] : aucun repo de cas League Zürich n'existe encore dans l'org START-Hack. Les plus récents sont `viseca-2026` et `unriskomega-2026`, créés le 2026-09-15. Relance après 19:00 :
`gh api 'orgs/START-Hack/repos?sort=created&direction=desc&per_page=5'`.
SIX a posé un cas à chaque édition principale depuis 2023, et serait passé par Zürich en mai 2026 [PROBABLE].

**Architecture commune à tous les archétypes** :
- front Lovable/shadcn ;
- un moteur déterministe exposé par `/ingest`, `/analyze`, `/explain`, `/speak` ;
- Nebius uniquement pour parser et expliquer ;
- ElevenLabs pour la voix ;
- un panneau **« Pourquoi / preuves / audit trail »** ;
- un fallback sans LLM ;
- un **upload générique** pour les données inconnues présentées au jugement, avec zéro hard-code.

| # | Archétype (cas passés) | Démo prête | Moment wow |
|---|---|---|---|
| 1 | **Copilote conseiller / wealth** (SIX 23-25, UNRISKOMEGA 26, Wellershoff). C'est le plus probable | **« Morning Brief »** : upload de `clients.json` ou appel à l'API du cas. Le moteur calcule la dérive vs l'allocation cible, les violations de suitability, la concentration et les news. Nebius écrit un briefing de 60 s par client, qu'ElevenLabs lit en mode podcast. L'agent vocal répond à « Pourquoi Mme X est-elle flaggée ? ». Export PDF/PPT client en 1 clic | l'agent ouvre la fiche, surligne la dérive et génère le deck pendant qu'il parle |
| 2 | **Engagement client banque / assurance** (SGKB PFM : xlsx en allemand, « TWINT-Zahlung ») | **« Money Wrapped »** : upload de transactions. Classifieur règles + Nebius (batch, cache, score de confiance) qui détecte abonnements et anomalies. Récit mensuel façon Spotify Wrapped narré par la voix. Q&A vocale (« Quels sont mes coûts fixes ? »). Slide cross-sell (3a, épargne) | la story animée qui se lit toute seule |
| 3 | **Garde-fou agentique / conformité** (Viseca 2026 « Agent on a Leash », Chain IQ ; aussi KYC/AML, triage de sinistres) | **« Leash Console »** : politique en langage naturel → Nebius → règles JSON sous forme de chips éditables. Un évaluateur déterministe renvoie approve / decline / step_up dans le budget de latence. Le texte marchand est traité comme non fiable (anti-injection). Le step_up déclenche un appel vocal ElevenLabs (« Ton agent veut dépenser CHF 389 chez un nouveau vendeur, tu approuves ? »). Les 3 chemins obligatoires : happy, intercepté, humain/révocation | l'injection bloquée en direct, avec l'explication |
| 4 | **IoT industriel / télémétrie vers action ou business** (Belimo 25/26 ; ABB, Schindler plausibles) | **« Building Whisperer »** : séries temporelles → règles ou détection d'anomalies → Nebius produit la cause en langage clair, l'action suivante et la personne à appeler (carte des stakeholders). Briefing vocal pour le facility manager, Q&A mains libres pour le technicien. Onglet pricing/monétisation | « ce qui vient après la détection », la leçon Runtime Terrors |
| 5 | **Intelligence documents, news, rapports** (Wellershoff, PDFs UNRISKOMEGA, sinistres) | **« Signal Desk »** : ingestion de news ou PDF → embeddings Nebius → pertinence et exposition du portefeuille, avec une note « why it matters » et un score de confiance. Inbox human-in-the-loop (approuver/éditer), puis alerte audio client dans la voix de la marque. Montre la précision sur un petit échantillon labellisé (35 % pour la technique chez Wellershoff) | la note validée diffusée en audio en 1 clic |

À 19:00, pour le cas choisi, lis dans le README :
1. les pondérations ;
2. la liste « Use Case », c'est-à-dire les questions d'exemple, à traiter comme **tests d'acceptation** ;
3. tout ce qui sera fourni plus tard ou désactivé pendant le jugement.

---

## 7. Plan de bataille : ven 16:45 → dim 14:15

> Équipe de **4** (toi + 3 potes), un seul compte Fable. Ce planning décrit les jalons techniques. Le détail par personne et les points de synchro sont dans **`EQUIPE.md`**.
> **Règle pré-code** : le guidebook et le Code of Conduct ne disent rien sur le code préparé à l'avance. **Demande quand même à 18:00.** Préparer des comptes, des clés, un CLAUDE.md, des prompts et le kit de défense technique ne pose aucun risque.

### Vendredi 4 déc.
| Heure | Action |
|---|---|
| **avant 16:45** | Comptes et clés : tokenfactory.nebius.com (`NEBIUS_API_KEY`), elevenlabs.io (`ELEVENLABS_API_KEY` + 1 agent brouillon), lovable.dev, GitHub, bun installé. Squelette du `CLAUDE.md` (§8) prêt. Chargeurs, multiprise, casque micro. |
| 16:45-17:30 | Arrivée à Spreitenbach, choisir une table près d'une prise. Repérer les booths sponsors. |
| 17:30-18:00 | Smoke test Nebius (un appel curl) et `GET /v1/models` pour choisir le modèle instruct+tools. |
| **18:00-18:55 Opening** | Noter : format du pitch (durée, live ou vidéo), plateforme de soumission, prix sponsors et critères « best use », codes de crédits, **règle sur le code pré-existant**, existence d'un vote communautaire. |
| **19:00-19:30 Cases** | Pour chaque cas, une ligne dans un tableau : partenaire, utilisateur, données ou API, **pondérations**, livrables, « réponse évidente que tout le monde fera ». Photographier les slides. |
| **19:30-20:00 Matchmaking** | Aller voir le partenaire du cas visé : « Qui juge ? Quelle décision votre utilisateur prend-il avec ces données ? À quoi ressemble une victoire pour vous ? » Se faire connaître des autres équipes, utile si vote communautaire. |
| 20:00-20:45 | **Idéation via le judge panel** (§8.5) : 8-10 idées scorées sur la grille du cas. Choisir **une** boucle cœur filmable, un nom, une tagline « X but for Y », une persona nommée. Écrire `CASE.md` (brief, pondérations, URL API, questions d'exemple) et `PRIZES.md`. Lancer `/technical-defense init` (installe `DECISIONS.md`, la règle CLAUDE.md et le script `eval/`). |
| 20:45-22:00 | Compte A : prompt Lovable géant (thème sombre pro aux couleurs du partenaire, chat avec cartes inline, slash-commands, panneau « Pourquoi », centre de notifications), puis activer GitHub sync et cloner. Compte B : routes smoke-test `/api/llm` (Nebius) et `/api/speak` (ElevenLabs), puis commit « working nebius ». Dîner en parallèle. |
| 22:00-01:00 | B : brancher **les vraies données du cas** dans un widget visible (graphique ou KPI), commit « working real data ». A : brancher l'UI sur les routes et finir le parcours persona en mock. Tester Nebius en Custom LLM d'ElevenLabs (10 min, sinon plan B). |
| 01:00-01:30 | Checkpoint : le parcours de bout en bout tourne-t-il, même mocké ? Publish Lovable n°1. Commit. |
| **01:30-06:30** | **Dormir 5 h**, les deux. Lancer avant une tâche Claude longue et non critique (tests, nettoyage de types) dans un worktree séparé. |

### Samedi 5 déc.
| Heure | Action |
|---|---|
| 06:30-08:00 | Review rapide (sous-agent `reviewer`), corriger les blocants. |
| 08:00-10:00 | Breakfast. A : polish UI. B : agent vocal ElevenLabs avec 2-3 client tools qui pilotent l'UI. |
| **10:00-12:00 Partner slot 1** | **Montrer la boucle qui marche** au partenaire. Demander : « Est-ce que vos équipes travaillent vraiment ainsi ? Qu'est-ce qui manque pour que vous l'utilisiez lundi ? » Faire valider les données utilisées. **Verrouiller le scope à midi (80/20).** |
| 12:00-16:00 | Implémenter le retour du partenaire. Couche déterministe et panneau « Pourquoi » (explicabilité). Upload générique pour les données inconnues. Effet wow (l'agent modifie l'UI en parlant). |
| **16:00-18:00 Partner slot 2** | Démo complète devant le partenaire, chronométrée. Noter ses mots exacts, ils iront dans le pitch. Demander aux sponsors outils si l'intégration compte pour un « best use ». |
| 18:00-20:00 | Dîner. Corrections issues du slot 2. Choix et seed d'**un jeu de démo garanti**. Contrôle de démo caché (style `SimulatorOverlay`) pour forcer l'état « intéressant ». |
| 20:00-22:00 | Branding : nom du partenaire dans le produit, logo, favicon, états de chargement et d'erreur. **Polish visuel maximal** (§8.6). En parallèle, sur le compte Fable : `/technical-defense build`, premier jet du PDF à partir de `DECISIONS.md` (§8.7). |
| **22:00 GEL DES FEATURES** | Seulement des corrections de bugs du parcours de démo ensuite. Review « pré-démo » (§8.5). |
| 22:00-00:30 | **Enregistrer la vidéo de secours** : 2-3 min, plus 3-5 clips courts numérotés par feature. Fichier local MP4 **et** YouTube non répertorié. README-pitch, `SPONSORS.md`, deck de 6-7 slides. Relire la **défense technique** (zéro `\fillin`, mêmes chiffres que le pitch). |
| 00:30-01:30 | Première répétition chronométrée du pitch, en 3 min puis en 5 min. |
| **01:30-06:00** | Dormir 4 h 30. |

### Dimanche 6 déc.
| Heure | Action |
|---|---|
| 06:00-07:00 | Re-tester la démo live sur le déploiement. Le **Team Leader seul** soumet sur app.hackleague.org : **titre, description, lien GitHub, vidéo de démo, fichier ZIP, miniature** (champs officiels). Tout doit être prêt dès samedi soir. |
| **07:30 soumettre** (deadline **08:00**) | Capture d'écran de la confirmation. Ne plus pousser sur main. |
| 08:00-09:00 | Breakfast. 3 répétitions du pitch. Assigner les rôles Q&A : un tech (stack, données, limites), un business (ROI, GTM). Vérifier le HDMI, le micro, le hotspot 4G de secours. |
| **09:00-11:00 Team pitches** | Pitch de 3 min. La vidéo locale reste prête dans un autre onglet, **pas intégrée dans les slides**. |
| 11:00-13:15 | Si qualifié, adapter à la version de 5 min et intégrer le feedback des juges. Si vote communautaire, aller présenter la démo aux autres équipes. |
| **13:15-14:15 Grand Finale** | Pitch. Une démo de 20 s maximum en live, le reste en vidéo. |

---

## 8. Setup Claude Code concret

### 8.1 `CLAUDE.md` du projet (≈60 lignes, inspiré d'AGENTS.md SE-2)
```markdown
# <NomProduit> — START Hack League Zürich 2026
## Case
@CASE.md   <!-- brief, pondérations, URL API partenaire, questions d'exemple = tests d'acceptation -->
## Objectif de la démo
Persona: <Prénom Nom, rôle>. Parcours unique: <étape1> → <étape2> → <action finale>. Tout ce qui ne sert pas ce parcours = NON.
## Stack
TanStack Start (template Lovable, branche main synchronisée, serveur = Cloudflare Worker) | server functions src/server/* + server routes src/routes/api/*
## Commandes
bun run dev | bun run build | bun run lint | deploy: push main → Lovable → Publish (*.lovable.app)
## Carte des fichiers
src/routes/*.tsx (UI) | src/components/... | src/server/explain.ts (Nebius) | src/server/voice-token.ts (ElevenLabs) | src/engine/ (règles déterministes)
## Règles
- JAMAIS de clé dans VITE_/NEXT_PUBLIC_. Tous les appels modèles passent par une route serveur.
- Nebius: baseURL https://api.tokenfactory.nebius.com/v1/ — NOT ~~api.studio.nebius.com~~. Modèle = $NEBIUS_MODEL (instruct, PAS DeepSeek-R1).
- ElevenLabs React: @elevenlabs/react, useConversation + ConversationProvider — NOT ~~@11labs/react~~ (ancien nom, à confirmer avec Context7).
- Le LLM explique, le moteur (engine.ts) décide. Toujours un fallback sans LLM.
- Zéro hard-code sur des noms de scénarios ou des IDs : les données de jugement sont inconnues.
- Chaque intégration: route smoke-test → commit "working <x>" → UI.
- Avant tout code d'intégration: récupérer la doc à jour via Context7.
- ✅ composants shadcn + tokens de thème / ❌ couleurs Tailwind brutes ad hoc.
- Lovable: ne jamais renommer/supprimer de branche; merge commit uniquement; pas de fichiers >100 Mo.
- Après chaque décision technique non triviale : ajouter une entrée D<n> dans DECISIONS.md avec le chiffre mesuré (ou "À MESURER"). Jamais de chiffre inventé.
```
`.mcp.json` : `{"mcpServers":{"context7":{"type":"http","url":"https://mcp.context7.com/mcp"}}}`

### 8.2 Sous-agents et skills à créer (et seulement ceux-là)
- `.claude/agents/reviewer.md` : adapté de grumpy-carlos. Outils : Read, Grep, Glob, Bash. Checklist : clarté plutôt qu'astuce, pas de `any` paresseux, **clés côté serveur**, états de chargement et d'erreur présents, **le parcours de démo passe de bout en bout**, aucun chiffre mocké présenté comme live. À lancer **aux checkpoints seulement** (sam ≈07:00, sam 22:00, dim 06:00).
- `.claude/agents/demo-scripter.md` : à partir de `CASE.md` et de l'app, produit le script du parcours, le texte du pitch de 3 et 5 min et la liste des clips.
- `.claude/agents/judge.md` : note un livrable (idée, démo, pitch) sur la grille de `CASE.md` et renvoie les 3 faiblesses principales.
- Skill `sponsor-writeup` : génère `SPONSORS.md` à partir du template de William (exigence, « why we qualify » avec les mots du sponsor, permaliens `blob/<sha>#Lx-Ly`, clip).
- **À ne pas faire** : les skills Solidity/DeFi, les miroirs Cursor/OpenCode, les symlinks multi-agents. William les avait par défaut et ne s'en servait pas.

### 8.3 Répartition entre les comptes, avec des worktrees (comptes réels : Fable pour toi, et 3 Claude Pro, voir `EQUIPE.md` §2bis. Le « 2e compte » ci-dessous = le Claude Pro de A)
| | Compte principal (Fable, ultracode, effort high/xhigh) | Claude Pro de A (+ Lovable) |
|---|---|---|
| Rôle | **Back, intégrations, moteur** : routes Nebius et ElevenLabs, Custom LLM, client tools, engine déterministe, ingestion générique | **Front, Lovable-sync, polish, démo** : prompts Lovable, composants, animations « thinking steps », branding, script de démo, README, deck |
| Worktree | `git worktree add ../wt-back -b back` | travaille sur `main` (la branche synchronisée avec Lovable) |
| Merge | `back` → `main` en **merge commit**, aux checkpoints « working X », jamais pendant qu'un prompt Lovable tourne | `git pull` avant chaque session |

Un 3e worktree jetable (`../wt-spike`) sert aux expériences risquées, comme le test du Custom LLM.

### 8.4 Rythme
Commit toutes les 15-30 min, ce qui permet un rollback rapide après un mauvais diff d'agent. Une session Claude par lane, avec des prompts courts et ciblés sur le parcours. `/clear` entre deux tâches sans rapport.

### 8.5 Quand utiliser un workflow ultracode, et quand ne PAS le faire
- **OUI**
  1. **Idéation** (ven 20:00) : un *judge panel* génère N=8-10 idées, chacune notée par 3 juges simulés (partenaire, investisseur, UX) sur la grille exacte du cas. Garder le top 2, puis arbitrer en humain en 10 minutes.
  2. **Review pré-démo** (sam 22:00) : un panel juge le parcours, le pitch et les risques de crash, puis liste les correctifs.
  3. éventuellement, un audit « données inconnues » sur l'ingestion.
- **NON** : pour le code de features au fil de l'eau (trop lent et coûteux, une session directe suffit), après minuit le samedi (zéro refactor) et pour le polish CSS (itérations rapides à l'œil).

### 8.6 Retour d'expérience EPFL (le tien)
Ils ont gagné avec une démo Antigravity **ultra-polie**, et cela recoupe Runtime Terrors (« UI traitée comme critique ») et la pondération Design de 20-30 % dans la plupart des cas START.
- **Budgète au moins 25 % du temps de build en polish visuel** : typographie, espacement, thème du partenaire, micro-animations (framer-motion), états vides et de chargement, aucun placeholder ni lorem ipsum, favicon et logo, responsive pour le vidéoprojecteur (1080p, police ≥ 16 px).
- Le compte 2 est entièrement dédié à ça à partir de samedi après-midi.

### 8.7 Défense technique (le format qui t'a fait gagner QPFL)
- **Kit** : `.claude/skills/technical-defense/` (`SKILL.md`, `defense.tex`, `DECISIONS.md`, `research_bank.md`). Aperçu du rendu : `defense/template_preview.pdf`. Copie le dossier dans `.claude/skills/` du repo du hack pour pouvoir appeler `/technical-defense`.
- **Pourquoi ça marche à START** : 70 % de la note SIX 2025 n'était pas technique, mais les jurys 2026 « creusent ». Ce doc répond d'avance aux questions de Q&A (pourquoi ce modèle, pourquoi des règles, qu'est-ce qui est simulé) et rend crédible la Faisabilité sans la démontrer pendant les 3 minutes de pitch.
- **Ce qui change par rapport à QPFL** : la baseline n'est plus le modèle Naïf mais **ce que la persona fait aujourd'hui à la main**. Les « cells » deviennent les composants (données → moteur → LLM → voix → UI). Les chiffres viennent du script `eval/` lancé sur les questions d'exemple du cas, et non de notebooks.
- **Couche chercheur** : une section « Research foundations » (principe → papier → ce que le papier montre → **ce que nous avons mesuré**), et un encadré violet « Research basis » dans chaque composant. Les papiers viennent de `research_bank.md`, où chaque papier a été vérifié en ouvrant son abstract. Les papiers rendent crédibles les **choix**, nos mesures rendent crédibles les **résultats**. Évaluation sur des exemples mis de côté, l'équivalent du split train/val de QPFL. Responsable : **B** (voir `EQUIPE.md`).
- **La clé** : les chiffres doivent être notés **au moment** de la décision dans `DECISIONS.md`. Samedi soir, on ne retrouve plus pourquoi on a choisi un modèle à 3 h du matin.
- **Livraison** : le PDF est lié dans le README et dans la soumission, et un QR code sur la dernière slide du deck renvoie vers ce PDF. Langue : anglais par défaut.

---

## 9. Script de pitch type (3 min) et checklist de soumission

### 9.1 Pitch de 3 min [INFÉRENCE, construit sur les patterns observés]
| Temps | Contenu |
|---|---|
| 0:00-0:20 | **Hook** : un chiffre sourcé tiré du deck du partenaire ou de données suisses, ou une histoire courte (« Lundi 8h, Jane, conseillère chez <partenaire>, a 40 clients et 12 minutes. »). |
| 0:20-0:40 | **Douleur et persona** avec les mots exacts entendus au partner slot (« Comme <nom> nous l'a dit samedi… »). |
| 0:40-2:00 | **Démo** (live si stable, sinon vidéo locale) : **un** parcours. Voix → l'agent agit dans l'UI → panneau « Pourquoi » → **action finale** (rapport, décision, notification). Un seul moment wow. |
| 2:00-2:20 | **Pourquoi c'est crédible** : une slide d'architecture (données du partenaire → moteur déterministe → Nebius explique → ElevenLabs parle) et un mot sur la robustesse face aux données inconnues. |
| 2:20-2:45 | **Valeur business** : le temps gagné par utilisateur multiplié par le nombre d'utilisateurs, puis le modèle et les prochaines étapes. |
| 2:45-3:00 | **Closing** : tagline + « make tools adapt to humans » + nom du produit. |

Version de 5 min : on ajoute le chemin edge-case ou override humain dans la démo, plus la roadmap et la concurrence.
Q&A : un répondant tech, un répondant business. Prépare les 5 questions probables (données réelles ou mockées ? passage à l'échelle ? coût LLM ? sécurité et vie privée ? pourquoi vous ?).

### 9.2 Checklist de soumission (prête samedi soir, envoyée dim 07:30)
- [ ] Soumission par le **Team Leader** sur app.hackleague.org (vérifier son login **avant** l'event)
- [ ] Titre + **slogan** + description (problème → solution → stack → impact)
- [ ] **ZIP** du code (sans `node_modules`, sans `.env`) : `git archive -o submission.zip HEAD`
- [ ] **Vidéo de démo** de 2-3 min (YouTube non répertorié) + MP4 local + clips numérotés
- [ ] Lien GitHub public, README-pitch, avec une section « Judging Bingo » qui coche chaque critère du cas
- [ ] URL live (`*.lovable.app`) testée en navigation privée, données de démo seedées
- [ ] Miniature 16:9 avec logo et nom
- [ ] Deck PDF de 6-7 slides (problème, persona, démo, architecture, business, équipe), **sans vidéo intégrée**
- [ ] **Défense technique** `defense/defense.pdf` (6-10 pages, zéro `\fillin`, chiffres identiques au pitch), liée dans le README et via un QR code sur la dernière slide
- [ ] `SPONSORS.md` (Nebius / ElevenLabs / Lovable) avec permaliens `blob/<sha>#L…`
- [ ] Aucune clé dans le repo (`git grep -i "api_key\|sk-\|xi-api"`), `.env` dans `.gitignore`
- [ ] Ce qui est mocké est clairement indiqué comme tel
- [ ] Capture d'écran de la confirmation de soumission

---

## 10. Sources

**Local (lecture seule)**
- `/Users/sidahmedbouamama/START HACK 2026/research/repos/williamuw/StartHacks/` (`package.json`, `app/page.tsx`, `app/api/*/route.ts`, `next.config.mjs`, `components/*`)
- `…/research/zips/ethdenver2026/ethdenver2026-main/` (AGENTS.md, CLAUDE.md, `.claude/agents/grumpy-carlos-code-reviewer.md`, `.mcp.json`, tracks.md, `app/passport/page.tsx`)
- `…/research/zips/ETHDenver2024/ETHDenver2024-main/bounties/`, `…/williamuw/ETHNYC/sponsors/_template.md`, `…/williamuw/ETHWaterloo/README.md`, `…/williamuw/ETHGlobalBuenos/sponsors/`, `…/williamuw/ETHGlobalPrague/bounties/`, `…/williamuw/facebuddy-web-app/sponsors/`
- `…/research/repos/others/SIX_STARTHACK25/README.md`, `Belimo_STARTHACK25/README.md`, `SGKBxIBM_START_Hack_Tour25/`, `WELLERSHOFFxIBM_START_Hack_Tour25/`, `JEDSY_START_Hack_Tour25/`, `viseca-2026/challenge.md` et `technical_details.md`, `smart-actuator-insight/`
- `…/research/docs/schedule.txt`, `williamuw_repos.tsv`, `williamuw_profile_readme.md`

**GitHub API** : `gh api repos/WilliamUW/StartHacks/commits`, `repos/WilliamUW/ethdenver2026/commits`, `repos/WilliamUW/ETHWaterloo/commits`, `repos/Fiston-pro/smart-actuator-insight/commits`, `orgs/START-Hack/repos`, `repos/START-Hack/{SIX_STARTHACK24,Syngenta_STARTHACK25,ETH_EntrepreneurClub_STARTHACK24,Intel_Liftoff_STARTHACK24,unriskomega-2026}/readme`, scaffold-eth/scaffold-eth-2@e12009ab

**Web**
- Événement : https://app.hackleague.org/events/start-hack-league-zurich-2026?chapter=st-gallen · https://luma.com/starthackleaguezuerich · https://hackleague.org · https://startglobal.org/start-hack · https://starthack.eu/main.dart.js
- 2026 : https://maximusssssssss.substack.com/p/how-we-won-start-hack-2026 · https://www.unisg.ch/en/newsdetail/news/the-team-runtime-terrors-wins-start-hack-2026/ · https://landigf.github.io/starthack-2026-auditchain.html · https://www.byatw.com/curating-hackathon-winners/ · https://fabbi.dev/projects/start-hack-2025/
- William : https://cs.uwaterloo.ca/news/push-65k-usd-william-wang-wins-big-ethdenvers-2024-hackathon · https://cs.uwaterloo.ca/news/waterloo-students-win-nearly-100k-usd-ethdenver-2025 · LinkedIn de Varun Patel et Ben Martin (extraits de recherche seulement)
- Nebius : https://docs.tokenfactory.nebius.com/quickstart · https://docs.tokenfactory.nebius.com/llms.txt · https://nebius.com/prices-ai-studio · https://nebius.com/builders-terms-and-conditions
- ElevenLabs : https://elevenlabs.io/docs/overview/models · https://elevenlabs.io/docs/eleven-agents/libraries/react · https://elevenlabs.io/docs/eleven-agents/customization/llm/custom-llm · https://elevenlabs.io/blog/announcing-the-winners-of-the-elevenlabs-worldwide-hackathon · https://github.com/elevenlabs/elevenlabs-mcp
- Lovable : https://docs.lovable.dev/features/cloud · https://docs.lovable.dev/features/secrets · https://docs.lovable.dev/integrations/github · https://docs.lovable.dev/integrations/git-sync-overview

**Non retrouvé ou non vérifiable** : la vidéo et le deck Hackurai, les 10k CHF et le mécanisme de vote public (extraits LinkedIn uniquement), la présence d'ElevenLabs et de Lovable comme sponsors, la durée du pitch à Zürich, la règle sur le code pré-existant, les cas de ce soir.
