# The stylist

`src/stylist.ts` decides which pieces belong together and says why. It runs on the phone: no key, no quota, nothing leaves the device.

## How an outfit is judged
1. `traits()` reads each piece: kind (from name and product type), fabric, volume, how dressy it is, how warm it is.
2. `clash()` throws out pairs that do not work: leggings with nothing over them, joggers with dress shoes, two denims of the same shade.
3. `unwearable()` throws out pieces for the weather. Without a forecast the usual temperature of the month is used.
4. `src/style-library.ts` holds the knowledge: `DIRECTIONS` (named looks), `MOMENTS` (rain, airport, date night, seasons: situations any look can meet), `STRONG` (pieces with a loud voice, such as check shirts or cowboy boots, and the looks they belong to) and `SUBJECTS` (the fifty subjects the owner asked for, each tied to a look or a moment) and `EVERYDAY` (styles and occasions of ordinary life beyond them). Each look has formulas (kinds, shoes, coat, cut, volume, fabrics, sometimes palette: colour is only one of the conditions and many looks have none) and `core`/`prize`: the pieces people know the look by, which come first among outfits that fit. An outfit that fits a formula takes its name and sentence. A look the person chose but cannot make is never named; `missingFor()` says which piece would open it.
   A shirt under a vest or knit, or a tee under a cardigan or open check shirt, is `Slots.under`; such an outfit has two pieces from Üstler, the visible one first.
   A moment's sentence is shown only when the outfit keeps its promise (`sign`, `under`).
5. Colour, shape, comfort and the person's own taste add to the score. So do colours that suit the person's face, a little (`flatter`, see `docs/colouring.md`).
6. `everyday()` pushes down the outfit nobody needs an app for (plain tee, blue jeans, short jacket, white sneakers). If the wardrobe has nothing else it is shown as "Güvenli seçim" with advice on what would lift it.

`Outfit.reason` is shown as it is: one sentence why it works, one on how to wear it.

### The current standard (December 2026)

The user rejected ready-made outfits of three plain pieces. Capsules and suggestions now follow the same rules:

- **Depth.** Below about 21° an outfit has something over or under the top (`depth`). On a warm day that layer is a shirt worn open over a tee.
- **A colour story.** `STORIES` lists the pairs that are pinned and copied now, such as dark red with grey, rust with ecru, butter yellow with blue, blue with chocolate brown. Black, grey and white alone lose points.
- **The shoes answer.** A shoe that repeats a colour of the clothes gains, a black shoe under brown clothes loses, oxblood leather counts as neutral. Running shoes never meet pleated trousers.
- **Weather.** Loafers and leather jackets step back below 6°, coats step back from 16°.
- **Work.** Street looks step back for `İş` unless the person chose them.
- **One bag** is added when the person owns one that goes with the shoes or the clothes.
- **Variety.** The same shoes, trousers or look name cost more each time they come back.

Every capsule in `src/capsules.ts` has at least four pieces, two fabrics and a note on how to wear it. `tests/capsules.test.ts` and "current outfit standard" in `tests/stylist.test.ts` guard this.

- **No uniforms.** On 26 December the user was shown a black leather jacket, grey knit, blue jeans and black Chelsea boots, and rejected it as they had rejected the tee version the day before. The old check (`everyday`) knew only the tee and let boots pass. `interest` now counts what there is to look at: a colour beyond black, white, grey and denim, a print, a visible layer, a long line, a wide cut, a rich fabric, a matching set. Below two (0.5 in the heat) the outfit has no look name and is used only when the wardrobe offers nothing else. A look chosen by name is exempt.
- **Honest advice.** `howToWear` and the lines in the library mention only pieces that are in the outfit; a test checks this.

Pinterest was looked at on 27 December 2026 (searches "winter outfit men / women", "leather jacket", "spring" and "summer", each with "flat lay"). Common there: brown as the main colour next to grey, ecru and washed black; ecru knits with black jeans; olive with beige; wide trousers; short brown suede and wool jackets. No picture was saved.

Sources read for this: apetogentleman.com (men's autumn and winter colour combinations), whowhatwear.com (winter 2026 outfit formulas, Pinterest outfits, 2027 trends), fashionunited.com (Pinterest Predicts 2027), purewow.com (winter colour combinations), mrporter.com (tonal brown), hm.com (autumn men, winter women), theeverygirl.com (Pinterest winter outfits). Instagram was not opened.

## Adding a look
Add an entry to `DIRECTIONS` in `src/style-library.ts` with a stable `id` (people's choices are stored by id in `preferences.directions`). `for` limits a look to a women's or men's wardrobe. `marks` names what makes a look recognisable: without such a piece it is not called western or grunge. `tests/stylist.test.ts` dresses all fifty subjects and checks each against `RULES`, written apart from the library: add a line there too. No three subjects may get the same clothes. Read real results before shipping.

`recommend(..., { moment: 'yagmur' })` dresses for a moment.

## Week and trip
- `dailyOutfits(data, now, forecast, days, { wanted })`: no outfit twice in the week, no top two days in a row. `wanted: true` adds pieces the person is thinking of buying (`Garment.wanted`).
- `tripOutfits(data, trip, forecast)` in `src/trip.ts`: shoes and coats are used again, tops change. Days outside the forecast use `src/places.ts` and are marked `source: 'climate'`; the screen must say that this is an average, not a forecast.

## Where the climate numbers come from
NOAA GHCN-Daily and Global Summary of the Day, station files on NOAA's public buckets, daily minimum, maximum and rain averaged per month (2006-2025; Batum 1991-2014). The nearest usable station is named behind each line. Wet days are left out where the station has fewer than 250 rain days on record for a month.

## Where the style rules come from
Read on 25 December 2026. The rules are written in our own words; no picture, brand look or personal name is in the app.

| Subject | Read |
| --- | --- |
| Winter, layering | whowhatwear.com: best-winter-outfit-formulas-2026, elevated-winter-outfit-ideas-2027, non-basic-winter-outfit-ideas-2026; ladyrefines.com winter-outfits-with-leggings; sheerluxe.com sandwich dressing; apetogentleman.com mens-winter-fashion |
| Spring, between seasons | whowhatwear.com: capsule-wardrobe-for-spring, spring-summer-transitional-outfits-2026 |
| Linen, summer in Europe, resort | fashionbeans.com best-linen-pants-outfit-mens-summer-style-ideas; whowhatwear.com european-summer-outfits-2026 |
| Rain, airport, coffee, evening, concert | womanandhome.com rainy-day-outfit-ideas; whowhatwear.com: the-art-of-airport-style, coffee-date-outfits, date-night-outfits, what-to-wear-to-a-concert |
| Old money, quiet luxury, Parisian | onpointfresh.com old-money-aesthetic; whowhatwear.com: quiet-luxury-outfits, parisian-winter-outfits-2026 |
| Smart and business casual, blazer, white sneakers | apetogentleman.com mens-modern-smart-casual; whowhatwear.com business-casual-outfits-for-women; thezoereport.com oversized blazer; dmarge.com how-to-wear-white-sneakers |
| Dark academia, grandpa, coastal, clean girl, Scandi, soft boy | fashionbeans.com dark-academia-fashion; themodestman.com eclectic-grandpa-style; womanandhome.com coastal-grandmother-trend; thredup.com clean-girl-aesthetic; whowhatwear.com scandi-girl-outfits-2026; thefashionisto.com soft boy |
| All black, monochrome | apetogentleman.com mens-all-black-outfits; whowhatwear.com how-to-wear-tonal-colors |
| Street, cold weather street, baggy, skater, vintage, hip hop | mylook.com.de streetwear guide; stayhard.com hip hop; fashionbeans.com how-to-wear-puffer-jacket; levi.com how-to-style-baggy-jeans; thefashionisto.com: skater-style, 1990s-fashion-men |
| Gorpcore, techwear, workwear, biker, athleisure | apetogentleman.com: gorpcore-trend, techwear-mens-fashion-guide; fashionbeans.com mens-workwear-fashion-trend; thefashionisto.com biker-outfits-men; marieclaire.com athleisure-outfits |
| 90s minimalist, grunge, Y2K, 80s, 70s, western | whowhatwear.com: 90s-minimalist-capsule-wardrobe, y2k-outfits, easy-80s-outfits, 70s-outfits; tapstitch.com 90s-grunge-fashion; levi.com cowboy-core-styling-guide |
| Coquette, balletcore, cottagecore | whowhatwear.com coquette-aesthetic; brit.co balletcore-trend; thredup.com cottagecore-outfits |
| How well-dressed men and women online put things together | whowhatwear.com: european-outfit-formulas-fall-2026, cool-outfits-2026, older-fashion-bloggers, stylish-mens-outfits; themanual.com mens-fashion-influencers-to-follow; menswearonline.co.uk 25-best-smart-casual-mens-style-influencers; marieclaire.co.uk best-fashion-influencers-to-follow |

| Everyday styles and dress codes (casual, business formal, cocktail, wedding, interview) | thefashionisto.com dress-code-types-men; theknot.com cocktail-wedding-attire |
| Oxford, preppy, city boy | realmenrealstyle.com ivy-style-guide; snkrdunk.com tokyo city boy |
| Military, nautical, double denim | thefashionisto.com: military-style, nautical-style-men; fashionbeans.com the-new-rules-of-double-denim |
| Tennis, retro sneakers, chunky loafers, hiking boots | gymshark.com tenniscore; whowhatwear.com: suede-trainers-outfits, what-to-wear-with-chunky-loafers; mrporter.com three ways to wear hiking boots |
| Punk, gothic | whowhatwear.com/uk punk-fashion-trend-2019; thefashionisto.com gothic-style-men |
| Modest dressing | trendyol.com tesettür kombin önerileri; whowhatwear.com modest-fashion |

Not looked at: Instagram itself (needs a signed-in browser). What the articles say about people who dress well online went in only as general rules: relaxed but neat cuts, suede loafers and chelsea boots, a hoodie under a tailored coat, knit under a blazer, one colour from head to toe, one surprising piece in a calm outfit.

## Product types
`SUBTYPES` in `src/wardrobe-tools.ts` lists them. `typeOf(item)` gives the type to show and filter by: a "Siyah deri ceket" saved as plain "Ceket" counts as "Deri ceket". `typesIn(items, category)` gives the types present, for filter buttons. The studio Worker does not know the newer names; `NEAREST` in `src/press-domain.ts` maps them.
