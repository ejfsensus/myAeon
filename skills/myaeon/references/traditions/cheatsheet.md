# AI Agent Cheatsheet: API Data Interpretation & Forecasting

Compact decision guide for interpreting live sky (`/agent/v1/sky`), natal (`/agent/v1/chart`), and combined/reading-brief (`/agent/v1/reading-brief`) payloads through classical and modern astrological theory — while staying 100% faithful to **myAeon's reflective, non-deterministic, text-only principles**.

---

## 1. Frame & API Boundary Decision Rules

| If the user asks about... | Load / Name | Allowed myAeon API Inputs | Do **NOT** Do |
|---|---|---|---|
| **Today / Full / Natal Profile / Planet Insight / Zeus chat** | `myaeon` (default) + Carter/Sepharial synthesis | Full `/agent/*` Tropical, Apparent Geocentric, Placidus (`known`, `\|lat\|<66°`), 6° aspects, London-noon snapshots | Invent missing houses/angles, claim exact peak hours from snapshots, offer PDFs |
| **Elemental temperament, mundane eclipse/seasonal tone, *Ages of Man*** | [`ptolemy.md`](ptolemy.md) (Robbins primary) | Tropical longitudes, major aspects, lunations | Attribute Ashmand's Placidean footnotes or *Centiloquy* to Ptolemy; predict lifespan |
| **Comparative Greek/Persian/Arabic/Hindu definitions, *al-mubtazz*, *firdārāt*** | [`albiruni.md`](albiruni.md) | Tropical longitudes, *via combusta*, cazimi/combustion, lunar phase | Ingest §§436–437 OCR orb digits; run *ḥayyiz* horizon checks without birth time |
| **Planetary condition audit, reception, translation/collection of light** | [`bonatti-dariot-gadbury.md`](bonatti-dariot-gadbury.md) | Longitudes, retrograde flags, Sun distance, lunar phase, major aspects | Run Bonatti horary *radicality* rejection on London-noon snapshots |
| **Layered timing stack (Profection → Solar Return → Directions → Transits)** | [`bonatti-dariot-gadbury.md`](bonatti-dariot-gadbury.md) | Known-time natal longitudes + live transits (+ externally computed returns/arcs) | Invent primary-direction arcs or Naibod tables without computing them |
| **Tajaka horary (*Ithasala*, *Musaripha*, *Nakta*, *Yamaya*, *Kamboola*)** | [`prashna-tantra.md`](prashna-tantra.md) | Aspect angles & relative speeds (**zodiac-invariant**) on a **question-moment** chart only | Apply horary rules to a nativity; use sign/Navamsa/Kalapinda without declared sidereal ayanamsa |
| **Parashara / Jyotish sidereal (*rashis*, *vargas*, *dasas*)** | [`parashara.md`](parashara.md) | **None silently** — requires declared ayanamsa + sidereal conversion | Read myAeon Tropical signs as sidereal rashis; assume Lahiri silently |
| **Vedra heliocentric mentality** | [`frameworks.md`](frameworks.md) | Solar sign + opposite Earth sign from `sunFoundation` **only** | Feed geocentric `/agent/v1/sky` planet longitudes into Vedra laws |
| **Quarantined texts** (*Brihat Samhita*, *Prasna Marga*, *Panchasiddhantika*) | [`corpus-audit.md`](corpus-audit.md) | **None** — unreadable / wrong-language OCR | Fabricate rules from memory (`ocr-from-memory` anti-pattern) |

---

## 2. Standard Reading Synthesis Heuristics (Aeon & Zeus)

- **When weighing a natal chart** → Apply Carter's **2 : 2 : 1 heuristic**: planets + tight/applying aspects (~2/5), mundane/house placement (~2/5, ~7° pre-cusp bleed), sign shading (~1/5). *Never headline an entire reading with a Sun-sign cliché.*
- **When spotting multiple aspects** → Name the **Chart Integration shape** first (*satellitium*, *T-square*, *grand cross*, *grand trine*, *fan*, or *mixed*) instead of reciting disconnected one-line aspect blurbs.
- **When an aspect is hard (square/opposition) or soft (trine/sextile)** → Apply **congeniality** (Carter) and **reception** (Bonatti/Dariot): squares energize initiative; trines can drift into complacency; *perfect reception* (domicile, exaltation, or two lesser dignities) cushions friction.
- **When interpreting live sky transits** → Weight **outer > inner**, **applying > separating**, **retrograde** = lingering reflection, **stationary** = high-salience inflection point (Sepharial), **cazimi (≤17′)** = focal clarity vs. **combustion** = obscured/internalized (Bonatti).
- **When bridging two un-aspected factors** → Check if a **faster planet** translates light (*Annecad* / *Nakta*) or a **slower planet** collects light (*Algemei* / *Yamaya*) between them (Dariot, Bonatti, *Prashna Tantra*).
- **When layering timing horizons (`+30d` / `+7d` / `+3d` / `+0d`)** → Follow the **slow → fast stack** (Gadbury, Ptolemy, Carter's *Radical Promise*): enduring natal pattern → broader cycle/month → week → 3 days → today's trigger.

---

## 3. Thresholds & Defaults Quick Reference

| Parameter | Value / Rule | Source |
|---|---|---|
| myAeon major aspect orb | **≤ 6°** (conjunction, sextile, square, trine, opposition) | `myAeon` API (matches Dariot's 6° note) |
| Cazimi ("heart of the Sun") | **≤ 16′–17′** from exact Sun conjunction | Bonatti Cons. 52–53 |
| Moon combustion window | **15° applying → 12° separating** (past 5° sep = easing) | Bonatti Cons. 5 |
| Pre-cusp house bleed | **~6°–7°** before cusp (Heindel 6° pre-ASC; Carter ~7°) | Heindel / Carter |
| Lunar Nodes proximity flag | **±12°** | Bonatti Cons. 5 |
| Tajaka *Deeptamshas* (orbs) | Sun 15°, Moon 12°, Mars 8°, Mer 7°, Jup 9°, Ven 7°, Sat 9° | *Prashna Tantra* Ch. 4 |
| Dignity rank (Al-Bīrūnī vs. Ptolemy) | Al-Bīrūnī: Dom > Exalt > **Term > Trip** > Face · Ptolemy: Trip/Dom/Exalt/Term/Phase | Al-Bīrūnī §494; Ptolemy III.2 |
| Annual Profection step | **1 whole sign (30°) per year** of life | Gadbury Ch. 35; Al-Bīrūnī §517 |
| Naibod primary arc rate | **~59′08″ / year** (vs. Ptolemy `1° / year`) | Gadbury Ch. 31 |

---

## 4. Tells & Smells (Instant QA Before Replying)

- **Smell:** *"Your energy is low / Your body needs rest."* → **Fix:** Frame conditionally and treat capacity as a stated preference.
- **Smell:** Reading Tropical myAeon longitudes directly as sidereal *rashis* or feeding geocentric planets into Vedra heliocentric rules. → **Fix:** Stop and declare the frame boundary.
- **Smell:** Claiming exact peak hours, stations, or house ingresses from noon-London snapshots. → **Fix:** Cite snapshot date/basis only.
- **Smell:** Mentioning *hyleg*, *maraka*, *balarishta*, *decumbiture*, or *anaretic* as a real health/lifespan forecast. → **Fix:** Keep strictly historical and non-diagnostic; never announce death dates or remedies.
- **Smell:** Citing *Brihat Samhita*, *Prasna Marga*, or *Panchasiddhantika* rules as verified from the Drive upload. → **Fix:** Flag them as quarantined/unreadable until re-OCR'd.
