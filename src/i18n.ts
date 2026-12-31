export type Lang = 'en' | 'de';
const url = {
  parking: 'https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/926.pdf',
  bikes: 'https://stadt.muenchen.de/rathaus/stadtrecht/vorschrift/958.pdf',
  survey: 'https://risi.muenchen.de/risi/dokument/v/9307363',
  council: 'https://risi.muenchen.de/risi/dokument/v/9203444',
  districts: 'https://muenchenunterwegs.de/content/3536/download/srv-munchen-stadtbezirksubersicht.pdf',
  peak: 'https://stadt.muenchen.de/dam/jcr:f9a02123-06a3-42c7-9266-440bf1fb7b23/20230817_BP2113_Verkehrsuntersuchung.pdf',
  repo: 'https://github.com/Saheelism/site-mobility-check',
  reach: 'https://github.com/Saheelism/munich-transit-scenarios',
};
export const link = (u: keyof typeof url | string, t: string) => `<a href="${(url as Record<string, string>)[u] ?? u}" target="_blank" rel="noopener">${t}</a>`;

const en = {
  title: 'Site mobility check', city: 'Munich', otherLang: 'Deutsch',
  lead: 'What does a new building mean for traffic, transit and parking? Place your project on the map and find out.',
  start: 'Search for a street or tap the map to place your project.', example: 'Show an example',
  search: 'Street or stop in Munich', noHit: 'No street or stop with this name in Munich.', stopWord: 'Stop', move: 'Drag the red marker to the exact plot.',
  outside: 'This point is outside Munich. The tool uses Munich surveys and bylaws, so please choose a plot inside the city.',
  noMap: 'This browser cannot show the map. Search for a street instead; all results still work.', loadFail: 'The data did not load. Check your connection and reload the page.', reload: 'Reload',
  what: 'What will be built?', empty: 'Enter at least one use to see trips and parking.',
  uses: { flats: 'Flats, privately financed', flatsFunded: 'Flats, subsidised rental', flatsCity: 'Flats, city price-bound rental', students: 'Student housing', office: 'Offices', shop: 'Food shop', children: 'Nursery' } as Record<string, string>,
  units: { flats: 'flats', flatsFunded: 'flats', flatsCity: 'flats', flatSize: 'm²', students: 'beds', office: 'm² usable area', shop: 'm² sales area', children: 'children' } as Record<string, string>,
  hints: { flatsFunded: 'Bavarian housing subsidy (BayWoFG)', flatsCity: 'e.g. Konzeptioneller Miet\u00adwohnungsbau' } as Record<string, string>,
  flatSize: 'Average flat size', less: 'less', more: 'more',
  project: 'Project', untitled: 'Untitled project', district: 'District', plot: 'Plot', date: 'Date', timetable: 'Timetable of', near: 'near',
  share: 'Copy link', copied: 'Link copied', copyFail: 'Copy the address from the address bar', print: 'Save as PDF',
  tripsH: 'Trips', tripsLead: (n: string, lo: string, hi: string) => `About <b>${n} trips</b> on a working day, likely between ${lo} and ${hi}.`,
  carLead: (n: string, c: string) => `About <b>${n} vehicles</b> will drive to or from the plot, deliveries included. A cautious traffic report would plan for about <b>${c}</b>.`,
  peakH: 'The busiest hour', morning: 'Morning', evening: 'Evening', leaving: 'Leaving', arriving: 'Arriving', likely: 'likely', cautious: 'cautious',
  peakLead: (which: string, n: string, c: string, every: string) => `The ${which === 'morning' ? 'morning' : 'evening'} is busier: about <b>${n} vehicles</b> in one hour, up to ${c} in the cautious case. ${every}`,
  everyMin: (n: string) => `That is one vehicle every ${n} minutes on average.`, everySec: (n: string) => `That is one vehicle every ${n} seconds on average.`,
  peakStreet: 'For comparison: German street design rules see up to 400 vehicles an hour as normal for a residential street. Whether the next junction can take the extra traffic needs a traffic count and a capacity check.',
  benchH: 'Compared with five expert calculations', benchLead: (lo: string, hi: string) => `Four published traffic reports for Munich cover five housing areas like this. The table shows vehicles a day in the report and in this tool. The cautious value differs from the reports by ${lo} to ${hi} %.`,
  benchCols: ['Project', 'Report', 'Likely', 'Cautious'], benchFlats: (n: string, c: string) => `${n} flats${c !== '0' ? `, ${c} nursery places` : ''}`,
  benchNote: 'The likely value is lower because Munich residents drove less in the 2023 survey than the reports assume. The cautious value multiplies car journeys by the middle ratio found in these comparisons, 1.7 for flats. It was set with these same areas. Set with only four of them, it misses the housing traffic of the fifth by up to 25 %.',
  gis: 'Data for QGIS', csv: 'Table for Excel',
  modes: { walk: 'Walking', bike: 'Bicycle', pt: 'Public transport', car: 'Car' } as Record<string, string>,
  thisSite: 'This project', cityAvg: 'Munich residents', cityNote: 'working days, city survey 2023',
  useNames: { flats: 'Flats', students: 'Student housing', office: 'Offices', shop: 'Food shop', nursery: 'Nursery' } as Record<string, string>,
  people: { flats: 'residents', students: 'students', office: 'employees', shop: 'customers a day', nursery: 'children' } as Record<string, string>,
  colUse: 'Use', colPeople: 'People', colTrips: 'Trips a day', colCars: 'Vehicles, likely', colCautious: 'Vehicles, cautious', sum: 'Total',
  peopleNote: (n: string, d: string) => `Counted with ${n} people per flat, as is usual for new buildings. The average in this district is ${d}.`,
  ptH: 'Public transport', klassText: { A: 'Very good access', B: 'Good access', C: 'Medium access', D: 'Low access', '-': 'Hardly any access' } as Record<string, string>,
  reach: (n: string, p: number) => `About <b>${n} residents</b> can be reached within 30 minutes, more than from ${p} % of Munich homes.`,
  klassLabel: 'Access class', kinds: { rail: 'Train', tram: 'Tram', bus: 'Bus' } as Record<string, string>,
  every: (n: string) => `every ${n} min`, rare: 'less than hourly', walk: (n: number) => `${n} min walk`, noStops: 'No stop within 1 km.',
  stopNote: 'Average time between departures in one direction from 6 am to 8 pm, all lines at the stop together.', moreStops: (n: number) => `${n} more stops within 1 km`,
  footH: 'Everyday needs on foot', footLead: (n: number, t: number) => `<b>${n} of ${t}</b> everyday destinations are within a 10-minute walk.`,
  needs: { supermarket: 'Supermarket', bakery: 'Bakery', pharmacy: 'Pharmacy', doctor: 'Doctor', nursery: 'Nursery', school: 'School', playground: 'Playground', park: 'Park', carshare: 'Car sharing station' } as Record<string, string>,
  min: 'min', over: 'over 20', planTitle: 'Plan of the surroundings with walking times', planNote: 'Numbers match the list. Squares are stops. Walking times are estimates from straight-line distance.',
  parkH: 'Parking', carsReq: 'car spaces required', bikesReq: 'bicycle spaces required', perUse: 'How this adds up', rule: 'Rule', cars: 'Cars', bikes: 'Bicycles',
  ruleText: (use: string, r: string) => { const [, n] = r.split('/'); return use === 'shop' || use === 'office' ? `1 per ${n}\u00a0m²` : use === 'students' ? `1 per ${n} beds` : use === 'children' ? (n ? `1 per ${n} children` : '1') : `${r} per flat`; },
  zoneLabel: 'Location for shops, offices and nurseries', zones: { auto: 'Detect from stops', I: 'Zone I (centre)', II: 'Zone II' } as Record<string, string>,
  zoneFound: { near: 'Close to a U-Bahn, S-Bahn or tram stop, so the lower rates apply.', base: 'No U-Bahn or S-Bahn stop within 600 m and no tram stop within 400 m, so the full rates apply.', I: 'Rates for Zone I.', II: 'Rates for Zone II.' } as Record<string, string>,
  zoneMaps: `Zones I and II are drawn on the maps of the ${link('parking', 'parking bylaw')}. Choose one if your plot lies inside.`,
  mustOther: (n: string, all: string) => `Of the ${all} spaces for uses other than housing, at least ${n} must be built. The rest can be settled by a payment to the city.`,
  flatsH: 'Is that more than the flats need?', bars: { req: 'Required by the bylaw', exp: 'Cars residents are likely to own', std: 'With a mobility concept, standard case', least: 'Lowest number the city accepts' } as Record<string, string>,
  more_: (n: string) => `The bylaw asks for about <b>${n} more spaces</b> than residents here are likely to have cars.`,
  fewer: (n: string) => `Residents here are likely to have about <b>${n} more cars</b> than the bylaw asks for. Fewer spaces could push parking into the street.`,
  even: 'The required number is close to the number of cars residents here are likely to own.',
  concept: (n: string, b: string) => `A mobility concept could save about <b>${n} car spaces</b>. In return the city expects good public transport and shops nearby, ${b} bicycle spaces, a sharing area and cargo bikes. The city decides case by case.`,
  conceptLow: 'Going below the standard case needs more, such as car sharing on site and a long-term guarantee.',
  conceptWeak: 'With this public transport or local supply the standard case is not a given. Talk to the city early.',
  conceptSmall: 'The city accepts mobility concepts from 10 flats.',
  cost: 'Your cost per underground space', costOut: (n: string) => `The standard case would save about <b>${n}</b> in construction.`,
  assumeH: 'Adjust the assumptions', assumeLead: 'These values have no exact official source for a single plot. Change them if you know better.', reset: 'Reset to defaults',
  assume: { personsFlat: ['People per new flat of 71 m²', '', 'Munich traffic reports use 2.3 to 2.6; smaller flats count fewer'], homeShare: ['Residents\' trips that start or end at home', '%', 'Traffic reports use 80 to 90 %'], visitors: ['Extra trips by visitors', '%', 'Traffic reports use 8 to 20 %'], areaPerDesk: ['Office area per employee', 'm²', 'Market reports give 19.5 to 25 m²'], present: ['Employees present on a working day', '%', '22 % work from home (city survey); absence estimated'], deskTrips: ['Trips per employee present', '', 'Own estimate: arrive, leave, some lunch trips and visitors'], customers: ['Customers per m² sales area and day', '', 'From the average German supermarket in 2024 (EHI)'], attendance: ['Children present', '%', 'Own estimate'] } as Record<string, string[]>,
  methodH: 'Method, sources and limits',
  method: (e: { car: number; r2: number }) => `
<h3>How it is calculated</h3>
<p>The starting point is how residents of each of Munich's 25 districts travel, taken from the ${link('survey', 'city survey SrV 2023')} and its ${link('districts', 'district profiles')}. A statistical model then moves these shares from the district average to your plot. It uses the number of residents that can be reached by public transport in 30 minutes, worked out in ${link('reach', 'this timetable study')}. Better access means fewer car trips.</p>
<p>The model explains ${e.r2} % of the difference in car use between districts. Asked to predict a district it had not seen, it missed the car share by ${e.car} percentage points on average. Offices also count commuters from outside Munich, who use the car more often.</p>
<p>Vehicles include deliveries, at the rates used in Munich traffic reports. The share of traffic in the busiest hour comes from the ${link('peak', 'traffic report for development plan 2113')}. The cautious value takes the car journeys of the survey and multiplies them by the ratio found in published reports: 1.7 for homes (five areas), 2.6 for offices (three, between 1.2 and 3.7, so uncertain), 2.6 for shops (two) and 1.2 for nurseries (three).</p>
<p>The number of cars residents own is a range. The low end takes the cars per household in the district, the high end the cars per person, because new flats hold more people but also more children.</p>
<p>The access class A to D follows the method of the Swiss federal planning office (ARE). U-Bahn and S-Bahn count as rail. Munich has no official classes of this kind.</p>
<p>Parking follows the city's ${link('parking', 'car parking bylaw of 1 October 2025')} and its ${link('bikes', 'bicycle parking bylaw')}. The levels for mobility concepts come from the city's 2021 form and a ${link('council', 'council paper')}.</p>
<h3>What it cannot tell you</h3>
<p>It does not cover junction capacity, existing traffic or noise. Trips between uses on the same plot and customers who pass by anyway are counted in full, so mixed projects may cause fewer new trips. A development plan (Bebauungsplan) can set other parking numbers and then takes priority. Walking times ignore barriers such as railway lines. Shops above 800 m² are treated as large-scale retail.</p>
<p>This is a free student project for early planning. It is not an official service of the city, not legal advice and no replacement for a traffic report.</p>
<h3>Data</h3>
<p>Timetable: MVV GmbH, ${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}, processed. Streets, districts, shops and facilities: © ${link('https://www.openstreetmap.org/copyright', 'OpenStreetMap contributors')}, ODbL. Population: © Statistisches Bundesamt (Destatis), Zensus 2022, ${link('https://www.govdata.de/dl-de/by-2-0', 'dl-de/by-2-0')}, processed. Survey, car register, commuters: Landeshauptstadt München; Mobilität in Deutschland 2023, regional report Bavaria. Supermarket customers: EHI. Map: ${link('https://openfreemap.org', 'OpenFreeMap')}, © ${link('https://openmaptiles.org', 'OpenMapTiles')}.</p>
<h3>Privacy</h3>
<p>No cookies, no tracking, no account. Your entries stay in your browser and in the address of the page, so only people you send the link to can see them. GitHub (hosting) and OpenFreeMap (map images) receive your IP address, as with every website.</p>
<p>Made by <a href="https://saheelism.github.io/">Saheel Khirodkar</a>, M.Sc. Transportation Systems, TU Munich (private project). ${link('repo', 'Source code and contact on GitHub')}, MIT licence.</p>`,
  toResults: 'See results', spacesShort: 'spaces', tripsShort: 'trips a day', klassShort: 'transit class',
};
const de: typeof en = {
  title: 'Mobilitätscheck fürs Grundstück', city: 'München', otherLang: 'English',
  lead: 'Was bedeutet ein Neubau für Verkehr, ÖPNV und Stellplätze? Setzen Sie Ihr Projekt auf die Karte und finden Sie es heraus.',
  start: 'Suchen Sie eine Straße oder tippen Sie auf die Karte, um Ihr Projekt zu platzieren.', example: 'Beispiel zeigen',
  search: 'Straße oder Haltestelle in München', noHit: 'Keine Straße oder Haltestelle mit diesem Namen in München.', stopWord: 'Haltestelle', move: 'Ziehen Sie die rote Markierung genau auf das Grundstück.',
  outside: 'Dieser Punkt liegt außerhalb von München. Das Werkzeug nutzt Münchner Erhebungen und Satzungen, bitte wählen Sie ein Grundstück im Stadtgebiet.',
  noMap: 'Dieser Browser kann die Karte nicht anzeigen. Suchen Sie stattdessen eine Straße; alle Ergebnisse funktionieren trotzdem.', loadFail: 'Die Daten wurden nicht geladen. Prüfen Sie die Verbindung und laden Sie die Seite neu.', reload: 'Neu laden',
  what: 'Was wird gebaut?', empty: 'Geben Sie mindestens eine Nutzung ein, um Wege und Stellplätze zu sehen.',
  uses: { flats: 'Wohnungen, frei finanziert', flatsFunded: 'Wohnungen, geförderte Miete', flatsCity: 'Wohnungen, städtisch preis\u00adgebunden', students: 'Studierenden\u00adwohnheim', office: 'Büro', shop: 'Lebensmittel\u00admarkt', children: 'Kita' },
  units: { flats: 'Wohnungen', flatsFunded: 'Wohnungen', flatsCity: 'Wohnungen', flatSize: 'm²', students: 'Betten', office: 'm² Nutzfläche', shop: 'm² Verkaufs\u00adfläche', children: 'Kinder' },
  hints: { flatsFunded: 'Förderung nach BayWoFG', flatsCity: 'z. B. Konzeptioneller Miet\u00adwohnungsbau' },
  flatSize: 'Mittlere Wohnungs\u00adgröße', less: 'weniger', more: 'mehr',
  project: 'Projekt', untitled: 'Projekt ohne Namen', district: 'Stadtbezirk', plot: 'Grundstück', date: 'Datum', timetable: 'Fahrplan vom', near: 'nahe',
  share: 'Link kopieren', copied: 'Link kopiert', copyFail: 'Bitte die Adresse aus der Adresszeile kopieren', print: 'Als PDF sichern',
  tripsH: 'Wege', tripsLead: (n, lo, hi) => `Rund <b>${n} Wege</b> an einem Werktag, wahrscheinlich zwischen ${lo} und ${hi}.`,
  carLead: (n, c) => `Rund <b>${n} Kfz</b> fahren am Tag zum oder vom Grundstück, Lieferungen eingeschlossen. Ein vorsichtiges Verkehrsgutachten würde mit etwa <b>${c}</b> planen.`,
  peakH: 'Die Spitzenstunde', morning: 'Morgens', evening: 'Abends', leaving: 'Ausfahrend', arriving: 'Einfahrend', likely: 'wahrscheinlich', cautious: 'vorsichtig',
  peakLead: (which, n, c, every) => `${which === 'morning' ? 'Morgens' : 'Abends'} ist am meisten los: rund <b>${n} Kfz</b> in einer Stunde, im vorsichtigen Fall bis zu ${c}. ${every}`,
  everyMin: (n) => `Das ist im Mittel ein Kfz alle ${n} Minuten.`, everySec: (n) => `Das ist im Mittel ein Kfz alle ${n} Sekunden.`,
  peakStreet: 'Zum Vergleich: Die Richtlinien für Stadtstraßen sehen bis zu 400 Kfz pro Stunde als typisch für eine Wohnstraße. Ob die nächste Kreuzung den zusätzlichen Verkehr verträgt, zeigen erst eine Zählung und ein Leistungsnachweis.',
  benchH: 'Vergleich mit fünf Berechnungen von Fachbüros', benchLead: (lo, hi) => `Vier veröffentlichte Münchner Verkehrsgutachten behandeln fünf Wohngebiete dieser Art. Die Tabelle zeigt die Kfz-Fahrten am Tag im Gutachten und in diesem Werkzeug. Der vorsichtige Wert weicht um ${lo} bis ${hi} % von den Gutachten ab.`,
  benchCols: ['Projekt', 'Gutachten', 'Wahrsch.', 'Vorsichtig'], benchFlats: (n, c) => `${n} Wohnungen${c !== '0' ? `, ${c} Kitaplätze` : ''}`,
  benchNote: 'Der wahrscheinliche Wert ist niedriger, weil die Münchner Bevölkerung in der Erhebung 2023 weniger Auto fuhr, als die Gutachten annehmen. Der vorsichtige Wert multipliziert die Pkw-Fahrten mit dem mittleren Verhältnis aus diesen Vergleichen, bei Wohnungen 1,7. Er wurde mit denselben Gebieten bestimmt. Mit nur vier davon verfehlt er den Wohnverkehr des fünften um bis zu 25 %.',
  gis: 'Daten für QGIS', csv: 'Tabelle für Excel',
  modes: { walk: 'Zu Fuß', bike: 'Fahrrad', pt: 'ÖPNV', car: 'Auto' },
  thisSite: 'Dieses Projekt', cityAvg: 'Münchner Bevölkerung', cityNote: 'werktags, Erhebung der Stadt 2023',
  useNames: { flats: 'Wohnungen', students: 'Wohnheim', office: 'Büro', shop: 'Lebensmittel\u00admarkt', nursery: 'Kita' },
  people: { flats: 'Bewohner:innen', students: 'Studierende', office: 'Beschäftigte', shop: 'Kund:innen am Tag', nursery: 'Kinder' },
  colUse: 'Nutzung', colPeople: 'Personen', colTrips: 'Wege am Tag', colCars: 'Kfz, wahr\u00adscheinlich', colCautious: 'Kfz, vorsichtig', sum: 'Summe',
  peopleNote: (n, d) => `Gerechnet mit ${n} Personen pro Wohnung, wie im Neubau üblich. Der Durchschnitt in diesem Stadtbezirk liegt bei ${d}.`,
  ptH: 'Öffentlicher Verkehr', klassText: { A: 'Sehr gute Erschließung', B: 'Gute Erschließung', C: 'Mittlere Erschließung', D: 'Geringe Erschließung', '-': 'Kaum erschlossen' },
  reach: (n, p) => `In 30 Minuten sind rund <b>${n} Einwohner:innen</b> erreichbar, mehr als von ${p} % der Münchner Wohnungen aus.`,
  klassLabel: 'Güteklasse', kinds: { rail: 'Bahn', tram: 'Tram', bus: 'Bus' },
  every: (n) => `alle ${n} Min.`, rare: 'seltener als stündlich', walk: (n) => `${n} Min. zu Fuß`, noStops: 'Keine Haltestelle im Umkreis von 1 km.',
  stopNote: 'Mittlerer Abstand der Abfahrten je Richtung von 6 bis 20 Uhr, alle Linien der Haltestelle zusammen.', moreStops: (n) => `${n} weitere Haltestellen im Umkreis von 1 km`,
  footH: 'Alltagsziele zu Fuß', footLead: (n, t) => `<b>${n} von ${t}</b> Alltagszielen liegen höchstens 10 Gehminuten entfernt.`,
  needs: { supermarket: 'Supermarkt', bakery: 'Bäckerei', pharmacy: 'Apotheke', doctor: 'Arztpraxis', nursery: 'Kita', school: 'Schule', playground: 'Spielplatz', park: 'Park', carshare: 'Carsharing-Station' },
  min: 'Min.', over: 'über 20', planTitle: 'Plan der Umgebung mit Gehzeiten', planNote: 'Die Nummern entsprechen der Liste. Quadrate sind Haltestellen. Die Gehzeiten sind aus der Luftlinie geschätzt.',
  parkH: 'Stellplätze', carsReq: 'Kfz-Stellplätze gefordert', bikesReq: 'Fahrradstellplätze gefordert', perUse: 'So setzt sich das zusammen', rule: 'Regel', cars: 'Kfz', bikes: 'Fahrrad',
  ruleText: (use, r) => { const [, n] = r.split('/'); return use === 'shop' || use === 'office' ? `1 je ${n}\u00a0m²` : use === 'students' ? `1 je ${n} Betten` : use === 'children' ? (n ? `1 je ${n} Kinder` : '1') : `${r.replace('.', ',')} je Wohnung`; },
  zoneLabel: 'Lage für Handel, Büro und Kita', zones: { auto: 'Aus Haltestellen ermitteln', I: 'Zone I (Zentrum)', II: 'Zone II' },
  zoneFound: { near: 'Nahe an U-Bahn, S-Bahn oder Tram, daher gelten die niedrigeren Werte.', base: 'Keine U- oder S-Bahn im Umkreis von 600 m und keine Tram im Umkreis von 400 m, daher gelten die vollen Werte.', I: 'Werte für Zone I.', II: 'Werte für Zone II.' },
  zoneMaps: `Die Zonen I und II sind in den Karten der ${link('parking', 'Stellplatzsatzung')} eingezeichnet. Wählen Sie eine aus, wenn Ihr Grundstück darin liegt.`,
  mustOther: (n, all) => `Von den ${all} Stellplätzen für andere Nutzungen als Wohnen müssen mindestens ${n} gebaut werden. Der Rest kann bei der Stadt abgelöst werden.`,
  flatsH: 'Ist das mehr, als die Wohnungen brauchen?', bars: { req: 'Laut Satzung gefordert', exp: 'Voraussichtliche Autos der Haushalte', std: 'Mit Mobilitätskonzept, Standardfall', least: 'Von der Stadt akzeptiertes Minimum' },
  more_: (n) => `Die Satzung verlangt rund <b>${n} Stellplätze mehr</b>, als die Haushalte hier voraussichtlich Autos haben.`,
  fewer: (n) => `Die Haushalte haben hier voraussichtlich rund <b>${n} Autos mehr</b>, als die Satzung Stellplätze verlangt. Noch weniger Stellplätze könnten das Parken auf die Straße verlagern.`,
  even: 'Die geforderte Zahl liegt nahe an der Zahl der Autos, die die Haushalte hier voraussichtlich haben.',
  concept: (n, b) => `Ein Mobilitätskonzept könnte rund <b>${n} Kfz-Stellplätze</b> sparen. Dafür erwartet die Stadt gute ÖPNV-Anbindung und Nahversorgung, ${b} Fahrradstellplätze, eine Sharing-Fläche und Lastenräder. Die Stadt entscheidet im Einzelfall.`,
  conceptLow: 'Unterhalb des Standardfalls ist mehr nötig, etwa Carsharing am Grundstück und eine langfristige Sicherung.',
  conceptWeak: 'Bei dieser ÖPNV-Anbindung oder Nahversorgung ist der Standardfall nicht selbstverständlich. Sprechen Sie früh mit der Stadt.',
  conceptSmall: 'Die Stadt akzeptiert Mobilitätskonzepte ab 10 Wohnungen.',
  cost: 'Ihre Kosten je Tiefgaragen\u00adplatz', costOut: (n) => `Der Standardfall würde rund <b>${n}</b> Baukosten sparen.`,
  assumeH: 'Annahmen anpassen', assumeLead: 'Für diese Werte gibt es keine genaue amtliche Quelle für ein einzelnes Grundstück. Ändern Sie sie, wenn Sie es besser wissen.', reset: 'Zurücksetzen',
  assume: { personsFlat: ['Personen je Neubauwohnung mit 71 m²', '', 'Münchner Gutachten nutzen 2,3 bis 2,6; kleinere Wohnungen zählen weniger'], homeShare: ['Wege der Bewohner:innen, die zu Hause beginnen oder enden', '%', 'Gutachten nutzen 80 bis 90 %'], visitors: ['Zusätzliche Wege durch Besuch', '%', 'Gutachten nutzen 8 bis 20 %'], areaPerDesk: ['Bürofläche je Beschäftigten', 'm²', 'Marktberichte nennen 19,5 bis 25 m²'], present: ['Anwesende Beschäftigte an einem Werktag', '%', '22 % im Homeoffice (Erhebung der Stadt); Abwesenheit geschätzt'], deskTrips: ['Wege je anwesender Person', '', 'Eigene Schätzung: Ankunft, Heimweg, einige Mittagswege und Besuche'], customers: ['Kund:innen je m² Verkaufsfläche und Tag', '', 'Aus dem durchschnittlichen deutschen Supermarkt 2024 (EHI)'], attendance: ['Anwesende Kinder', '%', 'Eigene Schätzung'] },
  methodH: 'Methode, Quellen und Grenzen',
  method: (e) => `
<h3>So wird gerechnet</h3>
<p>Ausgangspunkt ist, wie die Menschen in den 25 Münchner Stadtbezirken unterwegs sind. Die Werte stammen aus der ${link('survey', 'Erhebung SrV 2023')} der Stadt und den ${link('districts', 'Bezirksprofilen')}. Ein statistisches Modell überträgt diese Anteile vom Bezirksdurchschnitt auf Ihr Grundstück. Es nutzt die Zahl der Menschen, die mit dem ÖPNV in 30 Minuten erreichbar sind, berechnet in ${link('reach', 'dieser Fahrplanstudie')}. Bessere Erreichbarkeit bedeutet weniger Autofahrten.</p>
<p>Das Modell erklärt ${e.r2} % der Unterschiede bei der Autonutzung zwischen den Bezirken. Bei Bezirken, die es nicht kannte, lag es beim Autoanteil im Mittel um ${String(e.car).replace('.', ',')} Prozentpunkte daneben. Bei Büros zählen auch Einpendler:innen, die häufiger das Auto nutzen.</p>
<p>Die Kfz-Fahrten enthalten Lieferungen mit den Ansätzen aus Münchner Verkehrsgutachten. Der Anteil der Spitzenstunde stammt aus dem ${link('peak', 'Gutachten zum Bebauungsplan 2113')}. Der vorsichtige Wert multipliziert die Pkw-Fahrten aus der Erhebung mit dem Verhältnis, das sich aus veröffentlichten Gutachten ergibt: 1,7 bei Wohnungen (fünf Gebiete), 2,6 bei Büros (drei, zwischen 1,2 und 3,7, also unsicher), 2,6 bei Märkten (zwei) und 1,2 bei Kitas (drei).</p>
<p>Die Zahl der Autos der Haushalte ist eine Spanne. Unten stehen die Autos je Haushalt im Bezirk, oben die Autos je Person, denn in Neubauwohnungen leben mehr Menschen, aber auch mehr Kinder.</p>
<p>Die Güteklasse A bis D folgt der Methode des Schweizer Bundesamts für Raumentwicklung (ARE). U-Bahn und S-Bahn zählen als Bahn. Für München gibt es keine amtlichen Klassen dieser Art.</p>
<p>Die Stellplätze folgen der ${link('parking', 'Stellplatzsatzung vom 1. Oktober 2025')} und der ${link('bikes', 'Fahrradabstellplatzsatzung')} der Stadt. Die Stufen für Mobilitätskonzepte stammen aus dem Formblatt der Stadt von 2021 und einer ${link('council', 'Stadtratsvorlage')}.</p>
<h3>Was es nicht leisten kann</h3>
<p>Die Leistungsfähigkeit von Kreuzungen, der vorhandene Verkehr und Lärm sind nicht enthalten. Wege zwischen Nutzungen auf demselben Grundstück und Kund:innen, die ohnehin vorbeikommen, zählen voll; gemischte Projekte können also weniger neue Wege auslösen. Ein Bebauungsplan kann andere Stellplatzzahlen festlegen und hat dann Vorrang. Gehzeiten berücksichtigen keine Barrieren wie Bahngleise. Märkte über 800 m² werden als großflächiger Einzelhandel behandelt.</p>
<p>Dies ist ein kostenloses Studienprojekt für die frühe Planung. Es ist kein Angebot der Stadt München, keine Rechtsberatung und ersetzt kein Verkehrsgutachten.</p>
<h3>Daten</h3>
<p>Fahrplan: MVV GmbH, ${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}, bearbeitet. Straßen, Bezirke, Läden und Einrichtungen: © ${link('https://www.openstreetmap.org/copyright', 'OpenStreetMap-Mitwirkende')}, ODbL. Bevölkerung: © Statistisches Bundesamt (Destatis), Zensus 2022, ${link('https://www.govdata.de/dl-de/by-2-0', 'dl-de/by-2-0')}, bearbeitet. Erhebung, Kfz-Bestand, Pendler: Landeshauptstadt München; Mobilität in Deutschland 2023, Regionalbericht Bayern. Kundenzahlen: EHI. Karte: ${link('https://openfreemap.org', 'OpenFreeMap')}, © ${link('https://openmaptiles.org', 'OpenMapTiles')}.</p>
<h3>Datenschutz</h3>
<p>Keine Cookies, kein Tracking, kein Konto. Ihre Eingaben bleiben im Browser und in der Adresse der Seite; nur wer den Link von Ihnen bekommt, kann sie sehen. GitHub (Hosting) und OpenFreeMap (Kartenbilder) erhalten wie bei jeder Website Ihre IP-Adresse.</p>
<p>Erstellt von <a href="https://saheelism.github.io/">Saheel Khirodkar</a>, M.Sc. Transportation Systems, TU München (privates Projekt). ${link('repo', 'Quellcode und Kontakt auf GitHub')}, MIT-Lizenz.</p>`,
  toResults: 'Zu den Ergebnissen', spacesShort: 'Stellplätze', tripsShort: 'Wege am Tag', klassShort: 'ÖPNV-Klasse',
};
export const T = { en, de };
