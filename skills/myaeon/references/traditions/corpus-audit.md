# Astrological Corpus Extraction & OCR Audit (Google Drive Import)

Audit of the 13 unique classical and modern texts imported from the user's `astrological` Google Drive folder (19 files total; 6 duplicate PDFs skipped in favor of cleaner EPUBs where both existed). Total extracted raw text: **1,037,030 words** across 12 readable/OCR'd files + 1 encrypted image scan.

---

## 1. Corpus Disposition Table

| # | Work & Edition | Format Used | Words | OCR / Quality | Status in `myAeon` Skill |
|---|---|---|---|---|---|
| 1 | **Ptolemy**, *Tetrabiblos* (F. E. Robbins, Loeb 1940) | `.epub` | 69,287 | Clean modern text | Extracted → [`ptolemy.md`](ptolemy.md) |
| 2 | **Ptolemy**, *Tetrabiblos* (J. M. Ashmand, 1822 / 1900) | `.epub` | 87,161 | Clean (notes inject Placidus/Kepler) | Extracted & separated → [`ptolemy.md`](ptolemy.md) |
| 3 | **Al-Bīrūnī**, *Kitāb al-Tafhīm* (Ramsay Wright, 1934, §§347–530) | `.pdf` | 37,019 | Prose 85–90%; §§436–437 orb digits degraded | Extracted w/ OCR warning → [`albiruni.md`](albiruni.md) |
| 4 | **Guido Bonatti**, *Anima Astrologiae* (Coley 1676 / Serjeant 1886, + Cardan) | `.epub` | 56,131 | High legibility; chunks alpha-sorted | Extracted → [`bonatti-dariot-gadbury.md`](bonatti-dariot-gadbury.md) |
| 5 | **Claude Dariot**, *Introduction to the Judgement of the Starres* (1598) | `.pdf` | 46,317 | Low-mod blackletter OCR (`ſ`→`f`); tables unreliable | Extracted (prose) → [`bonatti-dariot-gadbury.md`](bonatti-dariot-gadbury.md) |
| 6 | **John Gadbury**, *Doctrine of Nativities* (1658) | `.epub` | 262,677 | Mod-high prose; tables degraded; alpha-sorted | Extracted → [`bonatti-dariot-gadbury.md`](bonatti-dariot-gadbury.md) |
| 7 | **Nilakantha**, *Prashna Tantra* (Tajaka horary) | `.epub` | 16,691 | **Clean** (0% non-ASCII, 0 low-acc flags) | Extracted → [`prashna-tantra.md`](prashna-tantra.md) |
| 8 | **Charles E. O. Carter**, *Some Principles of Horoscopic Delineation* (post-1930) | `.epub` | 27,607 | Readable prose; 25% pages glyph-noisy | Extracted → [`carter-sepharial.md`](carter-sepharial.md) |
| 9 | **Sepharial**, *How to Make and Read Your Own Horoscope* (1920) | `.epub` | 39,178 | **Clean** (Unicode glyphs intact) | Extracted → [`carter-sepharial.md`](carter-sepharial.md) |
| 10 | **Max & Augusta Foss Heindel**, *The Message of the Stars* (1918, 3rd ed.) | `.epub` | 169,794 | IA OCR (~26–29% flag; prose readable, glyphs noisy) | Verified vs. existing [`frameworks.md`](frameworks.md) (delta below) |
| 11 | **Varāhamihira**, *Brihat Samhita* (Chidambaram Iyer, 1884) | `.epub` | 163,664 | **UNUSABLE OCR** (Devanagari model, avg 39.1%) | **Quarantined — Re-OCR required** |
| 12 | **Panakkattu Nambudiri**, *Prasna Marga* (1926 ed.) | `.epub` | 61,504 | **UNUSABLE OCR** (Telugu model, avg 25.7%) | **Quarantined — Re-OCR required** |
| 13 | **Varāhamihira**, *Panchasiddhantika* (Thibaut, 1889) | `.pdf` | 0 | **No text layer** (350-page RC4-encrypted TIFF scan) | **Quarantined — OCR/unencrypted copy required** |

---

## 2. Heindel (1918, 3rd Ed.) Delta vs. Existing `frameworks.md`

Existing [`frameworks.md`](frameworks.md) already covers Heindel's `three-factors`, `angular-ray`, `house-groups`, `quadruplicity`, `triplicity-temperament`, `star-natures`, `planetary-octaves`, `planetary-powers`, `amenability`, `clock-of-destiny`, `adjusted-calculation-date`, `life-ruler`, `lucky-star`, and `law-of-correspondences`.

The 1918 3rd edition **confirms** Heindel's explicit hesitation that Neptune's full effects were not yet systematically observed (Ch. XXIX, p. 568), and adds these notable structural details not previously highlighted:
- **Ch. XXVIII — "An Important Warning" (pp. 529–539):** Heindel's sharpest ethical rule — never tell a reader a discouraging health verdict, never self-diagnose, and never predict a death date.
- **Ch. XXVII — *Increasing or Decreasing Moon* (pp. 521–527):** Explicit waxing/waning framing tied directly to New Moons and transits.
- **Ch. XX–XXI — Topical Checklists:** *Your Luck in Life* (health, social/financial, vocation) and *Marriage and Offspring*.
- **Ch. XXIX — *The Ductless Glands* (pp. 568–578):** Historical esoteric endocrine correspondences — strictly **non-diagnostic** in myAeon.
- **Ch. XXX — *36 Example Horoscopes*:** Historical case studies containing outdated framing; do not reproduce labels clinically or judgmentally.

---

## 3. Quarantined Sources (Zero Fabrication Policy)

Consistent with `myAeon`'s [`anti-patterns.md`](anti-patterns.md) (`ocr-from-memory`), **no operational rules** have been extracted from:
- **`brihat-samhita-chidambaram-iyer-1884.epub`** — English text decoded with a Devanagari OCR engine (`216,807` Devanagari chars; 0 literal hits for `Chapter`, `Varahamihira`, `Samhita`, `Lagna`, `Nakshatra`). Re-OCR the PDF with an English model or supply a clean edition.
- **`prasna-marga-1926.epub`** — Decoded with a Telugu OCR engine (`164,190` Telugu chars; avg 25.7% accuracy). Supply a clean English translation or re-OCR with matching language model.
- **`panchasiddhantika-thibaut-1889.pdf`** — 350-page RC4-encrypted TIFF image scan (`print:no copy:no`), 0 extractable words. Supply an unencrypted OCR'd edition if astronomical Siddhanta rules are wanted later.
