# The stylist

`src/stylist.ts` decides which pieces belong together and says why. It runs on the phone: no key, no quota, nothing leaves the device.

## How an outfit is judged
1. `traits()` reads each piece: kind (from name and product type), fabric, volume, how dressy it is, how warm it is.
2. `clash()` throws out pairs that do not work: leggings with nothing over them, joggers with dress shoes, two denims of the same shade.
3. `unwearable()` throws out pieces for the weather. Without a forecast the usual temperature of the month is used.
4. `DIRECTIONS` holds the named looks (old money, quiet luxury, street, hip hop, gorpcore, model off-duty...). Each has formulas: kinds, coat, palette, volume, number of fabrics. An outfit that fits a formula takes its name and sentence.
5. Colour, shape, comfort and the person's own taste add to the score.
6. `everyday()` pushes down the outfit nobody needs an app for (plain tee, blue jeans, short jacket, white sneakers). If the wardrobe has nothing else it is shown as "Güvenli seçim" with advice on what would lift it.

`Outfit.reason` is shown as it is: one sentence why it works, one on how to wear it.

## Adding a look
Add an entry to `DIRECTIONS` with a stable `id` (people's choices are stored by id in `preferences.directions`). Looks with `for: 'Kadın'` are named only for a women's wardrobe. Check with `tests/stylist.test.ts` and read real results before shipping.

## Week and trip
- `dailyOutfits(data, now, forecast, days, { wanted })`: no outfit twice in the week, no top two days in a row. `wanted: true` adds pieces the person is thinking of buying (`Garment.wanted`).
- `tripOutfits(data, trip, forecast)` in `src/trip.ts`: shoes and coats are used again, tops change. Days outside the forecast use `src/places.ts` and are marked `source: 'climate'`; the screen must say that this is an average, not a forecast.

## Where the climate numbers come from
NOAA GHCN-Daily and Global Summary of the Day, station files on NOAA's public buckets, daily minimum, maximum and rain averaged per month (2006-2025; Batum 1991-2014). The nearest usable station is named behind each line. Wet days are left out where the station has fewer than 250 rain days on record for a month.

## Where the style rules come from
Read in December 2026, rules written in our own words: Who What Wear (winter outfit formulas 2026, elevated winter outfits, style personalities), On Point Fresh (types of aesthetics, old money), Lady Refines (leggings in winter: long coat, knee boots), SheerLuxe (sandwich dressing), Ape to Gentleman (men's winter), mylook.com.de (streetwear proportions), Stay Hard (hip hop). Update the list when styles move on.
