# La plateforme : le socle prêt avant le cas

> **Idée** : la plupart des cas START (banque, assurance, industrie) ont la même forme : *des éléments à surveiller → décider lesquels comptent → expliquer pourquoi → agir*.
> On construit **aujourd'hui** un socle générique qui fait exactement ça. Ce soir, on l'adapte au cas : données, règles métier, vocabulaire, couleurs.
> Honnêtement : la **plomberie** sera faite à ~70 %, mais les 30 % qui font gagner (les bonnes règles, le bon parcours, la démo) se font **après** le cas.

## 1. Le produit en une phrase

**Un copilote vocal qui trie, explique et agit** : un moteur de règles décide ce qui demande de l'attention, l'IA (Nebius) explique pourquoi avec les preuves, et un assistant vocal (ElevenLabs) briefe l'utilisateur et **pilote l'écran** pendant qu'il parle.

C'est la version générique de ce qui a gagné :
- William 2025 : un copilote vocal pour wealth managers ;
- Runtime Terrors 2026 : « que se passe-t-il **après** la détection ? » ;
- AuditChain 2026 : le LLM explique mais ne décide jamais.

## 2. Les 3 usages principaux (valables pour n'importe quel cas)

| Usage | Ce que voit la persona | Exemple vocal |
|---|---|---|
| **1. Trier** | Une liste d'éléments (clients, transactions, capteurs, sinistres, documents) classés par priorité : OK / À surveiller / À traiter / Escalader | « Brief me : qu'est-ce qui demande mon attention ce matin ? » |
| **2. Expliquer** | Le panneau **« Pourquoi »** : les règles déclenchées, les preuves (les lignes de données), un score de confiance, puis l'explication en clair | « Pourquoi le client Müller est-il en rouge ? » |
| **3. Agir** | Générer un rapport ou un deck client, envoyer une alerte, approuver ou escalader vers un humain, avec une **piste d'audit** | « Prépare le rapport pour Müller et escalade à la compliance. » |

## 3. Où ça vit

```
Lovable (édition visuelle de l'UI)  ⇄  GitHub (Sidxah/deepsleep_start_hack_2026, privé → public dimanche)
        └─ Publish → https://<projet>.lovable.app  (le site de démo, front + back)

Une seule app TanStack Start (React + TS + shadcn), le serveur tourne sur un Cloudflare Worker :
  Pages  src/routes/*.tsx  ──appel direct──►  Server functions  src/server/*  (+ server routes src/routes/api/* pour curl et webhooks)
                                               ├─ moteur de règles  src/engine/  (décide)
                                               ├─ Nebius Token Factory (explique, JSON)
                                               └─ ElevenLabs (signed URL / token de l'agent vocal)
Secrets : Lovable → Secrets (cloud) et .env (local), lus par process.env côté serveur uniquement.
```

## 4. Le socle à construire aujourd'hui (avec Fable)

| Brique | Fichiers | Ce qu'elle fait | Après le cas, on change… |
|---|---|---|---|
| Contrats | `src/lib/contracts.ts` | Types `Item`, `Decision` (verdict, score, règles déclenchées, preuves, confiance), `Explanation`, `VoiceToolCall` | presque rien |
| Mocks | `src/mocks/*.json` | 20 éléments réalistes, avec 3 cas « intéressants » | les données par celles du cas |
| Ingestion | `src/server/ingest.ts`, `src/engine/mapping.ts` | Upload CSV / XLSX / JSON, ou adaptateur d'API, puis `Item[]` via un **mapping de colonnes** configurable | le fichier de mapping |
| Moteur | `src/engine/rules.ts`, `src/engine/evaluate.ts` | Des règles déclaratives (id, condition, poids, sévérité) → une `Decision` avec sa **trace** | **les règles métier** (cœur du cas) |
| Explication | `src/server/explain.ts` (+ `src/routes/api/explain.ts` pour les webhooks) | Nebius en JSON, à partir de la décision et des preuves uniquement. Un template sert de fallback si le LLM tombe | le prompt et le vocabulaire |
| Voix | `src/server/voice-token.ts`, `src/components/VoiceDock.tsx` | Agent ElevenLabs + client tools : `open_item`, `show_why`, `highlight`, `generate_report`, `escalate`, `filter` | le prompt de l'agent (`voice/agent-config.md`) |
| Écrans | `src/routes/*.tsx`, `src/components/*` | Dashboard trié, fiche élément + panneau Pourquoi, « thinking steps » animés, centre de notifications, barre d'actions, zone d'upload, export rapport | le nom, les couleurs du partenaire, les libellés |
| Rapport | `src/server/report.ts` | Rapport ou deck d'un élément (HTML imprimable ou XLSX/PPTX généré en JS ; pas de Puppeteer sur un Worker) | le gabarit |
| Audit | `src/engine/audit.ts` | Journal de qui a décidé quoi, avec quelles règles (montrable au jury) | rien |
| Éval | `eval/run.ts` | Passe N exemples dans le pipeline et mesure précision, latence p50 et taux de JSON valide | les exemples du cas |
| Défense | `defense/`, `DECISIONS.md` | Kit LaTeX + journal de décisions | le contenu |

## 5. Ce qu'on reprend de William (avec son autorisation, 4 déc. 2026)

William nous a autorisés par mail à utiliser son code. **Garde ce mail** (capture d'écran dans `docs/hack/`) et **crédite-le** dans le README : « UI components and patterns adapted from WilliamUW/StartHacks (START Hack 2025 winner), used with the author's permission. »

**Ce qui existe vraiment chez lui** (vérifié dans les repos clonés) : **aucun code ElevenLabs ni Lovable**. Sa voix passait par l'API voix gratuite du navigateur, et son UI venait de v0. Ce qu'il y a de précieux, c'est son **front START Hack 2025** (`research/repos/williamuw/StartHacks`, Next.js 15 + shadcn + Recharts + framer-motion, environ 6 000 lignes) :

| À porter dans notre socle | Fichier source | Ce qu'on en fait |
|---|---|---|
| Interface agent + **thinking steps animés** | `components/agent-interface.tsx` (922 l.) | La base de notre panneau conversation + VoiceDock |
| **Routeur par mots-clés** puis LLM en dernier recours | `app/page.tsx` (`processUserMessage`), `app/api/llm/route.ts` | Notre routeur de phrases de démo, branché sur Nebius au lieu du LLM SIX |
| **Centre de notifications** proactives | `components/notification-center.tsx` (406 l.) | Les alertes du moteur de règles |
| Dashboard, liste clients, graphiques | `dashboard.tsx`, `client-list.tsx`, `portfolio-chart.tsx`, `stock-chart.tsx` | Le dashboard trié par priorité et les fiches éléments |
| Aperçus **Excel / PowerPoint** générés | `excel-preview.tsx`, `powerpoint-integration.tsx` | L'action finale « générer le rapport / le deck client » |
| Thème sombre « terminal financier » | `app/globals.css`, `tailwind.config` | Point de départ du thème, recoloré aux couleurs du partenaire |
| Roadmap financière | `financial-roadmap.tsx` | Seulement si le cas est wealth / finance perso |

**Règle retenue : on reprend sa logique en code, et son look via Lovable, en mieux.**
- **Repris en code** (invisible à l'écran) : le routeur par mots-clés, la logique des thinking steps, la génération Excel/PowerPoint, les routes proxy.
- **Refait par Lovable** (visible) : l'interface. On donne à Lovable des **captures de son app** comme référence (« même structure, en mieux, aux couleurs de <partenaire> »). Pourquoi : son UI était faite pour SIX, la nôtre doit l'être pour le partenaire de notre cas ; et c'est un vrai usage de Lovable (commits du bot visibles). La reprise reste **déclarée** : crédit dans le README, tag `starter-v0`.

**Adaptation nécessaire** :
- son code est en Next.js, le nôtre en TanStack Start : retirer `"use client"` et les imports `next/*`, ses pages deviennent des routes `src/routes/*.tsx` ;
- ses routes `app/api/*` deviennent des server functions `src/server/*` (ou des server routes `src/routes/api/*`) ;
- les données SIX codées en dur sont remplacées par nos contrats et nos mocks ;
- sa voix navigateur est remplacée par l'agent ElevenLabs.

Fable le fait dans le bloc S. ElevenLabs, Nebius et le moteur de règles restent **à construire par nous** : il n'y a rien chez lui pour ça.

**À ne pas reprendre** : la clé API exposée côté client (dans `ethdenver2026`), `ignoreBuildErrors: true`, les mocks présentés comme live.

## 6. ElevenLabs : la voix du produit OU la présentation ?

**Les deux, mais d'abord dans le produit.**
1. **Dans la plateforme** (priorité absolue) : l'assistant vocal **est l'interface**. Il briefe, répond « pourquoi », et ses client tools **font bouger l'écran** pendant qu'il parle. C'est ça qui gagne « Best Project Built with ElevenLabs » : une voix qui **agit**, pas un bouton « lire à voix haute ».
2. **Pour la présentation** : la démo *est* l'agent. Pendant le pitch, on lui parle et il fait la visite du produit en 60 s. En secours, la **voix off de la vidéo de démo** est générée avec ElevenLabs (compte de C). On ne dépend jamais du live seul : la vidéo est toujours prête.

## 7. La règle sur le code préparé à l'avance (à sécuriser)

- Le guidebook ne dit rien. **On demande à 18:00.**
- On rend tout **transparent** : un tag git `starter-v0` avant 17:00, et une ligne dans le README : « Built on our generic starter (tag `starter-v0`, Dec 4), all case-specific logic built during the hackathon. »
- Le socle reste **générique** (aucune logique de cas). C'est l'équivalent du template Scaffold-ETH que William utilisait.
- **Si c'est interdit** : on garde le prompt du socle (`KICKOFF.md`, bloc S) et Fable le reconstruit en ~2 h dans un repo neuf. Le travail de préparation n'est pas perdu.
