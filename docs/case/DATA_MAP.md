# DATA_MAP — ce que contient le data pack GSK et qui l'utilise

> Données fictives et internes : ne rien envoyer hors de l'équipe (00_README §4). Gel des données : 02.12.2026. « Aujourd'hui » = 05.12.2026.
> Dossier : `docs/case/data/`. Dumps texte (pdftotext -layout, CSV par feuille) faits pendant la lecture, hors repo.
> « Rules ligne N » = ligne Excel (ligne 1 = en-tête). **À VÉRIFIER** = non confirmé. Gold des carnets pour l'eval : copier §6 dans `eval/gold/booklets/` (B).

## 1. Fichiers

| Fichier | Id | Version / date (metadata) | Contenu | Utilisé par |
|---|---|---|---|---|
| `case_definition.pdf` (`docs/case/`) | — | page du cas | question centrale, 3 livrables, exigences, critères, mentors | CASE.md |
| `00_README.pdf` | — | — | 8 vaccins, rôle des fichiers, « aujourd'hui » = 05.12.2026, règles | CASE.md, moteur |
| `01_…/BAG_Schweizerischer_Impfplan_2026_DE.pdf` | D01 | « Stand Februar 2026 », 50 p. | qui, quand, combien de doses, rappels, rattrapages | règles de recommandation |
| `01_…/BAG_KLV_Art12a_Referenzdokument_Impfungen_2027-01-01.pdf` | D02 | « Version of 01.01.2027 (replaces version of 01.07.2026) », 21 p. | ce que l'OKP paie dès le 1.1.2027 | `insurance_coverage` |
| `01_…/BAG_Kommentar_KLV_Aenderungen_2026-07-01_2027-01-01.pdf` | D03 | « Amendment of 09.06.2026, published 24.06.2026 » (AS 2026 336), 7 p. | réforme 16+, franchise, 7 cas d'ordonnance | `medical_order_required` |
| `01_…/pharmaSuisse_Erlaubte_Impfungen_Apotheke_Kantone_2026-11-11.pdf` | D04 | « Stand 11.11.2026 », 1 p. | tableau couleur canton × vaccin (`*` = Folgeimpfungen) | 2e source cantonale, conflits |
| `01_…/BAG_Bulletin_2026_RSV_Impfempfehlung.pdf` | D05 | « Published 29.09.2026 », impression web 12 p. | RSV adultes (paliers), grossesse, remboursement | règles RSV |
| `01_…/BAG_Plan_de_vaccination_2026_FR.pdf` | D06 | « Février 2026 », 50 p. (ajouté le 05.12) | traduction officielle française de D01 ; l'allemand reste la référence | termes et citations FR |
| `01_…/BAG_Calendario_vaccinale_svizzero_2026_IT.pdf` | D07 | « Febbraio 2026 », 50 p. (ajouté le 05.12) | traduction officielle italienne de D01 | termes IT (bonus) |
| `02_Cantonal_table.xlsx` | T01 | « Freeze date 02.12.2026 » | 26 cantons × 8 vaccins, conditions, sources | `cantonPermissions`, `cantons`, `nationalRules`, conflits |
| `03_Vaccination_booklets/*.jpg` | B1.1–B11.3, R1.1–R2.2 | référence 05.12.2026 ; B7–B11, R1, R2 ajoutés le 05.12 | 10 carnets fictifs + 2 vraies cartes anonymisées (R1, R2), **28 photos** ; 2 formats (carnet, carte officielle) | Part B, eval |
| `04_Sources_metadata.xlsx` | — | « Retrieved on » 02.12.2026 | une ligne par fichier/lien | `sources` |
| `05_GSK_PRESENTATION.pptx` | — | slides datées « 03 December 2026 », 15 slides (15 = contacts) | critères (13), garde-fous (11), exemples (10), finale (14) | CASE.md, pitch |
| Liens L01–L04 | L01–L04 | « Live » | Infovac, Swissmedicinfo, page BAG Impfplan, page BAG Prophylaktische Impfungen | « où vérifier » |

Pagination : D01, D02, D03 : page PDF = page imprimée (vérifié). D05 : pages de l'impression web.

## 2. Documents officiels : où sont les règles

**D01** : âges p8 ; Tableau 1 p6-7 (notes 13, 14, 16, 17, 18) ; grippe §1.5c p15, §3.1e p24-25 ; COVID §1.5e p16, §3.1k p29-30 ; FSME §3.1a p22 (toute la Suisse
sauf TI, rappel 10 ans) ; zona §1.5b p15, §3.1d p24 ; dT/dTpa/IPV p7 (note 13), §1.4a p14, §1.5a p15, chap. 2 p16, Tabelle 2 p18, **Tabelle 4 p21**, §3.1g p26, Tabelle 10 p42 ;
pneumocoque §1.5d p15-16, §3.1h p26-28 ; méningocoque §1.3d p14, Tabelle 2 p18, p19, §3.1f p25-26 ; RSV p1, p9-10, p29, p32 ; co-administration §5a p43 ;
contre-indications §5c p43 ; risques multiples Tabelle 5 p33-34 ; voyage → healthytravel.ch §3.3a p38.

**D02** : grippe 4.6 p6-8 ; COVID 4.16 p17-18 ; FSME 4.11 p14 ; zona 4.17 p19 ; dT 4.1 p4 ; pertussis 4.2 p5 ; polio 4.3 p5 ; pneumocoque 4.8 p10-11 ;
méningo ACWY 4.9 p12, B 4.10 p13 ; RSV 4.20 p21. Principes p2 : pas de prise en charge pour indications professionnelles ou de voyage ; Spezialitätenliste (absente du pack).

**D03** : réforme p3 (16+, sans ordonnance, qualification) ; 7 déclencheurs p3-4 (immunodéficience, statut inconnu sans carnet, grossesse, vaccins vivants,
post-exposition sauf tétanos après blessure avec primo-vaccination complète, rattrapage D/T/Polio, mpox) ; « Diese Änderung tritt per 1. Januar 2027 in Kraft » p4.

**D05** : adultes p6 (≥ 75 tous ; 65-74 risque élevé ; 18-64 risque très élevé, Tabelle 3 p7-9) ; grossesse p4 ; calendrier p7 ; co-administration grippe/COVID p7 ;
produits Tabelle 5 p10-11 ; non remboursé hors grossesse p11.

## 3. `02_Cantonal_table.xlsx`

| Feuille | Plage | Contenu | En-têtes exacts |
|---|---|---|---|
| README | A1:A22 | sens des valeurs (lignes 13-15), priorité au texte cantonal (16), permission ≠ remboursement (21) | une colonne |
| Overview | A1:K31 | une ligne par canton (2-27), vide 28, comptes 29-31 — **C2:J27 = formules** | Canton, Canton name, 8 vaccins, Overall status |
| Rules | A1:M209 | **208 lignes = 26 × 8**, ordre alphabétique des cantons, 8 vaccins dans l'ordre des en-têtes | Key, Canton, Canton name, Vaccine, Pharmacist may vaccinate, Min. age, Prescription needed, Vaccine-specific note, pharmaSuisse 11.11.2026, Status, Source, Source URL, Source date |
| Cantons | A1:H27 | conditions générales (texte libre) | Canton, Canton name, General conditions, Source, Source URL, Source date, Second check, Status |
| National_2027 | A1:C9 | 8 règles fédérales dès le 1.1.2027 | Topic, Rule from 01.01.2027, Source |

| Libellé (col E et I) | Code | Col G « Prescription needed » | Lignes (col E) |
|---|---|---|---|
| `Allowed` | Y | `No, if the canton's general conditions are met (see Cantons)` | 171 |
| `Not in cantonal list` | N | `Yes, doctor only` | 32 |
| `Follow-up doses only` | F | `Yes for the first dose (doctor)` | 5 |

Col I (pharmaSuisse) : 173 / 30 / 5. `Min. age` = **texte** : « 16 » (175), « 65 » (1, NE zona), vide (32). Source/URL/date identiques pour les 8 lignes d'un canton.
Dates de source : `dd.mm.yyyy`, `05.2026`, `06.2026 (v5.0)`, `2024`, `21.12.2023 (in force 01.01.2024)`, `Undated page (checked 02.12.2026)`.
Statuts col J : Confirmed (64), + pharmaSuisse (61), pharmaSuisse only (58), older cantonal text (14), cantonal text prevails (8), cantonal text is general (3).
**Comptes Overview (Allowed / F / N)** : grippe 26/0/0, COVID 26/0/0, FSME 26/0/0, zona 22/1/3, dTp 23/2/1, pneumo 19/1/6, méningo 18/1/7, RSV 11/0/15.
**Lignes relues (05.12.2026)** : BE RSV 33 Allowed ; NE 98-102 Allowed (zona 101 âge 65), 103 pneumo N (pharmaSuisse Allowed), 104 méningo N (pharmaSuisse Allowed), 105 RSV N ;
VD 181 zona F, 182 dTp F, 183 pneumo N, 184 méningo N, 185 RSV N ; VS 190 dTp Allowed ; ZH 202 grippe, 204 FSME, 205 zona, 206 dTp, 207 pneumo : Allowed.

### Pièges détectables sans LLM (`pipeline/navkb/conflicts.py`)

| Type (`ConflictType`) | Test | Lignes Rules |
|---|---|---|
| `cantonal_vs_pharmasuisse_status` | col E ≠ col I | 103 NE pneumo, 104 NE méningo |
| `cantonal_vs_pharmasuisse_age` | Min. age ∉ {"", "16"} | 101 NE zona (« over 65 » = ≥ 65 ou > 65 ? À VÉRIFIER) |
| `inferred_from_general_text` | Status = `Confirmed (pharmaSuisse; cantonal text is general)` | 25 AR RSV, 161 TG RSV, 177 UR RSV |
| `follow_up_only` | col E = `Follow-up doses only` | 78 GR dTp, 79 GR pneumo, 80 GR méningo, 181 VD zona, 182 VD dTp |
| `component_excluded` | note contient `no dTpa-IPV combination` | 54 FR dTp, 182 VD dTp |
| `age_per_product` | note contient `Age per product information` | 3 AG COVID |
| `single_secondary_source` | Status contient `pharmaSuisse only` | 58 lignes (AI, JU, NW, OW, SH, VD entiers ; GL 67/69/70/71 ; SG 125/127 ; TI 165/167/168/169) |
| `older_cantonal_text` | Status contient `older cantonal text` | 14 lignes (GL, SG, TI) |
| `provenance_mismatch` | `pharmaSuisse only` ET URL sans « pharmasuisse » | 67, 69, 70, 71, 125, 127, 165, 167, 168, 169 → ajouter D04 |
| `pre_reform_statement` | Cantons col C ~ `reimbursed` / `paid by patient` | GE (Cantons 9), TI (22) |
| `assumed_general_conditions` | Cantons col C contient `not checked: assume` | AI, JU, NW, OW, SH, VD |
| `allowed_but_not_reimbursed` (à la main) | RSV Allowed (11 cantons) × D02 p21 / D05 p11 | règle croisée |

Autres : GL (texte 2020) et SG (2021) « may have been extended since » ; BE liste « secondary » ; LU « over 16 » (À VÉRIFIER) ; URL de l'arrêté NE contient `/2025-10/`
alors que l'arrêté date du 05.09.2023 (texte plus récent ? À VÉRIFIER). La table fusionne dTpa et IPV ; le « ± polio » n'est que dans la note.

**National_2027** (col B verbatim) : 2 réforme 16+ ; 3 exemples ; 4 âge min. 16 pour le remboursement ; 5 les 7 cas d'ordonnance ; 6 rôle des cantons (« A pharmacist can
only bill what the canton allows ») ; 7 qualification ; 8 franchise (« Since 01.01.2026… », D02) ; 9 renvoi Referenzdokument (URL = L04). Lignes 2-7 citent D03.
Absent : indications professionnelles / voyage non remboursées (D02 p2).

## 4. `04_Sources_metadata.xlsx`

`Sources` (A1:K23, col J hyperliens) : `ID, Folder, File name, Title, Publisher / author, Type, Language, Date / version, What it is used for, Source URL, Retrieved on`.
D01-D05 (2-6), T01 (7), B1.1-B5.2 (8-19 ; B1 ZH 3 fichiers, B2 NE FR 2, B3 BE 3, B4 VS 2, B5 VD FR 2), L01-L04 (20-23).
`Notes` : ligne 5 = D01-D05 copies inchangées ; **ligne 6 = « If a document and the cantonal table disagree, the official document prevails. »**
Les 20 textes cantonaux n'ont pas d'id : le pipeline crée `CANTON_xx`. Liaison par URL (pharmaSuisse → D04, Kommentar → D03, Referenzdokument → D02, page BAG → L04).

## 5. Incohérences entre documents (à afficher, jamais à trancher en silence)

- **Périmètre** : case_definition p3 = « 26 cantons and the 6 core vaccines » ; 00_README + slide 12 + Excel = 8. On couvre 8.
- **RSV adultes** : D01 p1 (« Risikopersonen im Alter 60–74 Jahre und für alle Personen ab Alter 75 Jahre ») vs D05 (≥ 75 tous, 65-74 risque élevé, 18-64 très élevé) → D05 (À VÉRIFIER).
- **Tétanos après blessure** : D02 p4 « 1 Dosis nach ärztlicher Anordnung » vs D03 p4 « kann ohne ärztliche Anordnung… » → plus restrictif.
- **Slides 5-6** (« covered … for everyone aged 16 and over ») simplifient : D02 p2 limite aux indications listées. Le document officiel gagne.
- **Recommandé ≠ remboursé** (trois champs, pas un conflit) : grippe adulte sain < 65 ; zona 50-64 sans immunodéficience ; RSV adultes ;
  pneumocoque, seuil rénal : D01 stade 4 (GFR < 30, p27) vs D02 stade 3 (GFR < 60, p11).
- **COVID** : « Mitte Oktober und Dezember » (p16, p30) vs « zwischen Oktober und Dezember » (p29).
- **Tabelle 10 D01** : « ≥ X Jahre » vs texte p42 « mehr als ».
- **Coquilles à citer telles quelles** : D01 note 18 « ≥ -75-Jährigen » ; D01 p43 « inaktivier-ten Lebendimpfstoffen ».
- **Date de référence** : 05.12.2026 alors que les règles OKP pharmacie s'appliquent au 01.01.2027 (D03 p4). GE et TI décrivent la situation avant la réforme.

## 6. Carnets (Part B) — transcription de référence

**Règles de lecture** : section par l'en-tête imprimé (l'ordre des pages change) ; codes-barres ignorés (3/36 valident l'EAN-13) ; EXP de l'étiquette pour contrôler le siècle ;
« section non photographiée » ≠ « section vide » ; canton déduit du NPA (non écrit). Les noms ci-dessous sont fictifs et **ne sont pas transcrits par l'app**.

| Id | Fichiers | Nom (fictif, pack) | Naissance | Âge au 05.12.2026 | Canton (NPA) | Langue | Sections |
|---|---|---|---|---|---|---|---|
| B1 | B1_Meier_p1-2, p3-4, p5-6 | Meier, Laura | 14.03.1992 | 34 | ZH (8003) | DE | p2 DTP+Polio, p3 MMR, p4 FSME, p5 Andere, p6 Grippe **vide** |
| B2 | B2_Rochat_p1-2, p3-4 | Rochat, Pierre-Alain | 02.08.1959 | 67 | NE (2000) | FR | p2 DTP-Polio, p3 Grippe, p4 Autres ; **pas de page ROR ni FSME** |
| B3 | B3_Zbinden_p1-2, p3-4, p5-6 | Zbinden-Gerber, Margrit | 11.06.1948 | 78 | BE (3014) | DE | p2 DTP+Polio, p3 FSME, p4 Grippe, p5 Andere, p6 MMR **vide** ; allergie « Penicillin? » |
| B4 | B4_Furrer_p1-2, p3-4 | Furrer, Daniel | 23.01.1981 | 45 | VS (3900) | DE | p2 DTP+Polio, p3 FSME, p4 Andere ; **pas de page Grippe ni MMR** |
| B5 | B5_Morand_p1-2, p3-4 | Morand, Léa | 30.09.2007 | 19 | VD (1007) | FR | p2 DTP-Polio, p3 ROR, p4 Autres |
| B7 | B7_Bernasconi_p1-2, p3-4 | — | 14.09.1948 | 78 | TI (6900) | IT | p2 DTP-Polio, p3 Influenza, p4 Altre ; **pas de page MMR ni FSME** |
| B8 | B8_Dufour_p1, p2 | — | 22.07.1958 | 68 | GE (1205) | FR | **carte** : p1 grille de base (colonnes cochées X), p2 Autres (colonnes « Grippe » et « Covid » manuscrites) |
| B9 | B9_Wicki_p1-2, p3-4, p5-6 | — | 03.11.1992 | 34 | LU (6003) | DE | p2 DTP+Polio, p3 FSME, p4 Grippe, p5 Andere, p6 MMR **vide** ; remarque « Schwangerschaft » 2023 |
| B10 | B10_Rueegg_p1, p2 | — | 08.08.1959 | 67 | SG (9006) | DE | **carte**, photos floues : p1 Basisimpfungen, p2 Andere (colonnes « Grippe » et « Covid » manuscrites) |
| B11 | B11_Gysin_p1-2, p3-4, p5-6 | — | 25.01.1944 | 82 | BS (4055) | DE | p2 DTP+Polio, p3 Grippe, p4-p5 Andere, p6 FSME **vide** ; **pas de page MMR** |
| R1 | R1_Bruegger_p1, p2 | — | 01.02.1996 | 30 | BE (3007) | DE | **vraie carte anonymisée** : p1 Basisimpfungen, p2 Andere |
| R2 | R2_Aebischer_p1, p2 | — | 30.03.1975 | 51 | ZH (8004) | DE | **vraie carte anonymisée** : p1 Basisimpfungen, p2 Andere + en-tête |

**184 entrées** : B1-B5 68 (B1 16, B2 7, B3 17, B4 15, B5 13), B7-B11 71 (B7 12, B8 11, B9 17, B10 10, B11 21), R1 22, R2 23. Les noms des carnets ajoutés le 05.12 ne sont pas recopiés ici (« — »). Conf. H/M/L. « étiq. » = étiquette imprimée. Les noms de produit sont des **entrées lues**, jamais des recommandations.

**B1 (ZH)** : 01-03 DTP 16.6.92 · 20.8.92 · 22.10.92 (« 2210.92 ») DiTePer + Polio, H · 04 DTP 5.11.93 (« 5ll.93 ») DTP-Polio, M · 05 DTP 12.9.97 DTPa-[?]PV, M (IPV probable) ·
06 DTP 03.10.2006 dT, H · 07 DTP 22.05.2017 Boostrix® / dTpa, étiq. EXP 11.2018, H · 08 MMR 28.5.93 MMR-[??], M · 09 MMR 12.9.97 MMR, H ·
10-11 FSME 3.4.15 · 08.05.2015 FSME-Immun® 0,5 ml Erwachsene, étiq. même lot, H · **12 FSME « 19/11.16 » FSME Immun, sans lot, L : 19.11.2016 ou 19.01.2016** ·
13-14 Andere 14.6.2004 · 13.12.2004 Engerix®-B 20 / Hepatitis B, étiq. (bonus) · 15-16 Andere 12.06.21 · 10.07.21 Comirnaty (lots FE2083, FF0680 ; O vs 0), H/M.

**B2 (NE, FR)** : 01 DTP 1977 « rappel Tétanos (recopié) », sans tampon, année seule, preuve L · 02 DTP 14.5.84 Td, H · 03 DTP 07.09.2004 Td-pur® / Diphtérie-Tétanos, étiq., H ·
04 Grippe 21.10.2024 Vaxigrip Tetra® / Grippe 2024/25, étiq. · 05 Grippe 03.11.2025 Vaxigrip® / Grippe 2025/26, étiq. ·
**06 Grippe 03.11.2025 Spikevax LP.8.1 lot 3008471, manuscrit : COVID écrit dans la section grippe** · 07 Autres 15.10.2026 « 1re dose » Shingrix® / Zona, étiq. (dose 1 seulement).

**B3 (BE)** : 01 DTP 1968 Tetanus « lt. Pat. », ni tampon ni signature, preuve L · 02 DTP 2.7.1990 Td, H · 03 DTP 16.03.2010 Revaxis® / dT-IPV, étiq. ·
04-05 FSME 12.4.99 · 17.5.99 Encepur® N, étiq. · 06 FSME 6.3.2000 Encepur, manuscrit sans lot · 07 FSME 20.05.2008 FSME-Immun® / Auffrischung, étiq. ·
08-10 Grippe 24.10.23 · 29.10.24 · 21.10.25 Efluelda® / Grippe Hochdosis, étiq. · **11 Grippe 20.10.25 Comirnaty LP.8.1 (second point bas, entre 8 et 1) / COVID : COVID dans la section grippe** ·
12 Andere 09.10.2013 Pneumovax® 23 / PPV23, étiq. · 13-14 Andere 04.03.2022 · 13.05.2022 Shingrix®, étiq. (série complète) ·
15-17 Andere 28.4.21 · 26.5.21 · 15.12.21 Covid Comirnaty « 1. », « 2. », Booster, **ni tampon ni signature**.

**B4 (VS)** : 01-03 DTP 3.4.81 · 8.6.81 · 10.8.81 DiTe Per Polio, cursive, signature seule, M · 04 DTP 2.5.86 (« 25.86 ») DiTe Polio, M · 05 DTP 1996 dT, tamponné, année seule ·
06 DTP 14.09.2006 Boostrix® Polio / dTpa-IPV, étiq. · 07-08 FSME 02.04.2020 · 04.05.2020 Encepur® N, étiq. (**2 doses seulement**) ·
09 Andere 11.3.02 Twinrix® 720/20 / Hepatitis A+B, étiq. · 10-11 Andere 15.4.02 · 7.10.02 Twinrix, manuscrit · 12 Andere 22.6.05 Mencevax ACWY (Reise), manuscrit ·
**13 Andere « [?].06.2013 » « Dukor[?].. 2x », flou, L : ne pas résoudre automatiquement** · 14-15 Andere 29.5.21 · 26.6.21 Spikevax, sans tampon.

**B5 (VD, FR)** : 01-04 DTP 30.11.07 · 31.01.08 · 28.03.08 · 15.10.08 Infanrix hexa® / DTPa-IPV-Hib-HBV, étiq. · 05 DTP 12.10.11 Infanrix DTPa-IPV, étiq. ·
06 DTP 04.06.19 Boostrix® / dTpa, étiq. · 07-08 ROR 02.10.08 · 08.01.09 Priorix® / ROR, étiq. · 09 Autres 04.06.19 Menveo® / Méningocoques ACWY, étiq. ·
10-11 Autres 04.06.19 · 10.12.19 Gardasil® 9 / HPV · 12 Autres 10.12.19 Engerix®-B 20 / Hépatite B · 13 Autres 12.09.2026 « 1/2 » Bexsero® / Méningocoques B, étiq. (dose 1 sur 2).

Référence complète, champ par champ (dates acceptées, lots, EXP, notes de dose, colonnes cochées, pièges), sans nom ni adresse : `eval/gold/booklets/<id>.json`.
Découpage figé : **réglage** = B1, B2, B3, B7, B8, R1 ; **réservés** = B4, B5, B9, B10, B11, R2 (mesurés une seule fois, jamais utilisés pour régler le lecteur).

**B7 (TI, IT)** : 01 DTP 1966 Tetano « dichiarato », sans tampon, année seule · 02 DTP 03.05.1995 Td · 03 DTP 14.04.2014 Revaxis®, étiq. ·
04-07 Influenza 19.10.2022 · 24.10.2023 · 22.10.2024 · 28.10.2025 Fluad (Tetra), étiq. · 08-09 Altre 10.02.2023 · 14.04.2023 Shingrix® « 1a dose », « 2a dose », étiq. ·
10 Altre 08.11.2025 Comirnaty LP.8.1 · 11-12 Altre 16.05.2021 · 13.06.2021 Comirnaty « 1 », « 2 ».

**B8 (GE, FR, carte)** : 01 base 12.05.1988 Td-pur (lot 3381) · **02 base « 03.09.2008 » Boostrix, 9 ouvert : 09 ou 07** · 03 base 21.10.2024 Prevenar · 04-05 Autres 14.04.2015 et 16.05.2015 Encepur (**deux dates sur une ligne**) ·
06 Autres 21.03.2016 Encepur · 07-08 Autres 10.03.2025 · 12.05.2025 Shingrix®, étiq. · 09-10 Autres 18.10.2024 · 20.10.2025 Efluelda (colonne « Grippe » manuscrite) · 11 Autres 05.11.2024 KP.2 (colonne « Covid » manuscrite).

**B9 (LU)** : 01-04 DTP 7.1.93 · 11.3.93 · 13.5.93 · 2.2.94 DiTePer + Polio · 05 DTP 8.9.98 DTPa-IPV · 06 DTP 19.06.07 dT (Td-pur) · 07 DTP 14.06.2023 « 28. SSW » Boostrix® / dTpa, étiq. (grossesse) ·
08-10 FSME 02.04.16 · 04.05.16 · 21.03.17 FSME-Immun® 0,5 ml, étiq. · **11 Grippe « 10.012023 » (séparateur manquant) Vaxigrip Tetra « SS », lot manuscrit** ·
12 Andere 30.9.04 Menjugate (Men C) · 13-15 Andere 12.5.08 · 14.7.08 · 10.11.08 Gardasil®, étiq. · 16-17 Andere 02.07.21 · 30.07.21 Spikevax « 1. », « 2. », signature seule.

**B10 (SG, carte floue)** : 01 base 1975 DiTe Polio, année seule · 02 base 14.6.99 Td (lot manuscrit) · 03 base « 12. MRZ. 2024 » Boostrix (tampon dateur) ·
04-05 Andere 08.04.10 et 10.05.10 FSME-Immun (**deux dates sur une ligne**) · 06 Andere 15.03.11 FSME-Immun · 07 Andere « 22. APR. 2021 » Encepur N · 08 Andere 03.02.14 Twinrix, étiq. illisible ·
09 Andere 27.10.25 Influvac Tetra (colonne « Grippe » manuscrite) · 10 Andere 27.10.25 Comirnaty « LP.8.1 » ou « LP.81 », trop flou pour trancher (colonne « Covid » manuscrite).

**B11 (BS)** : 01 DTP 1975 Tetanus « Spital », sans tampon, année seule · **02 DTP « 9.11.2002 » Td-pur, premier chiffre 9 ou 4** · 03 DTP 11.03.2019 Revaxis®, étiq. ·
04-05 Grippe 22.10.19 Fluad · 27.10.20 Fluad Tetra · 06-10 Grippe 26.10.21 → 21.10.25 Efluelda® / Grippe Hochdosis, étiq. · 11 Andere 18.11.2010 Pneumovax® 23 · 12 Andere 15.10.2016 Prevenar 13® ·
13-14 Andere 04.10.2021 · 06.12.2021 Shingrix® · 15 Andere 12.10.2024 Arexvy® / RSV · 16 Andere 07.10.24 Comirnaty JN1, **écrit après une entrée plus récente** ·
17-21 Andere 19.1.21 · 9.2.21 · 28.10.21 Comirnaty « 1. », « 2. », Booster, 14.10.22 BA.4/5, 24.10.23 XBB.1.5.

**R1 (BE, vraie carte)** : 01-10 enfance 04.04.1996 → 22.09.2009 (Infanrix hexa, Prevenar, Proquad, Boostrix Polio) · 11 base 14.05.2021 Boostrix · 12-19 Andere, enfance (Bexsero, Proquad, Menveo, Encepur) ·
20 Andere 18.03.2018 Havrix · 21-22 Andere 12.06.2021 et 10.07.2021 Spikevax (**deux dates sur une ligne**).

**R2 (ZH, vraie carte)** : 01-10 enfance 28.5.75 → 14.03.91 (Infanrix hexa, Prevenar13, Priorix-Tetra, Infanrix DTPa-IPV, Td-pur) · 11 base 22.08.2000 Boostrix ·
12-20 Andere, enfance (Bexsero, deux dates sur une ligne, « 7.Mai76 » ; Priorix-Tetra ; Menveo ; Encepur N Kinder, deux dates sur une ligne) · 21 Andere 15.04.1994 FSME-Immun · 22 Andere 12.2.08 Twinrix 720/20 · 23 Andere 03.05.17 Encepur N.
README du pack : sur R1 et R2, les entrées d'enfance sont **lues et affichées, mais pas comptées** pour les recommandations adultes (règle appliquée par T07).

**Difficultés à tester** : formats de date mélangés et siècles croisés ; séparateurs manquants ; date ambiguë B1-12 ; entrées déclarées ou recopiées (B2-01, B3-01) ;
sans tampon/signature (B3-15..17, B4-01..04, B4-14/15) ; COVID dans la section grippe (B2-06, B3-11) ; flou (B4-13) ; cursive ancienne ; tampons qui masquent du texte ;
FR/DE mélangés ; notations de dose (« 1re dose », « 1/2 », « 1. », « Booster », « 2x », « 1a dose ») ; O vs 0 dans les lots ;
italien (B7) ; format carte avec colonnes cochées X et en-têtes manuscrits (B8, B10, R1, R2) ; deux dates sur une ligne ; tampons dateurs (« 12. MRZ. 2024 ») ; mois en lettres (« 7.Mai76 ») ;
séparateur manquant (« 10.012023 ») ; entrées hors ordre chronologique (B11-16) ; photos floues (B10) ; entrées d'enfance sur les vraies cartes (R1, R2).

**Marques → antigènes** : l'étiquette donne souvent l'antigène (« dTpa », « dT-IPV », « Hepatitis A+B », « Grippe Hochdosis », « PPV23 »). Mais Boostrix, Revaxis, Td-pur, Infanrix,
Engerix, FSME-Immun, Encepur, Vaxigrip, Efluelda, Pneumovax, Priorix, Mencevax et l'entrée illisible « Dukor[?] » n'apparaissent dans aucun texte du pack :
`brandMappings` reste `TO_BE_SOURCED` (ou `label_descriptor` quand l'étiquette porte l'antigène) tant qu'aucune source n'est validée (mentors Q10).

### Statuts attendus (brouillon, tout À VÉRIFIER par B avant d'en faire des cas gold)
| Carnet | Attendu (sources) |
|---|---|
| B1 (34, ZH) | dTp up_to_date, prochain 22.05.2037 (dTpa à 25 ans → +20 ans, D01 p14) ; FSME booster_due sous les deux lectures (19.01.2026 ou 19.11.2026, D01 p22) ; autres : not_indicated sans risque, sinon questions |
| B2 (67, NE) | grippe due (≥ 65, D01 p15 ; fenêtre À VÉRIFIER) ; COVID due (≥ 65, 03.11.2025 + 6 mois, D01 p16, p30) ; zona not_yet_due, dose 2 le 15.12.2026 (D01 p15) ; dT booster_due depuis 07.09.2024 (D01 p7, p14-15 ; primo-vaccination à confirmer) ; pneumo due, médecin à NE (Rules 103) ; RSV selon risque (D05), NE N (Rules 105) ; FSME information_missing (pas de page) |
| B3 (78, BE) | dT up_to_date, prochain 16.03.2030 (dose à 61 ans → +20 ans, D01 p15) ; FSME rappel dû depuis 20.05.2018 (rattrapage hors D01) ; grippe due, haute dose préférée ≥ 75 (D01 p7 note 18) ; COVID due ; zona complet ; pneumo : PPV23 seul en 2013 → 1 PCV (D01 p16) ; RSV dû (≥ 75, D05 p6), BE Allowed (Rules 33), non remboursé (D02 p21) |
| B4 (45, VS) | dT booster_due depuis 14.09.2026 (dose à 25 ans → +20 ans) ; FSME catch_up_needed (dose 3 manquante, D01 p22) ; autres not_indicated sans risque ; B4-13 à confirmer |
| B5 (19, VD) | dTp : prochain à 25 ans = 30.09.2032 (À VÉRIFIER, dose à 11 ans) ; MenB dose 2 due depuis 12.10.2026 (Tabelle 2 p18), VD N (Rules 184) → médecin ; ACWY fait à 11 ans ; FSME information_missing |
