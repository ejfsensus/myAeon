# Claudius Ptolemy — *Tetrabiblos* (Robbins 1940 vs. Ashmand 1822)

**Source:** Claudius Ptolemy (c. 100–178 CE, Alexandria). Extracted from two English translations in the Drive corpus:
- **Robbins (1940, Loeb Classical Library)** — critical Greek text, 4 Books / 61 chapters, clean extraction (preferred primary reference).
- **Ashmand (1822; Foulsham reprint 1900)** — derived from Proclus's Greek paraphrase + Renaissance Latin versions, 4 Books / 70 chapters + *Almagest* extracts + pseudo-Ptolemaic *Centiloquy* (100 aphorisms).

> **Edition Separation Rule:** Ashmand's footnotes inject **17th–18th century Placidean commentary** (Cooper's *Primum Mobile*, secondary directions, Keplerian minor aspects, and nocturnal Lot-of-Fortune reversal) directly onto Ptolemy's 2nd-century text. Never attribute Placidus houses, secondary directions, or minor Keplerian aspects to Ptolemy himself.

---

## 1. Core Thesis & Reference Frame

- **Two branches of astronomy:** Mathematical astronomy (*Almagest*) is exact; physical astrology (*Tetrabiblos*) is *conjectural* because material sublunary bodies mix unevenly, yet grounded in natural Aristotelian physics (hot, cold, moist, dry) rather than arbitrary myth.
- **Zodiac:** Strictly **Tropical** and **geocentric**. Book I.22 anchors sign natures to the equinoxes and solstices; detaching signs from the tropics breaks the physical rationale.
- **Angles & Places (not Placidus):** Uses four angles (Ascendant, Midheaven, Descendant, Anti-midheaven) and sign-based *places* (Good Daemon = 11th, House of the God = 9th, Evil Daemon = 12th). Book III.10 uses **proportional semi-arcs** only for *prorogation* (primary directions) — the mathematical ancestor later adapted by Placidus for house cusps.
- **Sect (*hairesis*, I.7):** Diurnal = Sun, Jupiter, Saturn. Nocturnal = Moon, Venus, Mars (excess dryness moderated by night). Common/mutable = Mercury.
- **Aspect theory (I.13–16):** Whole-sign geometric ratios — opposition (180°), quartile (90°), trine (120°), sextile (60°). Trine/sextile are harmonious (same sign gender); quartile/opposition are disharmonious (opposite gender). Disjunct (*inconjunct*) signs share no aspect. Declination/ascension affinities: *commanding/obeying* (equinoctial symmetry) and *beholding/equal power* (solstitial symmetry).
- **Dignity hierarchy (III.2, III.10):** Triplicity (triangle), house (domicile), exaltation, term, and phase/aspect (*oikodespotes* / *epichratia*). Recognizes *proper face*, *chariots/thrones* (2+ combined dignities), and *rejoicing*. Rejects Egyptian and Chaldaean terms as inconsistent (I.20–21).
- **Lot of Fortune (III.10):** Fixed order `Asc + Moon - Sun` **both by day and by night** (diverges from the Hellenistic/Arabic nocturnal reversal; Ashmand's *footnotes* record the reversed formula).

---

## 2. Named Frameworks & Methodologies

1. **Four-Element Temperament Mixing** — Apply hot/cold × moist/dry symmetrically to planets, signs, fixed stars, seasons, and winds rather than citing isolated keywords.
2. **Hierarchy of Causes (IV.10)** — Universal context (geography, climate, culture, epoch) > temporal age of life > individual nativity > ingresses/transits.
3. **Five-Step Mundane Eclipse Protocol (II.4–8)** — Region (via sign/triplicity familiarity) → timing/duration (angularity & obscuration hours) → affected class (horizon quadrant) → event quality (planetary rulers + fixed stars) → magnitude.
4. **Animodar Rectification (III.2)** — Pre-natal syzygy (New or Full Moon) dominant ruler used to verify an uncertain rising degree.
5. **Prorogative Places & Aphetic Selection (III.10)** — Selecting the *prorogator* from 5 places (from 5° above the Ascendant through 25° below it, plus 11th, 10th, 9th, 7th; excluding 12th and 8th).
6. **Ages of Man & Division of Times (IV.10)** — Moon (4y) → Mercury (10y) → Venus (8y) → Sun (19y) → Mars (15y) → Jupiter (12y) → Saturn (remainder); paired with semi-arc prorogation, annual/monthly/daily *chronocrators*, and live ingresses.

---

## 3. Reading Methodology by Data Mode

- **Live sky / mundane positions:** Anchor seasonal mood on the syzygy preceding the four tropical ingresses (*New Moon of the Year*, II.10). Track eclipse/lunation signs, angularity, and planetary rulers; refine monthly/daily sky tone via subsequent lunations and ingresses (II.10–13).
- **Natal chart:** Establish universal/cultural context first (IV.10), then verify birth-time precision. Weigh topics sequentially: background/context → temperament & vitality → mind/soul → work/vocation/standing → relationships/community. Always combine planet nature + sign + angle/angularity + sect + aspecting planets.
- **Combined / timing data:** Place the event inside the general *Age of Man* first (IV.10), then major arcs (*prorogation* if computed externally), active *chronocrators*, and finally live **ingresses (transits)** and lunations as triggers. Convergence between natal topic ruler, chronocrator, and live transit amplifies the theme.

---

## 4. Anti-Patterns, Limits & myAeon Boundaries

- **Anti-patterns stated by Ptolemy:** Claiming mathematical certainty for sublunary astrology (I.1–2); arbitrary subdivisions lacking physical rationale (2½° *dodecatemoria* / monomoiria, I.22); ignoring cultural context or life-stage (IV.10); reading planets in isolation (II.8).
- **Edition trap:** Do not confuse Ashmand's *Centiloquy* appendix or Placidean footnotes with Ptolemy's own text.
- **API compatibility (`myAeon` `/agent/*`):**
  - **High:** Tropical zodiac, Apparent Geocentric coordinates, 4 major aspects (60°/90°/120°/180°).
  - **Note on 6° orb:** Ptolemy uses whole-sign aspects; myAeon's **6° orb** acts as a tighter, high-salience filter rather than a Ptolemaic mandate.
  - **Birth-time gate:** On **London-noon snapshots** (`unknown` birth time), disable Animodar rectification, *prorogation*, horizon-based class rules, and Lot of Fortune.
- **Non-negotiable stop lines:** Treat Book III.10 longevity/prorogation, III.11–12 bodily diseases, and IV.9 death-quality strictly as historical theory — **never** predict lifespan, diagnose illness, or make ethnic/national characterizations (Book II.2).
