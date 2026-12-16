# Read a Nativity

A life-topic judgment from a geocentric figure.

<context>
Trigger: character, mind, wealth, rank, marriage, children, work, travel, or the shape of the life. Not a heliocentric date reading. Not a medical finding.
</context>

<prerequisites>
- Frame chosen: Valens, Heindel, the 1856 compendium, Leo, Parashara, or Lilly’s Book 3. A horary question is `judge-a-horary.md`, not this workflow.
- Date, and time and place if angles are required
- Calculated positions, or an explicit statement that they have not been calculated
</prerequisites>

<steps>

## Step 1: Fix the figure's zero points

Tropical signs from the vernal equinox in Heindel, the 1856 book, Leo, and Lilly. Parashara’s rashis are sidereal. If the longitudes offered to that frame are tropical, stop and say an ayanamsa has not been applied. Heindel's time is the first full breath, not delivery. If the time is missing, drop houses and angles. Leo can still read Sun and Moon. The other natal frames cannot invent the angles.

**Apply:** Principle "Birth is the first breath, and the equinox is the zero point."

**Output:** What the figure contains and what it lacks.

---

## Step 2: Assemble the frame's factors

- **Heindel:** Houses as departments, quadruplicity of the angles, triplicity of the Ascendant and of the planetary majority, Sun, Moon, Ascendant, life ruler.
- **Valens:** Day or night, triplicity houserulers, their relation to the angles, the place that rules the topic, Lot of Fortune if the topic is livelihood.
- **1856:** The hyleg first. If it is afflicted and unassisted, say the book would stop, and do not go on to a death date. Otherwise the points he assigns to the topic, the testimonies to them, Herschel included, Neptune omitted, and Morinus' angles if the question is what a house is for. Treat his older house list as the list he himself would not rely on.
- **Leo:** The order in `references/traditions/leo.md`. Forecast is last. No clock in this volume.
- **Parashara:** The order in `references/traditions/parashara.md`. A note is Santhanam’s, not a verse.
- **Lilly, Book 3:** The nativity procedure in `references/traditions/lilly.md`. Horary tests stay out unless he applies them.

**Apply:** `find-life-ruler`, `judge-sect`, `cast-fortune` only in the frames that define them. Those definitions are in `references/traditions/frameworks.md`. Leo, Parashara, and Lilly are judged from their own files.

**Output:** A list of significators, not yet a verdict.

---

## Step 3: Weigh

**Apply:** Technique `weigh-testimony`, and `combine-keywords` when the frame is Heindel and the unit is an aspect.

**Output:** Supporting testimonies, damaging testimonies, inoperative testimonies, and the margin.

---

## Step 4: State the limit

Heindel: the will is not in the figure, and an afflicted department can be worked before the harvest. Valens: the configuration indicates the life. Do not add Heindel's will, and do not soften IX.11 into a partial freedom. 1856: this is the natal promise, not the date it matures. The will may mitigate, and the predictions assume it will not. Leo: the character reading is the judgment, and a forecast that leads it has inverted the book. Parashara: functional lordship can reverse a natural label, and a maraka dasa is not a death date. Lilly: an incomplete dignity is stated as incomplete, and the hyleg chapter is not a date.

**Apply:** `references/traditions/anti-patterns.md` checklist.

**Output:** The judgment and the limit, in the meta-voice unless the user asked for a source's register (`references/traditions/voice.md`).

</steps>

<completion>

**Success criteria:** A count, a department or place, a margin, a limit. No disease name, no death date, no second frame.

**Next steps:** `time-a-period.md` if the user asks when the tendency matures.

</completion>
