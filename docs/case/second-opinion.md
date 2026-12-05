# Second avis à l'aveugle (Claude Pro, Chrome, 4 déc. 2026)

Prompt : celui de `docs/hack/EQUIPE.md` §2ter, avec les 3 cas (GSK, CST, u-blox), sans le playbook.

## Classement
1. **GSK, Trusted Vaccine Navigator** : données fournies, 70 % de la note sur l'exactitude et la sécurité (vérifiable), beaucoup d'équipes feront un chatbot RAG alors que l'énoncé dit que ça ne suffit pas.
2. **CST, last mile** : techniquement le plus simple (tableur + OR-Tools). Le coût maximal du funiculaire par palette = coût camion − (dernier km + manutention + hub). Jury = CEO + responsable des opérations, qui repéreront toute hypothèse naïve. Terrain naturel des étudiants HSG.
3. **u-blox** : démo facile (positionnement simulé), critères non pondérés et subjectifs, la moitié des équipes reprendra les 4 exemples. Question piège du jury : « pourquoi pas des balises BLE ? ».

Écart 2e/3e faible : CST devant si quelqu'un est à l'aise avec Excel et les chiffres, u-blox si quelqu'un est un très bon orateur.

## 3 idées pour GSK (angles de pitch, les 3 parties restent obligatoires)
1. **« Zéro hallucination par construction »** (la plus forte) : moteur de règles explicite ; chaque règle (âge, intervalle, canton, assurance) est reliée à sa source (document, version, date, passage). Le LLM sert seulement à lire le carnet (photo → JSON avec un score de confiance par champ) et à reformuler. Textes DE/FR issus de gabarits traduits à la main → même décision dans les deux langues.
   - Démo : cas de comptoir (femme 67 ans, Saint-Gall, grippe) → réponse ~10 s avec sources cliquables ; photo de carnet → statut par vaccin, rappel dT dû, « Show calculation » ; **même patient, autre canton → « médecin requis »** avec la ligne du tableau cantonal ; un cas non couvert → **« je ne sais pas »** + où vérifier ; écran de tests « 84/84 cas passent », on modifie une règle en direct.
2. **« 30 secondes chrono »** : écran de correction qui affiche chaque ligne lue à côté du morceau d'image, coloré selon la confiance. L'outil ne pose que les questions **dont la réponse peut changer la décision**, calculées à partir des variables encore inconnues du moteur. Démo avec un chronomètre géant qui s'arrête vers 25 s.
3. **« Rien n'est stocké, tout part avec le patient »** : explication patient générée dans le navigateur, transmise par QR code, page en DE/FR/EN/IT avec un fichier .ics pour les rappels. Bonus créativité seulement.

Recommandation : idée 1, avec le chronomètre de l'idée 2 dans la démo.

## Ce que la plupart des équipes vont faire sur GSK (à éviter)
- Un chatbot RAG où le LLM décide qui est dû.
- Des sources « page 12 » sans version ni date.
- Le français traduit à la volée par le LLM, qui finit par diverger de l'allemand.
- 15 h sur la lecture des carnets et un moteur de règles bâclé.
- Ignorer les contradictions entre cantons.
- **Citer des noms commerciaux de vaccins (y compris ceux de GSK)** : faute de neutralité. Utiliser des noms génériques.

## 3 risques de perdre sur GSK
1. **Périmètre qui explose** (3 parties × 6 vaccins × 26 cantons × 2 langues). Parade : version complète mais étroite **samedi midi** (3 parties, 2 vaccins : grippe et dT, 3 cantons), puis élargir. Rien de nouveau après sam 22:00.
2. **Une règle médicale fausse en démo** (pneumocoque et zona les plus piégeux, groupes à risque). Parade : une personne code les règles depuis les documents, une autre écrit les cas de test sans regarder le code ; **faire valider 10 cas difficiles par les mentors samedi matin** ; dans le doute, « médecin requis » ou « je ne sais pas ».
3. **Lecture du carnet qui échoue en direct**. Parade : démo sur les scans fournis déjà testés, l'écran de correction présenté comme une fonctionnalité de sécurité, cache des résultats et vidéo de secours.
