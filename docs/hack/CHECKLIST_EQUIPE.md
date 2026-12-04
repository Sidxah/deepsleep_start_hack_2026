# START Hack Zürich : la checklist de l'équipe (à lire en 5 min)

**Le projet** : un **copilote vocal qui trie, explique et agit** sur les données du partenaire. Le socle est prêt avant le hack, on l'adapte au cas vendredi soir. Détails dans `PLATEFORME.md`.

**Deadlines** :
- **Sam 10:00** : la démo doit tourner devant le partenaire.
- **Sam 22:00** : gel des features.
- **Dim 07:30** : soumission.
- **Dim 09:00** : pitch.

---

## Avant d'arriver (tout le monde)
- [ ] Pièce d'identité, laptop + chargeur, multiprise, sac de couchage et matelas, serviette, gourde
- [ ] Se connecter à **app.hackleague.org** (même email que Luma)
- [ ] Récupérer son coupon **ElevenLabs** (Discord ElevenLabs → `#coupon-codes`) et son code **Lovable**
- [ ] Accepter l'invitation de collaborateur au repo GitHub `Sidxah/deepsleep_start_hack_2026` (envoyée par le tech lead)
- [ ] Installer Git, Node 20+ et **bun** (`curl -fsSL https://bun.sh/install | bash`). On lance l'app avec `bun install` puis `bun run dev`, jamais `npm install` (ça crée un `package-lock.json` à ne pas commiter). A et B installent aussi **Claude Code** et se connectent avec leur Claude Pro.

## Qui fait quoi

| | Mission | Outils | Ses dossiers |
|---|---|---|---|
| **Tech lead** (moi) | Le back, le moteur de règles, Nebius, l'agent vocal, les merges | Fable (Claude Code) | `src/server/`, `src/engine/`, `src/routes/api/`, `src/lib/contracts.ts` |
| **A : Front** | Une interface **ultra-polie** : écrans, animations, thème du partenaire, captures, miniature | Lovable (web) + Claude Pro dans Claude Code | `src/components/`, pages `src/routes/*.tsx`, `src/styles.css`, `public/` |
| **B : Données et preuve** | Comprendre les données, jeu de test, mesures (`eval/`), papiers de recherche, **PDF de défense technique** | Claude Pro + Nebius (sa clé, pour les tests) | `data/`, `eval/`, `defense/`, `DECISIONS.md` |
| **C : Pitch et partenaire** | Team Leader (**il soumet**), parler au partenaire (sam 10:00 et 16:00), persona et chiffres « avant / après », deck, **pitch**, vidéo, script de l'agent vocal | ElevenLabs (voix, voix off), Canva | `docs/pitch/`, `voice/agent-config.md` |

## Les règles Git (non négociables : Lovable casse sinon)
1. **`git pull` avant de commencer**, puis **commit + push toutes les 15-30 min**. Messages : `working <truc>` quand ça marche, `wip <truc>` sinon.
2. **Ne touche qu'à tes dossiers** (tableau ci-dessus). Si tu dois modifier ailleurs, demande d'abord dans le groupe.
3. **Branches** :
   - **A et B** poussent directement sur `main`, uniquement dans leurs dossiers.
   - **Le tech lead** travaille sur sa branche (`worktree-back`) et la fusionne dans `main` avec un **merge commit**.
   - **C** dépose ses textes dans `docs/pitch/` et `voice/`, ou les envoie à B, qui commit.
4. **Interdit** : `push --force`, `rebase`, `merge --squash`, supprimer ou renommer une branche. Lovable ne synchronise que `main` et se casse avec ces commandes. Le kit les bloque, mais ne cherche pas à le contourner.
5. **Jamais de clé API** dans le code, le chat du groupe ou un fichier commité. Les clés de prod sont chez le tech lead uniquement.
6. **A** : pas de prompt Lovable pendant que le tech lead fait un merge (il annonce « merge » dans le groupe).

## Le déroulé

| Quand | Tout le monde | Mission de chacun |
|---|---|---|
| **Ven 18:00-19:30** | Ouverture, présentation des cas, matchmaking | C et B : parler aux partenaires des 2 cas favoris (« qui juge ? c'est quoi gagner pour vous ? ») |
| **Ven 19:30-20:45** | **Choix du cas** (Fable + second avis à l'aveugle), puis décision en 10 min | Tech lead : adapter `CASE.md`. A : thème du partenaire dans Lovable |
| **Ven 20:45-01:30** | Construction en parallèle | Tech lead : données réelles + règles + Nebius. A : écrans sur les mocks. B : données + jeu de test (**mis de côté**) + `eval/`. C : persona, chiffres « avant », brief de l'agent vocal |
| **Nuit 1** | B et C dorment 00:00-05:30, tech lead et A 01:30-06:30 | |
| **Sam 10:00** | **Partner slot 1** : on montre ce qui marche | C mène, le tech lead fait la démo 10 min. **Scope verrouillé à midi** |
| **Sam 12:00-18:00** | Retours du partenaire, voix qui pilote l'écran, effet wow | B : mesures et papiers. C : deck + business. **16:00 : partner slot 2**, démo chronométrée |
| **Sam 22:00** | **GEL DES FEATURES** | A + C : **vidéo de démo**. B : PDF de défense. Tech lead : bugs du parcours uniquement |
| **Nuit 2** | Le pitcheur (C) dort le plus | |
| **Dim 07:30** | **C soumet** : titre, description, GitHub, vidéo, ZIP, miniature | Capture d'écran de la confirmation |
| **Dim 09:00** | **Pitch** | C parle, le tech lead pilote la démo, B répond sur les données et la méthode, A tient la vidéo de secours |

## Points de synchro (10 min debout)
Ven 21:15 · Ven 00:30 · Sam 09:30 · Sam 12:00 · Sam 15:30 · Sam 21:30 · Dim 07:00

Bloqué depuis plus de 15 min ? Écris dans `#bloqué`. Une idée hors du parcours ? Note-la dans `LATER.md`, sans débat.
