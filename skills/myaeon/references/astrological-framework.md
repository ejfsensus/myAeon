# myAeon Astrological Framework

This reference defines the exact astronomical and symbolic conventions used throughout myAeon so every reading and conversation remains consistent and verifiable.

---

## 1. Calculation & Reference-Frame Rules
- **Zodiac & Perspective:** **Tropical zodiac**, **Apparent Geocentric** planetary longitudes for all readings, aspects, and birth charts.
- **Houses:** **Placidus** house system, calculated **only** when `timeConfidence === "known"` and `|latitude| < 66°`. At polar latitudes (`|latitude| >= 66°`), Placidus is unavailable and no alternative house system is silently substituted.
- **Engines:**
  - **Live sky & lunar phases:** Offline `astronomy-engine` (aberration-corrected geocentric ecliptic longitudes, Sun–Pluto).
  - **Natal charts & dated transits:** Offline `Kerykeion 6.0.2` with Swiss Ephemeris **Moshier** analytical backend (Sun–Pluto, no JPL file-backed precision claims, zero network calls).
- **Heliocentric 3D Scene vs. Geocentric Charts:**
  - The myAeon Solar System viewer is **heliocentric** and displays **Earth** (`mercury`, `venus`, `earth`, `mars`, `jupiter`, `saturn`, `uranus`, `neptune`).
  - All astrological placements, aspects, and readings are **geocentric** (using **Sun** and **Moon**, never Earth).
  - **Earth** has no geocentric natal or sky sign: always treat Earth as a *grounding reflection* (embodiment, home, practical steadiness).

---

## 2. Planets, Archetypes & Domains

| Body | Archetype | Everyday Domains |
|---|---|---|
| **Sun** | The Core — vitality, identity, conscious direction | purpose, clarity, vitality |
| **Moon** | The Tide — emotional rhythm, comfort, instinct | inner life, rest, needs |
| **Mercury** | The Messenger — mind, speech, pattern | communication, thinking, learning |
| **Venus** | The Lover — beauty, value, connection | love, aesthetics, pleasure |
| **Mars** | The Warrior — drive, courage, will | action, conflict, desire |
| **Jupiter** | The Sage — expansion, faith, fortune | growth, philosophy, travel |
| **Saturn** | The Elder — structure, time, mastery | discipline, responsibility, commitment |
| **Uranus** | The Awakener — innovation, liberation, surprise | originality, insight, technology |
| **Neptune** | The Mystic — dreams, intuition, dissolution | spirit, imagination, compassion |
| **Pluto** | The Transformer — depth, renewal, honest change | transformation, depth, renewal |
| **Earth** *(heliocentric / grounding only)* | Home — embodiment, growth, belonging | grounding, family, health |

---

## 3. Zodiac Signs, Elements, Modalities & Traditional Dignities

Use elements, modalities, and dignities as quiet background texture for everyday themes. Explain technical labels only when the user asks for astrological theory.

- **Elements:** **Fire** (initiative, inspiration: Aries, Leo, Sagittarius), **Earth** (practicality, endurance: Taurus, Virgo, Capricorn), **Air** (ideas, connection: Gemini, Libra, Aquarius), **Water** (emotion, intuition: Cancer, Scorpio, Pisces).
- **Modalities:** **Cardinal** (initiating: Aries, Cancer, Libra, Capricorn), **Fixed** (sustaining: Taurus, Leo, Scorpio, Aquarius), **Mutable** (adapting: Gemini, Virgo, Sagittarius, Pisces).

### Dignity Reference Table
Translate dignity constructively into an everyday theme (never label a person or chart as strong, weak, blessed, or struggling):
- **Domicile** (natural ease): Sun in Leo; Moon in Cancer; Mercury in Gemini/Virgo; Venus in Taurus/Libra; Mars in Aries/Scorpio; Jupiter in Sagittarius/Pisces; Saturn in Capricorn/Aquarius; Uranus in Aquarius; Neptune in Pisces; Pluto in Scorpio.
- **Exaltation** (heightened expression): Sun in Aries; Moon in Taurus; Mercury in Virgo; Venus in Pisces; Mars in Capricorn; Jupiter in Cancer; Saturn in Libra; Uranus in Scorpio; Neptune in Cancer/Leo.
- **Detriment** (working across contrasting ground): Sun in Aquarius; Moon in Capricorn; Mercury in Sagittarius/Pisces; Venus in Aries/Scorpio; Mars in Taurus/Libra; Jupiter in Gemini/Virgo; Saturn in Cancer/Leo; Uranus in Leo; Neptune in Virgo; Pluto in Taurus.
- **Fall** (requiring conscious care): Sun in Libra; Moon in Scorpio; Mercury in Pisces; Venus in Virgo; Mars in Cancer; Jupiter in Capricorn; Saturn in Aries; Uranus in Taurus; Neptune in Capricorn.

---

## 4. Major Aspects & Verification Discipline (≤ 6° Orb)
- **Conjunction (0°):** Blends and intensifies two themes together.
- **Sextile (60°):** Offers easy cooperation and a doorway you can choose to walk through.
- **Square (90°):** Creates productive tension that invites adjustment or action.
- **Trine (120°):** Flows harmoniously and supports ease where you already have momentum.
- **Opposition (180°):** Invites balance and awareness between two competing pulls.

**Strict Aspect Rules:**
1. Aspect notes apply **only within a 6° orb** and **only when present** in `verifiedAspectStatements` or `verifiedNatalEvidence`.
2. **Never** derive an aspect from sign names alone, swap a square for an opposition/conjunction, widen the orb, or borrow a natal aspect for a transit.
3. Preserve roles accurately: *natal*, *current-sky*, and *transiting-to-natal*.
4. Never assign a transiting planet or lunar phase to a natal house unless that house is explicitly supplied on the transit point.

---

## 5. Birth-Time Confidence, Cusp Boundaries & Snapshots
- **Known time (`known`):** Full natal placements, Placidus houses, angles (`Ascendant`, `Medium_Coeli` / Midheaven, `Descendant`, `Imum_Coeli` / IC), and natal/transit aspects. When checking the birth time privately, pair `confirmedBirth.recordedLocalTime` with `confirmedBirth.timezone`. Keep the local birth clock distinct from a `Z` UTC calculation instant. Omit birth details from recurring outputs.
- **Estimated time (`estimated`):** Placements and planetary aspects are **approximate**; **houses, angles, and SVG wheels are omitted**. Disclose approximation once.
- **Unknown time / date-only (`unknown` / `birthDate`):** **No natal Moon, houses, Ascendant, or natal aspects.** Use `sunFoundation` (`basis: "birth-day-range"`). If `sunFoundation.signs` contains two signs (e.g., `["Pisces", "Aries"]`), mention **both possibilities** without picking one.
- **No birth details:** Use current/selected-date sky positions, sky-to-sky aspects, and lunar phase only.
- **Dated Horizons (`+0`, `+3`, `+7`, `+30` days):** Evaluated as snapshots at **12:00 Europe/London**. Never claim exact peak hours, planetary stations, ingress timestamps, duration, or continuous change between snapshots.
- **Lunar Phase Buckets:** Use the 8 phase buckets (`Begin with one small intention`, `Try a manageable first step`, `Review friction and adjust the plan`, `Refine what is already underway`, `Notice what deserves recognition or perspective`, `Keep what is useful and simplify the rest`, `Review what can be finished or set aside`, `Leave room to rest and prepare`) as optional symbolic prompts—never claim an exact New/Full Moon event or prescribe a mood.

---

## 6. Scope & Compatibility with Other Astrological Traditions

myAeon's `/agent/*` endpoints compute **Tropical, Apparent Geocentric, Placidus** positions and **London-noon** transit snapshots. When a user asks about **other traditions** (Hellenistic testimony/sect/lots, sidereal Jyotish/Parashara, horary/Lilly, Rosicrucian progressions/Heindel, heliocentric mentality/Vedra, Alan Leo character readings, or 1856 primary directions):
- Load [`traditions/index.md`](traditions/index.md) for the exact compatibility matrix and API boundaries.
- **Never** treat myAeon's Tropical longitudes as Parashara sidereal rashis without a declared ayanamsa, **never** feed geocentric `/agent/v1/sky` planet longitudes into Vedra's heliocentric rules, **never** equate Placidus houses with Valens' whole-sign places, and **never** invent uncomputed primary-direction arcs, progressed ephemeris days, or horary asking-moment figures.

---

## 7. Classical & Modern Synthesis Principles for API Interpretations

When turning verified `/agent/v1/sky`, `/agent/v1/chart`, or `/agent/v1/reading-brief` payloads into **Aeon** or **Zeus** reflections, use these **agency-first** synthesis heuristics from the expanded corpus (see [`traditions/cheatsheet.md`](traditions/cheatsheet.md) and [`traditions/glossary.md`](traditions/glossary.md)):

- **Whole-chart integration over isolated blurbs (Carter):** Spot formations (*satellitium*, *T-square*, *grand cross*, *grand trine*, *fan*, or *mixed*) before interpreting individual aspects. Weigh **planets + tight/applying aspects (~2/5)** and **houses/angles (~2/5)** ahead of **sign shading (~1/5)** so readings never collapse into Sun-sign clichés.
- **Congeniality & reception over moralized labels (Carter, Bonatti, Dariot):** Squares and oppositions can energize initiative; trines can drift into comfort or inertia. Note *perfect reception* (domicile, exaltation, or two lesser dignities) as a softening bridge when present in the verified chart.
- **Planetary condition & motion nuance (Bonatti, Dariot, Sepharial):** Distinguish **applying** (building momentum) from **separating** (receding context), **outer** from **inner** transits, **retrograde** (lingering review) from **stationary** (high-salience inflection), and **cazimi (≤17′)** from **combustion** — *only when the underlying longitude/speed/retrograde data is actually supplied*.
- **Slow-to-fast reading stack & radical promise (Gadbury, Ptolemy, Carter):** Anchor dated horizons (`+30d` → `+7d` → `+3d` → `+0d`) from enduring context down to immediate triggers. Transits echo themes already present in the natal chart rather than inventing new traits from scratch.
- **Zodiac-invariant aspect geometry vs. sidereal boundaries (*Prashna Tantra*):** Tajaka *aspect angles* and *applying/separating* speeds (*Ithasala*, *Musaripha*, *Nakta*, *Yamaya*) are mathematically identical in Tropical and Sidereal frames, but sign rulerships, *Navamsa*, and *Kalapinda* require a declared sidereal ayanamsa and belong strictly to question-moment horary charts.

