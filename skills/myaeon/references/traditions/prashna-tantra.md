# Sri Neelakanta — *Prashna Tantra* (Tajaka Horary & Ingress Bridge)

**Source:** *Prashna Tantra* by Sri Neelakanta (16th c. CE Tajaka master, author of *Tajaka Neelakanthi*). English translation in the Drive corpus (`prashna-tantra.epub`, 4 chapters, 38 numbered pages, **16,691 words, clean extraction, 0% non-ASCII, 0 low-accuracy flags**).

> **Double Boundary Rule:**
> 1. **Prashna (Horary) vs. Nativity:** *Prashna Tantra* judges a **single, concrete, time-stamped question chart** — never a birth chart. Do not apply horary *Ithasala*, *Musaripha*, insincerity checks, or *Kalapinda* clocks to natal charts or synthetic London-noon snapshots.
> 2. **Sidereal vs. Tropical:** Sign rulerships, exaltations, *Navamsa*, *Drekkana*, and *Mesha Sankranti* (Aries solar ingress) are **Sidereal (*Nirayana*)** and require an explicitly declared ayanamsa offset before converting myAeon Tropical longitudes. **Exception (zodiac-invariant):** Tajaka *aspect angles*, planetary *deeptamsha* orbs, and *applying vs. separating* relative speeds (*Ithasala*, *Musaripha*, *Nakta*, *Yamaya*) depend only on longitude differences and speeds, so the *geometry* is identical in Tropical and Sidereal!

---

## 1. Structure (4 Chapters)

- **Ch. 1 — Uses of Horary Astrology:** Query sincerity check (vv.1–4), assigning reference points for multiple queries (vv.5–6), 10 planetary *avasthas* (vv.7–10), general success scale (¼–Full), house significations.
- **Ch. 2 — Bhava Prasna (130 vv.):** House-by-house horary rules (1st–12th).
- **Ch. 3 — Special Questions (191 vv.):** Specific topic templates (quarantining death, medical diagnosis, theft-guilt, and fetal outcomes).
- **Ch. 4 — Miscellaneous Matters (61 vv.):** *Seed–Flower–Fruit–Taste* hierarchy, *Kalapinda* / *Gunaka* timing (vv.15–20), phonetic *Lagna* option, *Mesha Sankranti* (Aries solar ingress) → natal *Bhava* bridge (vv.43–48), Tajaka aspect strengths & orbs (vv.49–53), core Tajaka yogas (vv.54–61).

---

## 2. Named Frameworks & Tajaka Mechanics

1. **Seed–Flower–Fruit–Taste Hierarchy (Ch. 4, v.10):**
   - **Moon** = *seed* (root impulse; without Moon's aspect, yoga potential diminishes).
   - **Ascendant (*Lagna*)** = *flower* (present manifestation).
   - ***Navamsa* Ascendant** = *fruit* (actual outcome; requires sidereal conversion).
   - **House (*Bhava*)** = *taste* (quality of experience).
2. **Tajaka Aspect Strengths & Polarity (Ch. 4, vv.49–51):**
   - **5th / 9th (trine):** 75% strength — *openly friendly*.
   - **3rd / 11th (sextile):** 40% (3rd) / 10% (11th) — *secretly friendly*.
   - **4th / 10th (square):** 75% strength — *unfavorable / friction*.
   - **1st / 7th (conjunction / opposition):** 100% strength — *secretly hostile / pressurized*.
3. **Planetary Orbs (*Deeptamshas*, Ch. 4, vv.52–53):**
   - Sun **15°**, Moon **12°**, Mars **8°**, Mercury **7°**, Jupiter **9°**, Venus **7°**, Saturn **9°** (default 12°).
4. **Core Tajaka Yogas (Ch. 4, vv.54–61):**
   - ***Ithasala* (applying):** Faster planet is *behind* (lesser longitude) a slower planet *ahead* (greater longitude) within orb → emerging/future development.
   - ***Muthasila* (complete *Ithasala*):** Exact/tight *Ithasala* (within 1′ or 30″).
   - ***Easarapha* / *Musaripha* (separating):** Faster planet has *passed* the slower planet by ~1°+ → receding/past context.
   - ***Nakta* (translation by faster planet):** Two significators lack mutual aspect, but a third *faster* planet aspects both and bridges them (intermediary/messenger).
   - ***Yamaya* (collection by slower planet):** Two significators lack mutual aspect, but a *slower* planet aspects both and collects them.
   - ***Kamboola*:** *Ithasala* between two planets while the **Moon** is simultaneously in *Ithasala* with one of them (exalted, mediocre, or debilitated varieties).
5. **Past / Present / Future Diagnostic (Ch. 2, v.3):** Contact with Lagna lord in *Musaripha* = **past**, **conjunction** = **present**, ***Ithasala*** = **future**.
6. **Degrees of Success Scale (Ch. 1, vv.5–8; Ch. 4, vv.13–14):** **¼** (no lord/benefic aspect on Lagna) → **½** (lord aspected by benefics) → **¾** (even one benefic aspects Lagna/lord) → **Full / 1** (Lagna aspected by lord + unafflicted Moon + benefics).
7. **Ten Planetary *Avasthas* (Ch. 1, vv.7–10):** *Deeptha*, *Deena*, *Swastha*, *Muditha*, *Suptha*, *Nipeeditha*, *Mushita*, *Pariheena*, *Suveerya*, *Athiveerya*.
8. **Solar Ingress (*Mesha Sankranti*) → Natal Bridge (Ch. 4, vv.43–48):** Places the annual Aries solar ingress Ascendant onto the individual's birth *Bhava* to flag the year's active house theme (*requires declared sidereal ayanamsa*).

---

## 3. Timing Clock: *Kalapinda* / *Gunaka* (Ch. 4, vv.15–20)

- Convert Lagna longitude (from 0° sidereal Aries) into arc-minutes = `Kalapinda`.
- Multiply by equinoctial shadow at query moment; divide by `7` → remainder selects planet (`1=Sun`…`7=Saturn`).
- Multiply `Kalapinda` by that planet's *Gunaka* (`Sun=5, Moon=21, Mars=14, Mercury=9, Jupiter=8, Venus=11, Saturn=11`); divide by cumulative *Gunaka* sum → remainder `y`.
- Subtract *Gunakas* from Sun onward to identify the *rising planet*.
- Unit of `y`: Sun/Mars = **days**, Moon/Venus = **fortnights**, Jupiter = **months**, Mercury = **half-years**, Saturn = **years**.
- *Note:* Treat only as a historical horary timing clock when exact sidereal Lagna & shadow inputs are provided externally.

---

## 4. Mandatory myAeon Exclusions

Strictly **exclude** from user-facing outputs:
- Caste/*varna* mappings of planets and houses (Ch. 1, vv.11–19).
- Death/longevity verdicts and missing-person dead/alive declarations (Ch. 2–3).
- Medical diagnoses and treatment efficacy claims (Ch. 2, v.46; Ch. 3, vv.56–67).
- Gendered/sexual purity judgments, theft accusations, and fetal outcome predictions (Ch. 2, vv.72–74; Ch. 3, v.120; Ch. 4, vv.35–40).
