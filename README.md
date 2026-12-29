# Site mobility check

**A free planning tool for building projects in Munich. Place a plot on the map, enter what will be built, and get trips by mode, public transport access, everyday needs on foot, and the parking the city bylaws require.**

**Open the tool: [saheelism.github.io/site-mobility-check](https://saheelism.github.io/site-mobility-check/)** (English and German, phone and desktop, printable report)

Early in a project, architects, developers and planning students need a first idea of its traffic effects, long before a traffic report exists. The official numbers are public, but they are spread over surveys, bylaws, council papers and timetables. This tool brings them together for one plot.

## What it answers

- **Trips.** How many trips will the project cause on a working day, by which mode, and how many of them are car journeys? With a range.
- **Public transport.** Which access class (A to D) does the plot have, which stops are near, and how many people can be reached in 30 minutes compared with other homes in Munich?
- **Everyday needs.** How far is the walk to a supermarket, pharmacy, school and six other destinations? Shown on a site plan drawn from the data.
- **Parking.** How many car and bicycle spaces do the bylaws require? Is that more than residents are likely to need? What could a mobility concept save?

## How it works

1. **Starting point.** Mode shares, trip rates and household sizes of Munich's 25 districts from the city survey SrV 2023.
2. **From district to plot.** An incremental logit model shifts the shares with the number of residents reachable by public transport in 30 minutes. That number was calculated from the full MVV timetable in [munich-transit-scenarios](https://github.com/Saheelism/munich-transit-scenarios).
3. **Other uses.** Offices mix residents' and in-commuters' travel to work, shops and nurseries use the survey's shares by trip purpose. Values without an official source are marked as estimates and can be changed in the tool.
4. **Access class.** Method of the Swiss Federal Office for Spatial Development (ARE), calculated from every departure at 1,978 stops in and around Munich.
5. **Parking.** Car parking bylaw of 1 October 2025 (no. 926) and bicycle parking bylaw (no. 958), including lower rates near stops and the minimum share that must be built.

### How good is the model?

| Check | Result |
|---|---|
| Variation in car share between districts explained by access | 89 % (R² 0.89, weighted, 25 districts) |
| Error when predicting a district the model has not seen | 1.6 to 2.1 percentage points per mode |
| Variation in car ownership explained by access | 73 % |
| Model applied to every populated square of the city | reproduces the surveyed car share on working days (21 %) within 1.5 points |

The fit shows a strong relation between access and car use across districts. It does not prove cause and effect: income, household type and parking supply also differ between districts. The tool keeps the model inside the range of access it was fitted on.

### Limits

No peak hours, deliveries, junction capacity or noise. Trips between uses on one plot and pass-by customers are not deducted. Development plans (Bebauungspläne) can set other parking numbers and take priority. Zones I and II of the parking bylaw are only published as drawings, so the tool detects "comparable locations" by the distance to stops and lets the user choose a zone. This is a student project: not an official service, not legal advice, no replacement for a traffic report.

## Free to run

Static files on GitHub Pages, public GitHub Actions, no server, no API keys, no account, no cookies or tracking. All calculations run in the browser, and the project is stored only in the page address after `#`, which is not sent to any server.

## Run it yourself

```bash
npm ci
npm test          # calculation tests, including the bylaw tables
npm run dev       # local page
npm run build     # result in dist/
```

| Part | Content |
|---|---|
| `src/calc.ts` | all calculations, without page code |
| `src/main.ts`, `src/i18n.ts`, `src/map.ts` | page, both languages, map |
| `pipeline/timetable.py`, `pipeline/places.py` | prepare timetable and OpenStreetMap data (GitHub Actions) |
| `pipeline/model.py` | fits the model on the 25 districts |
| `tests/` | unit tests and a check of the built page in Chrome |

Built with TypeScript, Vite, MapLibre and Python (pandas, NumPy, Shapely).

## Sources and licences

- Timetable: Münchner Verkehrs- und Tarifverbund GmbH (MVV), GTFS, CC BY 4.0, processed
- Streets, districts, shops and facilities: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The derived files `data/districts.json`, `data/streets.json` and `data/places.json` are available under the same licence
- Population: © Statistisches Bundesamt (Destatis), Zensus 2022, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0), processed
- Travel survey: Landeshauptstadt München, [SrV 2023 report](https://risi.muenchen.de/risi/dokument/v/9307363) and [district profiles](https://muenchenunterwegs.de/content/3536/download/srv-munchen-stadtbezirksubersicht.pdf)
- Rules: [car parking bylaw 926](https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/926.pdf), [bicycle parking bylaw 958](https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/958.pdf), city form for mobility concepts (2021), [council paper](https://risi.muenchen.de/risi/dokument/v/9203444)
- Cars per district, commuters: Statistisches Amt München. In-commuters' mode shares: Mobilität in Deutschland 2023, regional report Bavaria. Supermarket customers and sales area: EHI Retail Institute
- Map: [OpenFreeMap](https://openfreemap.org), © OpenMapTiles. Font: Barlow, SIL Open Font License

Code: MIT, © Saheel Khirodkar

A student project by Saheel Khirodkar (M.Sc. Transportation Systems, TU Munich), developed with AI assistance (Claude Code). Not affiliated with MVV, MVG or the City of Munich.
