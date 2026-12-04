# Organisation de l'équipe — START Hack League Zürich 2026

> 4 personnes, 36 h. Une seule personne a Fable, et c'est elle qui porte la base technique.
> **Principe** : tout le monde travaille pour que le tech lead ne soit **jamais bloqué ni interrompu**.
> Les trois autres prennent tout ce qui n'est pas du code critique : partenaire, données, évaluation, recherche, design, pitch, vidéo et soumission.
> Le playbook complet est dans `PLAYBOOK_START_HACK_2026.md`. Ce fichier-ci dit **qui fait quoi**.

---

## 1. Les 4 rôles

> Les étiquettes A, B, C sont à attribuer selon les profils :
> - le plus à l'aise en front et design prend **A** ;
> - le plus rigoureux, matheux ou chercheur prend **B** ;
> - le plus à l'aise à l'oral et avec les gens prend **C**.
>
> Si l'un d'eux code bien, il peut prendre une partie du back (ex. l'ingestion des données), mais dans son propre dossier.

| | **Toi : tech lead** (Fable) | **A : Front & Design** | **B : Données, Éval & Recherche** | **C : Produit, Partenaire & Pitch** |
|---|---|---|---|---|
| **Mission** | La base : architecture, back, moteur de règles, intégrations Nebius et ElevenLabs, merges, décisions techniques | Une démo **ultra-polie** (leçon EPFL et Runtime Terrors) : UI, parcours, branding, animations | Rendre les résultats **crédibles** : comprendre les données, jeu de test, mesures, `DECISIONS.md`, papiers de recherche, défense technique PDF | Gagner le jury : persona, baseline, valeur business, partenaire, deck, pitch, vidéo, soumission |
| **Outils** | Fable (ultracode pour l'idéation et la review), Claude Code, worktree `back` | **Lovable** (sur la plateforme web, propriétaire du projet), puis **son Claude Pro dans Claude Code** sur le repo synchronisé pour les retouches précises, Figma si besoin | **Son Claude Pro** (Claude Code pour `eval/` et le Python ; claude.ai pour lire les papiers et rédiger), Nebius playground, LaTeX | Hack League App (**Team Leader**), brief de l'agent vocal (prompt, voix, premier message), Canva ou Google Slides, capture vidéo. **Pas de compte Claude** : utilise claude.ai gratuit ou ChatGPT pour les textes, et le subagent `demo-scripter` (Fable) génère la base du pitch samedi soir |
| **Possède** (seul à modifier) | `src/server/`, `src/engine/`, `src/routes/api/`, `src/lib/contracts.ts`, `CLAUDE.md`, la branche `main` (merges) | `src/components/`, les pages `src/routes/*.tsx` (pas `api/`), `src/styles.css`, assets | `eval/`, `data/`, `DECISIONS.md`, `defense/` | `docs/pitch/`, README (sections pitch), deck, vidéo, formulaire de soumission |
| **Ne fait PAS** | slides, vidéo, soumission, recherche de papiers, discussions longues avec le partenaire | toucher au back ou aux clés API | toucher à l'UI ou au back sans le dire | coder dans le repo |
| **Au pitch** | pilote la démo live, répond aux questions tech | backup vidéo et slides (2e laptop), photos | répond aux questions données, méthode et recherche | **parle** (hook, persona, business, closing) |

## 2. Comptes et accès, à régler AVANT 17:00 aujourd'hui

- [ ] **Tout le monde** : se connecter à app.hackleague.org avec l'email utilisé sur Luma, avoir sa pièce d'identité (nécessaire pour le bracelet).
- [ ] **Tout le monde** : réclamer son code **ElevenLabs Creator** (Discord ElevenLabs → `#coupon-codes` → Start Redemption, avec l'email d'inscription) et son code **Lovable** (100 crédits, à activer avant la fin de l'event).
- [ ] **Toi** : ajouter A, B et C comme collaborateurs du repo, faire le **dry run** GitHub + Lovable + Publish (§2bis, Infra), installer **bun**, puis créer les clés Nebius et ElevenLabs. **Les clés restent chez toi**, dans le `.env` et les secrets serveur, jamais dans le chat du groupe.
- [ ] **C** : créer l'équipe dans la Hack League App, envoyer le code d'équipe aux 3 autres. C est le **Team Leader**, donc c'est lui qui soumet.
- [ ] **A** : installer Claude Code et se connecter avec son Claude Pro (`claude` puis login), installer Node et Git. Créer le projet Lovable **depuis son compte** au moment du kickoff (pas avant).
- [ ] **B** : installer Python, LaTeX (`pdflatex`) et lire `.claude/skills/technical-defense/` (SKILL.md, DECISIONS.md, research_bank.md).
- [ ] Créer un groupe de discussion « START » : un fil `#général` et un fil `#bloqué` (pour les urgences seulement).
- [ ] Sac : multiprise (prises suisses type J), chargeurs, sac de couchage et matelas (dortoirs ouverts dès minuit), serviette (douches 07:00-09:30 et 18:00-22:00), gourde.

## 2bis. Comptes IA et crédits : qui utilise quoi

**On travaille tous en même temps, chacun dans sa lane, et on intègre en continu.** Ce n'est pas « chacun fait son truc puis on voit », parce que fusionner à la fin, c'est la panne garantie à 3 h du matin. Les contrats (`contracts.ts` + mocks, livrés ven. 21:15) permettent à chacun d'avancer sans attendre les autres. Le tech lead merge toutes les 1-2 h.

| Compte | Qui | Utilisé pour | PAS pour |
|---|---|---|---|
| **Fable** (Claude Code, ton compte principal) | Toi | La base : architecture, back, moteur, intégrations, merges, `/ideate`, reviews, `/technical-defense build`, `demo-scripter` | CSS, slides, recherches web simples |
| **Ton Claude Pro** (ouvert dans Chrome) | Toi | Le **second avis à l'aveugle** (§2ter), puis les questions rapides sans polluer la session Fable | Le code (une seule session de code pour toi : Fable) |

**Éditeur : on reste sur Claude Code, pas Cursor.** Le kit (CLAUDE.md, skills, agents, hooks) est fait pour Claude Code. Vos abonnements sont Claude, alors que Cursor demande un abonnement à part, et ajouter un outil le jour J coûte plus qu'il ne rapporte. Pour le front, le visuel vient de **Lovable**, les retouches de **Claude Code**, et la vérification se fait dans le navigateur (Claude peut ouvrir la page et prendre des captures). Si A utilise déjà Cursor tous les jours, il peut le garder pour ses retouches, à condition de rester dans ses dossiers.
| **Claude Pro de A** | A | Claude Code sur le repo synchronisé avec Lovable : retouches UI précises, animations, branchement sur les vraies routes | Le back, les clés |
| **Claude Pro de B** | B | Claude Code pour `eval/` et l'analyse des données ; claude.ai pour les papiers et la défense | L'UI |

**Les limites Claude Pro.** Claude Code tourne sur Pro, mais l'usage est plafonné par fenêtres de 5 heures, et claude.ai et Claude Code consomment le même quota. Une session agentique intensive l'épuise vite. Donc :
- des prompts courts et ciblés (un fichier, un objectif) ;
- `/clear` entre deux tâches ;
- laisser le modèle par défaut ;
- quand le quota est épuisé, passer à une tâche sans IA (tests manuels, contenu, captures) jusqu'à la réinitialisation, ou demander au tech lead une tâche Fable.

**Ne vous prêtez pas vos identifiants Claude** (les conditions d'utilisation l'interdisent). Chacun garde son compte.

### Infra : un GitHub, un déploiement (dry run AUJOURD'HUI avant 16:00)
- **GitHub** : le repo **`Sidxah/deepsleep_start_hack_2026`** a été créé par Lovable (Lovable ne peut pas se connecter à un repo existant), **privé**. A, B et C y sont ajoutés comme **collaborateurs**. On le passe **public dimanche ~07:00**, après le scan des secrets de `/ship-check`, car les juges doivent pouvoir ouvrir le lien.
- **Le template Lovable est TanStack Start** (vérifié le 4 déc.) : front **et** back dans la même app. Le back = des *server functions* (`src/server/`) et des *server routes* (`src/routes/api/`), qui tournent sur un **Cloudflare Worker**. Donc :
  - **pas de Vercel** ni de `VITE_API_BASE` : la preview Lovable et le site publié exécutent notre code serveur ;
  - un push depuis Claude Code sur `main` est **synchronisé** dans Lovable, puis on clique **Publish** (gratuit) → `https://<projet>.lovable.app` ;
  - les clés (`NEBIUS_API_KEY`, `NEBIUS_MODEL`, `ELEVENLABS_API_KEY`, `ELEVENLABS_AGENT_ID`) vont dans **Lovable → Secrets** (saisies à la main par le tech lead) et dans `.env` en local (gitignoré) ;
  - gestionnaire de paquets : **bun** (le lockfile de Lovable). Ne jamais commiter `package-lock.json`.
- **Dry run de 20 min aujourd'hui** (toi) :
  1. `bun install && bun run dev` en local : la page s'ouvre ;
  2. Fable ajoute `src/routes/api/ping.ts` qui lit un secret factice (`PING_SECRET`) côté serveur et renvoie seulement `{ok, hasSecret}` ;
  3. push sur `main` → vérifier que Lovable voit le commit ;
  4. ajouter `PING_SECRET` dans Lovable → Secrets, **Publish**, puis `curl https://<projet>.lovable.app/api/ping` → `hasSecret: true`.

  **Ce que ce test tranche** : est-ce que les secrets Lovable arrivent bien dans `process.env` du Worker publié, et est-ce qu'un push depuis Git suffit (ou s'il faut un prompt Lovable pour republier). Plan B si ça bloque : `nitro` preset `vercel` dans un 2e projet (risqué avec Lovable, à éviter), ou un petit back séparé sur Vercel avec `VITE_API_BASE`.

### Lovable : 4 workspaces × 100 crédits
- **Il y a un MCP Lovable officiel** (je me trompais plus tôt) : `claude mcp add --transport http lovable "https://mcp.lovable.dev"`, avec connexion OAuth. Depuis Claude Code, on peut créer un projet, **envoyer des prompts à Lovable** (`send_message`, avec un mode plan), lire les fichiers et le diff, et publier. `send_message` et `create_project` **consomment des crédits**, la lecture est gratuite.
- **Les crédits appartiennent au workspace**. Un collaborateur invité sur un projet consomme les crédits **du propriétaire**. On ne mélange donc pas automatiquement les 4 × 100 crédits.
- **Comment utiliser les crédits des potes** :
  1. **Pendant le hack** : le projet principal est dans le workspace de **A**. Quand ses crédits sont presque à zéro, B invite A dans son workspace, et A y **déplace** le projet. Le déplacement est gratuit et c'est ensuite le workspace de B qui paie. Puis C, puis toi. Le lien GitHub suit normalement le projet : vérifie-le juste après le premier déplacement.
  2. **Vendredi 21:00, exploration en parallèle** : B et C génèrent chacun, dans **leur propre** workspace et avec un prompt identique, une direction visuelle alternative de l'écran principal. A choisit la meilleure en 10 min et reprend le style. 3 directions pour le prix d'une attente.
- **Qui pilote Lovable** : A, sur la plateforme web pour les grosses générations. Le MCP sert à Fable pour **lire** ce que Lovable a généré (gratuit). On n'envoie jamais un prompt Lovable depuis deux endroits en même temps.
- **Retouches** : dans Claude Code (Pro de A) sur le repo synchronisé, pour ne pas brûler de crédits sur du CSS.

### ElevenLabs : 4 comptes Creator (131k crédits chacun)
- **Le compte de prod est le tien** : l'agent vocal et la clé API, côté serveur. Démarrage le plus rapide : dans Claude Code, `npx -y @elevenlabs/cli@latest onboard init` (c'est le prompt fourni par ElevenLabs dans Developers).
- **À regarder à 20:00** : **« Speech Engine »**, présenté dans le dashboard comme « ajouter la voix à n'importe quel agent en gardant le contrôle de ton LLM, de tes tools et de ta logique serveur ». Ça colle exactement à notre architecture (les règles décident, Nebius explique). Je ne l'ai pas encore vérifié dans la doc. Fable doit comparer avec le « Custom LLM » en 10 min et noter le choix dans D3.
- **Le compte de C sert au design de la voix** : choisir et tester des voix (Eleven v4), écrire le prompt et le premier message de l'agent dans `voice/agent-config.md`, générer la **voix off de la vidéo de démo** et les effets sonores. Ça consomme les crédits de C, pas ceux de la prod.
- **Le compte de B** : transcrire avec Scribe (speech-to-text) les échanges avec le partenaire, **avec son accord**, pour récupérer les citations exactes du pitch et de la défense.
- **Le compte de A** : réserve. Si la prod tombe à court, on recrée l'agent depuis `voice/agent-config.md` (10 min) et on change la clé.
- Économie : développer en mode texte seul, n'activer la voix que pour les tests de bout en bout.

### Nebius (Token Factory)
- **C'est quoi** : Nebius est un cloud IA européen (siège à Amsterdam).
  - `docs.nebius.com` = **Nebius AI Cloud** : GPU, VM, Kubernetes, stockage. **On n'en a pas besoin**, pas d'entraînement de modèle en 36 h.
  - `docs.tokenfactory.nebius.com` = **Token Factory** : une API **compatible OpenAI** (même SDK, `baseURL` différent : `https://api.tokenfactory.nebius.com/v1/`, clé `NEBIUS_API_KEY`) pour appeler des **modèles open source** (Llama, Qwen, DeepSeek…). C'est **le cerveau de notre produit** : il lit la décision du moteur et **l'explique** en JSON. On l'utilise aussi pour les embeddings, si on a besoin de recherche dans des documents.
  - Argument de pitch : « modèles open source sur un cloud européen », donc souveraineté des données pour une banque ou une assurance suisse.
- **Ta clé** = la prod. **La clé de B** = les runs d'`eval/` et la comparaison de modèles, pour ne pas manger le quota de la prod. A et C = réserves.
- **Attention** : l'exemple du quickstart utilise `deepseek-ai/DeepSeek-R1-0528`, un modèle de **raisonnement**. Pour le temps réel et la voix, choisir un modèle **instruct** rapide avec function calling (`GET /v1/models`).

### Est-ce qu'on DOIT utiliser leurs abonnements ?
Non, aucune règle ne l'oblige. Mais :
- **ElevenLabs a un prix dédié**, donc la voix doit être **au centre** de la démo ;
- **Nebius est co-organisateur**, donc un Nebius visible dans l'architecture fait plaisir à l'hôte ;
- **Lovable** est un accélérateur, pas un critère.

On s'en sert là où ça rend le produit meilleur, et on le **montre** (slide d'architecture, README, `SPONSORS.md`).

## 2ter. Second avis à l'aveugle (quand les cas tombent, ven. 19:00-19:45)

But : un regard **non influencé** par notre playbook, pour ne pas tomber dans nos propres biais.

1. Le tech lead colle **le texte brut des cas** (et les photos des slides) dans la session principale. C'est elle qui a tout le contexte, et elle lance `/ideate`.
2. **En parallèle**, dans **ton Claude Pro sur Chrome**, nouvelle conversation, tu colles **uniquement** les cas et ce prompt court (sans le playbook, sans nos idées) :
   > « Nous sommes 4 étudiants à un hackathon de 36 h (START Hack, Zurich). Voici les cas des entreprises partenaires. Lequel choisirais-tu pour avoir le plus de chances de gagner, et quel projet construirais-tu ? Donne 3 idées, la plus forte d'abord, et dis ce que la plupart des équipes vont faire. Sois critique. »
3. On compare :
   - les idées présentes des deux côtés = signal fort ;
   - une idée présente d'un seul côté = on regarde pourquoi ;
   - « ce que la plupart des équipes vont faire » = ce qu'on évite.
4. **Après le choix**, même conversation Chrome : on donne **un seul paragraphe** sur notre idée et on demande « Qu'est-ce qui ferait perdre ce projet ? ». On intègre les critiques solides dans CASE.md.

## 3. Comment on évite que tout le monde attende le tech lead

1. **Les contrats d'abord** (ven. 20:45-21:15, toi) : écrire `src/lib/contracts.ts` (les types des réponses API) et `src/mocks/*.json` (des données fausses mais réalistes). Avec ça :
   - A construit toute l'UI sur les mocks dès 21:15 ;
   - B sait quoi mesurer ;
   - toi tu remplaces les mocks par le vrai pipeline, sans casser le front.

   C'est ce qu'ont fait les gagnants du hackathon Claude Code : fixer les entrées et sorties avant de prompter.
2. **Propriété par dossier** (tableau §1) : deux personnes ne modifient jamais le même fichier, donc pas de conflits Git.
3. **C filtre les questions** : A et B lui posent leurs questions produit. Toi, on ne t'interrompt que via `#bloqué`, si quelqu'un est bloqué depuis plus de 15 minutes.
4. **B t'interviewe 5 minutes toutes les ~2 h** pour remplir `DECISIONS.md` : « qu'as-tu décidé, quelles alternatives, quel chiffre ? ». Comme ça, tu n'as pas à écrire la doc.
5. **Fable est la ressource rare** : utilise-le pour l'architecture, les intégrations, le debug difficile, le judge panel d'idéation et la review avant démo. Pas pour du CSS (ça, c'est A avec Lovable ou son Claude Pro), ni pour des slides ou des textes (B et C avec leurs propres outils).

## 4. Points de synchro (10 min debout, pas plus)

| Quand | Objet | Qui mène |
|---|---|---|
| Ven 19:30 | Matchmaking : C et B vont voir les partenaires des 2 cas favoris (« Qui juge ? Qu'est-ce qu'une victoire pour vous ? ») | C |
| **Ven 20:00** | Choix du cas et idéation : judge panel Fable, 8-10 idées notées sur la grille du cas, puis **décision humaine en 10 min** | Toi |
| Ven 21:15 | Contrats et mocks livrés, chacun démarre sa lane | Toi |
| Ven 00:30 | Checkpoint : le parcours tourne de bout en bout, même mocké ? Plan de la nuit | Toi |
| Sam 09:30 | Préparer le partner slot 1 : quoi montrer, quelles 3 questions poser | C |
| Sam 12:00 | **Scope verrouillé** (80/20) d'après le retour du partenaire | Toi + C |
| Sam 15:30 | Préparer le slot 2 : démo complète chronométrée | C |
| **Sam 21:30** | **Gel des features à 22:00**, plan vidéo, défense et deck | Toi |
| Dim 07:00 | Vérification finale, puis **soumission par C à 07:30** (deadline 08:00) | C |

## 5. Planning par personne

| | Toi | A | B | C |
|---|---|---|---|---|
| **Ven 20:00-01:30** | Idéation, contrats, routes smoke-test Nebius et ElevenLabs, vraies données dans 1 widget, test Custom LLM | Prompt Lovable géant, puis sync GitHub, puis UI sur les mocks, logo et thème aux couleurs du partenaire | `CASE.md`, exploration des données, **jeu de test** (20-50 exemples tirés des questions du cas, **mis de côté** : jamais utilisés pour écrire les prompts), `/technical-defense init`, `eval/` | Persona, **baseline chiffrée** (temps et erreurs aujourd'hui), squelette du pitch, brief de l'agent vocal dans `voice/agent-config.md` (prompt, voix, premier message), appliqué par le tech lead |
| **Nuit** | Dort 01:30-06:30 (lancer avant une tâche Fable longue dans un worktree) | Dort 01:30-06:30 | Dort **00:00-05:30** | Dort **00:00-05:30** |
| **Sam 06:00-12:00** | Review (sous-agent), moteur de règles, agent vocal avec client tools | Polish UI, états de chargement et vides, branchements sur les vraies routes | Première mesure `eval/`, 4-6 papiers choisis dans `research_bank.md` | Partner slot 1 (avec toi 10 min pour la démo) : citations exactes, validation de la baseline |
| **Sam 12:00-18:00** | Retours du partenaire, panneau « Pourquoi », upload générique (données inconnues) | Effet wow : l'agent modifie l'UI pendant qu'il parle, animations | Mesures : précision, latence, JSON valide, robustesse sur données inconnues | Business (ROI, coût par utilisateur), deck v1, partner slot 2, write-up « Best Project Built with ElevenLabs » |
| **Sam 18:00-22:00** | Bugs du parcours de démo, jeu de démo garanti | Branding final, captures, miniature 16:9 | `/technical-defense build` (premier jet du PDF), vérifier que les chiffres sont identiques à ceux du deck | Script de pitch 3 min et 5 min, première répétition |
| **Sam 22:00-01:30** | **Gel** : corrections seulement, review pré-démo (ultracode) | **Enregistrement de la vidéo** (avec C) : 2-3 min, plus des clips numérotés | PDF final (zéro `\fillin`), ZIP, README | Vidéo, description du projet, répétitions |
| **Nuit** | Dort 01:30-06:00 | Dort 01:30-06:00 | Dort 01:00-06:00 | Dort **00:30-06:30** (c'est lui qui parle) |
| **Dim 06:00-09:00** | Test de la démo live sur le déploiement | Backup vidéo prêt en local | Imprimer ou mettre le PDF dans un QR code | **Soumission à 07:30** (titre, description, GitHub, vidéo, ZIP, miniature), 3 répétitions |

## 6. Règles d'or de l'équipe

- **Un seul parcours de démo, une seule persona.** Toute idée qui ne sert pas ce parcours va dans `LATER.md`, sans débat.
- **Commits « working X » toutes les 15-30 minutes.** Personne ne pousse sur `main` à part toi, ou A pour l'UI synchronisée avec Lovable. Pas de prompt Lovable pendant que tu merges.
- **Aucune clé API** dans le chat, le repo ou une variable `VITE_` / `NEXT_PUBLIC_`.
- **Aucun chiffre inventé** dans le pitch, le README ou le PDF : chaque chiffre vient de `DECISIONS.md` ou de `eval/`.
- **Dormir** : 5 h la nuit 1 et 4-5 h la nuit 2. Le pitcheur dort le plus.
