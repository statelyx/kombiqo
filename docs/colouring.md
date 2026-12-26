# Colours that suit the person

Profil → "Sana yakışan renkler". `src/colouring.ts` decides, `src/colour-page.tsx` asks and shows, `src/likeness.tsx` draws the face with the cloth. Not to be confused with `src/palettes.ts`, the colours of the app itself.

## How it works
1. The person picks skin, eyes and hair from samples. "Örtülü" and "Saçsız" are answers like any other.
2. Three pairs of cloth, one warm and one cool of similar depth. The person says in which one the face looks livelier. Optionally with their own photo behind the cloth. The page does not say which side is warm.
3. `readingOf` makes two numbers: `warm` (-1 to 1; the comparison weighs most, then the eyes, red hair a little) and `contrast` (how far hair and skin are apart). `suits` scores each of the shades in `SHADES`; `shadeOf` finds the shade of a garment from its colour name and hex.

The app never reads skin colour from a photo: light bulbs and phone cameras change it too much. It never tints the face either, only the cloth differs.

## In outfits
`flatter` in `src/stylist.ts` adds at most a few points for the top, dress, layer and coat. Trousers, shoes and bags do not count. It chooses between good outfits and never brings back a plain one (`tests/colouring.test.ts`). The switch "Kombinlerimde gözet" stores `off`; without answers nothing changes.

## What is known, read on 26 December 2026
- Perrett and Sprengelmeyer 2021, i-Perception 12(6), PMC8597069: about 170 people chose clothing colours for photos. Blue was chosen more for fair faces, orange-red more for tanned ones. The two groups also differed in eye colour.
- The follow-up of October 2023 (University of St Andrews, "Eye color is more important than skin color for clothing color aesthetics"): when skin was changed digitally the choices stayed the same; when eyes were swapped they followed the eyes. Blue for light eyes, orange and red for dark eyes. That is why eyes count here and skin on its own does not. Read through the university's news page, not the full paper.
- Both used only White women's faces. Nothing is known from them about men or other skin colours.
- Contrast (dark hair with light skin wears strong contrast, close tones wear soft ones) is stylists' experience: permanentstyle.com "Dressing for complexion and skin colour", thevou.com "What colour clothing looks best on you". They contradict each other on dark skin with dark hair, so `contrast` is 0 there.
- No independent test of the "colour season" method was found, so the app does not name seasons.

## Words
Always a suggestion: "sana yakın", "yüzünden uzakta dene". Never "yakışmaz" or "bilimsel". The result page says what the research does and does not show; keep that text true when the rules change.
