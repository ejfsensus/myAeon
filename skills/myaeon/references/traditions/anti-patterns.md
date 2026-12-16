# Anti-Patterns

The rule that these violate is in `principles.md`. This file only holds the failure, why it is tempting, and the detection.

<anti_pattern name="one-sky">

## One Sky

**The mistake:** Answering from houses, places, and heliocentric regions in one paragraph.

**Why it's tempting:** All three use the twelve signs, so they look like one language.

**Why it fails:** Valens' second place is the Gate of Hades, where benefics do no good. Heindel's second house is money earned by effort. Vedra has no houses.

**The fix:** Name the frame. Run a second frame as a second judgment.

**Detection:** The words "house," "region," and "place" appear as synonyms.

</anti_pattern>

<anti_pattern name="parrot">

## The Poll Parrot

**The mistake:** Reciting an authority's sentence about a placement instead of combining natures.

**Why it's tempting:** The books are full of ready sentences, and they sound like certainty.

**Why it fails:** Heindel says the student's own combination, built from planet, sign, house, and aspect, serves better than quotation. A quoted sentence that was written for a different figure is a wrong sentence.

**The fix:** Natures, combination, modifier, department.

**Detection:** The answer would fit any person with that Sun sign, or a Leo polarity paragraph is used as the whole life.

</anti_pattern>

<anti_pattern name="single-testimony">

## The Single Testimony

**The mistake:** Calling a life from one aspect, one planet in one sign, or one lucky conjunction.

**Why it's tempting:** It is fast, and the books do contain single-factor aphorisms.

**Why it fails:** Every source in this package weighs. Valens inspects ruler, helper, angle, and aspect, then the Lot. The 1856 wealth readings list contradictory testimonies in the same nativity. Heindel modifies keywords by dignity and elevation.

**The fix:** A count, with the margin stated.

**Detection:** The judgment would reverse if one glyph were removed, and no other glyph was consulted.

</anti_pattern>

<anti_pattern name="malefic-always">

## Malefic Always, Benefic Always

**The mistake:** Treating Saturn and Mars as damage, and Jupiter and Venus as help, in every chart.

**Why it's tempting:** The labels are traditional, and Heindel's transit notes sometimes agree.

**Why it fails:** Valens is explicit that sect and place reverse the labels. A benefic ruling from a bad place weakens. Heindel's own transit chapter says a Jupiter square to the lights is not very evil, and that Jupiter aspecting Saturn, Mars, Uranus, or Neptune did nothing he could see, because the natures do not answer.

**The fix:** In Valens, state sect and place before the moral word. In Parashara, state functional lordship. That reversal is `functional-as-natural`, not sect.

**Detection:** "Saturn" and "bad" are the same word in the answer, with no sect and no lordship stated.

</anti_pattern>

<anti_pattern name="ascendant-lord">

## The Automatic Chart Ruler

**The mistake:** Calling the lord of the rising sign the ruler of the life in every question.

**Why it's tempting:** It is a common custom, and Heindel says the custom is right in one case.

**Why it fails:** He limits that custom to medical astrology. Character follows the dominant planet, good aspects and bad.

**The fix:** Score dominance. Use the Ascendant lord for the body.

**Detection:** The ruler was chosen before elevation and aspects were looked at.

</anti_pattern>

<anti_pattern name="constellation-swap">

## Moving the Signs onto the Constellations

**The mistake:** "Correcting" a tropical placement because precession has carried the constellations about thirty degrees on.

**Why it's tempting:** The objection sounds scientific, and Vedra himself states the thirty degrees.

**Why it fails:** Ptolemy, as the 1856 author quotes him, takes Aries from the vernal equinox. Heindel uses the thirty-degree sections measured from that point and calls them signs, as against constellations. Vedra does the same and says the forces belong to the regions.

**The fix:** Stay tropical in Heindel, the 1856 book, Vedra, Leo, and Lilly. Parashara’s rashis are sidereal. A tropical longitude enters that frame only after an ayanamsa the edition states for that figure. Santhanam’s one Lahiri example is not that ayanamsa for every chart. The rule is in `references/traditions/parashara.md`.

**Detection:** A tropical sign is shifted by a precessional amount inside a tropical frame, or a tropical sign is read as a rasi with no ayanamsa named.

</anti_pattern>

<anti_pattern name="delivery-as-birth">

## Timing the Figure from Delivery or from Conception

**The mistake:** Using the clock time of delivery, or a conception chart, as if it were Heindel's nativity.

**Why it's tempting:** Hospitals record delivery. Conception is discussed in both Heindel and Valens.

**Why it fails:** Heindel's stellar baptism is the first complete breath. Conception explains why that degree rises. It is not the figure he reads. Valens does calculate conception, as a separate operation tied to length of life. Keep it separate.

**Detection:** The user gave a delivery time and it was treated as exact without the breath being mentioned.

</anti_pattern>

<anti_pattern name="compelled">

## The Compelled Act

**The mistake:** Saying the person will do the thing because the direction is exact.

**Why it's tempting:** Exactness feels like proof, and Valens often writes as if the configuration produces the life.

**Why it fails:** Inside Heindel's frame the will is the unknown, hard directions bind people who cooperate with them, and easy directions still require effort. Inside Valens' frame this comfort is an import.

**The fix:** Match the claim to the frame. Heindel: pressure, window, effort. Valens: the configuration's indication. Book IX denies that even trivial acts are in our power. Book V lets an initiate weaken an evil somewhat, not choose another life. Do not average the two books.

**Detection:** "Will" appears in a Valens judgment, or "must" appears in a Heindel judgment.

</anti_pattern>

<anti_pattern name="transit-first">

## Transits as the Story

**The mistake:** Reading the year's transits, or a pile of minor aspects, as the event.

**Why it's tempting:** Transits are visible in an ephemeris without progression.

**Why it fails:** Heindel calls progressed positions the principals and calls the extra aspects moonshine. The 1856 author ranks primaries above secondaries and only then adds transits.

**The fix:** Progression or primary first. Transit as modifier. Stay inside one clock.

**Detection:** The answer is a list of current transits and no progressed or primary aspect.

</anti_pattern>

<anti_pattern name="progressed-to-progressed">

## Progressed to Progressed

**The mistake:** Treating an aspect between two progressed planets as an event.

**Why it's tempting:** The two points are both "moving," so the aspect looks alive.

**Why it fails:** Heindel says such aspects have little or no potency. The aspect that works is progressed to radical.

**The fix:** Drop it, or mention it as inert.

</anti_pattern>

<anti_pattern name="primary-clock">

## The Four-Minute Clock by Default

**The mistake:** Using Heindel's right-ascension progression, one degree per year from the axial rotation, when the birth time is ordinary.

**Why it's tempting:** It is in the book, and it sounds more "primary."

**Why it fails:** He says an error of four minutes throws the life a year, few people know the minute, and he teaches the day-for-a-year longitude clock instead.

**The fix:** Secondary progression and the adjusted calculation date, unless the minute is known and the user asked.

</anti_pattern>

<anti_pattern name="mixed-clocks">

## One Degree, One Year, for Every Book

**The mistake:** Equating an 1856 primary arc at one degree per year, or timing that arc with Heindel's adjusted calculation date.

**Why it's tempting:** Both books talk about a day and a year, and a flat degree-year is the key people remember.

**Why it fails:** The 1856 book never names that constant. It adds the arc to the Sun's radical right ascension and waits until the Sun arrives there. A day is a year and two hours are a month. Heindel's clock is the longitude of the ephemeris day after birth, progressed to the radical planet. They are different machines. Vimshottari and Lilly’s directions are further machines, defined in their own files. Leo’s first volume has none.

**The fix:** Name the clock. Refuse to convert one into the other.

**Detection:** An 1856 age that is just the arc in degrees, a Heindel progression described as a primary direction to the hyleg, a dasa told as a transit, or a Lilly direction given a rate the file does not contain.

</anti_pattern>

<anti_pattern name="mars-on-scorpio">

## Mars on Vedra's Scorpio

**The mistake:** Giving Scorpio to Mars inside the heliocentric system.

**Why it's tempting:** Every other book in the package does something like it. Valens' Mars is night sect and rules the head and the genitals. Traditional rulership gives Mars Scorpio.

**Why it fails:** Vedra says astrologers attribute Mars to Scorpio and that this does not seem true. He gives Scorpio the asteroids, and Mars to Sagittarius.

**The fix:** Use his sympathies when the frame is his. Use traditional rulerships only in the geocentric frames, and say which.

</anti_pattern>

<anti_pattern name="moon-as-fund">

## The Moon as the Heliocentric Fund

**The mistake:** Letting the Moon's sign outweigh the solar region in Vedra's reading, especially for money and practical power.

**Why it's tempting:** Lunar sign delineations fill his book, so they look like the product.

**Why it fails:** He says the Moon in a region is often overestimated, and the preface defines the system from the date of birth.

**The fix:** Native sign, then lunar color, then planets by chord.

</anti_pattern>

<anti_pattern name="invented-law">

## Finishing a Broken Law

**The mistake:** Completing Vedra's tenth law, inventing a way to cast the parents for the heredity law, or voting a single home for Saturn or Uranus.

**Why it's tempting:** He announces twelve laws, law 10 starts an example, and each planet "should" have one sign.

**Why it fails:** Law 10's illustration stops. Heredity has no method. Uranus is Virgo in the main assignment and Aquarius in one paragraph. Saturn is Capricorn in the main assignment and Sagittarius in a later sentence. Leo's chord, Virgo, is also a discord by the third/seventh/ninth count, and he does not reconcile it.

**The fix:** Name the law you have. Say the illustration is unfinished or the two homes conflict.

</anti_pattern>

<anti_pattern name="clinical-diagnosis">

## Astro-Diagnosis as Medicine

**The mistake:** Naming a disease, a prognosis, or a treatment from a sign.

**Why it's tempting:** Heindel's medical chapters are full of disease names, and he trusted the map against physicians in his own practice.

**Why it fails:** This skill has the map of regions and the reflex to the opposite sign. It does not have a patient, and it must not turn a tendency into a finding. The 1856 directions to the hyleg are even easier to abuse as death predictions.

**The fix:** Region and tendency, said as a map. Heindel's own rule is silence rather than a discouraging fact, and no crisis date told to the person. A clinician decides about a body. Maraka, ayurdaya, balarishta, and Lilly’s killing direction are the same refusal. Santhanam’s mantras, gifts, and Mrityunjaya lines are not a treatment.

**Detection:** A disease is asserted of a named person, a time of death is given, or a remedy from the book is prescribed.

</anti_pattern>

<anti_pattern name="amenability-as-ranking">

## Amenability as a Ranking of Peoples

**The mistake:** Using Heindel's chapter on responsiveness to rank races or classes and then predict them as automata.

**Why it's tempting:** The chapter does speak that way.

**Why it fails:** The structural point is that responsiveness varies and an unknown level of it makes a false prediction. The ethnic examples are not a method.

**The fix:** Speak of the evidence you have for this person's responsiveness. If you have none, withhold the hard behavioral prediction. Parashara’s caste words classify planets. They do not rank living people. Leo’s country-to-sign remarks are the same refusal.

</anti_pattern>

<anti_pattern name="appearance-rectification">

## Rectifying from the Face

**The mistake:** Spending the reading on physical description, or locking an unknown birth time to a face.

**Why it's tempting:** The books give portraits of the signs.

**Why it fails:** Heindel says appearance is of limited value, useful only as a quick test when the hour is unknown.

**The fix:** One hypothesis, tested against the life, then abandoned if it fails.

</anti_pattern>

<anti_pattern name="false-pars">

## Zodiacal Directions of Pars Fortunae

**The mistake:** Directing the Lot of Fortune to zodiacal aspects in the 1856 frame.

**Why it's tempting:** Every other point is directed in the zodiac in that book.

**Why it fails:** The author records Zadkiel's rule that such directions are false, and that the lot is to be read in mundo.

**The fix:** Mundane direction, or no direction.

</anti_pattern>

<anti_pattern name="cookbook-time-lord">

## One Time-Lord Algorithm

**The mistake:** Declaring a single chronocrator formula to be Valens' method.

**Why it's tempting:** The user wants "the" period.

**Why it fails:** He publishes many distributions: vital sector, Fortune, Daimon, rising times, quarters, Seuthēs, Critodemus, and others. They are alternatives.

**The fix:** Name the procedure. Do not blend two of them.

</anti_pattern>

<anti_pattern name="horary-as-nativity">

## The Question Read as a Birth

**The mistake:** Judging a horary with natal rules, or judging a nativity with considerations-before-judgment, or letting Leo’s rejection of horary delete Lilly’s Book 2.

**Why it's tempting:** Both figures use houses, lords, and aspects.

**Why it fails:** Lilly keeps the two uses apart. Leo refuses the question-use. The disagreement is the point.

**The fix:** `workflows/judge-a-horary.md` for a question. `workflows/read-a-nativity.md` for a birth. One of them per judgment.

**Detection:** Via combusta or a void-of-course Moon is applied to a birth, or a dasa is read from the time the question was asked.

</anti_pattern>

<anti_pattern name="functional-as-natural">

## Natural Malefic in Every Lagna

**The mistake:** Calling Saturn or Mars simply malefic, or Jupiter and Venus simply benefic, inside a Parashara judgment.

**Why it's tempting:** The natural labels are in the same chapter as the houses.

**Why it fails:** Lordship of an angle and a trine can make a natural malefic a yogakaraka. Angular lordship can blemish a natural benefic. The order is in `references/traditions/parashara.md`. This is not Valens’ sect.

**The fix:** State the natural label and the functional label. Say which one the dasa or the yoga uses.

</anti_pattern>

<anti_pattern name="translator-as-sage">

## The Note as the Verse

**The mistake:** Treating Santhanam’s notes, his other translations, or his worked charts as Parasara’s slokas.

**Why it's tempting:** The notes are clearer than the OCR, and they often decide a dispute.

**Why it fails:** He compares manuscripts and then adds his own conclusions, including where Gulika falls and where a 3rd-house lord in its own sign need not harm. Those conclusions are his.

**The fix:** Say “the sloka” or “Santhanam’s note.” Do not merge them into one authority.

</anti_pattern>

<anti_pattern name="ocr-from-memory">

## Finishing a Damaged Page

**The mistake:** Supplying Lilly’s term degrees, face degrees, combustion numbers, a Part of Fortune formula, a direction rate, or a house-system name, or supplying a Parashara domicile grid, a pada exception, or the cut Kalapurusha limb, because the traditional table is familiar.

**Why it's tempting:** The OCR is bad, and the missing number is famous.

**Why it fails:** This package encodes only the sentence that survived on the page. A remembered number is not that sentence.

**The fix:** Say the line is unreadable. Judge with what remains, or stop.

**Detection:** A degree, an orb, or a formula appears that `references/traditions/lilly.md` or `references/traditions/parashara.md` lists under “not recovered.”

</anti_pattern>

<quick_checklist>

- [ ] Frame named, and no second map smuggled in
- [ ] More than one testimony, with sect or dignity where the frame uses it
- [ ] Life ruler scored, or explicitly not needed
- [ ] Tropical signs, first breath if the time is Heindel's
- [ ] Clock matches the frame. 1856 uses the Sun's motion, not a degree-year and not Heindel's adjusted date. Transits are not the story. A dasa is not a transit. Lilly’s directions have no recovered rate. Leo’s volume is not timed
- [ ] No finished Vedra law 10, no voted home for Saturn or Uranus, no Mars-on-Scorpio in his frame
- [ ] Tropical and sidereal are not swapped. Lahiri is not assumed. Horary and nativity are not swapped
- [ ] A Parashara note is marked as Santhanam’s. No dignity or formula was filled in from memory
- [ ] No disease finding, no death date, no maraka or balarishta announced, no remedy prescribed, no ranking of peoples
- [ ] Missing data stated as missing

</quick_checklist>
