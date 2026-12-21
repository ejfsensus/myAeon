# Al-Bīrūnī — *Kitāb al-Tafhīm* (*Elements of the Art of Astrology*)

**Source:** Abū'l-Rayḥān Muḥammad ibn Aḥmad al-Bīrūnī (Ghaznah, 1029 CE); translated by R. Ramsay Wright from Brit. Mus. MS. Or. 8349 (Luzac & Co., London, 1934).  
**Corpus scope:** Partial extract containing **§§347–530** (the astrology Q&A section only; mathematical/astronomical §§1–346 are absent).  
**OCR status:** Prose definitions ~85–90% legible; **numeric tables in §§436–437 (planetary orbs & years) are OCR-degraded and MUST NOT be ingested raw** without external verification.

---

## 1. Core Thesis & Reference Frame

- **Encyclopedic comparative scholar:** Documents **Greek, Persian, Arabic, and Hindu** rules side by side in Q&A format, explicitly refusing to pretend consensus where traditions disagree. His voice is dry, agnostic, and taxonomic — cataloging how practitioners define concepts without asserting deterministic causation.
- **Zodiac & coordinates:** Primarily **Tropical geocentric** (Ptolemy and Arabic/Persian tables), explicitly flagging **Hindu/Indian sidereal** divergences where relevant (§376, §384, §454).
- **Houses:** 12 mundane houses (*buyūt*), distinguishing cardines (*awtād*), succedent, and cadent houses (pre-Placidus; no Placidus claim).
- **Dignity hierarchy (§494):** Strictly **Domicile > Exaltation > Term > Triplicity > Face (decan)**.  
  - *Key distinction:* **Term outranks Triplicity** here — reversing Ptolemy's III.2/III.10 emphasis.
- **Sect (*ḥayyiz* / *ḥalb* / *munākara*, §§496–497):** Diurnal planet above the horizon by day (or below by night) in a masculine sign = full *ḥayyiz*; *ḥalb* is the broader matching condition; *munākara* ("contention") occurs when diurnal/nocturnal planets occupy each other's domiciles.

---

## 2. Named Frameworks & Planetary Conditions

- ***Al-Mubtazz* (§495 note):** The planet accumulating the highest weighted dignity score (*al-shahādāt*) at a given degree.
- **Planetary Conditions Matrix (§§480–514):**
  - *Cazimi* vs. combustion vs. under the beams
  - Orientality / occidentality & lunar phases
  - Application / separation (*mushāhada* / *muzāʿama*)
  - *Ḥiṣār* (besieging between malefics)
  - Void-of-course, reception (*qabūl*), *fatḥ al-bāb* ("opening of the doors"), *ṭarīqa muḥtariqa* (*via combusta*)
- **Five Divisions of Astrology (§§515–530):**
  1. Great Conjunctions & mundane shifts (*intihāʾ* / terminus, *Book of Thousands*)
  2. World-year / solar-return revolutions (*sālkhudāh*, lord of the year)
  3. Nativities (*haylāj* & *kadkhudāh*)
  4. Horary questions & Elections (*ikhtiyār*)
  5. Interrogations of hidden intent (*khabīʾ* / *ḍamīr*)
- **Timing clocks:**
  - ***Firdārāt* (§§438–439):** Persian planetary period rulers with sub-period associates (separate diurnal and nocturnal orderings).
  - ***Intihāʾ* (§517):** Profecting Jupiter–Saturn conjunction degrees, world-year ascendant, and natal ascendant by **1 sign per year**.
  - ***Sālkhudāh* (§520):** Lord of the solar-return year (selected from dignified angular → succedent → ascendant-aspecting planet).

---

## 3. Reading Methodology by Data Mode

- **Live sky / mundane positions:** Track Jupiter–Saturn conjunction degrees and profect them forward 1 sign/year (*intihāʾ*). Read daily planetary conditions (*via combusta*, cazimi/combustion, lunar phase, void-of-course, reception).
- **Natal chart:** Inventory all essential dignities, *ḥayyiz*/*munākara*, solar-phase condition, and *qabūl* (reception); compute *al-mubtazz* via weighted testimonies (*shahādāt*) before interpreting life themes.
- **Combined / elections (*ikhtiyār*, §527):** For timing initiatives, place benefics illuminating the Ascendant, Moon, and topic significator while keeping malefics off key angles — Al-Bīrūnī explicitly defends elective mitigation as analogous to using shade and fans against summer heat.

---

## 4. Anti-Patterns, Limits & myAeon Boundaries

- **Anti-blending discipline:** Never flatten Greek, Persian, Arabic, and Hindu variants into a single silent default; label which tradition a term, dignity rank, or degree rule belongs to.
- **OCR caveat:** Do not quote or compute numeric orb values from the degraded §§436–437 OCR table.
- **API compatibility (`myAeon` `/agent/*`):**
  - **High:** Tropical geocentric positions, *via combusta*, cazimi/combustion, lunar phase, planet-to-planet aspects (noting 6° is tighter than classical moiety orbs).
  - **Birth-time gate:** On London-noon snapshots (`unknown` time), disable *ḥayyiz* above/below-horizon tests, *sālkhudāh* angularity, *haylāj*/*kadkhudāh*, *ikhtiyār* cardines, and Lot of Fortune (*sihām*).
  - **Sidereal note:** Ignore Hindu sidereal branches (§376, §384, §454) unless a user explicitly supplies an ayanamsa.
- **Stop lines:** *Haylāj*/*kadkhudāh* longevity math and bodily/disease sign lists (§370+) remain strictly historical and non-diagnostic.
