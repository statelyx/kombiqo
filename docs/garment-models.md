# Garment recognition on the phone

Two networks ship in `modules/kombiqo-cutout/ios/Models` (20 MB together). They run with Core ML; no photo leaves the phone.

| File | Does | Made from |
| --- | --- | --- |
| `clothes.garmentmodel` (8 MB) | Marks clothing in a 256 x 256 photo of a person | Google MediaPipe `selfie_multiclass_256x256`, Apache 2.0, clothing channel only |
| `kinds.garmentmodel` (12 MB) | Tells 28 kinds of garment apart in a 224 x 224 crop | EfficientNetV2-B0 (Keras, Apache 2.0) with a last layer trained for Kombiqo on 13,000 garment crops from Open Images V7 (images CC BY 2.0, annotations CC BY 4.0) |

Measured on 2,274 crops kept out of the training: the category (tops, bottoms, outerwear, shoes, dresses, bags, accessories) was right for 87%, the exact kind for 69%. Shoes, bags and accessories are above 93%; dresses (71%), tops and outerwear (78% each) are mixed up most often. The labels in Open Images are themselves imperfect.

- `GarmentMask.swift` turns the clothing cells into one garment: it drops loose pieces and splits upper from lower at the row near the hips where the colour changes most. Hips and the outline of the person come from Vision.
- When no person is in the photo, Vision's foreground mask cuts the garment out. The clothing network is only the fallback.
- `src/analysis-domain.ts` maps kinds to category, product type and name, and names the colour. What the user entered is never overwritten.
- `modules/kombiqo-cutout/check` runs on Codemagic before the build and compares both networks with the numbers they gave when they were made.
- The files are Core ML `.mlmodel` under another extension, so Xcode copies them unchanged; the app compiles them at first use.
