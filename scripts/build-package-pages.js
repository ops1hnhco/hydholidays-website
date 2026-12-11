// Builds one static page per holiday package (e.g. kashmir-tour-package.html) so each trip
// can rank in search and serve as a Google Ads landing page.
// Package names, prices, tags and itineraries come from the P list in app.js; the extra copy
// (intro, best time, inclusions) lives below. Re-run after changing either:
//   node scripts/build-package-pages.js
// It also rewrites sitemap.xml (scripts/build-sitemap.js). Header and footer are copied from packages.html.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const SITE = 'https://www.hydholidays.com/';

const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const P = Function('return ' + app.match(/const P=(\[[\s\S]*?\]);/)[1])();
// Destination hubs and theme pages (scripts/hubs.js); package pages link up to their hub.
const hubs = require('./hubs');
// Same optional fields as app.js: s = page name, img = photo in images/ (false = no photo, gradient only).
const slug = x => (x.s || x.n.toLowerCase()) + '-tour-package.html';
const imgPath = x => x.img === false ? null : `images/${x.img || x.n.toLowerCase()}.jpg`;
// The lead photo is the page's largest element: WebP made by scripts/make-images.js, a centred square on phones (the
// hero is about square there, so a wide photo would download mostly unseen), the JPEG for browsers without WebP.
const leadPhoto = x => { const jpg = imgPath(x), base = jpg.replace(/\.jpg$/, ''), has = f => fs.existsSync(path.join(root, f));
  const img = `<img class="pk-photo" src="${jpg}" alt="" width="800" height="450" fetchpriority="high" style="background-image:${x.g}">`;
  return has(base + '.webp') && has(base + '-sq.webp')
    ? `<picture><source media="(max-width:480px)" type="image/webp" srcset="${base}-sq.webp"><source type="image/webp" srcset="${base}.webp">${img}</picture>` : img; };
// Photos further down: app.js sets src from data-src as the visitor scrolls near them (the browser's own lazy loading
// starts far too early on these pages); <noscript> keeps the photo for visitors without JavaScript.
const later = attrs => `<img data-${attrs} loading="lazy"><noscript><img ${attrs} loading="lazy"></noscript>`;
const photo = x => imgPath(x) ? `url(${imgPath(x)}),` : '';
// We don't offer visas, flights or travel insurance, so the pages never mention them (checked below).
const OFF = /\b(e-?visas?|visas?|flights?|insurance|airfares?|airlines?|schengen)\b/i;

// Optional per-package overrides in EXTRA: incl / excl (lists replacing the defaults), fullBoard (all meals and
// porterage included, so they are not listed as extras), dates
// (departures), indicative (the day-by-day plan is an outline, not the supplier's), meals (the "not included" meals line,
// for trips that include some lunches or dinners), named may also be the price note itself, mealSummary (the meals column on hub pages), desc (meta description,
// instead of the generated one), named (priced for the named hotels, so no "lowest hotel category" claim).
const EUROPE = {
  place: 'Europe',
  best: 'December brings Christmas markets and winter scenery; days are short and cold, so pack warm. January is quieter and often cheaper.',
  indicative: true,
};
const europeIncl = n => [`${n} nights' hotel stay`, 'Travel between the cities on the route', 'On-ground support during the tour'];
// Europamundo escorted coach tours: priced in euros (land only), weekly departures all season.
const EM = { ...EUROPE,
  best: 'April to October for long days and the full sightseeing programme. Winter departures cost less, with Christmas markets in December.' };
const emIncl = n => [`${n} nights' hotel stay`, 'Coach travel between cities with a tour escort', 'Arrival transfer to your hotel', 'Guided city sightseeing as per the itinerary'];

const EXTRA = {
  Kashmir: { title: 'Kashmir tour package from Hyderabad',
    intro: 'Houseboats on Dal Lake, the meadows of Gulmarg and Pahalgam, and a day in Sonamarg, planned as one trip from Hyderabad with a private vehicle throughout.',
    best: 'March to October for gardens and meadows; December to February for snow in Gulmarg.',
    days: ['kashmir-srinagar', 'kashmir-gulmarg', 'kashmir-pahalgam', 'kashmir-pahalgam', 'kashmir-sonamarg', 'kashmir', 'kashmir'] },
  'Kashmir Highlights': { place: 'Kashmir', title: 'Kashmir 5N/6D tour package from Hyderabad: Srinagar, Pahalgam and Gulmarg',
    intro: 'Two nights in Srinagar with a shikara ride and a day in Sonamarg, two nights in Pahalgam among its valleys, and a night in Gulmarg before flying home.',
    best: 'March to October for gardens and meadows; December to February for snow in Gulmarg.',
    incl: ['2 nights in Srinagar, 2 in Pahalgam and 1 in Gulmarg in 3-star hotels, with breakfast and dinner', 'One-hour shikara ride on Dal Lake', 'Private car with driver for transfers and sightseeing', 'Pickup and drop at Srinagar airport'],
    dinner: true,
    excl: ['Gondola tickets, pony rides and local union taxis at Sonamarg, Pahalgam and Gulmarg', 'Entry tickets'],
    days: ['kashmir-srinagar', 'kashmir-sonamarg', 'kashmir-pahalgam', 'kashmir-pahalgam', 'kashmir-gulmarg', 'kashmir'] },
  'Kashmir Getaway': { place: 'Kashmir', title: 'Kashmir tour package from Hyderabad: Srinagar and Pahalgam',
    intro: 'A five-day Kashmir trip with three nights in Srinagar and one in Pahalgam, day trips to Sonamarg and Gulmarg, 3-star deluxe hotels, and breakfast and dinner every day.',
    best: 'March to October for gardens and meadows; December to February for snow in Gulmarg.',
    dinner: true,
    incl: ['4 nights in 3-star deluxe hotels: 3 in Srinagar, 1 in Pahalgam', 'Daily breakfast and dinner', 'Pickup and drop at Srinagar airport, railway station or bus stand'],
    hotels: 'Srinagar: Sideeq Palace, Grand Fortune, Belviour, MoonStone De Luxury, Sennin Evin, Grand Alden, Rozan Jai or similar. Pahalgam: Arabian Nights, Falcon Heights, A S Resorts, Indus Resort, The Classic Crown, Classic Estate, Ababeel Heights, Ahmed Villa, Home 2, The Peace Villa or similar.',
    slabs: [[2, '16,000'], [4, '12,000'], [6, '11,499'], [8, '11,000'], [10, '10,750'], [12, '10,550'], [14, '10,200'], [16, '10,050']],
    days: ['kashmir-srinagar', 'kashmir-sonamarg', 'kashmir-pahalgam', 'kashmir-gulmarg', 'kashmir'],
    dates: 'Valid until 31 March 2027, except blackout dates.',
    notes: ['Pickup and drop from Jammu instead of Srinagar costs extra for the whole tour: ₹8,000 by sedan, ₹13,000 by Innova, ₹18,000 by tempo traveller.'] },
  'Kerala Highlights': { place: 'Kerala', title: 'Kerala 4N/5D tour package from Hyderabad: Munnar, Thekkady and Alleppey',
    intro: 'Two nights among the tea hills of Munnar, a night in Thekkady near the Periyar tiger reserve, and a night on a private houseboat in the Alleppey backwaters, with a private car throughout.',
    best: 'September to March. The June–August monsoon is quieter and greener, good for Ayurveda stays.',
    incl: ['2 nights in Munnar and 1 in Thekkady in 3-star hotels, with daily breakfast', '1 night on a private houseboat in Alleppey with all meals on board', 'Private car with driver for all transfers and sightseeing', 'Pickup at Kochi and drop at Kochi airport or railway station'],
    excl: ['Entry tickets, Periyar boat ride, Kathakali and other optional shows'],
    days: ['kerala-munnar', 'kerala-eravikulam', 'kerala-thekkady', 'kerala-alleppey', 'kerala-kochi'] },
  'Kerala with Kovalam': { place: 'Kerala', title: 'Kerala 6N/7D tour package from Hyderabad: Munnar, Thekkady, Alleppey and Kovalam',
    intro: 'The classic Kerala loop with two extra nights by the sea: tea hills in Munnar, the Periyar forests at Thekkady, a houseboat night in Alleppey, then the beaches of Kovalam near Thiruvananthapuram.',
    best: 'September to March. The June–August monsoon is quieter and greener, good for Ayurveda stays.',
    incl: ['2 nights in Munnar, 1 in Thekkady and 2 in Kovalam in 3-star hotels, with daily breakfast', '1 night on a private houseboat in Alleppey with all meals on board', 'Private car with driver for all transfers and sightseeing', 'Pickup at Kochi, drop at Thiruvananthapuram airport or railway station'],
    excl: ['Entry tickets, Periyar boat ride, Kathakali and other optional shows', 'Temple dress code items for the Padmanabhaswamy temple'],
    days: ['kerala-munnar', 'kerala-eravikulam', 'kerala-thekkady', 'kerala-alleppey', 'kerala-kovalam', 'kerala-kovalam2', 'kerala-kovalam'] },
  Kerala: { title: 'Kerala tour package from Hyderabad',
    intro: 'Tea estates in Munnar, spice gardens in Thekkady and a night on an Alleppey houseboat, finishing with Fort Kochi.',
    best: 'September to March. The June–August monsoon is quieter and greener, good for Ayurveda stays.',
    days: ['kerala-munnar', 'kerala-eravikulam', 'kerala-thekkady', 'kerala-alleppey', 'kerala-kochi', 'kerala-kochi'] },
  Andaman: { title: 'Andaman tour package from Hyderabad',
    intro: 'Port Blair and the Cellular Jail, Radhanagar beach on Havelock, snorkelling at Elephant beach and a day on Neil Island, with inter-island ferries booked for you.',
    best: 'October to May, when the sea is calm for ferries and snorkelling.',
    days: ['andaman-jail', 'andaman', 'andaman-elephant', 'andaman-neil', 'andaman-jail', 'andaman'] },
  'Andaman Islands Short Break': { place: 'Andaman', title: 'Andaman 4N/5D tour package from Hyderabad: Port Blair and Havelock',
    intro: 'Two nights in Port Blair for the Cellular Jail and Ross Island, and two on Havelock for Radhanagar and Elephant beaches.',
    best: 'October to May, when the sea is calm for ferries and snorkelling.',
    incl: ['2 nights in Port Blair and 2 on Havelock in 3-star hotels, with daily breakfast', 'Ferry tickets between Port Blair and Havelock', 'Airport, jetty and sightseeing transfers'],
    excl: ['Entry and permit fees, the light and sound show, and Ross Island boat tickets', 'Snorkelling, sea walk, scuba and other water sports'],
    days: ['andaman-jail', 'andaman', 'andaman-elephant', 'andaman-ross', 'andaman'] },
  'Andaman with Neil Island': { place: 'Andaman', title: 'Andaman 6N/7D tour package from Hyderabad: Port Blair, Havelock and Neil',
    intro: 'A week across three islands: Port Blair with Ross and North Bay islands, two nights on Havelock and a night on quiet Neil Island.',
    best: 'October to May, when the sea is calm for ferries and snorkelling.',
    incl: ['3 nights in Port Blair, 2 on Havelock and 1 on Neil Island in 3-star hotels, with daily breakfast', 'Ferry tickets between Port Blair, Havelock and Neil Island', 'Airport, jetty and sightseeing transfers'],
    excl: ['Entry and permit fees, the light and sound show, and Ross and North Bay boat tickets', 'Snorkelling, sea walk, scuba and other water sports'],
    days: ['andaman-jail', 'andaman-ross', 'andaman', 'andaman-elephant', 'andaman-neil', 'andaman-jail', 'andaman'] },
  'Goa Beach Break': { place: 'Goa', title: 'Goa 4N/5D tour package from Hyderabad',
    intro: 'Four nights near Calangute with a day in North Goa, a day among the churches of Old Goa and Panjim, and a free day for the beach, water sports or Dudhsagar falls.',
    best: 'November to February. Monsoon (June–September) is lush but many beach shacks close.',
    incl: ['4 nights in a 3-star hotel near Calangute with daily breakfast', 'Airport or railway station pickup and drop', 'North Goa and Old Goa sightseeing by AC vehicle'],
    excl: ['Entry tickets, water sports and the Mandovi river cruise', 'Dudhsagar falls trip (optional, priced separately)'],
    days: ['goa', 'goa-aguada', 'goa-bomjesus', 'goa-dudhsagar', 'goa'] },
  'Goa North and South': { place: 'Goa', title: 'Goa 5N/6D tour package from Hyderabad: North and South Goa',
    intro: 'Five nights covering both halves of Goa: the forts and beaches of the north, the churches of Old Goa, and the quieter southern beaches from Colva to Palolem.',
    best: 'November to February. Monsoon (June–September) is lush but many beach shacks close.',
    incl: ['5 nights in a 3-star hotel with daily breakfast', 'Airport or railway station pickup and drop', 'North Goa, Old Goa and South Goa sightseeing by AC vehicle'],
    excl: ['Entry tickets, water sports and the Mandovi river cruise', 'Dudhsagar falls trip (optional, priced separately)'],
    days: ['goa', 'goa-aguada', 'goa-bomjesus', 'goa-palolem', 'goa-dudhsagar', 'goa'] },
  'Goa Long Stay': { place: 'Goa', title: 'Goa 6N/7D tour package from Hyderabad: 3 nights North, 3 nights South',
    intro: 'A relaxed week split between two hotels: three nights in North Goa for the forts and busy beaches, then three in South Goa near Colva for quiet sands, Cabo de Rama and Palolem.',
    best: 'November to February. Monsoon (June–September) is lush but many beach shacks close.',
    incl: ['3 nights in North Goa and 3 nights in South Goa in 3-star hotels, with daily breakfast', 'Airport or railway station pickup and drop, and the transfer between hotels', 'North Goa, Old Goa and South Goa sightseeing by AC vehicle'],
    excl: ['Entry tickets, water sports and the Mandovi river cruise', 'Dudhsagar falls trip (optional, priced separately)'],
    days: ['goa', 'goa-chapora', 'goa-bomjesus', 'goa-colva', 'goa-palolem', 'goa-dudhsagar', 'goa'] },
  'Mysore and Ooty': { place: 'South India', title: 'Mysore and Ooty 4N/5D tour package from Hyderabad',
    intro: 'Two nights in Mysore for the palace, Chamundi Hills and Brindavan Gardens, then two nights in Ooty after a drive through the Bandipur and Mudumalai forests.',
    best: 'October to March for cool, clear days. April and May are busy summer months in Ooty and Kodaikanal.',
    incl: ['2 nights in Mysore and 2 in Ooty in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup at Bengaluru, drop at Coimbatore'],
    excl: ['Entry tickets, safaris, boat rides and toy train tickets'],
    days: ['mysore-brindavan', 'mysore-palace', 'ooty-lake', 'ooty-train', 'ooty-lake'] },
  'Mysore, Coorg and Ooty': { place: 'South India', title: 'Mysore, Coorg and Ooty 5N/6D tour package from Hyderabad',
    intro: 'The classic South India hill loop: a night in Mysore, two in the coffee hills of Coorg and two in Ooty, with the Tibetan Golden Temple at Bylakuppe on the way.',
    best: 'October to March for cool, clear days. April and May are busy summer months in Ooty and Kodaikanal.',
    incl: ['1 night in Mysore, 2 in Coorg and 2 in Ooty in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup at Bengaluru, drop at Coimbatore'],
    excl: ['Entry tickets, safaris, boat rides and toy train tickets'],
    days: ['mysore-brindavan', 'mysore-palace', 'coorg-abbey', 'coorg-bylakuppe', 'ooty-train', 'ooty-lake'] },
  'Bengaluru, Mysore, Coorg and Ooty': { place: 'South India', title: 'Bengaluru, Mysore, Coorg and Ooty 6N/7D tour package from Hyderabad',
    intro: "A week through Karnataka and the Nilgiris: Bengaluru's gardens, the palace city of Mysore, two nights in Coorg and two in Ooty.",
    best: 'October to March for cool, clear days. April and May are busy summer months in Ooty and Kodaikanal.',
    incl: ['1 night each in Bengaluru and Mysore, 2 in Coorg and 2 in Ooty in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup at Bengaluru, drop at Coimbatore'],
    excl: ['Entry tickets, safaris, boat rides and toy train tickets'],
    days: ['bengaluru', 'mysore-palace', 'coorg-bylakuppe', 'coorg-abbey', 'ooty-lake', 'ooty-train', 'ooty-lake'] },
  'Coorg and Chikmagalur': { place: 'Karnataka', title: 'Coorg and Chikmagalur 4N/5D tour package from Hyderabad',
    intro: 'Two coffee-country hill stations: the peaks and estates of Chikmagalur, the Hoysala temple at Belur, then the waterfalls and viewpoints of Coorg.',
    best: 'September to March. The monsoon (June to August) is green but very wet, and some falls and roads close.',
    incl: ['2 nights in Chikmagalur and 2 in Coorg in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup and drop at Bengaluru'],
    excl: ['Entry tickets, jeep rides to the falls and elephant camp activities'],
    days: ['chikmagalur', 'chikmagalur', 'belur', 'coorg-abbey', 'coorg-bylakuppe'] },
  'Wayanad': { place: 'South India', title: 'Wayanad 4N/5D tour package from Hyderabad',
    intro: 'Four nights in the forested hills of Wayanad: prehistoric carvings in the Edakkal caves, the Banasura Sagar dam, Pookode lake and the Thirunelli temple.',
    best: 'September to May. Heavy monsoon rain from June to August can close trails and Kuruva island.',
    incl: ['4 nights in a 3-star resort or hotel in Wayanad with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup and drop at Kozhikode'],
    excl: ['Entry tickets, Muthanga safari and Kuruva island raft charges'],
    days: ['wayanad-pookode', 'wayanad-edakkal', 'wayanad-banasura', 'wayanad-pookode', 'wayanad-pookode'] },
  'Ooty and Kodaikanal': { place: 'South India', title: 'Ooty and Kodaikanal 5N/6D tour package from Hyderabad',
    intro: "Three nights in the Nilgiris around Ooty and Coonoor, then two in Kodaikanal, the 'princess of hill stations', ending at Madurai.",
    best: 'October to March for cool, clear days. April and May are busy summer months in Ooty and Kodaikanal.',
    incl: ['3 nights in Ooty and 2 in Kodaikanal in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup at Coimbatore, drop at Madurai'],
    excl: ['Entry tickets, safaris, boat rides and toy train tickets'],
    days: ['ooty-lake', 'ooty-train', 'ooty-train', 'kodaikanal-lake', 'kodaikanal-lake', 'kodaikanal-lake'] },
  'Coorg, Ooty and Kodaikanal': { place: 'South India', title: 'Coorg, Ooty and Kodaikanal 6N/7D tour package from Hyderabad',
    intro: 'Three hill stations in a week: the coffee hills of Coorg, Ooty in the Nilgiris and the lakeside town of Kodaikanal, two nights each.',
    best: 'October to March for cool, clear days. April and May are busy summer months in Ooty and Kodaikanal.',
    incl: ['2 nights each in Coorg, Ooty and Kodaikanal in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup at Bengaluru, drop at Madurai'],
    excl: ['Entry tickets, safaris, boat rides and toy train tickets'],
    days: ['coorg-rajaseat', 'coorg-abbey', 'mysore-palace', 'ooty-train', 'kodaikanal-lake', 'kodaikanal-lake', 'kodaikanal-lake'] },
  'Royal Rajasthan': { place: 'Rajasthan', title: 'Rajasthan 5N/6D tour package from Hyderabad: Jaipur, Jodhpur and Udaipur',
    intro: 'The three great cities of Rajasthan: the forts and palaces of Jaipur, the blue city under Mehrangarh at Jodhpur, and the lakes of Udaipur, with the Ranakpur temple on the way.',
    best: 'October to March. April to June is very hot; July to September brings the monsoon to Udaipur.',
    incl: ['2 nights in Jaipur, 1 in Jodhpur and 2 in Udaipur in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup at Jaipur, drop at Udaipur'],
    excl: ['Monument entry tickets, guides and the Lake Pichola boat ride'],
    days: ['raj-hawamahal', 'raj-amber', 'raj-jodhpur', 'raj-udaipur', 'raj-udaipur', 'raj-udaipur'] },
  'Rajasthan with Pushkar': { place: 'Rajasthan', title: 'Rajasthan 6N/7D tour package from Hyderabad: Jaipur, Pushkar, Jodhpur and Udaipur',
    intro: 'A week across Rajasthan with a night by the holy lake at Pushkar between Jaipur and Jodhpur, ending among the lakes of Udaipur.',
    best: 'October to March. April to June is very hot; July to September brings the monsoon to Udaipur.',
    incl: ['2 nights in Jaipur, 1 in Pushkar, 1 in Jodhpur and 2 in Udaipur in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup at Jaipur, drop at Udaipur'],
    excl: ['Monument entry tickets, guides and the Lake Pichola boat ride'],
    days: ['raj-hawamahal', 'raj-amber', 'raj-pushkar', 'raj-jodhpur', 'raj-udaipur', 'raj-udaipur', 'raj-udaipur'] },
  'Gangtok and Darjeeling': { place: 'Sikkim', title: 'Gangtok and Darjeeling 4N/5D tour package from Hyderabad',
    intro: 'Two nights in Gangtok with a day at Tsomgo lake, then two in Darjeeling for the Tiger Hill sunrise over Kanchenjunga and the tea gardens.',
    best: 'March to May and October to December for clear mountain views. Tsomgo lake can close after snowfall.',
    incl: ['2 nights in Gangtok and 2 in Darjeeling in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup and drop at Bagdogra or New Jalpaiguri', 'Tsomgo lake permit'],
    excl: ['Entry tickets, the ropeway and the Darjeeling toy train'],
    days: ['sik-gangtok', 'sik-tsomgo', 'sik-gangtok', 'sik-tigerhill', 'sik-tigerhill'] },
  'Sikkim and Darjeeling': { place: 'Sikkim', title: 'Gangtok and Darjeeling 5N/6D tour package from Hyderabad',
    intro: 'Three nights in Gangtok for Tsomgo lake and the monasteries, then two in Darjeeling for Tiger Hill, Batasia Loop and the tea estates.',
    best: 'March to May and October to December for clear mountain views. Tsomgo lake can close after snowfall.',
    incl: ['3 nights in Gangtok and 2 in Darjeeling in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup and drop at Bagdogra or New Jalpaiguri', 'Tsomgo lake permit'],
    excl: ['Entry tickets, the ropeway and the Darjeeling toy train'],
    days: ['sik-gangtok', 'sik-tsomgo', 'sik-gangtok', 'sik-tigerhill', 'sik-tigerhill', 'sik-tigerhill'] },
  'Ladakh': { place: 'Ladakh', title: 'Leh Ladakh 5N/6D tour package from Hyderabad: Leh, Nubra and Pangong',
    intro: 'Three nights in Leh with a full day to acclimatise, a night in Nubra Valley over Khardung La and a night by Pangong lake.',
    best: 'May to September, when the high passes are open. Rest well on the first day: Leh is at 3,500 m.',
    incl: ['3 nights in Leh in a 3-star hotel, 1 night in Nubra and 1 at Pangong in camps or guest houses, with daily breakfast', 'Private SUV with driver for all transfers and sightseeing', 'Inner line permits for Nubra and Pangong', 'Pickup and drop at Leh airport'],
    excl: ['Monastery entry tickets, camel rides and oxygen cylinders'],
    days: ['lad-leh', 'lad-leh', 'lad-nubra', 'lad-nubra', 'lad-nubra', 'lad-leh'] },
  'Mussoorie, Corbett and Nainital': { place: 'Uttarakhand', title: 'Mussoorie, Jim Corbett and Nainital 5N/6D tour package from Hyderabad',
    intro: 'Two nights in Mussoorie, a night at Jim Corbett with an optional jeep safari, and two nights by the lakes of Nainital, starting and ending in Delhi.',
    best: "March to June and September to November. Corbett's Dhikala zone is open mid-November to mid-June.",
    incl: ['2 nights in Mussoorie, 1 at Jim Corbett and 2 in Nainital in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup and drop in Delhi'],
    excl: ['Corbett jeep safari, boating and entry tickets'],
    days: ['utk-mussoorie', 'utk-mussoorie', 'utk-corbett', 'utk-nainital', 'utk-nainital', 'utk-nainital'] },
  'Golden Triangle': { place: 'Delhi, Agra and Jaipur', title: 'Golden Triangle 5N/6D tour package from Hyderabad: Delhi, Agra and Jaipur',
    intro: "India's classic first trip: two nights in Delhi, a night in Agra for the Taj Mahal, and two in Jaipur for the Amber Fort and the old city.",
    best: 'October to March. The Taj Mahal is closed on Fridays.',
    incl: ['2 nights in Delhi, 1 in Agra and 2 in Jaipur in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup in Delhi, drop at Jaipur'],
    excl: ['Monument entry tickets and guides'],
    days: ['gt-indiagate', 'gt-qutub', 'gt-taj', 'gt-taj', 'raj-amber', 'raj-hawamahal'] },
  'Meghalaya and Kaziranga': { place: 'Meghalaya', title: 'Meghalaya and Kaziranga 5N/6D tour package from Hyderabad',
    intro: 'A night at Kaziranga for the one-horned rhino, two in Shillong and two in Cherrapunji, with a day at the clear waters of Dawki and the root bridges of Mawlynnong.',
    best: 'October to April. June to September is very wet in Cherrapunji, though the waterfalls are at their fullest.',
    incl: ['1 night in Kaziranga, 2 in Shillong and 2 in Cherrapunji in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup and drop at Guwahati'],
    excl: ['Kaziranga jeep or elephant safari, Dawki boat ride and entry tickets'],
    days: ['ne-kaziranga', 'ne-kaziranga', 'ne-shillong', 'ne-nohkalikai', 'ne-dawki', 'ne-shillong'] },
  'Varanasi, Prayagraj and Ayodhya': { place: 'Varanasi', title: 'Varanasi, Prayagraj and Ayodhya 4N/5D tour package from Hyderabad',
    intro: 'Two nights in Varanasi for the ghats and the Ganga aarti, a night at the Triveni Sangam in Prayagraj and a night in Ayodhya at the Ram Janmabhoomi temple.',
    best: 'October to March. Summers are very hot; large festivals and Magh Mela bring crowds and higher prices.',
    incl: ['2 nights in Varanasi, 1 in Prayagraj and 1 in Ayodhya in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup at Varanasi, drop at Ayodhya'],
    excl: ['Boat rides, special darshan tickets and guides'],
    days: ['up-varanasi', 'up-varanasi', 'up-sangam', 'up-ayodhya', 'up-ayodhya'] },
  'Madurai, Rameswaram and Kanyakumari': { place: 'Tamil Nadu', title: 'Madurai, Rameswaram and Kanyakumari 4N/5D tour package from Hyderabad',
    intro: 'The southern temple circuit: the Meenakshi temple at Madurai, the Ramanathaswamy temple and Dhanushkodi at Rameswaram, and two nights at the tip of India in Kanyakumari.',
    best: 'October to March. Temples have dress codes; carry a dhoti or saree for some shrines.',
    incl: ['1 night in Madurai, 1 in Rameswaram and 2 in Kanyakumari in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup at Madurai, drop at Thiruvananthapuram'],
    excl: ['Ferry tickets to the Vivekananda Rock, special darshan tickets and guides'],
    days: ['tn-meenakshi', 'tn-rameswaram', 'tn-kanyakumari', 'tn-kanyakumari', 'tn-kanyakumari'] },
  'Puri, Konark and Bhubaneswar': { place: 'Odisha', title: 'Puri, Konark and Bhubaneswar 4N/5D tour package from Hyderabad',
    intro: 'Four nights by the sea in Puri for the Jagannath temple, the Sun Temple at Konark and a boat on Chilika lake, ending among the temples of Bhubaneswar.',
    best: 'October to March. The Rath Yatra (June or July) is spectacular but very crowded.',
    incl: ['4 nights in a 3-star hotel in Puri with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup and drop at Bhubaneswar'],
    excl: ['Chilika boat ride, entry tickets and guides'],
    days: ['od-puri', 'od-puri', 'od-konark', 'od-chilika', 'od-lingaraj'] },
  'Dwarka, Somnath and Gir': { place: 'Gujarat', title: 'Dwarka, Somnath and Gir 4N/5D tour package from Hyderabad',
    intro: 'Two nights in Dwarka for the Dwarkadhish temple and Bet Dwarka, a night by the sea at the Somnath Jyotirlinga, and a night in Sasan Gir, home of the Asiatic lion.',
    best: 'October to March. Gir National Park is closed from mid-June to mid-October.',
    incl: ['2 nights in Dwarka, 1 in Somnath and 1 in Sasan Gir in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup at Jamnagar or Rajkot, drop at Rajkot'],
    excl: ['Gir safari permit and jeep, Bet Dwarka boat and the light and sound show'],
    days: ['gj-dwarka', 'gj-dwarka', 'gj-somnath', 'gj-somnath', 'gj-gir'] },
  'Amritsar, Dalhousie and Dharamshala': { place: 'Himachal and Punjab', title: 'Amritsar, Dalhousie and Dharamshala 5N/6D tour package from Hyderabad',
    intro: "The Golden Temple and the Wagah border in Amritsar, two nights in Dalhousie with a day at Khajjiar's meadow, and two in Dharamshala and McLeod Ganj.",
    best: 'March to June and September to November. Snow is likely in Dalhousie and Khajjiar from December to February.',
    incl: ['1 night in Amritsar, 2 in Dalhousie and 2 in Dharamshala in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup and drop at Amritsar'],
    excl: ['Entry tickets, paragliding and other activities'],
    days: ['pb-golden', 'hp-dalhousie', 'hp-khajjiar', 'hp-mcleodganj', 'hp-mcleodganj', 'pb-golden'] },
  'Pondicherry and Mahabalipuram': { place: 'Pondicherry', title: 'Pondicherry and Mahabalipuram 4N/5D tour package from Hyderabad',
    intro: 'The Pallava temples of Kanchipuram and Mahabalipuram, then three nights in Pondicherry for its French Quarter, beaches and Auroville.',
    best: 'October to March. April to June is hot and humid.',
    incl: ['1 night in Mahabalipuram and 3 in Pondicherry in 3-star hotels, with daily breakfast', 'Private car with driver for all transfers and sightseeing', 'Pickup and drop at Chennai'],
    excl: ['Entry tickets, Paradise beach ferry and guides'],
    days: ['tn-shoretemple', 'tn-shoretemple', 'py-promenade', 'py-auroville', 'py-promenade'] },
  Thailand: { title: 'Thailand tour package from Hyderabad',
    intro: 'Pattaya with a Coral Island speedboat trip and the Alcazar show, then Bangkok’s temples, Safari World and Marine Park.',
    best: 'November to March, the cool and dry season.' },
  Himachal: { title: 'Shimla Manali tour package from Hyderabad',
    intro: 'Shimla’s Mall Road and Kufri, then Manali with Solang valley, the Atal Tunnel and Sissu, starting and ending at Chandigarh.',
    best: 'March to June for sightseeing; December to February for snow (the Atal Tunnel can close after heavy snowfall).',
    days: ['himachal-shimla', 'himachal-shimla', 'himachal', 'himachal-solang', 'himachal', 'himachal-hadimba', 'himachal'] },
  'Shimla and Manali Short Break': { place: 'Himachal', title: 'Shimla and Manali 4N/5D tour package from Hyderabad',
    intro: 'A night in Shimla with Kufri, then three nights in Manali for Solang valley, the Atal Tunnel and the old temples, starting and ending at Chandigarh.',
    best: 'March to June for sightseeing; December to February for snow (the Atal Tunnel can close after heavy snowfall).',
    incl: ['1 night in Shimla and 3 in Manali in 3-star hotels, with daily breakfast', 'Private car with driver for transfers and sightseeing', 'Pickup and drop at Chandigarh'],
    excl: ['Rohtang permit, Solang activities and local taxis where private cars are not allowed', 'Entry tickets'],
    days: ['himachal-shimla', 'himachal', 'himachal-hadimba', 'himachal-solang', 'himachal'] },
  'Shimla and Manali': { place: 'Himachal', title: 'Shimla and Manali 5N/6D tour package from Hyderabad',
    intro: 'Two nights in Shimla and three in Manali, with Kufri, the Kullu valley drive, Solang valley and the Atal Tunnel to Sissu.',
    best: 'March to June for sightseeing; December to February for snow (the Atal Tunnel can close after heavy snowfall).',
    incl: ['2 nights in Shimla and 3 in Manali in 3-star hotels, with daily breakfast', 'Private car with driver for transfers and sightseeing', 'Pickup and drop at Chandigarh'],
    excl: ['Rohtang permit, Solang activities and local taxis where private cars are not allowed', 'Entry tickets'],
    days: ['himachal-shimla', 'himachal-shimla', 'himachal', 'himachal-solang', 'himachal-hadimba', 'himachal'] },
  Singapore: { title: 'Singapore tour package from Hyderabad',
    intro: 'Universal Studios, Sentosa with the cable car and the domes at Gardens by the Bay, plus a city tour and private airport transfers, over four nights.',
    best: 'All year. February to April is usually the driest; November to January is the wetter monsoon season.',
    indicative: true,
    incl: ["4 nights' hotel stay with daily breakfast", 'Airport pickup and drop', 'Singapore city tour', 'Universal Studios Singapore tickets with transfers', 'Sentosa with one-way cable car', 'Gardens by the Bay: Flower Dome and Cloud Forest'] },
  'Bali Pool Villa': { place: 'Bali', title: 'Bali pool villa honeymoon package from Hyderabad',
    intro: 'Four nights in a deluxe hotel and two in a private pool villa with a floating breakfast, plus water sports, an ATV ride, the Gates of Heaven, Ubud and the Kecak dance at Uluwatu.',
    best: 'April to October, the dry season.',
    indicative: true,
    incl: ["4 nights in a deluxe hotel and 2 nights in a private pool villa, daily breakfast", 'One floating breakfast at the villa', 'Jet ski, parasailing and banana boat', 'Tandem ATV ride and Aloha swing', 'Gates of Heaven, Besakih, Tirta Gangga, Ubud, Kintamani, Tegenungan, Uluwatu, GWK and Kecak dance', 'Airport, inter-hotel and sightseeing transfers by private vehicle'] },
  'Europe Highlights': { ...EUROPE, title: 'Europe tour package from Hyderabad: Paris to Budapest',
    intro: 'Paris, Munich, Salzburg, Ljubljana and Budapest in eight days, a winter route through five countries with travel between the cities arranged for you.',
    dates: '16–23 Dec 2026 from ₹86,499; 10–17 Jan 2027 from ₹91,500 per adult.', incl: europeIncl(7) },
  'Central Europe': { ...EUROPE, title: 'Central Europe tour package from Hyderabad',
    intro: 'Munich, Salzburg, Ljubljana and Budapest in a week: Bavarian beer halls, Mozart’s hometown, Slovenia’s riverside capital and the Danube at Budapest.',
    dates: '13–19 Jan 2027 from ₹1,02,499 per adult.', incl: europeIncl(6) },
  'Europe Grand Tour': { ...EUROPE, title: 'Europe grand tour package from Hyderabad: Paris, Zurich to Budapest',
    intro: 'Ten days from Paris through Switzerland, Munich, Salzburg and Ljubljana to Budapest, across six countries.',
    dates: '10–19 Jan 2027 from ₹1,19,500 per adult.', incl: europeIncl(9) },
  'Paris Swiss Italy': { ...EUROPE, title: 'Paris, Switzerland and Italy tour package from Hyderabad',
    intro: 'Paris, Zurich, Milan, Venice and Rome in ten days: the classic first trip to Europe, ending with the Vatican and the Colosseum.',
    dates: '10–19 Dec 2026 from ₹1,65,499; 10–19 Jan 2027 from ₹1,67,000 per adult.', incl: europeIncl(9) },

  "Rhine, Amsterdam & Paris": { ...EM, title: "Rhine, Amsterdam & Paris escorted tour: Frankfurt to Paris",
    intro: "A 7-day escorted coach tour from Frankfurt to Paris, taking in Cologne, Amsterdam and Brussels. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Wednesdays from Frankfurt, through the 2026–27 season. Operated by Europamundo as \"From Frankfurt to Paris\"; we confirm open dates and the final price with your quote.", incl: emIncl(6) },
  "Italy & Vienna": { ...EM, title: "Italy & Vienna escorted tour: Rome to Vienna",
    intro: "An 8-day escorted coach tour from Rome to Vienna, taking in Florence, Venice, Innsbruck and Salzburg. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Sundays from Rome, through the 2026–27 season. Operated by Europamundo as \"Classical Symphony\"; we confirm open dates and the final price with your quote.", incl: emIncl(7) },
  "Prague to Paris": { ...EM, title: "Prague to Paris escorted tour: Prague to Paris",
    intro: "An 8-day escorted coach tour from Prague to Paris, taking in Pilsen, Rothenburg, Frankfurt, Cologne, Amsterdam and Brussels. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Mondays from Prague, through the 2026–27 season. Operated by Europamundo as \"From Prague to Paris\"; we confirm open dates and the final price with your quote.", incl: emIncl(7) },
  "Paris & Switzerland": { ...EM, title: "Paris & Switzerland escorted tour: Paris to Zurich",
    intro: "An 8-day escorted coach tour from Paris to Zurich, taking in Burgundy, Beaune, Lyon, Geneva and Lucerne. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Saturdays from Paris, through the 2026–27 season. Operated by Europamundo as \"French and Swiss Spirit\"; we confirm open dates and the final price with your quote.", incl: emIncl(7) },
  "Prague, Swiss Alps & Rome": { ...EM, title: "Prague, Swiss Alps & Rome escorted tour: Prague to Rome",
    intro: "A 9-day escorted coach tour from Prague to Rome, taking in Munich, Innsbruck, Zurich, Lucerne, Bellinzona and Como. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Mondays from Prague, through the 2026–27 season. Operated by Europamundo as \"Majestic Europe\"; we confirm open dates and the final price with your quote.", incl: emIncl(8) },
  "Amsterdam, Paris & Switzerland": { ...EM, title: "Amsterdam, Paris & Switzerland escorted tour: Amsterdam to Zurich",
    intro: "A 10-day escorted coach tour from Amsterdam to Zurich, taking in Brussels, Paris, Burgundy, Beaune, Lyon and Geneva. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Thursdays from Amsterdam, through the 2026–27 season. Operated by Europamundo as \"Desired Europe end Zurich\"; we confirm open dates and the final price with your quote.", incl: emIncl(9) },
  "Italy & Eastern Europe": { ...EM, title: "Italy & Eastern Europe escorted tour: Rome to Frankfurt",
    intro: "A 12-day escorted coach tour from Rome to Frankfurt, taking in Florence, Venice, Innsbruck, Salzburg, Vienna and Budapest. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Sundays from Rome, through the 2026–27 season. Operated by Europamundo as \"A Touch of Europe\"; we confirm open dates and the final price with your quote.", incl: emIncl(11) },
  "Italy, Switzerland & Paris": { ...EM, title: "Italy, Switzerland & Paris escorted tour: Rome to Paris",
    intro: "A 10-day escorted coach tour from Rome to Paris, taking in Florence, Venice, Innsbruck, Zurich, Lucerne and Strasbourg. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Sundays from Rome, through the 2026–27 season. Operated by Europamundo as \"A Time to Remember\"; we confirm open dates and the final price with your quote.", incl: emIncl(9) },
  "Switzerland, Italy & Austria": { ...EM, title: "Switzerland, Italy & Austria escorted tour: Zurich to Vienna",
    intro: "A 12-day escorted coach tour from Zurich to Vienna, taking in Lucerne, Bellinzona, Como, Milan, Pisa and Rome. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Wednesdays from Zurich, through the 2026–27 season. Operated by Europamundo as \"A European Odyssey\"; we confirm open dates and the final price with your quote.", incl: emIncl(11) },
  "London, Paris & Zurich": { ...EM, title: "London, Paris & Zurich escorted tour: London to Zurich",
    intro: "An 11-day escorted coach tour from London to Zurich, taking in Calais, Amiens, Paris, Burgundy, Beaune and Lyon. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Wednesdays from London, through the 2026–27 season. Operated by Europamundo as \"London, Paris and Zurich\"; we confirm open dates and the final price with your quote.", incl: emIncl(10) },
  "Prague to London": { ...EM, title: "Prague to London escorted tour: Prague to London",
    intro: "An 11-day escorted coach tour from Prague to London, taking in Munich, Innsbruck, Zurich, Lucerne, Strasbourg and Paris. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Mondays from Prague, through the 2026–27 season. Operated by Europamundo as \"Great European Cities\"; we confirm open dates and the final price with your quote.", incl: emIncl(10) },
  "Amsterdam, Berlin, Prague & Paris": { ...EM, title: "Amsterdam, Berlin, Prague & Paris escorted tour: Amsterdam to Paris",
    intro: "A 13-day escorted coach tour from Amsterdam to Paris, taking in Hamelin, Berlin, Dresden, Prague, Munich and Innsbruck. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Thursdays from Amsterdam, through the 2026–27 season. Operated by Europamundo as \"From Amsterdam to Paris\"; we confirm open dates and the final price with your quote.", incl: emIncl(12) },
  "Spain to Amsterdam": { ...EM, title: "Spain to Amsterdam escorted tour: Madrid to Amsterdam",
    intro: "A 15-day escorted coach tour from Madrid to Amsterdam, taking in Zaragoza, Poblet, Barcelona, Girona, Chambéry and Geneva. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Saturdays from Madrid, through the 2026–27 season. Operated by Europamundo as \"Essential Europe\"; we confirm open dates and the final price with your quote.", incl: emIncl(14) },
  "Rome to Berlin": { ...EM, title: "Rome to Berlin escorted tour: Rome to Berlin",
    intro: "A 16-day escorted coach tour from Rome to Berlin, taking in Florence, Venice, Innsbruck, Zurich, Lucerne and Strasbourg. Hotels, coach travel and a tour escort are arranged by the operator; we book it for you from Hyderabad.",
    dates: "Starts on Sundays from Rome, through the 2026–27 season. Operated by Europamundo as \"Around Europe\"; we confirm open dates and the final price with your quote.", incl: emIncl(15) },
  'Danube Christmas River Cruise': { ...EM, title: 'Danube Christmas market river cruise: Vienna, Budapest and Bratislava',
    intro: 'Four nights on the Danube aboard the MS Arena, sailing from Vienna to Budapest and Bratislava and back, timed for the Christmas markets. Meals on board are included from the first dinner to the last breakfast.',
    best: 'Late November and December, when the Christmas markets are open.',
    dates: 'Sails from Vienna on Mondays, Wednesdays and Saturdays in the Christmas market season. Operated by Europamundo as "Danube Christmas Markets - Superior - MS ARENA"; we confirm open dates, cabin deck and the final price with your quote.',
    incl: ['4 nights in an outside cabin on the MS Arena', 'Full board from dinner on day 1 to breakfast on day 5', 'Arrival transfer to the ship', 'Port taxes', 'Porterage when boarding and leaving the ship'],
    excl: ['Optional guided tours in Vienna, Budapest and Bratislava'], fullBoard: true },
  'Kerala with Varkala': { place: 'Kerala', title: 'Kerala 6N/7D tour package from Hyderabad: Munnar, Alleppey houseboat, Varkala and Kovalam',
    intro: 'Two nights in the tea hills of Munnar, a night on a private houseboat in the Alleppey backwaters, a night at the Varkala cliffs and two by the sea at Kovalam, with a private car throughout.',
    best: 'September to March. The June–August monsoon is quieter and greener, good for Ayurveda stays.',
    incl: ['2 nights in Munnar with breakfast and dinner', '1 night on a private houseboat in Alleppey with breakfast and dinner', '1 night in Varkala and 2 in Kovalam with daily breakfast', 'Private car with driver (for example a Kia Carens) for all transfers and sightseeing', 'Pickup at Kochi airport or railway station, drop at Thiruvananthapuram airport or railway station'],
    hotels: 'Munnar: Misty Mountain Resort. Varkala: West Bay Marisol. Kovalam: Soma Palmshore. Or similar, subject to availability.',
    excl: ['Entry tickets, the Poovar boat ride, the Kathakali and Kalaripayattu show, elephant rides and Ayurvedic massage (the Alleppey houseboat and its backwater cruise are included)'],
    meals: 'Lunch every day, dinner in Varkala and Kovalam, and personal expenses',
    mealSummary: 'Daily breakfast; dinner in Munnar and on the houseboat',
    named: true, dates: 'Any date you choose, subject to hotel, transport and tour availability. We confirm the itinerary and the price for your dates in your written quote.',
    desc: 'Kerala 6N/7D from ₹17,850 per person for 6 travelling together: Munnar, a private Alleppey houseboat, Varkala Cliff and Kovalam, with a private car throughout.',
    notes: ['The price is per person when 6 travel together, sharing the car and houseboat. Smaller groups pay more per person; your quote gives the price for your group.'],
    days: ['kerala-munnar', 'kerala-munnar', 'kerala-alleppey', 'kerala-varkala', 'kerala-kovalam2', 'kerala-kovalam', 'kerala-kovalam'] },
  'Bangkok & Phuket': { place: 'Thailand', title: 'Thailand 6N/7D tour package from Hyderabad: Bangkok and Phuket',
    intro: 'Two nights in Bangkok with a day at Safari World and Marine Park, then four in Phuket with a private city tour and a speedboat day to the Phi Phi Islands. Airport transfers are private.',
    best: 'November to April, the dry season on the Andaman coast. May to October brings rain and rougher seas for island trips.',
    incl: ['6 nights with daily breakfast: 2 in Bangkok, 4 in Phuket', 'Private airport transfers in Bangkok and Phuket', 'Safari World and Marine Park with admission and lunch (shared tour)', 'Private Phuket city tour', 'Phi Phi Islands by speedboat with lunch (shared tour)'],
    hotels: 'Bangkok: Ambassador Hotel. Phuket: The Charm Resort. Or similar, subject to availability.',
    excl: ['Travel from Bangkok to Phuket on day 3: you book and pay for it yourself (the private transfers at both ends are included)', 'Entry requirements for Thailand and any related fees: you arrange these yourself', 'Personal travel cover: you arrange this yourself', 'Phi Phi national park fees, paid locally', 'Supplements for festive dates'],
    meals: 'Meals other than daily breakfast and the two tour lunches, and personal expenses',
    named: true, dates: 'Any date you choose, subject to hotel, transport and tour availability. We confirm the itinerary and the price for your dates in your written quote.',
    desc: 'Thailand 6N/7D from ₹37,500 per person, twin sharing: 2 nights in Bangkok with Safari World, 4 in Phuket with a city tour and the Phi Phi Islands.' },
  Turkey: { title: 'Turkey 10N/11D tour package from Hyderabad: Istanbul, Antalya, Pamukkale and Cappadocia',
    intro: 'Istanbul and the Bosphorus, the old harbour of Antalya, the white terraces of Pamukkale and the valleys of Cappadocia, on shared guided tours by air-conditioned coach with an English-speaking guide.',
    best: 'April to June and September to October for mild weather. July and August are hot on the coast, and winters are cold in Cappadocia.',
    incl: ['10 nights with daily breakfast: 5 in Istanbul, 3 in Antalya, 2 in Cappadocia', '3 local lunches on the Antalya, Pamukkale and North Cappadocia tours', 'Airport transfers as listed in the itinerary', 'Shared guided tours by air-conditioned coach with an English-speaking guide, with the listed entrance fees', 'Hotel and city taxes'],
    hotels: 'Istanbul: Feronya Hotel Taksim. Antalya: Mediterra Art. Cappadocia: Antique House Hotel. Or similar, subject to availability.',
    excl: ['Travel between cities on days 4, 7 and 9 (Istanbul to Antalya, Antalya to Cappadocia, Cappadocia to Istanbul): you book and pay for these yourself; the airport transfers listed in the itinerary are included', 'Entry requirements for Turkey and any related fees: you arrange these yourself', 'Personal travel cover: you arrange this yourself', 'Sunrise balloon ride in Cappadocia (about €200 per person, weather permitting) and other optional tours', 'Drinks'],
    meals: 'Meals other than daily breakfast and the 3 local lunches, and personal expenses',
    notes: ['A headscarf is needed for mosque visits.'],
    named: true, dates: 'Any date you choose, subject to hotel, transport and tour availability. We confirm the itinerary and the price for your dates in your written quote.',
    desc: 'Turkey 10N/11D from €935 per adult, twin sharing, land only: Istanbul, Antalya, Pamukkale and Cappadocia on shared guided tours, with breakfast daily.' },
  Vietnam: { title: 'Vietnam 8N/9D tour package from Hyderabad: Hanoi, Ha Long Bay, Hoi An, Phu Quoc and Ho Chi Minh City',
    intro: 'Hanoi and a day cruise on Ha Long Bay, Hoi An and the Golden Bridge at Ba Na Hills from Da Nang, three nights on Phu Quoc island, and a last night in Ho Chi Minh City, with private airport transfers and shared tours.',
    best: 'February to April suits the whole route. Phu Quoc is driest from November to April; Da Nang and Hoi An have their rainy season from September to December.',
    incl: ['8 nights in standard rooms with daily breakfast: 2 in Hanoi, 2 in Da Nang, 3 in Phu Quoc, 1 in Ho Chi Minh City', 'Private airport transfers (driver only)', 'Tours and entrance tickets as listed in the itinerary, with an English-speaking guide on tours', '2 lunches: an Indian set lunch on the Ha Long Bay cruise and a local buffet lunch in Phu Quoc', 'Vinpearl Safari and VinWonders combo ticket with transfers', 'Water bottle on tour days'],
    hotels: 'Standard rooms, double or triple sharing, in hotels confirmed in your written quote.',
    excl: ['Travel between cities on days 3, 5 and 8 (Hanoi to Da Nang, Da Nang to Phu Quoc, Phu Quoc to Ho Chi Minh City): you book and pay for these yourself; the private airport transfers are included', 'Entry requirements for Vietnam and any related fees: you arrange these yourself', 'Personal travel cover: you arrange this yourself', 'Lunch and some attractions at Ba Na Hills', 'Early check-in, late check-out and single room supplement', 'Christmas and New Year surcharges and gala dinners', 'Drinks'],
    meals: 'Meals other than daily breakfast and the 2 tour lunches, and personal expenses',
    notes: ['The price is per adult when 4 travel together, sharing double or triple standard rooms. Smaller groups pay more per person; your quote gives the price for your group.', 'Children under 3 travel free; children aged 3 to 8 pay 75% of the adult price; from 9 they pay the adult price.'],
    named: 'the starting land price for standard rooms', dates: 'Any date you choose, subject to hotel, transport and tour availability. We confirm the itinerary and the price for your dates in your written quote.',
    desc: 'Vietnam 8N/9D from ₹32,000 per adult for 4 travelling together: Hanoi, a Ha Long Bay cruise, Hoi An, Ba Na Hills, Phu Quoc and Ho Chi Minh City.' },
  'Bali Beach Break': { place: 'Bali', title: 'Bali 3N/4D tour package from Hyderabad: Kuta or Legian beach break',
    intro: 'Three nights in the beach resort areas of Kuta or Legian, with a day of water sports, Uluwatu Temple and the Kecak fire dance, and a day inland at Tegenungan Waterfall, the Tegallalang rice terraces and Kintamani, by private car with an English-speaking driver.',
    best: 'April to October, the dry season.',
    incl: ['3 nights in a 3-star hotel in Kuta or Legian with daily breakfast', 'Private airport transfers, with a welcome kit on arrival', 'Private car with an English-speaking driver on days 2 and 3, up to 12 hours a day', 'Water sports at Tanjung Benoa: one round each of parasailing, banana boat and jet ski', 'Uluwatu Temple and Kecak dance entry', 'Water bottles'],
    hotels: '3-star: Zia Hotel Kuta. 4-star on request: Solia Legian Bali or Risata Bali Resort & Spa, Kuta. Or similar, subject to availability.',
    excl: ['Entry requirements for Indonesia, including the Bali tourist levy: you arrange and pay these yourself', 'Personal travel cover: you arrange this yourself', 'Entry fees at Tegenungan Waterfall, Tegallalang and Kintamani', 'Swing rides at the jungle swing park', 'Laundry and mini-bar'],
    notes: ['4-star hotels are available on request at a higher price; your quote gives it.'],
    named: 'the starting land price with the 3-star hotel', dates: 'Any date you choose, subject to hotel, transport and tour availability. We confirm the itinerary and the price for your dates in your written quote.',
    desc: 'Bali 3N/4D from ₹15,000 per person, twin sharing: Kuta or Legian, water sports, Uluwatu and the Kecak dance, Ubud rice terraces, private car with driver.' },
  'Dubai & Abu Dhabi': { place: 'Dubai', title: 'Dubai 5N/6D tour package from Hyderabad: Dubai with an Abu Dhabi day trip',
    intro: 'Five nights in Dubai: a dhow cruise dinner on Dubai Creek, a city tour with the Dubai Mall, the Fountain show and the Address Sky Views glass slide, an evening desert safari, a guided day in Abu Dhabi, and Miracle Garden and Global Village.',
    best: 'November to March, when it is cool enough for the desert and outdoor sights. Miracle Garden and Global Village open only in the cooler months, roughly October or November to April or May.',
    incl: ['5 nights in a 3-star hotel in Dubai, with breakfast daily from the second morning', 'Return airport transfers in Dubai', 'Dhow cruise with dinner at Al Seef, Dubai Creek', 'Dubai city tour, the Dubai Mall and the Dubai Fountain show', 'Address Sky Views observation deck, with the glass slide', 'Desert safari with BBQ dinner and live shows', 'Guided Abu Dhabi day tour: BAPS Hindu Mandir and a photo stop outside Ferrari World', 'Dubai Miracle Garden and Global Village entry tickets'],
    hotels: 'A 3-star hotel in Dubai, named in your written quote.',
    excl: ['Entry requirements for the UAE and any related fees: you arrange these yourself', 'Dubai tourism fee, paid at the hotel per room per night', 'Ferrari World rides'],
    meals: 'Meals other than daily breakfast and the 2 dinners (dhow cruise and desert safari), and personal expenses',
    mealSummary: 'Daily breakfast; dinner on the dhow cruise and the desert safari',
    notes: ['Miracle Garden and Global Village are open only in the cooler months, roughly October or November to April or May. At other times we offer another visit in their place.', 'The day order is a guide; the final order is confirmed in your written quote.'],
    named: 'the starting land price with a 3-star hotel', dates: 'Any date you choose, subject to hotel, transport and tour availability. We confirm the itinerary and the price for your dates in your written quote.',
    desc: 'Dubai 5N/6D from ₹35,000 per person, twin sharing: dhow cruise dinner, city tour and Dubai Mall, desert safari, an Abu Dhabi day trip and Global Village.' },
};
// Packages added from approved supplier offers (marketing/add-package.js) keep their copy in a JSON file.
const offersFile = path.join(__dirname, 'package-offers.json');
if (fs.existsSync(offersFile)) Object.assign(EXTRA, JSON.parse(fs.readFileSync(offersFile, 'utf8')));

const tpl = fs.readFileSync(path.join(root, 'packages.html'), 'utf8');
const head = tpl.slice(0, tpl.indexOf('<main id="top">'));
const foot = tpl.slice(tpl.indexOf('</main>') + '</main>'.length);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const ld = o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const money = x => (x.cur || '₹') + x.p;
const basis = x => x.b || (x.cur === '€' ? 'per person, twin sharing, land only' : 'per person, twin sharing');
// Where the tour starts and ends, read from the first and last day of the itinerary.
const startCity = x => { const m = /^Arrive (?:in )?([^,:;]+)/.exec(x.i[0] || ''); return m ? m[1].replace(/\s+and\s+[a-z].*$/, '').trim() : ''; };
const endCity = x => {
  const m = /(?:drop at|drive (?:down |back )?to|departure from|ends in|disembark in|return to|then drive to)\s+(?:the\s+)?([A-Z][A-Za-z]+(?:\s(?:or\s)?[A-Z][A-Za-z]+)*)/i.exec(x.i[x.i.length - 1] || '');
  const c = m ? m[1].replace(/(?:^|\s+)(?:airport|railway|station|after|via)\b.*$/i, '').replace(/\s+or\s+.*$/, '').trim() : '';
  return !c || /^(the|airport)$/i.test(c) ? startCity(x) : c;
};
const hotelCategory = e => { const t = [...(e.incl || []), e.hotels || ''].join(' '); const m = /(\d)-star(?: deluxe)?/i.exec(t); return m ? m[0].replace(/^./, c => c.toUpperCase()) + ' hotels' : /cabin/i.test(t) ? 'Outside cabin on the ship' : 'Named in your written quote'; };
// Blog posts that mention this destination, linked from the package page (and the package from the post's own links).
const posts = fs.existsSync(path.join(root, 'blog', 'posts.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'blog', 'posts.json'), 'utf8')) : [];
const guidesFor = (x, place) => { const words = [place, ...(x.t || [])].map(w => w.toLowerCase()).filter(w => w.length > 3 && !/escorted|coach|tour|board|cruise|ferries|houseboat/.test(w));
  return posts.filter(p => words.some(w => (p.title + ' ' + (p.topic || '')).toLowerCase().includes(w))).slice(0, 3); };
const nice = d => new Date(d + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
const nights = d => d.match(/(\d+)N/)[1];

const card = x => `<article class="pkg"><a class="art" href="${slug(x)}" tabindex="-1" aria-hidden="true" style="background-image:${x.g}">${imgPath(x) ? later(`src="${imgPath(x)}" alt="" width="800" height="450" decoding="async"`) : ''}<span class="badge">${x.d} · ${x.r === 'in' ? 'India' : 'International'}</span></a><div class="body"><h3><a href="${slug(x)}">${esc(x.n)}</a></h3><p class="where">Starts in ${esc(startCity(x))}</p><ul class="hl">${x.t.slice(0, 4).map(t => `<li>${esc(t)}</li>`).join('')}</ul><div class="foot"><div class="price"><small>From</small><b>${money(x)}</b><small>${esc(basis(x))}</small></div><div class="acts"><a class="btn" href="${slug(x)}">View itinerary</a></div></div></div></article>`;
// Summary of refund.html for package pages; the policy page stays the full text.
const CANCEL = [['45 days or more', 'Advance retained, up to 10% of the package price'], ['30–44 days', '25%'], ['15–29 days', '50%'], ['7–14 days', '75%'], ['Less than 7 days or no-show', '100%']];
// First screen of a package page: whole "Included" items, as many as fit in about 130 characters (a long first item is cut at a word).
const inclShort = list => { const out = [];
  for (const i of list.map(s => s.replace(/\.$/, ''))) { if (out.length && [...out, i].join(' · ').length > 130) break; out.push(i); }
  const s = out.join(' · '); return s.length <= 140 ? s : s.slice(0, s.lastIndexOf(' ', 128)).replace(/[,;:]$/, '') + '…'; };
const clip = (s, n) => s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n - 1)).replace(/[,;:]$/, '') + '.';

for (const x of P) {
  const e = EXTRA[x.n];
  if (!e) throw new Error('Add EXTRA copy for ' + x.n);
  const file = slug(x), url = SITE + file, intl = x.r === 'intl';
  const place = e.place || x.n, from = startCity(x), to = endCity(x);
  const h1 = e.title.replace(/^./, c => c.toUpperCase());
  // Browser title: name, duration, starting price and brand, shortened step by step to stay near 65 characters.
  const base = `${x.n} ${x.d} Tour Package from ${money(x)}`;
  const title = [`${base} | Hyderabad Holidays Co.`, `${x.n} ${x.d} Tour from ${money(x)} | Hyderabad Holidays Co.`, `${x.n} ${x.d} Tour from ${money(x)} | Hydholidays`, `${x.n} ${x.d} from ${money(x)} | Hydholidays`]
    .find(t => t.length <= 65) || `${x.n} ${x.d} from ${money(x)}`;
  const intro = e.intro;
  const desc = e.desc || clip(`${x.d} ${x.n} from ${money(x)} ${basis(x)}. Starts in ${from}${to && to !== from ? `, ends in ${to}` : ''}. ${x.t.slice(0, 4).join(', ')}. Day-by-day itinerary and a written quote from our Hyderabad team.`, 158);
  const travelNote = `Travel from Hyderabad to ${from}${to && to !== from ? ` and back from ${to}` : ' and back'}`;
  const faqs = [
    [`How much does a ${x.n} trip from Hyderabad cost?`, e.slabs ? `The per-person price depends on group size: ${(e.cur || '₹') + e.slabs[0][1]} each for ${e.slabs[0][0]} travellers, down to ${money(x)} each for a group of ${e.slabs[e.slabs.length - 1][0]} or more. Travel from Hyderabad to ${from} is not included. We send a written quote before you pay.` : `This ${x.d} package starts at ${money(x)} ${basis(x)}. Travel from Hyderabad to ${from} is not included. The final price depends on your dates and hotel category; we send a written quote before you pay.`],
    [`Where does the ${x.n} tour start and end?`, `It starts in ${from}${to && to !== from ? ` and ends in ${to}` : ' and ends there too'}. You make your own way from Hyderabad to ${from}; we can time pickups to your arrival.`],
    [`What is the best time to visit ${place}?`, e.best],
    ['Can I change the itinerary?', 'Yes. You can add or drop nights, upgrade hotels, or travel as a private family or group departure. Tell us your dates and we rebuild the plan.'],
  ];
  const related = P.filter(o => o !== x && o.r === x.r && (o.grp || o.n) !== (x.grp || x.n)).slice(0, 3);
  const siblings = x.grp ? P.filter(o => o.grp === x.grp && o !== x) : [];
  const guides = guidesFor(x, place);
  const hub = hubs.hubFor(x);

  let h = head
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(desc)}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(desc)}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
    .replace(/(<meta property="og:image" content=")[^"]*/, `$1${SITE}${imgPath(x) || 'images/brand/og-default.jpg'}`);
  h = h.replace('</head>', [
    ld({ '@context': 'https://schema.org', '@type': 'TouristTrip', name: `${x.n} ${x.d} tour package from Hyderabad`, description: intro, url,
      image: SITE + (imgPath(x) || 'images/brand/og-default.jpg'), touristType: ['Families', 'Couples', 'Groups'],
      itinerary: { '@type': 'ItemList', itemListElement: x.i.map((d, i) => ({ '@type': 'ListItem', position: i + 1, name: `Day ${i + 1}: ${d}` })) },
      offers: { '@type': 'Offer', price: x.p.replace(/,/g, ''), priceCurrency: x.cur === '€' ? 'EUR' : 'INR', url, availability: 'https://schema.org/InStock', description: `Starting price ${basis(x)}`,
        priceSpecification: { '@type': 'UnitPriceSpecification', price: x.p.replace(/,/g, ''), priceCurrency: x.cur === '€' ? 'EUR' : 'INR', name: `Starting price ${basis(x)}` },
        ...(x.u ? { priceValidUntil: x.u } : {}) }, // u: a supplier offer's book-by date
      // @id ties this to the agency described on the homepage and contact page
      provider: { '@type': 'TravelAgency', '@id': SITE + '#agency', name: 'Hyderabad Holidays Co.', url: SITE, telephone: '+91-70750-40406' } }),
    ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }),
    ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', SITE], ['Packages', SITE + 'packages.html'], ...(hub ? [[hub.name, SITE + hub.file]] : []), [x.n, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) }),
  ].join('\n') + '\n</head>');

  const wa = 'https://wa.me/917075040406?text=' + encodeURIComponent(`Hello Hyderabad Holidays Co., I'm interested in the ${x.n} ${x.d} package (from ${money(x)} ${basis(x)}).`);
  const main = `<main id="top">
<div class="pk-hero" data-view-item="${esc(x.n)}|${file.replace('.html', '')}|${x.d}|${x.p}|${x.cur === '€' ? 'EUR' : 'INR'}">${imgPath(x) ? leadPhoto(x) : `<div class="pk-photo" style="background-image:${x.g}"></div>`}<div class="wrap">
  <div class="crumb"><a href="./">Home</a> / <a href="packages.html">Packages</a> / ${hub ? `<a href="${hub.file}">${esc(hub.name)}</a> / ` : ''}${esc(x.n)}</div>
  <p class="eyebrow pk-where">${esc(x.grp || x.n)} · ${x.d.replace('N/', ' nights / ').replace('D', ' days')}</p>
  <h1>${esc(h1)}</h1>
  <p>${esc(intro)}</p>
</div></div>
<div class="wrap"><div class="facts">
  <div class="f-price"><small>From</small><b>${money(x)}</b><span class="basis">${esc(basis(x))}</span></div>
  <div><small>Duration</small><b>${x.d.replace('N/', ' nights / ').replace('D', ' days')}</b></div>
  <div><small>Starts / ends</small><b>${esc(from)}${to && to !== from ? ` → ${esc(to)}` : ''}</b></div>
  <div><small>Stay</small><b>${esc(hotelCategory(e))}</b></div>
  <div><small>Best time</small><b>${esc(e.best.split(/[;.]/)[0])}</b></div>
</div>
<div class="pk-glance">
  <p><b>Highlights:</b> ${x.t.map(esc).join(' · ')}</p>
  <p><b>Price includes:</b> ${e.incl ? esc(inclShort(e.incl)) : `${nights(x.d)} nights' hotel stay with breakfast, transfers and sightseeing`} · <a href="#included">Full list</a></p>
  <button type="button" class="btn" data-enq="${esc(x.n)}">Get a quote</button>
</div></div>
<section><div class="wrap pk-body">
  <article class="prose" style="max-width:none">
    <nav class="pk-nav" aria-label="On this page"><a href="#itinerary">Itinerary</a><a href="#price">Price</a><a href="#included">What's included</a><a href="#dates">Dates and season</a><a href="#cancellation">Cancellation</a><a href="#faq">FAQs</a></nav>
    <h2 id="itinerary" style="margin-top:0">Day-by-day itinerary</h2>
    ${e.indicative ? '<p style="color:var(--muted);margin:-4px 0 16px">An outline of the route. The exact day-by-day plan and hotel names are confirmed in your written quote.</p>' : ''}
    <ol class="pk-days${e.days ? ' pk-days-img' : ''}">${x.i.map((d, i) => `<li>${e.days && e.days[i] && e.days[i] !== e.days[i - 1] && fs.existsSync(path.join(root, 'images', e.days[i] + '.jpg')) ? later(`src="images/${e.days[i]}.jpg" alt="${esc(d)}" width="800" height="450" decoding="async"`) : ''}<b>Day ${i + 1}</b><span>${esc(d)}</span></li>`).join('')}</ol>
    <h2 id="price">Price and what it's based on</h2>
    <p><b>${money(x)} ${esc(basis(x))}</b>, ${typeof e.named === 'string' ? esc(e.named) : e.named ? 'the starting land price for the hotels named below or similar' : 'the starting price for the lowest hotel category and season'}. ${x.cur === '€' ? 'Euro prices are for the land tour only; the rupee amount is set at the exchange rate on your quote. ' : ''}Prices change with travel dates and hotel availability, and the final price is the one on your written quote.</p>
    ${e.slabs ? `<table class="slabs"><thead><tr><th>Travellers</th><th>Price per person</th></tr></thead><tbody>${e.slabs.map(([n, pr]) => `<tr><td>${n}${n === e.slabs[e.slabs.length - 1][0] ? '+' : ''} people</td><td class="num">₹${pr}</td></tr>`).join('')}</tbody></table>` : ''}
    ${siblings.length ? `<p>Other durations: ${siblings.map(o => `<a href="${slug(o)}">${esc(o.n)} · ${o.d} from ${money(o)}</a>`).join(' · ')}</p>` : ''}
    ${hub ? `<p><a href="${hub.file}">Compare all ${esc(hub.name)} packages from Hyderabad</a></p>` : ''}
    ${e.hotels ? `<h3>Hotels</h3><p>${esc(e.hotels)}</p>` : ''}
    <h2 id="included">What's included</h2>
    <div class="two">
      <div class="card"><h3 style="margin-top:0">Included</h3><ul class="check">${e.incl ? e.incl.map(i => `<li>${esc(i)}</li>`).join('') : `<li>${nights(x.d)} nights' hotel stay on twin sharing with daily breakfast</li><li>Airport transfers and sightseeing by private vehicle</li><li>Entry tickets listed in the itinerary</li>`}</ul></div>
      <div class="card"><h3 style="margin-top:0">Not included</h3><ul class="cross"><li>${esc(travelNote)}</li>${(e.excl || []).map(i => `<li>${esc(i)}</li>`).join('')}<li>${esc(e.meals || (e.fullBoard ? 'Personal expenses' : `${e.dinner ? 'Lunch' : 'Lunch, dinner'} and personal expenses`))}</li><li>${e.fullBoard ? 'Optional activities and tips' : 'Optional activities, tips and porterage'}</li><li>GST${intl ? ' and TCS' : ''} as applicable</li></ul></div>
    </div>
    <h2 id="dates">Dates and season</h2>
    <ul>${e.dates ? `<li><b>${e.slabs ? 'Validity' : 'Departures'}:</b> ${esc(e.dates)}</li>` : '<li><b>Departures:</b> any date you choose, subject to hotel availability. We confirm prices for your dates in the quote.</li>'}${(e.notes || []).map(n => `<li>${esc(n)}</li>`).join('')}<li><b>Best time to visit:</b> ${esc(e.best)}</li><li><b>Customise it:</b> add nights, upgrade hotels or make it a private trip for your family or group.</li></ul>
    <h2 id="cancellation">Cancellation</h2>
    <p>Charges are a share of the total package price, by how many days before departure we receive your written cancellation.${intl || e.fullBoard ? ' Tour operators and cruise lines can charge more; where they do, their charge applies and is shown on your quote.' : ' Where a hotel or supplier charges more, for example in peak season, their charge applies and is shown on your quote.'}</p>
    <div class="tbl" tabindex="0" role="region" aria-label="Cancellation charges"><table class="cancel"><thead><tr><th>Cancelled before departure</th><th>Charge</th></tr></thead><tbody>${CANCEL.map(([d, c]) => `<tr><td>${d}</td><td>${c}</td></tr>`).join('')}</tbody></table></div>
    <p>Full terms: <a href="refund.html">Cancellation &amp; Refund Policy</a>.</p>
    <h2 id="faq">Frequently asked questions</h2>
    <div class="faq">${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
    ${guides.length ? `<h2>Travel news for ${esc(place)}</h2><div class="guides">${guides.map(g => `<a href="${g.file}"><small>${nice(g.date)} · ${esc(g.category)}</small>${esc(g.title)}</a>`).join('')}</div>` : ''}
  </article>
  <aside class="pk-side" aria-label="Price and enquiry"><div class="card"><small>${esc(x.n)} · ${x.d}</small><div class="price"><small>From</small><b>${money(x)}</b><small>${esc(basis(x))}</small></div><p>Starts in ${esc(from)}. ${esc(travelNote)} is not included.</p><button type="button" class="btn" data-enq="${esc(x.n)}">Enquire about this trip</button><a class="btn wa-go" href="${wa}" target="_blank" rel="noopener">WhatsApp us</a><a class="btn ghost" href="tel:+917075040406">Call +91 70750 40406</a><p>We reply within one working day.</p></div></aside>
</div></section>
<section class="band-sand"><div class="wrap">
  <div class="head"><div><p class="eyebrow">You may also like</p><h2>More ${intl ? 'international' : 'India'} packages</h2></div><a class="btn ghost" href="packages.html?r=${x.r}">All ${intl ? 'international' : 'India'} packages</a></div>
  <div class="pkgs">${related.map(card).join('')}</div>
</div></section>
</main>`;

  const page = h.replace('<a href="packages.html">Packages</a></li>', '<a href="packages.html" aria-current="page">Packages</a></li>') + main + foot;
  const text = page.replace(/<[^>]+>/g, ' ');
  if (OFF.test(text)) throw new Error(`${file} mentions a service we don't offer: ${text.match(new RegExp('.{0,60}' + OFF.source + '.{0,40}', 'i'))[0]}`);
  fs.writeFileSync(path.join(root, file), page);
}

console.log(`Built ${P.length} package pages.`);

// Package cards in the HTML of packages.html and index.html, so search engines and visitors without JavaScript
// see every package with its name, price and link. app.js renders the same cards again on load (filters, duration
// switch); the card code is taken from app.js itself so both always match.
{
  const between = (from, to) => { const a = app.indexOf(from), b = app.indexOf(to, a);
    if (a < 0 || b < 0) throw new Error(`app.js changed: can't find "${from}" … "${to}" for the pre-rendered cards`);
    return app.slice(a, b); };
  // Packages page card data (app.js reads it from #pk-data): inclusion tags taken only from each package's own
  // "Included" list, destinations with no photo file, photos that have a WebP copy, and tours with published dates.
  const inclTags = e => { if (!e || !e.incl) return null; const t = [...e.incl, e.hotels || ''].join(' ').toLowerCase(), r = [];
    const star = /(\d)-star/.exec(t); r.push(star ? `${star[1]}-star hotels` : /cabin/.test(t) ? 'Cabin on board' : 'Hotel stay');
    // the daily plan decides: "all meals on board" for one houseboat night does not make a trip all meals
    if (e.fullBoard || /full board/.test(t)) r.push('All meals'); else if (/breakfast and dinner/.test(t)) r.push('Breakfast & dinner'); else if (/breakfast/.test(t)) r.push('Breakfast'); else if (/meals on board|all meals/.test(t)) r.push('All meals');
    if (/private car|private vehicle|private suv|\bcabs?\b|car with (?:an? )?(?:english-speaking )?driver/.test(t)) r.push('Private car'); else if (/coach travel between cities/.test(t)) r.push('Coach between cities'); else if (/travel between the cities/.test(t)) r.push('Travel between cities'); else if (/transfer|pickup|drop/.test(t)) r.push('Transfers');
    if (/sightseeing|guided|tour of|entry|entrance/.test(t)) r.push('Sightseeing');
    return r; };
  const imgName = x => x.img === false ? null : (x.img || x.n.toLowerCase());
  const PKD = { t: {}, np: [], w: [], fx: [] };
  P.forEach(x => { const e = EXTRA[x.n], tags = inclTags(e), im = imgName(x);
    if (tags) PKD.t[x.n] = tags;
    if (!im || !fs.existsSync(path.join(root, 'images', im + '.jpg'))) PKD.np.push(x.n);
    else if (fs.existsSync(path.join(root, 'images', im + '.webp')) && !PKD.w.includes(im)) PKD.w.push(im);
    if (e && /\d+\s*[–-]\s*\d+\s+[A-Z][a-z]{2}/.test(e.dates || '')) PKD.fx.push(x.n); });
  const code = between('const slug=x=>', '// Traveller types') + between('const featCard=(', 'const fill=');
  const C = Function(`const PKD=${JSON.stringify(PKD)};` + code + 'return {featCard,listCard,groups,first,nightsOf};')();
  // Same rules as app.js: expired supplier offers are hidden; the full list shows India first.
  const today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  const live = P.filter(x => !(x.u && x.u < today));
  // lead (high fetch priority for the first photo) only on packages.html; on the homepage the hero photo comes first.
  const html = (gs, lead) => gs.map((g, i) => C.featCard(g, C.first(g), { enq: true, lead: lead && !i })).join('');
  const put = (file, re, inner) => { const f = path.join(root, file), s = fs.readFileSync(f, 'utf8');
    if (!re.test(s)) throw new Error(`${file}: card container not found`);
    fs.writeFileSync(f, s.replace(re, (m, open, close) => open + inner + close)); };

  const all = C.groups(live).sort((a, b) => (a[0].r === 'in' ? 0 : 1) - (b[0].r === 'in' ? 0 : 1));
  put('packages.html', /(<div class="pkgs" id="pkgs-list" data-list>)[\s\S]*?(<\/div>\s*<div class="card empty" id="empty")/, all.map((g, i) => C.listCard(g, C.first(g), { lead: !i })).join(''));
  put('packages.html', /(<script type="application\/json" id="pk-data">)[\s\S]*?(<\/script>)/, JSON.stringify(PKD).replace(/</g, '\\u003c'));
  // Structured data inside <main> (the page's <head> is the template for every package page): breadcrumb and the list of destinations
  put('packages.html', /(<!--pk-ld-->)[\s\S]*?(<!--\/pk-ld-->)/,
    ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', SITE], ['Packages', SITE + 'packages.html']].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) })
    + ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Holiday packages from Hyderabad', numberOfItems: all.length, itemListElement: all.map((g, i) => { const x = g[C.first(g)]; return { '@type': 'ListItem', position: i + 1, name: x.grp || x.n, url: SITE + slug(x) }; }) }));
  put('packages.html', /(<p class="count" id="count" role="status" aria-live="polite">)[^<]*(<\/p>)/,
    `${all.length} destination${all.length > 1 ? 's' : ''}, ${live.length} package${live.length > 1 ? 's' : ''}`);
  // Every package by name, including the other durations that the cards only reach through their duration switch.
  const az = r => live.filter(x => x.r === r).sort((a, b) => a.n.localeCompare(b.n) || C.nightsOf(a) - C.nightsOf(b))
    .map(x => `<li><a href="${slug(x)}">${esc(x.n)} · ${x.d}</a> <small>from ${money(x)}</small></li>`).join('');
  put('packages.html', /(<!--pkg-index-->)[\s\S]*?(<!--\/pkg-index-->)/,
    `<details class="pkg-index"><summary>All ${live.length} packages A–Z with starting prices</summary><h3>India</h3><ul>${az('in')}</ul><h3>International</h3><ul>${az('intl')}</ul></details>`);

  const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  // "Popular this season" opens on the Domestic tab; app.js swaps in the data-featured-i list for International.
  const featRe = /(<div class="pkgs" id="pkgs" data-limit="(\d+)" data-t="d" data-featured-d="([^"]*)" data-featured-i="([^"]*)">)[\s\S]*?(<\/div>\s*<\/div><\/section>\s*<section class="band-sand">)/;
  const tag = featRe.exec(idx);
  if (!tag) throw new Error('index.html: featured card container not found');
  const unesc = s => s.replace(/&amp;/g, '&');
  const pick = (r, list) => { const want = unesc(list).split('|').filter(Boolean), pool = live.filter(x => x.r === r);
    const miss = want.filter(w => !pool.some(x => (x.grp || x.n) === w));
    if (miss.length) throw new Error(`index.html: featured ${r} package(s) not found: ${miss.join(', ')}`);
    return want.length ? pool.filter(x => want.includes(x.grp || x.n)).sort((a, b) => want.indexOf(a.grp || a.n) - want.indexOf(b.grp || b.n)) : pool; };
  pick('intl', tag[4]);
  const feat = pick('in', tag[3]);
  put('index.html', /(<div class="pkgs" id="pkgs" data-limit="\d+" data-t="d" data-featured-d="[^"]*" data-featured-i="[^"]*">)[\s\S]*?(<\/div>\s*<\/div><\/section>\s*<section class="band-sand">)/, C.groups(feat).slice(0, +tag[2] || 6).map(g => C.featCard(g, C.first(g), { later: true })).join(''));
  console.log(`Pre-rendered ${all.length} package cards in packages.html and ${Math.min(+tag[2] || 6, C.groups(feat).length)} in index.html.`);

  // Hub and theme pages list live packages only; theme pages use app.js's traveller types (TYPES).
  const types = /const TYPES=(\{[\s\S]*?\n\s*\});/.exec(app);
  if (!types) throw new Error("app.js changed: can't find TYPES for the theme pages");
  hubs.build({ P: live, EXTRA, TYPES: Function('return ' + types[1])(), head, foot, esc, ld, money, basis, slug, imgPath,
    startCity, endCity, hotelCategory, SITE, OFF, write: (file, html) => fs.writeFileSync(path.join(root, file), html) });
}
require('./build-sitemap');
