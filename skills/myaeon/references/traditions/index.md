# Comparative Traditions Index & myAeon API Compatibility

This guide connects **myAeon's core reflective practice** with the **seven classical and alternative astrological frameworks** imported into `references/traditions/` and `workflows/`.

When answering broad, historical, technical, or multi-tradition questions, follow the core discipline in [`references/traditions/core-thesis.md`](core-thesis.md) and [`references/traditions/principles.md`](principles.md): **name the frame first, keep each map's rules and vocabulary distinct, weigh testimonies instead of reciting cookbook sentences, and never cross calculation frames silently.**

---

## 1. Framework Routing Matrix & myAeon API Boundaries

| Frame ID | Source & Tradition | Zodiac & Map | Primary Timing Clock | Reference & Workflow | Compatibility with myAeon `/agent/*` API Data |
|---|---|---|---|---|---|
| `myaeon` *(default)* | **myAeon Core** (Aeon / Zeus) | Tropical, Apparent Geocentric, Placidus houses (known time, `\|lat\| < 66°`) | London-noon dated snapshots (`+0`, `+3`, `+7`, `+30` days); 8-phase Moon bucket | [`../astrological-framework.md`](../astrological-framework.md), [`../reading-formats.md`](../reading-formats.md) | **Native:** `/agent/v1/sky`, `/agent/v1/chart`, and `/agent/v1/reading-brief` supply exact positions, 6° aspects, dignities, and verified ledgers. |
| `valens` | **Vettius Valens** (*Anthologies*) | Tropical / Hellenistic whole-sign places (1st–12th), Sect (day/night), Triplicity houserulers, Lots (Fortune, Daimon) | Chronocrator / time-lord handoff, rising times, 12-year sign returns | [`frameworks.md`](frameworks.md), [`techniques.md`](techniques.md), [`workflows/read-a-nativity.md`](../../workflows/read-a-nativity.md), [`workflows/time-a-period.md`](../../workflows/time-a-period.md) | **Partial (signs/longitudes only):** Use myAeon's Tropical longitudes and day/night Sun elevation; Placidus houses from myAeon are **not** Hellenistic places. Do not fabricate missing rising-time tables or uncomputed Lots. |
| `1856` | **1856 Compendium** (*Astrology As It Is, Not As It Has Been Represented*) | Tropical equinox figure, topical rules, Hyleg first, Pars Fortunae directed *in mundo* only | Stack: converse primaries -> direct primaries -> secondaries, revolutions, superior transits (`1 day = 1 yr`, `2 hrs = 1 mo` by Sun's actual motion) | [`frameworks.md`](frameworks.md), [`techniques.md`](techniques.md), [`workflows/read-a-nativity.md`](../../workflows/read-a-nativity.md), [`workflows/time-a-period.md`](../../workflows/time-a-period.md) | **Partial (radix longitudes/transits only):** myAeon supplies Tropical longitudes and outer-planet transits, **not** trigonometric primary-direction arcs, right-ascension tables, or *in mundo* Pars Fortunae arithmetic. |
| `heindel` | **Max & Augusta Foss Heindel** (*The Message of the Stars*) | Tropical houses (departments), signs (temperament), planetary octaves, critical degrees, **will as unshown factor** | Secondary progressions (`1 ephemeris day = 1 year`, adjusted calculation date, 1½° solar orb); transits & lunations as triggers | [`frameworks.md`](frameworks.md), [`techniques.md`](techniques.md), [`workflows/read-a-nativity.md`](../../workflows/read-a-nativity.md), [`workflows/time-a-period.md`](../../workflows/time-a-period.md) | **Partial (radix & transits only):** myAeon calculates birth longitudes (from first full breath time if given) and current transits, **not** adjusted-date progressed ephemeris longitudes. Never fabricate uncomputed progressions. |
| `vedra` | **Yarmo Vedra / Holmes W. Merton** (*Heliocentric Astrology*, 1921) | **Heliocentric** solar sign-regions (formal / static / dynamic), Earth opposite Sun, chords, responses, lunar color; **no houses** | Static date-based mental fund & sign-third divisions (restraint, exaltation, conservation) | [`frameworks.md`](frameworks.md), [`techniques.md`](techniques.md), [`workflows/heliocentric-mentality.md`](../../workflows/heliocentric-mentality.md) | **Strict Sun/Earth Boundary:** You may derive the solar sign and opposite Earth sign from myAeon's `sunFoundation`, **NEVER** feed myAeon's **geocentric** `/agent/v1/sky` planet longitudes into Vedra's heliocentric planet laws. |
| `leo` | **Alan Leo** (*Astrology for All*, Vol. I, 1931) | Tropical Sun (life/character), Moon (personality), Rising sign (when time known), positive/negative polarity | **None in Vol. I** (character study first; forecast is last and Vol. I has no progression clock) | [`leo.md`](leo.md), [`workflows/read-a-nativity.md`](../../workflows/read-a-nativity.md) | **High compatibility:** Directly compatible with myAeon's Tropical Sun, Moon, and Ascendant placements (keep Saturn & Uranus both noted for Aquarius; do not import clocks from outside Vol. I). |
| `parashara` | **Parashara** (*Brihat Parasara Hora Sastra*, Santhanam trans.) | **Sidereal** rashis, bhavas, vargas, two aspect systems (Graha & Rasi drishti), functional lordship, Nakshatras | Vimshottari & named dasas (distinct from transit stories) | [`parashara.md`](parashara.md), [`workflows/read-a-nativity.md`](../../workflows/read-a-nativity.md), [`workflows/time-a-period.md`](../../workflows/time-a-period.md) | **Strict Sidereal Boundary:** **NEVER** read myAeon's Tropical longitudes as Parashara rashis. A Tropical sign cannot enter Parashara without a declared ayanamsa (do not assume Lahiri silently) and explicit sidereal conversion. |
| `lilly` | **William Lilly** (*Christian Astrology*, Books 2 & 3) | Tropical horary question figure (*Considerations Before Judgment*, querent/quesited, perfection, translation, reception) or Book 3 nativity | Directions, profections, revolutions, transits *(no direction rate recovered in OCR)* | [`lilly.md`](lilly.md), [`workflows/judge-a-horary.md`](../../workflows/judge-a-horary.md), [`workflows/read-a-nativity.md`](../../workflows/read-a-nativity.md) | **Strict Horary vs. Nativity Boundary:** myAeon calculates birth/noon-London figures; a horary judgment requires a figure cast for the exact moment and place the question was asked (state clearly if none was erected, and never invent unrecovered term/face degrees or direction rates). |

---

## 2. Routing Workflows (How to Handle Broad Questions)

- **User asks a broad or unspecified astrological question:** Consult [`workflows/weigh-a-consideration.md`](../../workflows/weigh-a-consideration.md) and [`core-thesis.md`](core-thesis.md). Identify which frame fits the question, or clarify before delineating.
- **User asks for a multi-tradition comparison (`frame: "comparative"`):** Run each named tradition as a **separate pass**, then summarize cleanly under three headings: **Where they agree**, **Where they measure different things**, and **Where they contradict** (never average contradictory systems into one blended verdict).
- **User asks about a specific topic in a natal chart:** [`workflows/read-a-nativity.md`](../../workflows/read-a-nativity.md).
- **User asks when something matures / timing methods:** [`workflows/time-a-period.md`](../../workflows/time-a-period.md).
- **User asks a present-moment horary question:** [`workflows/judge-a-horary.md`](../../workflows/judge-a-horary.md).
- **User asks about heliocentric mentality / Merton / Vedra:** [`workflows/heliocentric-mentality.md`](../../workflows/heliocentric-mentality.md).
- **User asks about traditional bodily correspondences:** [`workflows/diagnose-by-correspondence.md`](../../workflows/diagnose-by-correspondence.md).
- **Register & anti-blending checks:** [`voice.md`](voice.md) and [`anti-patterns.md`](anti-patterns.md).

---

## 3. Unified Non-Negotiable Stop Lines

Across **both** myAeon Core and all seven comparative frameworks:
1. **Text-only output, zero PDFs:** Answer directly in chat. Never call DeepSeek or offer/promise PDF readings.
2. **No clinical diagnosis or prescriptions:** Bodily correspondences (Heindel, Valens, Leo, Parashara) are historical traditions only—never diagnose an illness, prescribe remedies/dietary/caffeine/medication/supplement changes, or assert physical energy depletion; direct real health decisions to a qualified clinician.
3. **No death predictions or fatalistic decrees:** Technical classes such as *maraka*, *ayurdaya*, *balarishta*, *hyleg*, and killing directions may be named conceptually when asked, **never** used to announce a death date or compel an act.
4. **No prescribed remedies or group rankings:** Do not prescribe mantras, gifts, or recitations as treatment, and do not use caste words or country-to-sign rankings.
5. **No fabricated calculations or copyright verbatim copying:** Never invent uncalculated progressions, primary-direction arcs, horary figures, ayanamsas, or damaged OCR lines; paraphrase copyrighted sources (`Heindel`, `Leo`, `Santhanam/Parashara`, `Lilly`).

---

## 4. Expanded Corpus Companion References (Google Drive Import)

In addition to the seven original `frame` IDs supported by `/agent/v1/reading-brief` (`valens`, `1856`, `heindel`, `vedra`, `leo`, `parashara`, `lilly`), the following five companion references are now wired directly into `/agent/v1/reading-brief`, `myaeon-cli.mjs`, and MCP grounding (`ptolemy`, `albiruni`, `bonatti`, `tajaka`, `carter`):

| Frame ID | Companion Reference | Tradition / Authors | Primary Value for AI Agents & Readings | API Compatibility |
|---|---|---|---|---|
| `ptolemy` | [`ptolemy.md`](ptolemy.md) | **Ptolemy**, *Tetrabiblos* (Robbins 1940 vs. Ashmand 1822) | Elemental temperament mixing, 5-step mundane eclipse protocol, *Hierarchy of Causes*, *Ages of Man*, edition split (separating Ashmand's Placidean footnotes) | **High** (Tropical geocentric; whole-sign places vs. Placidus noted) |
| `albiruni` | [`albiruni.md`](albiruni.md) | **Al-Bīrūnī**, *Kitāb al-Tafhīm* (§§347–530, Ramsay Wright 1934) | Comparative Greek/Persian/Arabic/Hindu taxonomy, Domicile > Exaltation > Term > Triplicity > Face, *ḥayyiz*/*munākara*, *al-mubtazz*, *firdārāt*, *intihāʾ*, *ikhtiyār* | **High w/ gate** (disable horizon *ḥayyiz*/angles on noon snapshots; ignore degraded §§436–437 OCR digits) |
| `bonatti` | [`bonatti-dariot-gadbury.md`](bonatti-dariot-gadbury.md) | **Bonatti** (*Anima Astrologiae* + Cardan), **Dariot** (1598), **Gadbury** (*Doctrine of Nativities*, 1658) | 16 Operations, 17 Impediments, 14-Point Method, reception, cazimi/combustion; 4 Ways of Perfection, Essential vs. Accidental, 6° orb note; 4-layer timing stack (Profections → Revolutions → Directions → Transits), Antiscions, Apparent Time | **High** (Tropical geocentric; never run horary radicality on noon snapshots) |
| `tajaka` | [`prashna-tantra.md`](prashna-tantra.md) | **Nilakantha**, *Prashna Tantra* (Tajaka horary) | *Seed–Flower–Fruit–Taste*, Tajaka aspect strengths & *Deeptamshas*, *Ithasala/Muthasila/Musaripha/Nakta/Yamaya/Kamboola*, ¼–Full scale, *Kalapinda* clock | **Double boundary** (aspects/speeds zodiac-invariant; signs/*Navamsa*/*Kalapinda* require ayanamsa; **horary ≠ nativity**) |
| `carter` | [`carter-sepharial.md`](carter-sepharial.md) | **Carter** (*Some Principles*, post-1930) & **Sepharial** (1920) | **Direct standard-reading upgrades:** Chart Integration shapes, 2:2:1 weighting, congeniality, applying > separating, blind reading order, retrograde/stationary transit weighting, SR/LR Sun-transit trigger | **Very High** (Tropical, GMT noon, Placidus, Pluto in Carter) |
| — | [`glossary.md`](glossary.md) | Corpus-wide terminology | Alphabetized definitions for all newly extracted classical & modern terms | Reference |
| — | [`cheatsheet.md`](cheatsheet.md) | AI agent quick guide | Decision rules, API-boundary matrix, thresholds & defaults, instant QA tells/smells | Reference |
| — | [`corpus-audit.md`](corpus-audit.md) | Provenance & OCR audit | Full 13-work disposition, Heindel 1918 delta, and **3 quarantined unreadable works** (*Brihat Samhita*, *Prasna Marga*, *Panchasiddhantika*) | Audit |

