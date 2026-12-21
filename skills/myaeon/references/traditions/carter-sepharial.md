# Modern Western Delineation & Synthesis: Carter & Sepharial

Two **Tropical geocentric** English works extracted from the Drive corpus that directly enrich **myAeon's standard Aeon and Zeus reading synthesis** — moving beyond flat planet-in-sign keywords toward whole-chart integration, applying/separating nuance, and structured reading order.

---

## 1. Charles E. O. Carter — *Some Principles of Horoscopic Delineation* (post-1930)

**Edition:** London: W. Foulsham & Co. (includes Pluto — post-1930; 10 chapters + Foreword + Example Horoscopes). Prose legible; ~25% of scanned pages carry IA low-accuracy flags affecting aspect glyphs (`□`, `Δ`, `☍`), so treat theoretical principles as primary rather than garbled case-glyph strings.

### Core Thesis & Frame
- Delineation is a **synthetic art**, not a mechanical list of textbook keywords. A nativity describes natural inborn temperament and environment — avoid inventing an unfalsifiable "hidden higher self" to excuse difficult patterns.
- **Placidus** houses explicitly used (with philosophical humility toward other systems); **Pluto** included alongside Uranus and Neptune.
- Rejects "cuspal orbs" (cusps are boundaries, not radiating centers), **but** grants planets within **~7° of a cusp** bleed influence into the next house.

### Named Frameworks for myAeon Synthesis
1. **Three-Factor Weighting (2 : 2 : 1 Heuristic):**
   - **Planets + close/applying aspects:** ~2/5 weight
   - **Mundane / house position** (+ ~7° pre-cusp bleed): ~2/5 weight
   - **Sign-position:** ~1/5 weight (*"the finer shading of the nativity"*)
   - *Practical rule for Aeon:* Do not over-anchor a reading on Sun-sign slogans when tight aspects or angular placements dominate the chart.
2. **Chart Integration Shapes (Whole-Chart Formations):**
   - *Non-integration:* Unaspected or isolated planets (harder to express consistently).
   - *Satellitium (stellium):* Concentration of force (analogous to conjunction).
   - *Destructive (dynamic tension) integration:* **Grand Cross**, **T-Square**, simple square.
   - *Constructive (harmonious flow) integration:* **Grand Trine**, **"fan"** (kite/connected trines), simple trine/sextile.
   - *Mixed integration:* Most nuanced, characterful charts combine both.
3. **Congeniality vs. "Good / Bad" Aspects:**
   - Rejects simplistic moralizing. Trines/sextiles (*contacts of concord*) can drift into complacency or inertia if unchallenged; squares/oppositions supply **drive, initiative, and constructive friction** — often *energizing* gentle planets like Venus or Neptune. Conjunction and parallel are **neutral**.
4. **Aspect Hierarchy (Applying > Separating):**
   - Conjunction / opposition → trine / square → sextile → semi-square / sesquiquadrate → semi-sextile / quincunx.
   - Exact/tight aspects dominate wide ones; **applying** aspects carry stronger momentum than **separating** ones.
5. **Planetary Polarity & Elemental Contact Rules (Ch. 5):**
   - *Outgoing (positive):* Sun, Mercury, Mars, Jupiter, Uranus.
   - *Indrawn (negative):* Moon, Venus, Saturn, Neptune.
   - *Elemental friction pairs:* e.g., **Earth–Air** (rigidity/over-analysis), **Air–Water** (imagination amplifying worry). Harmonious contacts share element (trine) or polarity (sextile).
6. **Radical Promise Rule (Ch. 10):** A progressed or transit aspect acts as a **spark igniting radical configurations**. Two bodies unconfigured at birth produce much quieter directional effects than a natal pair being reactivated. Angularity amplifies expression; cadent bodies stay quieter.

### Voice & Safety Boundaries
- Crisp, dry, empirical-psychological British prose. Candidly flags **simultaneous births / twins** as a real evidentiary challenge.
- **Quarantine:** Chapters 6–8 (*Infant Mortality & Longevity*, *Suicide & Insanity*, *Violent Crime*) contain extreme historical case studies. Extract **only** general temperament dynamics (e.g., restlessness, sensitivity, friction management) — **never** predict mortality, self-harm, mental illness, violence, or criminality.

---

## 2. Sepharial (Walter Gorn Old) — *How to Make and Read Your Own Horoscope* (1920)

**Edition:** Revised & Enlarged, Chicago: Advanced Thought Pub. Co., 1920 (Project Gutenberg #46963 — **clean text, Unicode glyphs intact**). Uses **Greenwich Mean Time noon ephemeris** (exact match to myAeon's London-noon snapshots!). Uses Uranus & Neptune; pre-Pluto.

### Core Thesis & Frame
- Genethliacal astrology is a practical craft for self-knowledge and constructive redirection of habits — *"Read what you see, not what you imagine."*
- Mastery progresses from accurate calculation ("multiplication tables") to **"scientific imagination"** (insight anchored in, never divorced from, reason).
- **Operational benefic/malefic nuance:** Challenging planets (Mars, Saturn, Uranus, Neptune) produce **constructive results** through sextile and trine, while benefic planets can still create friction in hard aspects.
- **General vs. Particular Significators:** *General* = Sun, Moon, Midheaven (MC), Ascendant (ASC); *Particular* = sign/house rulers and topical stewards.

### Named Methodologies for myAeon Synthesis
1. **Structured Reading Order (*How to Summarise a Horoscope*, Sec. IV Ch. 3):**
   1. Verify time & calculation basis first.
   2. Personal traits & temperament → mind–body interplay.
   3. **Angles & elevation** (planets nearest the MC stand out most).
   4. Life departments outward: resources → standing/work → relationships/partnerships → home/community → horizons/travel.
   5. Synthesize into a balanced summary (*blind* to preconceptions).
2. **Retrograde & Stationary Transit Amplifier (Sec. IV Ch. 2):**
   - Outer-planet transits dominate inner ones.
   - **Retrograde transits** linger and carry greater weight.
   - **Stationary planets** on radical significators carry *"almost the same power as Primary Directions."*
3. **Solar & Lunar Revolution Sun-Transit Trigger (Sec. IV Ch. 7):**
   - Themes promised by a Solar Return (annual) or Lunar Return (monthly) aspect tend to echo later when the **transiting Sun** crosses the longitudes (or oppositions) of the planets involved.
4. **Rule-of-Thumb Time-Measure (`1° ≈ 1 year` meridian pass):** Quick educational concept for primary movement — never confuse with secondary day-for-a-year progressions or London-noon snapshots.
5. **Eclipse & Lunation Trigger Check:** Eclipses near natal Sun/Moon/ASC/MC carry amplified reflective weight compared to ordinary lunations. *(Strip alarming wording like "sinister import.")*
6. **Mean vs. True Anomaly (Sec. IV Ch. 6):** Explains why planetary speed varies along elliptical orbits (`perihelion` fastest, `aphelion` slowest) — helpful background when explaining retrograde/stationary periods to curious users.

### API Compatibility (`myAeon` `/agent/*`)
- **Very high compatibility for both Carter & Sepharial:** Both use **Tropical geocentric** coordinates, **Greenwich/London noon ephemeris** conventions, and **Placidus** (explicit in Carter, implicit in Sepharial's English Tables of Houses).
- **Direct deltas to respect:**
  - myAeon emits the 5 major Ptolemaic aspects within **6° orb** (not minor 45°/135° aspects or parallel declination).
  - Carter's **Pluto** matches myAeon's Kerykeion engine; Sepharial precedes Pluto's discovery.
  - Both enrich `today`, `full`, `natal-profile`, and `planet-insight` readings **within myAeon's non-deterministic, agency-first voice**.
