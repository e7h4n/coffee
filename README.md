# Daily Brew Log

Every coffee I brew, logged by [Coffee Watch](https://github.com/e7h4n/coffee-watch) and published at **https://e7h4n.github.io/coffee/**.

Each brew shows TDS, extraction yield, brew ratio and time, the pour and slurry-temperature curves (from Nov 10, 2026), and tasting notes in SCA vocabulary. Brews are grouped by day, can be filtered, and up to four can be compared side by side.

## Updating the site

1. Copy the Dropbox folder `Apps/CoffeeWatch` into `raw/` (it is git-ignored and never published), or pass its path directly. For roast curves, also copy `Apps/Cardputer Roast` to `raw/roasts/cardputer/` and `Apps/CoffeeWatch/Artisan 烘焙记录` to `raw/roasts/artisan/` (or pass that folder as the second argument).
2. Regenerate the public data:
   ```sh
   npm run sync                                  # reads ./raw
   npm run sync -- ~/Dropbox/Apps/CoffeeWatch    # or any folder
   npm run sync -- raw raw/roasts                # brews folder, then roasts folder
   ```
   The script lists brews that are not curated yet.
3. Add or adjust those brews in `catalog/brews.json` (and new coffees in `catalog/beans.json`), then run `npm run sync` again.
4. Optional: `npm run preview` serves the built site at http://127.0.0.1:4173/.
5. Commit and push to `main`. GitHub Actions builds `dist/` and deploys it to Pages.

No dependencies; Node 20 or newer.

## What gets published

Only normalized, curated fields: the brew date and its cup number that day (no clock time), no device id, no Dropbox paths, and none of the free-form analysis notes from the raw records.

| File | Contents |
| --- | --- |
| `data/index.json` | All brews plus the bean catalog, with a 2 s thumbnail series for curves |
| `data/brews/<slug>.json` | One normalized brew record |
| `data/traces/<slug>.json` | Chart series: 0.5 s steps, 2 s median filter (removes valve-press spikes) |
| `data/csv/<slug>.csv` | Raw 10 Hz curve for the brew window: `t_s, weight_g, probe_c[, out_g]` |
| `data/brews.csv` | One row per brew, for spreadsheets |

TDS measurement is optional. The sync publishes finished records with status `complete` or `awaiting_tds` unless explicitly excluded in the catalog. It skips active and aborted sessions. Unmeasured TDS and extraction yield remain `null` and do not contribute to measured-TDS/yield statistics. The source status is not changed.

Extraction yield uses the immersion formula for the Hario Switch (`TDS / (1 - TDS) × water / dose`) and the beverage formula for the Hoop and V60 (`TDS × beverage / dose`).

## Roast batches

`catalog/roasts.json` holds one entry per roast batch, keyed by an id such as `2026-11-15-huakui-b`. Fields: `bean`, `label`, `short` (optional chart label), `date`, `machine`, `curveName`, `green`, `roasted`, `lossPct`, the marks `dry`, `fc`, `fcEnd` and `drop` (each `{ "t": seconds from charge, "bt": °C }`), `colorWhole` / `colorGround` / `colorNote` (Omni), `note`, `image` (a curve screenshot under `web/img/roasts/`), `sortKey`, and `log`. `log` points to a Cardputer Roast log under `raw/roasts` without its extension (for example `cardputer/Roast Logs/20261115-140136`); `npm run sync` reads its `.json` summary and `.csv` curve, fills in any marks and weights the catalog leaves out, and writes the curve to `data/roasts/<id>.json` (2 s steps of bean temperature, target, heater, fan and RoR). Catalog values always override the log, which is how mis-entered green weights are corrected.

A brew points at its batch with `roast` in `catalog/brews.json`; the brew then takes its bean, batch label and roast date (for days off roast) from the batch. The site shows every batch at `#/roasts`, each with its curve, marks and the brews made from it, and bean pages overlay up to four logged curves.

## Bean and brewer catalogs

Coffee display names use traceability information rather than importer, roaster or marketing names: country, known region, farm / station / producer, variety when useful, and process. Omit unknown elements; never infer a station or cultivar from a trade name. Keep roasters in `roaster`, special processing details in `processNote`, and legacy names in the private `match` keywords. Keep bean and roast IDs stable when renaming. Blends are named by their known origins or components, not an invented single origin.

The site has a page for every coffee (`#/beans`) and every brewer (`#/brewers`), built from two hand-kept files that are published as `data/beans.json` and `data/brewers.json`.

`catalog/beans.json` is keyed by bean id. Fields: `name`, `full`, `origin`, `region`, `farm`, `producer`, `altitude`, `variety`, `grade`, `process`, `processNote`, `harvest`, `roastLevel`, `source` (`Home roast`, `Commercial` or `Blend`), `roaster`, `roastDate` (bag date for commercial coffee), `roastNote`, `bagNotes`, `note`, and `match` (keywords used to recognise the bean in raw notes; not published). Roast batches live in `catalog/roasts.json` (above).

`catalog/brewers.json` is keyed by the brewer code that Coffee Watch writes (`Switch`, `Hoop`, `V60`). Fields: `name`, `maker`, `type`, `material`, `formula` (`immersion` or `beverage`), `method`, `notes`. A new brewer code in the raw records is reported by `npm run sync` until it is added here.

`catalog/gear.json` lists everything else on the Gear page (`#/gear`): logging hardware, refractometer, scales and grinders, grouped by `categories`. Each item has `name`, `maker`, `role`, optional `specs` (`[label, value]` pairs), `link` / `linkLabel` and `since`. Usage counts come from the brews: `grinder` matches the grinder code, `twoScale` counts two-scale brews, `tds` counts TDS readings and `curves` counts brews with a curve. Brewers on that page come from `catalog/brewers.json`. Published as `data/gear.json`.

### Bean artwork and tasting-note attribution

Every bean has a self-contained, editable 960 × 960 square SVG at `web/img/beans/<bean-id>.svg`, displayed at 1:1 on its card and detail page. Artwork keeps the coffee identity, verified roaster and supplier flavour descriptors without house/collection labels or explanatory captions; Esmeralda retains the SEY sleeve's upper-right curve. Run `npm run bean-art` to regenerate from `catalog/beans.json` and the design briefs in `catalog/bean-art.json`; `npm test` checks determinism, local references and public metadata consistency. The SVGs use local serif/sans font stacks, not remote font services.

Commercial artwork is an original editorial adaptation, not a product photograph or an exact brand-font reproduction. SEY El Tambo, Yaye and Huila use colours and serif/letter-spaced sans hierarchy verified from the supplied coffee-card photos. Esmeralda uses the black-and-ivory curved sleeve in the supplied Lino 6HC retailer image. Saint Frank and Captain George reference the supplied bags. AOKKA and the unidentified Gesha Village roaster use original catalogue artwork rather than invented packaging. Home roasts share a fixed typographic/contour-line system with stable per-bean colours.

`bagNotes` are supplier descriptors, never an assertion that every brewed cup has those flavours. `roasterNotes` holds a verified descriptive excerpt; `bagNotesSource` distinguishes a photographed roaster card from retailer copy. El Tambo's photographed end-of-season card confirms Lychee, Oolong and Mango. Brew ratings, perceived flavours and comparisons remain attached to individual cups. Unknown roaster identities, dates and notes are not fabricated.

### Page hierarchy

Pages avoid subtitles, tutorial paragraphs and repeated metadata. Bean artwork is the visible identity on the catalogue and bean detail pages; semantic headings remain available to assistive technology and become visible if an image fails. Keep model names for ordinary equipment photos. Measurement labels, units, dates, tasting and navigation remain visible. Supplier notes, full provenance, technical specifications and repeated roast marks are available in closed disclosures; image credits and chart methodology are consolidated in the footer. These UI changes do not alter records or calculations.

## Curation fields

`catalog/brews.json` is keyed by the record id without its device prefix (`<random>-<seq>`, or the full `manual-…` id). Every field is optional:

| Field | Meaning |
| --- | --- |
| `exclude` | Set to `true` for a confirmed accidental recording. Sync omits it from all public outputs and cup numbering while retaining the source file. |
| `roast` | Roast batch id in `catalog/roasts.json`; sets the bean, batch label and roast date |
| `bean`, `batch`, `roastDate` | For coffees without a roast batch: key in `catalog/beans.json`, a free-text batch label and the roast date (`YYYY-MM-DD`) |
| `brewer` | Confirmed actual brewer code from `catalog/brewers.json`, overriding a mislabeled watch record without changing the raw source |
| `formula` | Set to `beverage` only for a confirmed formula correction; recalculates EY as TDS (%) × beverage mass / dose, rounded to two decimals. Missing TDS or invalid/missing mass leaves EY `null`. Other records retain source EY. |
| `grinder`, `grind` | `C40` or `MAVO` (Phantox Pro), and the setting |
| `beverage` | Confirmed corrected beverage mass in grams (or `null` to suppress an invalid measurement). Does not alter source files; explicit beverage-formula corrections use this effective mass. |
| `time` | Confirmed actual finish in seconds; overrides duration and crops chart, thumbnail and public CSV before smoothing. Source measurements and Dropbox files remain unchanged. |
| `valve` | Valve-open time in seconds, when the record does not have it |
| `rating` | `liked`, `ok` or `disliked` |
| `flavor` | Descriptors from the SCA Coffee Taster’s Flavor Wheel, e.g. `["Strawberry", "Lemon"]` |
| `tastes` | SCA CVA main tastes with intensity, e.g. `[["Sour", "medium"], ["Sweet", "high"]]` |
| `mouthfeel` | SCA CVA mouthfeel terms such as `Mouth-Drying`, `Smooth`, plus `Light body` / `Full body` |
| `note` | One-sentence tasting note in the same vocabulary |
| `method`, `correction` | Brew method notes, and any data correction applied to the record |
| `order` | `HH:MM` used only to order hand-entered records within their day |

A raw record can carry the same fields under `notes.sca`; values in `catalog/brews.json` take precedence. Without either, the bean is matched from `notes.bean` using the `match` keywords in `catalog/beans.json`.
