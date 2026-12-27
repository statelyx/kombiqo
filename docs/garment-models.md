# Garment recognition on the phone

Two networks ship in `modules/kombiqo-cutout/ios/Models` (20 MB together). They run with Core ML; no photo leaves the phone.

| File | Does | Made from |
| --- | --- | --- |
| `clothes.garmentmodel` (8 MB) | Marks clothing, and shoes, in a 256 x 256 photo of a person | Google MediaPipe `selfie_multiclass_256x256`, Apache 2.0, the clothing and the "other things worn" channels |
| `kinds.garmentmodel` (12 MB) | Tells 29 kinds of garment apart in a 224 x 224 crop | EfficientNetV2-B0 (Keras, Apache 2.0) with a last layer trained for Kombiqo on 13,000 garment crops from Open Images V7 (images CC BY 2.0, annotations CC BY 4.0) |

Measured on 2,274 crops kept out of the training: the category (tops, bottoms, outerwear, shoes, dresses, bags, accessories) was right for 87%, the exact kind for 69%. Shoes, bags and accessories are above 93%; dresses (71%), tops and outerwear (78% each) are mixed up most often. The labels in Open Images are themselves imperfect.

- `GarmentMask.swift` turns the clothing cells into one garment: it drops loose pieces and splits upper from lower at the row near the hips where the colour changes most. Hips and the outline of the person come from Vision.
- When no person is in the photo, Vision's foreground mask cuts the garment out. The clothing network is only the fallback.
- `src/analysis-domain.ts` maps kinds to category, product type and name, and names the colour. What the user entered is never overwritten.
- `modules/kombiqo-cutout/check` runs on Codemagic before the build and compares both networks with the numbers they gave when they were made.
- The files are Core ML `.mlmodel` under another extension, so Xcode copies them unchanged; the app compiles them at first use.

## A whole outfit from one mirror photo

`readOutfit` returns an upper and a lower garment, or one dress, and the shoes. The place on the body settles the category; the network only picks the kind within it.

- The lower garment needs a visible knee, otherwise only a strip of it would be in the picture.
- Shoes are added only when they are clear: the person stands, both ankles are found, no shoe is cut off by the edge of the photo, each is at least 40 pixels long, the outline is at least 70% certain and the kinds network is at least 70% sure that it sees shoes. The network is asked at three distances and the best answer counts.
- Measured outside the phone on Open Images photos of standing people wearing labelled shoes, with MediaPipe in place of Vision for the joints: the rule is strict. It adds shoes in roughly one photo in five, and nearly everything it adds is a shoe. It stays quiet on dark, blurred and moving feet.
- The person sees all pieces before anything is saved. A piece the network hardly recognised starts unselected.

## Coat or puffer jacket

`palto` was split off from `mont` on 2026-12-26: only the last layer changed, by one straight line fitted on 410 photos sorted by eye (236 coats, 174 puffers and parkas; Open Images and a public set of clothes photographed at home). On photos kept out of the fit it was right about 94% of the time; naming a garment also depends on the kinds next to it, so a coat may still be called "dış giyim" and a short wool blazer "palto". Trench coats count as `palto`. The order of `GarmentModels.kinds` must match the network's 29 outputs. After any change to a network, recompute `check/expected.json`; the build compares it with what Core ML gives on the Mac.

## Groups, traits and names

The first `kinds` network called our own jumpers on a hanger tees, because it had mostly seen jumpers worn. Its backbone is unchanged; the last layer now gives plain scores for the 29 old kinds, 17 groups and 18 traits (sleeves, knit, pattern, material). `GarmentModels.read` turns them into shares: the group decides most, the old answer settles the kind within it. Trained on Open Images crops with Fashionpedia-style attributes (annotations CC BY 4.0, pictures CC BY 2.0), clothing-dataset (CC0) and our own garment pictures.

On 621 home photos by people whose photos were not used in training, 78 % get the right group (62 % before); jumpers 75 % (10 %), shirts 76 % (29 %). Of our 68 product pictures 65 are right when each is held out. Still weak: cardigans (27 %) and blazers in home photos (33 %).

`src/garment-name.ts` builds the name: shade, pattern or cut, fabric, kind. A trait counts only above a level where it was reliable. Pleats, cargo pockets and V-necks are not recognised and are never claimed; they come from a shop's own product name. The cut of trousers is measured on the cutout (`GarmentPixels.legs`), only when nobody wears them. `colorName` stays one of the 14 colours outfits work with.

Scripts: project files, `kiyafet-modeli/kazak/`.
