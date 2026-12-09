// Destination hubs and theme pages (e.g. kashmir-tour-packages-from-hyderabad.html): one page per destination
// with more than one package, comparing them side by side, and pages for a kind of trip (honeymoon, family...).
// Built by scripts/build-package-pages.js, which passes in the package list and its helpers.
//
// Copy rules: every fact here must already be true of the packages (their pages, app.js P and the EXTRA copy in
// build-package-pages.js) or of the site's policies. Prices are never typed into the copy: write {price:Name} for a
// package's starting price and {link:Name} for a link to it, so they stay right when prices change.
// We don't sell travel to the start city, visas or insurance, so the copy never mentions them (the build checks).
// Which international trips are Europe tours: the same rule as the Europe filter in app.js (TYPES.europe.test).
const isEurope = (() => { const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'app.js'), 'utf8');
  const m = /europe:\{l:'Europe tours',test:(x=>[^}]*)\}/.exec(src); if (!m) throw new Error("hubs.js: can't find the Europe rule in app.js");
  return Function('return ' + m[1])(); })();

const PAGES = [
  {
    file: 'kashmir-tour-packages-from-hyderabad.html', kind: 'hub', name: 'Kashmir',
    pick: x => x.grp === 'Kashmir',
    h1: 'Kashmir tour packages from Hyderabad',
    title: 'Kashmir Tour Packages from Hyderabad: Compare 3 Trips',
    desc: 'Compare our 4, 5 and 6-night Kashmir tour packages from Hyderabad: Srinagar, Pahalgam, Gulmarg and Sonamarg by private car, with prices, hotels and meals.',
    intro: [
      'We run three Kashmir trips from Hyderabad. All of them start and end in Srinagar, use a private car with a driver for the whole tour, and take in the same four places: Srinagar and Dal Lake, Sonamarg, Pahalgam and Gulmarg. What changes is how many nights you get, where you sleep and which meals are included.',
      'Prices are per person on twin sharing and cover the trip from Srinagar onwards. You book your own journey from Hyderabad to Srinagar, and we time the pickup to your arrival.',
    ],
    sections: [
      { h: 'Which Kashmir trip suits you', ul: [
        '<b>{link:Kashmir Getaway}</b> is the shortest. You stay three nights in Srinagar and one in Pahalgam, and see Sonamarg and Gulmarg as day trips. Hotels are 3-star deluxe, with breakfast and dinner every day. It is priced by group size: the more of you travel, the less each person pays, so it is the cheapest of the three for larger families and groups.',
        '<b>{link:Kashmir Highlights}</b> sleeps in three places: two nights in Srinagar with a one-hour shikara ride on Dal Lake and a day in Sonamarg, two nights in Pahalgam, and a last night in Gulmarg. Staying in Gulmarg gives you an evening and an early morning there rather than a day trip. 3-star hotels, breakfast and dinner.',
        '<b>{link:Kashmir}</b> is the slowest pace: a shikara ride on the day you arrive, a day trip to Gulmarg, a drive to Pahalgam past the saffron fields, a day in the Aru and Betaab valleys, a day in Sonamarg and the Mughal gardens of Srinagar before you leave. Daily breakfast; hotel names are confirmed in your quote.',
      ] },
      { h: 'When to go', p: [
        'March to October is the season for gardens and meadows, and the easiest time for families who want to be out all day. December to February is the season for snow in Gulmarg, with short days and cold evenings. Snow is never certain on a given date, and heavy snowfall can close roads for a day or more, so the day plan may change on the ground.',
        'For the summer school holidays, ask for a quote early so we can hold the hotels you prefer.',
      ] },
      { h: 'Getting there from Hyderabad', p: [
        'Every Kashmir trip starts and ends in Srinagar, and the package begins when you arrive there. On the 4-night Getaway we can also meet you at Srinagar railway station or bus stand. If you would rather start from Jammu, a Jammu pickup and drop costs extra for the whole tour; the Getaway page lists the charge by vehicle, and we quote it for the other two trips on request.',
      ] },
      { h: 'Good to know before you book', ul: [
        'Gondola tickets, pony rides and local union taxis at Sonamarg, Pahalgam and Gulmarg are paid on the spot and are not in the package price. Around these places, some viewpoints are reached by local union taxis or ponies rather than your own car.',
        'Lunch is not included on any of the three trips. The 4 and 5-night trips include dinner; the 6-night trip includes breakfast only.',
        'GST is added as applicable, and the price on your written quote is final.',
      ] },
    ],
    faqs: [
      ['How much does a Kashmir trip from Hyderabad cost?', 'Our Kashmir trips start at {price:Kashmir Getaway} per person for a large group on the 4-night Getaway; for two people it costs more each, as its page shows. The 5-night Highlights is from {price:Kashmir Highlights} and the 6-night trip from {price:Kashmir} per person, twin sharing. Travel from Hyderabad to Srinagar is not included.'],
      ['How many days do I need for Kashmir?', 'Five days (4 nights) covers Srinagar, Pahalgam, Sonamarg and Gulmarg at a brisk pace with two day trips. Six or seven days let you sleep in Pahalgam and Gulmarg and spend less of each day in the car.'],
      ['Is Kashmir good in winter?', 'Yes, if you want snow: December to February is the snow season in Gulmarg. Days are short and cold, and roads can close for a day after heavy snowfall.'],
      ['Can we add nights or upgrade hotels?', 'Yes. Any of the three can be extended, given better hotels or run as a private trip for your family or group. Tell us your dates and we send a written quote.'],
    ],
    related: ['himachal-shimla-manali-packages-from-hyderabad.html', 'honeymoon-packages-from-hyderabad.html', 'family-holiday-packages-from-hyderabad.html'],
  },
  {
    file: 'kerala-tour-packages-from-hyderabad.html', kind: 'hub', name: 'Kerala',
    pick: x => x.grp === 'Kerala' || x.n === 'Kerala with Varkala',
    h1: 'Kerala tour packages from Hyderabad',
    title: 'Kerala Tour Packages from Hyderabad: Compare 4 Trips',
    desc: 'Compare our 4, 5 and 6-night Kerala tour packages from Hyderabad: Munnar, Thekkady, an Alleppey houseboat, Fort Kochi, Varkala or Kovalam, with prices and meals.',
    intro: [
      'Three of our Kerala trips follow the same loop: up into the tea hills of Munnar, across to Thekkady on the edge of the Periyar forests, and down to the Alleppey backwaters for a night on a private houseboat. They differ in what comes after the houseboat: nothing on the shortest, a day in Fort Kochi on the 5-night trip, and two nights on the Kovalam beaches on the longest. A fourth trip skips Thekkady for a night at the Varkala cliffs before Kovalam.',
      'All four use a private car and driver from start to finish and cover the trip from Kochi; you book your own journey from Hyderabad. Prices are per person on twin sharing, except the Varkala trip, which is priced per person for 6 travelling together.',
    ],
    sections: [
      { h: 'Which Kerala trip suits you', ul: [
        '<b>{link:Kerala Highlights}</b> fits the whole loop into five days: two nights in Munnar for the tea estates and Eravikulam, one in Thekkady and one on the houseboat, then a drop at Kochi airport or railway station. Daily breakfast in the hotels and all meals on the houseboat.',
        '<b>{link:Kerala}</b> follows the same route and adds a day in Fort Kochi and Marine Drive before you leave from Kochi.',
        '<b>{link:Kerala with Kovalam}</b> adds two nights by the sea at Kovalam, near Thiruvananthapuram, after the houseboat. Its starting price is lower than the 5-night trip\'s; starting prices depend on the hotels and season, and your quote confirms the price for your dates.',
        '<b>{link:Kerala with Varkala}</b> goes from Munnar straight to the houseboat, then spends a night at the Varkala cliffs and two in Kovalam. It is priced per person for 6 travelling together, sharing the car and houseboat; smaller groups pay more per person.',
      ] },
      { h: 'The stops at a glance', ul: [
        '<b>Munnar:</b> tea estates on every slope and the Eravikulam national park, reached on a drive past waterfalls from Kochi.',
        '<b>Thekkady:</b> a spice plantation visit on the edge of the Periyar forests; the Periyar boat ride is optional and paid there.',
        '<b>Alleppey:</b> a night on a private houseboat on the backwaters; the meals on board differ by trip, as the table shows.',
        '<b>Fort Kochi or Kovalam:</b> Fort Kochi and Marine Drive on the 5-night trip, or two nights on the beaches of Kovalam on the 6-night trips.',
        '<b>Varkala:</b> a night above the sea at Varkala Cliff on the Varkala trip, between the houseboat and Kovalam.',
      ] },
      { h: 'When to go', p: [
        'September to March is the main season, with dry days in the hills and on the backwaters. The June to August monsoon is quieter and greener, a good time for Ayurveda stays if you do not mind rain.',
      ] },
      { h: 'Getting there from Hyderabad', p: [
        'All four trips start at Kochi, where our driver meets you. The 4 and 5-night trips also end at Kochi. The 6-night trips end at Thiruvananthapuram, at the airport or railway station, so book your journey home from there.',
      ] },
      { h: 'Good to know before you book', ul: [
        'The houseboat is private to your group for the night. Its meals differ by trip: all meals on board on {link:Kerala Highlights} and {link:Kerala with Kovalam}, breakfast and dinner on {link:Kerala with Varkala}.',
        'Entry tickets, the Periyar boat ride, and Kathakali or other shows are not included.',
        'The Padmanabhaswamy temple in Thiruvananthapuram has a strict dress code; dress code items are not included.',
        'Lunch in the hotels is not included. Hotel stays are breakfast only, except Munnar on the Varkala trip, which includes dinner. GST is added as applicable.',
      ] },
    ],
    faqs: [
      ['How much does a Kerala trip from Hyderabad cost?', 'From {price:Kerala Highlights} per person for 4 nights, {price:Kerala} for 5 nights and {price:Kerala with Kovalam} for 6 nights with Kovalam, all on twin sharing. The 6-night Varkala trip is {price:Kerala with Varkala} per person for 6 travelling together. Travel from Hyderabad to Kochi is not included.'],
      ['Is the houseboat shared with other guests?', 'No. On every trip the Alleppey houseboat is private to your group for the night.'],
      ['What is the best time to visit Kerala?', 'September to March. The June to August monsoon is quieter and greener, good for Ayurveda stays.'],
      ['Can we change the route?', 'Yes. We can add nights, drop a stop or swap a place, and send a new written quote for your dates.'],
    ],
    related: ['south-india-hill-station-packages-from-hyderabad.html', 'honeymoon-packages-from-hyderabad.html', 'family-holiday-packages-from-hyderabad.html'],
  },
  {
    file: 'goa-tour-packages-from-hyderabad.html', kind: 'hub', name: 'Goa',
    pick: x => x.grp === 'Goa',
    h1: 'Goa tour packages from Hyderabad',
    title: 'Goa Tour Packages from Hyderabad: 4, 5 and 6 Nights',
    desc: 'Compare our 4, 5 and 6-night Goa packages from Hyderabad: North Goa, Old Goa churches and South Goa beaches, with 3-star hotels, transfers and sightseeing.',
    intro: [
      'Three ways to do Goa, all with 3-star hotels, daily breakfast, pickup and drop at the airport or railway station, and sightseeing by AC vehicle. The shortest stays near Calangute and covers North Goa and Old Goa. The 5-night trip adds a day on the South Goa beaches. The week-long trip moves you to a second hotel in the south for three nights.',
      'Prices are per person on twin sharing and cover the trip in Goa; you book your own journey from Hyderabad.',
    ],
    sections: [
      { h: 'Which Goa trip suits you', ul: [
        '<b>{link:Goa Beach Break}</b>: four nights near Calangute, with a day in North Goa for the forts and beaches, a day among the churches of Old Goa and Panjim, and a free day for the beach, water sports or the optional Dudhsagar falls trip.',
        '<b>{link:Goa North and South}</b>: five nights in one hotel near Calangute, with sightseeing days in North Goa, Old Goa and the quieter southern beaches from Colva to Palolem.',
        '<b>{link:Goa Long Stay}</b>: three nights in North Goa for the forts and busy beaches, then three in South Goa near Colva for quiet sands, Cabo de Rama and Palolem. Best if you want calm evenings for half the week.',
      ] },
      { h: 'North or South Goa?', p: [
        'North Goa, around Calangute, is where most of the forts, markets and busy beaches are, and where all three trips begin. South Goa is quieter, with longer, emptier beaches. If you want both from one hotel, the 5-night trip covers them; for a slower second half, the 6-night trip moves you south.',
      ] },
      { h: 'When to go', p: [
        'November to February is the season, with dry, sunny days. In the June to September monsoon Goa is lush, but many beach shacks close. Hotel rates rise over Christmas and New Year, so if your dates are fixed, ask for a quote early.',
      ] },
      { h: 'Good to know before you book', ul: [
        'Pickup and drop at the airport or railway station are included on all three trips; tell us where you arrive.',
        'Entry tickets, water sports and the Mandovi river cruise are not included. The Dudhsagar falls trip is optional and priced separately.',
        'Lunch and dinner are not included. GST is added as applicable.',
      ] },
    ],
    faqs: [
      ['How much is a Goa trip from Hyderabad?', 'From {price:Goa Beach Break} per person for 4 nights, {price:Goa North and South} for 5 nights and {price:Goa Long Stay} for 6 nights, on twin sharing. Travel from Hyderabad to Goa is not included.'],
      ['Is Goa good for families in December?', 'Yes. December is in the dry season and every trip includes sightseeing by AC vehicle and a 3-star hotel with breakfast. Book early for Christmas and New Year week.'],
      ['Can we stay in one hotel for the whole trip?', 'Yes: the 4 and 5-night trips use one hotel near Calangute. Only the 6-night trip splits the stay between North and South Goa.'],
      ['Is Dudhsagar included?', 'No. The Dudhsagar falls trip is optional and priced separately; you can add it to any of the three.'],
    ],
    related: ['budget-tour-packages-from-hyderabad.html', 'family-holiday-packages-from-hyderabad.html', 'honeymoon-packages-from-hyderabad.html'],
  },
  {
    file: 'andaman-tour-packages-from-hyderabad.html', kind: 'hub', name: 'Andaman',
    pick: x => x.grp === 'Andaman',
    h1: 'Andaman tour packages from Hyderabad',
    title: 'Andaman Tour Packages from Hyderabad: Compare 3 Trips',
    desc: 'Compare our 4, 5 and 6-night Andaman packages from Hyderabad: Port Blair, Havelock and Neil Island with inter-island ferries, hotels and transfers.',
    intro: [
      'All our Andaman trips start and end in Port Blair and include the ferries between the islands, so you do not have to chase tickets. They differ in how many islands you see: Havelock on the short break, Havelock and Neil on the two longer trips.',
      'Havelock and Neil now officially go by Swaraj Dweep and Shaheed Dweep; you will see both names on ferry tickets and signs. Prices are per person on twin sharing and cover the trip from Port Blair; you book your own journey from Hyderabad.',
    ],
    sections: [
      { h: 'Which Andaman trip suits you', ul: [
        '<b>{link:Andaman Islands Short Break}</b>: two nights in Port Blair for the Cellular Jail, Corbyn\'s Cove and Ross Island, and two on Havelock for Radhanagar and Elephant beaches. 3-star hotels with breakfast.',
        '<b>{link:Andaman}</b>: the Cellular Jail light show on the first evening, Radhanagar beach on Havelock, Elephant beach, a day on Neil Island and a last night back in Port Blair.',
        '<b>{link:Andaman with Neil Island}</b>: a week across three islands, with three nights in Port Blair including Ross and North Bay islands, two on Havelock and a night on quiet Neil Island. 3-star hotels with breakfast.',
      ] },
      { h: 'The islands at a glance', ul: [
        '<b>Port Blair:</b> the Cellular Jail and its evening light and sound show, Corbyn\'s Cove beach, and boats to Ross and North Bay islands.',
        '<b>Havelock (Swaraj Dweep):</b> Radhanagar beach and Elephant beach, where snorkelling and other water sports are on offer.',
        '<b>Neil (Shaheed Dweep):</b> a small, quiet island, seen on a day trip or with a night\'s stay on the two longer trips.',
      ] },
      { h: 'When to go', p: [
        'October to May, when the sea is calm for ferries and snorkelling. Outside these months, rough seas can delay ferries and close water activities.',
      ] },
      { h: 'Getting there from Hyderabad', p: [
        'Every trip starts and ends at Port Blair. Airport, jetty and sightseeing transfers are included, and the ferries between the islands are booked for you. Keep the last night in Port Blair, as every itinerary does: ferry times can change with the weather.',
      ] },
      { h: 'Good to know before you book', ul: [
        'Entry and permit fees, the light and sound show, and the boat tickets to Ross and North Bay islands are not included.',
        'Snorkelling, the sea walk, scuba and other water sports are paid separately; your quote shows any that are included.',
        'Carry photo ID: it is needed for ferry tickets and permits.',
        'Lunch and dinner are not included. GST is added as applicable.',
      ] },
    ],
    faqs: [
      ['How much does an Andaman trip from Hyderabad cost?', 'From {price:Andaman Islands Short Break} per person for 4 nights, {price:Andaman} for 5 nights and {price:Andaman with Neil Island} for 6 nights, on twin sharing, with inter-island ferries included. Travel from Hyderabad to Port Blair is not included.'],
      ['How many days are enough for the Andamans?', 'Five days covers Port Blair and Havelock. Six or seven days add Neil Island and leave time for the weather.'],
      ['Are the ferries included?', 'Yes. The ferries between Port Blair, Havelock and Neil Island on your itinerary are included and booked for you. Boats to Ross and North Bay islands are paid separately.'],
      ['What is the best time to visit?', 'October to May, when the sea is calm for ferries and snorkelling.'],
    ],
    related: ['honeymoon-packages-from-hyderabad.html', 'family-holiday-packages-from-hyderabad.html', 'goa-tour-packages-from-hyderabad.html'],
  },
  {
    file: 'himachal-shimla-manali-packages-from-hyderabad.html', kind: 'hub', name: 'Himachal',
    pick: x => x.grp === 'Himachal' || x.grp === 'Amritsar & Dharamshala',
    h1: 'Shimla, Manali and Himachal tour packages from Hyderabad',
    title: 'Shimla Manali Packages from Hyderabad: Compare Trips',
    desc: 'Compare our Shimla and Manali packages from Hyderabad, from Chandigarh by private car, plus Amritsar, Dalhousie and Dharamshala, with prices and seasons.',
    intro: [
      'Our Shimla and Manali trips start and end at Chandigarh and use a private car and driver all the way. You choose by how long you want in each town: one night in Shimla on the short break, two on the longer trips, and three or four nights in Manali for Solang valley and the Atal Tunnel.',
      'For the western side of Himachal there is also a route from Amritsar through Dalhousie and Dharamshala. Prices are per person on twin sharing; you book your own journey from Hyderabad to the start city.',
    ],
    sections: [
      { h: 'Which trip suits you', ul: [
        '<b>{link:Shimla and Manali Short Break}</b>: a night in Shimla with Kufri, then three nights in Manali for Solang valley, the Atal Tunnel and the old temples.',
        '<b>{link:Shimla and Manali}</b>: two nights in Shimla and three in Manali, with Kufri, the Kullu valley drive, Solang valley and the Atal Tunnel to Sissu.',
        '<b>{link:Himachal}</b>: two nights in Shimla for Kufri and the Mall Road, then four in Manali, with a day each for Solang valley, the Atal Tunnel and Sissu, and Manali\'s own sights. Its starting price is lower than the 5-night trip\'s; starting prices depend on the hotels and season, and your quote confirms the price for your dates.',
        '<b>{link:Amritsar, Dalhousie and Dharamshala}</b>: the Golden Temple and the Wagah border in Amritsar, two nights in Dalhousie with a day at Khajjiar\'s meadow, and two in Dharamshala and McLeod Ganj. It starts and ends at Amritsar.',
      ] },
      { h: 'When to go', p: [
        'March to June is the main sightseeing season. December to February is the time for snow, but the Atal Tunnel can close after heavy snowfall and plans may change on the day. On the Amritsar route, snow is likely in Dalhousie and Khajjiar from December to February.',
      ] },
      { h: 'Getting there from Hyderabad', p: [
        'The Shimla and Manali trips start and end at Chandigarh. The first day is the drive up to Shimla, so plan to arrive in Chandigarh early in the day. The Amritsar route starts and ends at Amritsar.',
      ] },
      { h: 'Good to know before you book', ul: [
        'The Rohtang permit, Solang valley activities and local taxis in places where private cars are not allowed are not included.',
        'Entry tickets are paid separately. Lunch and dinner are not included. GST is added as applicable.',
      ] },
    ],
    faqs: [
      ['How much is a Shimla Manali trip from Hyderabad?', 'From {price:Shimla and Manali Short Break} per person for 4 nights, {price:Shimla and Manali} for 5 nights and {price:Himachal} for 6 nights, on twin sharing from Chandigarh. Travel from Hyderabad to Chandigarh is not included.'],
      ['When is there snow in Manali?', 'December to February is the snow season. The Atal Tunnel can close after heavy snowfall.'],
      ['Is Rohtang Pass included?', 'No. Rohtang needs a permit, which is not included and is not part of the standard day plan. Ask us if you want to add it.'],
      ['Where do the trips start?', 'Shimla and Manali trips start and end at Chandigarh; the Amritsar, Dalhousie and Dharamshala trip starts and ends at Amritsar.'],
    ],
    related: ['kashmir-tour-packages-from-hyderabad.html', 'family-holiday-packages-from-hyderabad.html', 'budget-tour-packages-from-hyderabad.html'],
  },
  {
    file: 'south-india-hill-station-packages-from-hyderabad.html', kind: 'hub', name: 'Ooty, Coorg and Mysore',
    pick: x => ['Mysore, Coorg & Ooty', 'Coorg & Chikmagalur', 'Wayanad', 'Ooty & Kodaikanal'].includes(x.grp),
    h1: 'Ooty, Coorg, Mysore and Kodaikanal packages from Hyderabad',
    title: 'Ooty, Coorg & Mysore Packages from Hyderabad | Hydholidays',
    desc: 'Compare 7 South India hill-station trips from Hyderabad: Mysore, Coorg, Ooty, Kodaikanal, Chikmagalur and Wayanad by private car, with prices and routes.',
    intro: [
      'South India\'s hill stations are the nearest cool-weather holiday from Hyderabad. We run seven trips across them, combining the palace city of Mysore, the coffee hills of Coorg and Chikmagalur, the Nilgiris around Ooty and Coonoor, Kodaikanal, and the forests of Wayanad.',
      'Every trip uses a private car and driver, 3-star hotels and daily breakfast. Most start in Bengaluru and end in another city, so check the table for where each one finishes. Prices are per person on twin sharing; you book your own journey from Hyderabad to the start and home from the end.',
    ],
    sections: [
      { h: 'Which route suits you', ul: [
        '<b>Ooty in the shortest time:</b> {link:Mysore and Ooty}, two nights in Mysore for the palace, Chamundi Hills and Brindavan Gardens, then two in Ooty after a drive through the Bandipur and Mudumalai forests.',
        '<b>The classic loop:</b> {link:Mysore, Coorg and Ooty}, a night in Mysore, two in Coorg and two in Ooty, with the Tibetan Golden Temple at Bylakuppe on the way. {link:Bengaluru, Mysore, Coorg and Ooty} adds a night in Bengaluru.',
        '<b>Three hill stations:</b> {link:Coorg, Ooty and Kodaikanal}, two nights each, ending at Madurai. {link:Ooty and Kodaikanal} skips Coorg: three nights around Ooty and Coonoor, two in Kodaikanal, starting at Coimbatore.',
        '<b>Coffee country without Ooty:</b> {link:Coorg and Chikmagalur}, the peaks and estates of Chikmagalur, the Hoysala temple at Belur, then the waterfalls and viewpoints of Coorg, to and from Bengaluru.',
        '<b>Forests and quiet:</b> {link:Wayanad}, four nights in one resort or hotel, with the Edakkal caves, Banasura Sagar dam, Pookode lake and the Thirunelli temple, to and from Kozhikode.',
      ] },
      { h: 'When to go', p: [
        'October to March brings cool, clear days in all of these hills. April and May are the busy summer months in Ooty and Kodaikanal; ask early for those weeks. The June to August monsoon is very wet in Coorg, Chikmagalur and Wayanad, and some falls, trails and roads close.',
      ] },
      { h: 'Getting there from Hyderabad', p: [
        'Most of these trips start in Bengaluru. The Ooty and Kodaikanal trip starts in Coimbatore, and Wayanad in Kozhikode. Several end in a different city from where they start (Coimbatore or Madurai), so book your journey home from the end city shown in the table.',
      ] },
      { h: 'Good to know before you book', ul: [
        'Entry tickets, safaris, boat rides and Nilgiri toy train tickets are not included. If you want to ride the toy train, tell us early.',
        'Jeep rides to the falls in Coorg and Chikmagalur, the Muthanga safari and Kuruva island raft charges in Wayanad are paid separately.',
        'Lunch and dinner are not included. GST is added as applicable.',
      ] },
    ],
    faqs: [
      ['Which hill station trip is cheapest from Hyderabad?', '{link:Mysore and Ooty} from {price:Mysore and Ooty} and {link:Coorg and Chikmagalur} from {price:Coorg and Chikmagalur} per person on twin sharing are the lowest priced. Travel to Bengaluru is not included.'],
      ['Which is best for the summer holidays?', 'Ooty and Kodaikanal are the classic summer choices, but April and May are their busiest months. Coorg and Chikmagalur are pleasant too before the June monsoon.'],
      ['Do these trips start and end in the same city?', 'Not always. Coorg and Chikmagalur starts and ends in Bengaluru and Wayanad in Kozhikode, but most Ooty and Kodaikanal routes end in Coimbatore or Madurai.'],
      ['Can we add a night or change the route?', 'Yes. Tell us your dates and what you want to see, and we rebuild the route and send a written quote.'],
    ],
    related: ['kerala-tour-packages-from-hyderabad.html', 'family-holiday-packages-from-hyderabad.html', 'budget-tour-packages-from-hyderabad.html'],
  },
  {
    file: 'europe-tour-packages-from-hyderabad.html', kind: 'hub', name: 'Europe',
    pick: isEurope,
    sort: (a, b) => a.cur !== b.cur ? (a.cur === '€' ? 1 : -1) : a.nights - b.nights,
    h1: 'Europe tour packages from Hyderabad',
    title: 'Europe Tour Packages from Hyderabad: Compare {count:europe} Tours',
    desc: 'Compare our {count:europe} Europe tours from Hyderabad: fixed-date departures in rupees for December and January, escorted coach tours in euros, and a Danube cruise.',
    intro: [
      'We book two kinds of Europe tour from Hyderabad. {count:inr} run on fixed dates in December 2026 and January 2027, priced in rupees. {count:em} are escorted coach tours run by the operator Europamundo, priced in euros for the land tour, with weekly departures through the 2026–27 season. There is also a Christmas-market river cruise on the Danube.',
      'Every tour starts in a European city, shown in the table, and you arrange your own journey there. The prices cover the tour on the ground.',
    ],
    sections: [
      { h: 'Fixed-date departures in rupees', p: [
        '{link:Europe Highlights}, {link:Central Europe}, {link:Europe Grand Tour} and {link:Paris Swiss Italy} run on set dates this winter; each tour\'s page lists its open departures. They include hotel stays, travel between the cities on the route and on-ground support. The day-by-day plan and hotel names are confirmed in your written quote. December brings Christmas markets and winter scenery; January is quieter and often cheaper.',
      ] },
      { h: 'Escorted coach tours in euros', p: [
        'The Europamundo tours include hotels, coach travel between cities with a tour escort, an arrival transfer and guided city sightseeing as in the itinerary. Each starts on a fixed weekday from its first city; for example, the tours from Rome leave on Sundays and those from Prague on Mondays. Prices are in euros for the land tour only; the rupee amount is set at the exchange rate on your quote.',
        'They run from 6 to 15 nights. For a first visit, Paris, Switzerland and Italy is the classic combination: {link:Italy, Switzerland & Paris} covers it in 9 nights from Rome. For more countries, {link:Rome to Berlin} and {link:Spain to Amsterdam} are the longest.',
      ] },
      { h: 'Danube Christmas river cruise', p: [
        '{link:Danube Christmas River Cruise} spends four nights aboard the MS Arena between Vienna, Budapest and Bratislava, with full board on the ship. It sails in late November and December, when the Christmas markets are open.',
      ] },
      { h: 'When to go', p: [
        'April to October gives long days and the full sightseeing programme on the coach tours. Winter departures cost less, with Christmas markets in December; days are short and cold, so pack warm.',
      ] },
      { h: 'Good to know before you book', ul: [
        'Optional excursions, tips and personal expenses are not included.',
        'GST and TCS are added as applicable on international tours.',
        'We confirm open dates and the final price in your quote.',
      ] },
    ],
    faqs: [
      ['Why are some Europe tours in euros?', 'The escorted coach tours are priced by the operator in euros for the land tour. We convert them at the exchange rate on the day of your quote. The fixed-date departures are priced in rupees.'],
      ['Which Europe tour is best for a first trip?', 'Paris, Switzerland and Italy is the usual first trip: {link:Italy, Switzerland & Paris} (9 nights, weekly from Rome) or {link:Paris Swiss Italy} (9 nights, fixed dates, priced in rupees).'],
      ['Are the coach tours shared with other travellers?', 'Yes. They are escorted group tours run by Europamundo, so you travel with other guests on the coach.'],
      ['When does the Danube Christmas cruise sail?', 'In late November and December, from Vienna on Mondays, Wednesdays and Saturdays during the Christmas market season.'],
    ],
    related: ['international-tour-packages-from-hyderabad.html', 'honeymoon-packages-from-hyderabad.html'],
  },

  // ---- Theme pages: one row per destination (its cheapest trip, with the other lengths) ----
  {
    file: 'honeymoon-packages-from-hyderabad.html', kind: 'theme', name: 'Honeymoon', type: 'honeymoon',
    h1: 'Honeymoon packages from Hyderabad',
    title: 'Honeymoon Packages from Hyderabad: Kashmir, Andaman, Bali',
    desc: 'Honeymoon trips from Hyderabad by season: Kashmir, Andaman, Kerala, Goa, Coorg, Ooty, Thailand and a Bali pool villa, with prices per person on twin sharing.',
    intro: [
      'Trips that suit a honeymoon from Hyderabad, from snow in Kashmir and houseboats in Kerala to the beaches of the Andamans and a pool villa in Bali. Every price is per person on twin sharing, so double it for the two of you.',
      'Each trip can be changed: add a night, upgrade a hotel or slow the pace. Tell us your wedding date and how long you have, and we will suggest what fits that season.',
    ],
    sections: [
      { h: 'Where to go, by month', ul: [
        '<b>November to February:</b> Goa\'s dry season, the Andamans, Kerala, snow in Kashmir\'s Gulmarg, and Thailand in its cool, dry months.',
        '<b>March to June:</b> Kashmir\'s gardens and meadows, the Andamans until May, and the hills of Ooty and Kodaikanal (busiest in April and May).',
        '<b>April to October:</b> Bali\'s dry season, a good choice when the Indian beaches are in the monsoon.',
        '<b>September to March:</b> Kerala and the coffee hills of Coorg and Chikmagalur.',
      ] },
      { h: 'A few things couples ask', p: [
        'Most of our domestic trips include a private car and driver for the two of you, not a shared coach. In Kerala the Alleppey houseboat night is private, and the {link:Bali Pool Villa} trip puts you in a private pool villa for two nights, with one floating breakfast, after four nights in a deluxe hotel.',
        'For a short break after the wedding, {link:Goa Beach Break} and {link:Coorg and Chikmagalur} are four nights each. For snow, {link:Kashmir Highlights} sleeps a night in Gulmarg.',
      ] },
    ],
    faqs: [
      ['What is the most affordable honeymoon from Hyderabad?', 'For two people, Goa from {price:Goa Beach Break} and Coorg and Chikmagalur from {price:Coorg and Chikmagalur} per person on twin sharing are among the lowest starting prices on this page. Travel from Hyderabad is not included.'],
      ['Is the Bali trip private?', 'Transfers and sightseeing are by private vehicle, and you stay two nights in a private pool villa after four nights in a deluxe hotel. The day plan is confirmed in your quote.'],
      ['Can you plan a honeymoon in December?', 'Yes. Goa, the Andamans, Kerala and Thailand are all in season, and December to February is the snow season in Kashmir.'],
    ],
    related: ['kashmir-tour-packages-from-hyderabad.html', 'andaman-tour-packages-from-hyderabad.html', 'international-tour-packages-from-hyderabad.html'],
  },
  {
    file: 'family-holiday-packages-from-hyderabad.html', kind: 'theme', name: 'Family holidays', type: 'family',
    h1: 'Family holiday packages from Hyderabad',
    title: 'Family Holiday Packages from Hyderabad | Hydholidays',
    desc: 'Family holiday packages from Hyderabad for summer, Dasara and Sankranti: Ooty, Kerala, Goa, Shimla Manali, Andaman, Singapore and more, by private car.',
    intro: [
      'Trips that suit family holidays from Hyderabad: hill stations for the summer, beaches and backwaters for the winter breaks, and a few easy first trips abroad. Most of the domestic trips include your own car and driver, so you can stop when the children need to.',
      'Prices are per person on twin sharing. Tell us the ages of any children when you ask; we price children and extra beds in your written quote.',
    ],
    sections: [
      { h: 'By school holiday', ul: [
        '<b>Summer holidays (from late April):</b> Shimla and Manali (best from March to June), Ooty and Kodaikanal (their busiest months are April and May, so ask early), and Singapore, which is good all year.',
        '<b>Dasara (October):</b> Kerala, the Andamans, and Delhi, Agra and Jaipur on the Golden Triangle, all in season from October.',
        '<b>Sankranti (January):</b> Goa\'s dry season, Kerala, Thailand in its cool months, and the Golden Triangle. Note that the Taj Mahal is closed on Fridays.',
      ] },
      { h: 'Travelling with children and parents', p: [
        'Most domestic trips here include a private car with a driver and daily breakfast; each page lists exactly what is included. If you are travelling with grandparents, tell us; we can plan shorter driving days or add a night. {link:Singapore} includes Universal Studios tickets and Sentosa, and {link:Mysore, Coorg and Ooty} is a classic first hill-station loop for children.',
      ] },
    ],
    faqs: [
      ['How are children priced?', 'Prices shown are per adult on twin sharing. Children and extra beds are priced in your written quote, based on their ages and the hotels.'],
      ['Which trip is best for the summer holidays?', 'Shimla and Manali or Ooty and Kodaikanal are the classic choices. Ooty and Kodaikanal are busiest in April and May, so ask early for those weeks.'],
      ['Can a big family or group travel together?', 'Yes. We plan private trips for families and groups, with a bigger vehicle where needed, and send one quote for everyone.'],
    ],
    related: ['south-india-hill-station-packages-from-hyderabad.html', 'himachal-shimla-manali-packages-from-hyderabad.html', 'goa-tour-packages-from-hyderabad.html'],
  },
  {
    file: 'pilgrimage-tours-from-hyderabad.html', kind: 'theme', name: 'Pilgrimage tours', type: 'pilgrimage',
    h1: 'Pilgrimage and heritage tours from Hyderabad',
    title: 'Pilgrimage Tours from Hyderabad: Varanasi, Rameswaram, Puri',
    desc: 'Pilgrimage tours from Hyderabad: Varanasi, Prayagraj and Ayodhya; Madurai, Rameswaram and Kanyakumari; Puri; Dwarka and Somnath; Amritsar, by private car.',
    intro: [
      'These trips are built around temples and holy places across India, with a private car and driver, 3-star hotels and daily breakfast. You set the pace: we can plan shorter days for elders and leave time for darshan.',
      'Prices are per person on twin sharing; you book your own journey from Hyderabad to the start city.',
    ],
    sections: [
      { h: 'The shrines on each trip', ul: [
        '<b>{link:Varanasi, Prayagraj and Ayodhya}:</b> two nights in Varanasi for the ghats and the Ganga aarti, a night at the Triveni Sangam in Prayagraj, and a night in Ayodhya at the Ram Janmabhoomi temple.',
        '<b>{link:Madurai, Rameswaram and Kanyakumari}:</b> the Meenakshi temple at Madurai, the Ramanathaswamy temple and Dhanushkodi at Rameswaram, and two nights at Kanyakumari.',
        '<b>{link:Puri, Konark and Bhubaneswar}:</b> four nights in Puri for the Jagannath temple, the Sun Temple at Konark, Chilika lake and the temples of Bhubaneswar.',
        '<b>{link:Dwarka, Somnath and Gir}:</b> the Dwarkadhish temple and Bet Dwarka, the Somnath Jyotirlinga by the sea, and a night in Sasan Gir.',
        '<b>{link:Amritsar, Dalhousie and Dharamshala}:</b> the Golden Temple in Amritsar, then the hills of Dalhousie and Dharamshala.',
      ] },
      { h: 'Before you go', ul: [
        'Special darshan tickets, boat rides and guides are not included; ask us if you want them arranged.',
        'Temples in Tamil Nadu have dress codes; carry a dhoti or saree for some shrines.',
        'Large festivals bring crowds and higher prices: Magh Mela at Prayagraj, and the Rath Yatra at Puri in June or July.',
        'October to March is the comfortable season for all of these trips; summers are very hot in Varanasi and Rajasthan.',
      ] },
    ],
    faqs: [
      ['Which pilgrimage tour is shortest from Hyderabad?', '{link:Puri, Konark and Bhubaneswar}, {link:Varanasi, Prayagraj and Ayodhya} and {link:Madurai, Rameswaram and Kanyakumari} are 4 nights each.'],
      ['Are darshan tickets included?', 'No. Special darshan tickets are paid separately; we can tell you what is available for your dates.'],
      ['Can you plan for elderly parents?', 'Yes. Every trip has a private car, and we can plan shorter days or an extra night. Tell us about any mobility needs when you ask.'],
    ],
    related: ['family-holiday-packages-from-hyderabad.html', 'budget-tour-packages-from-hyderabad.html'],
  },
  {
    file: 'budget-tour-packages-from-hyderabad.html', kind: 'theme', name: 'Budget trips',
    pick: x => x.r === 'in' && (!x.cur || x.cur === '₹') && Number(x.p.replace(/,/g, '')) <= 15000,
    sort: (a, b) => a.price - b.price, rows: 'packages',
    h1: 'Budget tour packages from Hyderabad under ₹15,000',
    title: 'Budget Tour Packages from Hyderabad under ₹15,000',
    desc: 'Every trip we run from Hyderabad that starts under ₹15,000 per person, twin sharing: Puri, Shimla Manali, Goa, Kashmir, Rajasthan, Ooty and more.',
    intro: [
      'Every trip on this page starts at ₹15,000 or less per person on twin sharing, the price for the lowest hotel category and season. Most still include 3-star hotels, daily breakfast and a private car with a driver; each page lists exactly what is included.',
      'Travel from Hyderabad to the start city is not included, and the final price is the one on your written quote for your dates.',
    ],
    sections: [
      { h: 'How to keep the cost down', ul: [
        'Travel outside the peak weeks. Each trip\'s page shows its season; school holidays, Christmas and New Year cost more.',
        'Travel as a bigger group. Some trips, like {link:Kashmir Getaway}, are priced by group size and cost less per person as the group grows; the price shown is for the largest group.',
        'Pick a shorter route. A 4-night trip to one or two places costs less than a week across several.',
        'Ask for a quote with two sets of dates; we will tell you which is cheaper.',
      ] },
      { h: 'What the price leaves out', p: [
        'Lunch and dinner (unless the trip says otherwise), entry tickets, optional activities and GST are extra on these trips. Each package page lists exactly what is included and what is not.',
      ] },
    ],
    faqs: [
      ['What is the cheapest trip from Hyderabad?', '{cheapest} is the lowest starting price we have, per person on twin sharing. Travel from Hyderabad to its start is not included.'],
      ['Are these prices per couple?', 'No. All prices are per person on twin sharing.'],
      ['Why is my quote higher than the price shown?', 'The price shown is for the lowest hotel category and season. Your quote is for your dates, hotels and group size, and shows every charge before you pay.'],
    ],
    related: ['goa-tour-packages-from-hyderabad.html', 'himachal-shimla-manali-packages-from-hyderabad.html', 'pilgrimage-tours-from-hyderabad.html'],
  },
  {
    file: 'international-tour-packages-from-hyderabad.html', kind: 'theme', name: 'International',
    pick: x => x.r === 'intl', europeRow: 'europe-tour-packages-from-hyderabad.html',
    h1: 'International tour packages from Hyderabad',
    title: 'International Tour Packages from Hyderabad | Hydholidays',
    desc: 'International tour packages from Hyderabad: Thailand, Dubai, Vietnam, Turkey, Singapore, Bali and {count:europe} Europe tours, with inclusions and the best time to go.',
    intro: [
      'We book holidays abroad for travellers from Hyderabad: Thailand, Dubai, Singapore and Bali for a first trip or a honeymoon, Vietnam and Turkey for a longer tour, and {count:europe} Europe tours, from fixed-date departures in rupees to escorted coach tours priced in euros.',
      'The prices cover the holiday on the ground: hotels, transfers and the sightseeing listed. You arrange your own travel to the start city. GST and TCS are added as applicable.',
    ],
    sections: [
      { h: 'Choosing a destination', ul: [
        '<b>{link:Thailand}:</b> Pattaya with a Coral Island speedboat trip and the Alcazar show, then the temples of Bangkok, Safari World and Marine Park. Best from November to March.',
        '<b>{link:Bangkok & Phuket}:</b> two nights in Bangkok with Safari World, then four in Phuket with a city tour and a speedboat day to the Phi Phi Islands. Best from November to April.',
        '<b>{link:Turkey}:</b> ten nights through Istanbul, Antalya, Pamukkale and Cappadocia on shared guided tours, priced in euros. You book the travel between cities yourself. Best from April to June and September to October.',
        '<b>{link:Vietnam}:</b> eight nights from Hanoi and a Ha Long Bay cruise to Hoi An, Ba Na Hills, Phu Quoc and Ho Chi Minh City. Priced per adult for 4 travelling together; you book the travel between cities yourself.',
        '<b>{link:Dubai & Abu Dhabi}:</b> five nights in Dubai with a dhow cruise dinner, the Dubai Mall and Fountain, a desert safari and Global Village, plus a guided day in Abu Dhabi. Best from November to March.',
        '<b>{link:Singapore}:</b> Universal Studios, Sentosa with the cable car and Gardens by the Bay, with a city tour and private airport transfers. Good all year.',
        '<b>{link:Bali Pool Villa}:</b> four nights in a deluxe hotel and two in a private pool villa, with water sports, an ATV ride, Ubud and the Kecak dance at Uluwatu. Best from April to October.',
        '<b>{link:Bali Beach Break}:</b> a short beach stay in Kuta or Legian, with water sports, Uluwatu and the Kecak dance, and a day at the Ubud rice terraces and Kintamani, by private car. Best from April to October.',
        '<b>Europe:</b> {count:europe} tours from 4 to 15 nights. Compare them on our <a href="europe-tour-packages-from-hyderabad.html">Europe tour packages</a> page.',
      ] },
    ],
    faqs: [
      ['What is included in the international packages?', 'Hotels, the transfers and the sightseeing listed on each trip\'s page. Travel to the destination is not included. GST and TCS are added as applicable.'],
      ['Which international trip is best for a family?', '{link:Singapore} with Universal Studios and Sentosa, and {link:Thailand} with Safari World, are the usual family choices.'],
      ['Can you change an international itinerary?', 'Yes. We can add nights, change hotels or combine places, and send a written quote with the final price.'],
    ],
    related: ['europe-tour-packages-from-hyderabad.html', 'honeymoon-packages-from-hyderabad.html', 'family-holiday-packages-from-hyderabad.html'],
  },
];

// ---------------------------------------------------------------------------------------------------------------
module.exports = { PAGES, hubFor, build };

// The hub page for a package, if it has one (package pages link to it in their breadcrumb).
function hubFor(x) { return PAGES.find(p => p.kind === 'hub' && p.pick(x)); }

// Each data cell gets its column's name (data-label), so on narrow screens style.css can show every row as a card of
// label and value pairs instead of a wide table that scrolls sideways.
function labelCells(rows) {
  const heads = [...(rows.match(/<thead>[\s\S]*?<\/thead>/) || [''])[0].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map(m => m[1].replace(/<[^>]+>/g, '').replace(/"/g, '&quot;'));
  return rows.replace(/<tr>([\s\S]*?)<\/tr>/g, (tr, cells) => { if (/<th scope="col"/.test(cells)) return tr; let k = 0;
    return '<tr>' + cells.replace(/<(th|td)(\s[^>]*)?>/g, (m, tag, attrs = '') => { const label = heads[k++];
      return tag === 'td' && label ? `<td${attrs} data-label="${label}">` : m; }) + '</tr>'; });
}

function build(c) {
  const { P, EXTRA, TYPES, head, foot, esc, ld, money, basis, slug, imgPath, startCity, endCity, hotelCategory, SITE, OFF, write } = c;
  const byName = n => { const x = P.find(o => o.n === n); if (!x) throw new Error(`hubs.js: no package called "${n}"`); return x; };
  const price = x => Number(x.p.replace(/,/g, ''));
  const nights = x => Number(x.d.match(/(\d+)N/)[1]);
  // Counts and the cheapest trip are worked out from the list, never typed in.
  const europe = P.filter(isEurope);
  const counts = { europe: europe.length, inr: europe.filter(x => x.cur !== '€').length,
    em: europe.filter(x => x.cur === '€' && !(EXTRA[x.n] || {}).fullBoard).length };
  const words = n => ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
    'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'][n] || String(n);
  const cheapest = P.filter(x => x.r === 'in' && x.cur !== '€').reduce((p, x) => price(x) < price(p) ? x : p);
  const link = x => `<a href="${slug(x)}">${esc(x.n)} ${x.d}</a>`;
  // {link:Name}, {price:Name}, {count:europe|inr|em} and {cheapest} in the copy. A count at the start of a sentence is
  // written in words.
  const fill = s => s
    .replace(/\{(link|price):([^}]+)\}/g, (m, k, n) => { const x = byName(n); return k === 'price' ? money(x) : link(x); })
    .replace(/(^|[.:] )\{count:(\w+)\}/g, (m, pre, k) => pre + words(counts[k]))
    .replace(/\{count:(\w+)\}/g, (m, k) => { if (!(k in counts)) throw new Error('hubs.js: unknown count ' + k); return counts[k]; })
    .replace(/\{cheapest\}/g, () => `${link(cheapest)}, from ${money(cheapest)},`);
  for (const pg of PAGES) { pg.title = fill(pg.title); pg.desc = fill(pg.desc); }
  const meals = x => { const e = EXTRA[x.n] || {}, t = (e.incl || []).join(' ');
    if (e.mealSummary) return e.mealSummary;
    if (e.fullBoard) return 'All meals on board';
    if (e.dinner || /breakfast and dinner/i.test(t)) return 'Breakfast and dinner';
    if (/all meals on board/i.test(t)) return 'Breakfast; all meals on the houseboat';
    if (/breakfast/i.test(t) || !e.incl) return 'Daily breakfast';
    return 'As in the itinerary'; };
  const fromCell = x => { const e = EXTRA[x.n] || {};
    return e.slabs ? `<b>${money(x)}</b><small>each for ${e.slabs[e.slabs.length - 1][0]}+ people; ₹${e.slabs[0][1]} each for ${e.slabs[0][0]}</small>` : `<b>${money(x)}</b><small>${esc(basis(x))}</small>`; };
  const route = x => { const a = startCity(x), b = endCity(x); return b && b !== a ? `${a} → ${b}` : a; };
  // pr: the price to compare by. Theme pages compare trips priced by group size at their price for two people,
  // so a honeymoon page never leads with a rate only a group of 16 gets.
  const forTwo = x => { const s = (EXTRA[x.n] || {}).slabs; return s ? Number(s[0][1].replace(/,/g, '')) : price(x); };
  const fmt = (x, pr) => pr(x) === price(x) ? money(x) : (x.cur || '₹') + pr(x).toLocaleString('en-IN');
  const lowest = (xs, pr = price) => { const inr = xs.filter(x => x.cur !== '€'), eur = xs.filter(x => x.cur === '€');
    const m = a => a.reduce((p, x) => pr(x) < pr(p) ? x : p);
    return [inr.length && fmt(m(inr), pr), eur.length && fmt(m(eur), pr)].filter(Boolean).join(' or '); };
  // The same figures with the basis each is priced on ("per adult, twin sharing, land only", "per person, for 6 ...").
  // A trip priced by group size is shown at its price for two, which is per person on twin sharing.
  const lowestWithBasis = (xs, pr = price) => { const m = a => a.reduce((p, x) => pr(x) < pr(p) ? x : p);
    const picks = [xs.filter(x => x.cur !== '€'), xs.filter(x => x.cur === '€')].filter(a => a.length).map(m);
    const parts = picks.map(x => ({ amount: fmt(x, pr), label: pr(x) === price(x) ? basis(x) : 'per person, twin sharing' }));
    return { parts, same: parts.every(p => p.label === parts[0].label) }; };
  const fromHtml = (xs, pr, small) => { const { parts, same } = lowestWithBasis(xs, pr);
    return same ? `<b>${parts.map(p => p.amount).join(' or ')}</b>${small(parts[0].label)}` : parts.map(p => `<b>${p.amount}</b>${small(p.label)}`).join(' or '); };

  for (const pg of PAGES) {
    let xs = pg.type ? P.filter(x => TYPES[pg.type].g.includes(x.grp || x.n)) : P.filter(pg.pick);
    if (!xs.length) throw new Error(`hubs.js: ${pg.file} has no packages`);
    xs = xs.map(x => Object.assign(Object.create(x), { price: price(x), nights: nights(x) }))
      .sort(pg.sort || ((a, b) => a.nights - b.nights || a.price - b.price));
    const url = SITE + pg.file;
    const pr = pg.kind === 'theme' && pg.rows !== 'packages' ? forTwo : price;
    // The page's "From": trips on twin sharing, and trips priced by group size at their price for two (forTwo).
    // Trips priced on another basis (a group of 6, basis not confirmed) never take it.
    const twin = x => !x.b || /twin sharing/.test(x.b);
    const fromPool = xs.filter(x => twin(x) || (EXTRA[x.n] || {}).slabs);
    const std = fromPool.length ? fromPool : xs;
    const photoX = xs.find(x => imgPath(x)) || xs[0];
    const ogImg = SITE + (imgPath(photoX) || 'images/brand/og-default.jpg');

    // Rows: every package on hubs and the budget page; one per destination (cheapest first trip) on theme pages.
    let rows;
    if (pg.kind === 'hub' || pg.rows === 'packages') {
      rows = `<thead><tr><th scope="col">Package</th><th scope="col">Length</th><th scope="col">Starts → ends</th><th scope="col">Stay</th><th scope="col">Meals</th><th scope="col">From</th></tr></thead><tbody>${xs.map(x =>
        `<tr><th scope="row"><a href="${slug(x)}">${esc(x.n)}</a><small>${esc(x.t.slice(0, 4).join(' · '))}</small></th><td>${x.d}</td><td>${esc(route(x))}</td><td>${esc(hotelCategory(EXTRA[x.n] || {}))}</td><td>${esc(meals(x))}</td><td class="num">${fromCell(x)}</td></tr>`).join('')}</tbody>`;
    } else {
      const groups = [];
      for (const x of xs) { if (pg.europeRow && isEurope(x)) continue;
        const k = x.grp || x.n; let g = groups.find(g => g.k === k); if (!g) groups.push(g = { k, xs: [] }); g.xs.push(x); }
      groups.forEach(g => g.xs.sort((a, b) => a.nights - b.nights));
      // Rupee trips first, then euro trips, cheapest first within each (euro and rupee amounts are not comparable).
      const eur = g => g.xs.every(x => x.cur === '€') ? 1 : 0;
      groups.sort((a, b) => eur(a) - eur(b) || Math.min(...a.xs.map(pr)) - Math.min(...b.xs.map(pr)));
      const eu = pg.europeRow ? xs.filter(isEurope) : [];
      rows = `<thead><tr><th scope="col">Destination</th><th scope="col">Trips</th><th scope="col">Best time</th><th scope="col">From</th></tr></thead><tbody>${groups.map(g => { const lo = g.xs.reduce((p, x) => pr(x) < pr(p) ? x : p);
        const e = EXTRA[g.xs[0].n] || {};
        return `<tr><th scope="row">${esc(g.k)}<small>Starts in ${esc(startCity(g.xs[0]))}</small></th><td>${g.xs.map(x => `<a href="${slug(x)}">${x.d}</a>`).join(' · ')}</td><td>${esc((e.best || '').split(/[.;]/)[0])}</td><td class="num">${fromCell(lo)}</td></tr>`; }).join('')}${eu.length ? `<tr><th scope="row">Europe<small>${eu.length} tours</small></th><td><a href="${pg.europeRow}">Compare all Europe tours</a></td><td>April to October; winter departures for Christmas markets</td><td class="num"><b>${lowest(eu)}</b></td></tr>` : ''}</tbody>`;
    }

    const nRange = [Math.min(...xs.map(x => x.nights)), Math.max(...xs.map(x => x.nights))];
    const starts = [...new Set(xs.map(startCity))];
    const intro = pg.intro.map(fill);
    const body = pg.sections.map(s => `<h2>${esc(s.h)}</h2>${(s.p || []).map(p => `<p>${fill(p)}</p>`).join('')}${s.ul ? `<ul>${s.ul.map(li => `<li>${fill(li)}</li>`).join('')}</ul>` : ''}`).join('\n    ');
    const faqs = pg.faqs.map(([q, a]) => [q, fill(a)]);
    const strip = s => s.replace(/<[^>]+>/g, '');
    const related = (pg.related || []).map(f => PAGES.find(p => p.file === f)).filter(Boolean);
    const others = PAGES.filter(p => p.kind === pg.kind && p !== pg && !related.includes(p));
    const crumbs = [['Home', SITE], ['Packages', SITE + 'packages.html'], [pg.h1.replace(/ from Hyderabad.*/, ''), url]];

    let h = head
      .replace(/<title>[^<]*<\/title>/, `<title>${esc(pg.title)}</title>`)
      .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(pg.desc)}`)
      .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
      .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(pg.title)}`)
      .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(pg.desc)}`)
      .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
      .replace(/(<meta property="og:image" content=")[^"]*/, `$1${ogImg}`);
    h = h.replace('</head>', [
      ld({ '@context': 'https://schema.org', '@type': 'CollectionPage', '@id': url + '#page', name: pg.h1, description: pg.desc, url, image: ogImg,
        isPartOf: { '@id': SITE + '#website' }, provider: { '@id': SITE + '#agency' },
        mainEntity: { '@type': 'ItemList', itemListElement: xs.map((x, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + slug(x), name: `${x.n} ${x.d}` })) } }),
      ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) }),
      ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) }),
    ].join('\n') + '\n</head>');

    const enq = pg.kind === 'hub' ? `${pg.name} trip` : `${pg.name} trip`;
    const wa = 'https://wa.me/917075040406?text=' + encodeURIComponent(`Hello Hyderabad Holidays Co., I'm planning a ${pg.kind === 'hub' ? pg.name : pg.name.toLowerCase()} trip from Hyderabad. Could you send me options?`);
    const main = `<main id="top">
<div class="pk-hero">${imgPath(photoX) ? `<img class="pk-photo" src="${imgPath(photoX)}" alt="" width="800" height="450" fetchpriority="high" style="background-image:${photoX.g}">` : `<div class="pk-photo" style="background-image:${photoX.g}"></div>`}<div class="wrap">
  <div class="crumb"><a href="./">Home</a> / <a href="packages.html">Packages</a> / ${esc(crumbs[2][0])}</div>
  <h1 style="margin-top:12px">${esc(pg.h1)}</h1>
  <p>${intro[0]}</p>
</div></div>
<div class="wrap"><div class="facts f4">
  <div><small>${pg.kind === 'hub' || pg.rows === 'packages' ? 'Packages' : 'Destinations'}</small><b>${pg.kind === 'hub' || pg.rows === 'packages' ? xs.length : rows.split('<tr>').length - 2}</b></div>
  <div><small>Length</small><b>${nRange[0] === nRange[1] ? nRange[0] : nRange.join('–')} nights</b></div>
  <div><small>Starts in</small><b>${esc(starts.length > 3 ? `${starts.length} cities` : starts.join(', '))}</b></div>
  <div><small>From</small>${fromHtml(std, forTwo, l => ` <span style="font-weight:400;font-size:13px;color:var(--muted)">${esc(l)}</span>`)}</div>
</div></div>
<section><div class="wrap pk-body">
  <article class="prose" style="max-width:none">
    ${intro.slice(1).map(p => `<p>${p}</p>`).join('')}
    <h2 id="compare">${pg.kind === 'hub' ? `Compare ${esc(pg.name)} packages` : pg.rows === 'packages' ? 'Every trip under ₹15,000' : 'Compare the trips'}</h2>
    <div class="tbl" tabindex="0" role="region" aria-label="${pg.kind === 'hub' ? `${esc(pg.name)} packages compared` : 'Trips compared'}"><table class="cmp">${labelCells(rows)}</table></div>
    <p class="note">${xs.every(twin) ? `Prices are per person on twin sharing${xs.some(x => x.cur === '€') ? ' (euro prices are for the land tour)' : ''}, for the lowest hotel category and season.` : `Starting prices are on the basis shown for each trip: per person on twin sharing unless the table says otherwise${xs.some(x => x.cur === '€') ? '; euro prices are for the land tour' : ''}.`} Travel from Hyderabad to the start is not included. Your written quote is final.</p>
    ${body}
    <h2 id="faq">Frequently asked questions</h2>
    <div class="faq">${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</div>
    ${related.length ? `<h2>Related</h2><ul class="hub-links">${related.map(p => `<li><a href="${p.file}">${esc(p.h1)}</a></li>`).join('')}</ul>` : ''}
  </article>
  <aside class="pk-side" aria-label="Enquiry"><div class="card"><small>${esc(pg.h1)}</small><div class="price"><small>From</small>${fromHtml(std, forTwo, l => `<small>${esc(l)}</small>`)}</div><p>Tell us your dates and who is travelling, and we send a written quote within one working day.</p><button type="button" class="btn" data-plan>Plan my ${esc(enq)}</button><a class="btn wa-go" href="${wa}" target="_blank" rel="noopener">WhatsApp us</a><a class="btn ghost" href="tel:+917075040406">Call +91 70750 40406</a></div></aside>
</div></section>
${others.length ? `<section class="band-sand"><div class="wrap"><div class="head"><div><p class="eyebrow">More to explore</p><h2>${pg.kind === 'hub' ? 'Other destinations' : 'Other kinds of trip'}</h2></div><a class="btn ghost" href="packages.html">All packages</a></div><ul class="hub-links">${others.map(p => `<li><a href="${p.file}">${esc(p.h1)}</a></li>`).join('')}</ul></div></section>` : ''}
</main>`;

    const page = h.replace('<a href="packages.html">Packages</a></li>', '<a href="packages.html" aria-current="page">Packages</a></li>') + main + foot;
    const text = page.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ');
    if (OFF.test(text)) throw new Error(`${pg.file} mentions a service we don't offer: ${text.match(new RegExp('.{0,60}' + OFF.source + '.{0,40}', 'i'))[0]}`);
    write(pg.file, page);
  }
  console.log(`Built ${PAGES.length} hub and theme pages.`);
}
