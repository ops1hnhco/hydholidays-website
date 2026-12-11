(function(){
  const $=s=>document.querySelector(s), $$=s=>document.querySelectorAll(s);

  const P=[
   {r:"in",n:"Kashmir Highlights",grp:"Kashmir",s:"kashmir-5n6d",img:"kashmir-pahalgam",c:"SXR",d:"5N/6D",p:"16,575",t:["Srinagar","Sonamarg","Pahalgam","Gulmarg"],g:"linear-gradient(160deg,#5b8db8,#203a55)",i:["Arrive Srinagar, Mughal gardens and an evening shikara ride on Dal Lake","Sonamarg day trip: the Meadow of Gold, optional Thajiwas glacier","Drive to Pahalgam via the saffron fields of Pampore and the Avantipura ruins","Pahalgam: Betaab Valley, Aru Valley and Chandanwari (local union taxi)","Drive to Gulmarg, optional gondola ride; overnight in Gulmarg","Check out and drop at Srinagar airport"]},
   {r:"in",n:"Kashmir",grp:"Kashmir",c:"SXR",d:"6N/7D",p:"16,900",t:["Gulmarg","Pahalgam","Shikara"],g:"linear-gradient(160deg,#5b8db8,#203a55)",i:["Arrive Srinagar, Dal Lake shikara ride","Gulmarg day trip, Gondola (optional)","Transfer to Pahalgam via saffron fields","Aru & Betaab valleys","Sonamarg day excursion","Srinagar Mughal gardens","Departure from Srinagar"]},
   {r:"in",n:"Kerala Highlights",grp:"Kerala",s:"kerala-4n5d",img:"kerala-munnar",c:"COK",d:"4N/5D",p:"13,770",t:["Munnar","Thekkady","Alleppey houseboat"],g:"linear-gradient(160deg,#4f9a6b,#1d4a35)",i:["Arrive Kochi, drive to Munnar past waterfalls and spice gardens","Munnar: Eravikulam National Park, tea museum, Mattupetty Dam and Echo Point","Drive to Thekkady: spice plantation walk, optional Periyar lake boat ride","Drive to Alleppey, board a private houseboat and cruise the backwaters","Leave the houseboat, drop at Kochi airport or railway station"]},
   {r:"in",n:"Kerala",grp:"Kerala",c:"COK",d:"5N/6D",p:"15,725",t:["Munnar","Alleppey houseboat"],g:"linear-gradient(160deg,#4f9a6b,#1d4a35)",i:["Arrive Kochi, transfer to Munnar","Tea gardens and Eravikulam","Transfer to Thekkady, spice plantation","Alleppey houseboat overnight","Kochi Fort and Marine Drive","Departure from Kochi"]},
   {r:"in",n:"Kerala with Kovalam",grp:"Kerala",s:"kerala-6n7d",img:"kerala-kovalam",c:"TRV",d:"6N/7D",p:"14,875",t:["Munnar","Thekkady","Alleppey houseboat","Kovalam"],g:"linear-gradient(160deg,#3f8fa0,#163f4a)",i:["Arrive Kochi, drive to Munnar past waterfalls and spice gardens","Munnar: Eravikulam National Park, tea museum, Mattupetty Dam and Echo Point","Drive to Thekkady: spice plantation walk, optional Periyar lake boat ride","Drive to Alleppey, board a private houseboat and cruise the backwaters","Drive to Kovalam, evening at Lighthouse beach","Kovalam and Thiruvananthapuram: Padmanabhaswamy temple, Napier Museum, beach time","Drop at Thiruvananthapuram airport or railway station"]},
   {r:"in",n:"Kerala with Varkala",s:"kerala-munnar-varkala-kovalam-6n7d",img:"kerala-kovalam2",c:"COK",d:"6N/7D",p:"17,850",b:"per person, for 6 travelling together",t:["Munnar","Alleppey houseboat","Varkala Cliff","Kovalam"],g:"linear-gradient(160deg,#4f9a6b,#1d4a35)",i:["Arrive Kochi, drive to Munnar (about 4–5 hours)","Munnar: Top Station, Kundala Lake, Echo Point, Mattupetty Dam, a tea factory and Carmelgiri gardens; evening Kathakali and Kalaripayattu show (tickets extra)","Drive to Alleppey, board a private houseboat and cruise the backwaters, overnight on board","Alleppey beach and Jatayu Earth's Center, then on to Varkala for sunset at Varkala Cliff","Morning at Varkala Cliff, drive to Kovalam; optional Ayurvedic massage (extra)","Sree Padmanabhaswamy Temple, Poovar backwater boat ride and Kovalam lighthouse","Drop at Thiruvananthapuram airport or railway station"]},
   {r:"in",n:"Andaman",grp:"Andaman",c:"IXZ",d:"5N/6D",p:"21,845",t:["Havelock","Neil Island","Ferries"],g:"linear-gradient(160deg,#2f8fc0,#0f3f5c)",i:["Arrive Port Blair, Cellular Jail light show","Ferry to Havelock, Radhanagar beach","Elephant beach snorkelling","Ferry to Neil Island","Return to Port Blair","Departure"]},
   {r:"in",n:"Andaman Islands Short Break",grp:"Andaman",s:"andaman-4n5d",img:"andaman",c:"IXZ",d:"4N/5D",p:"15,640",t:["Port Blair","Havelock","Radhanagar beach"],g:"linear-gradient(160deg,#2f8fc0,#0f3f5c)",i:["Arrive Port Blair: Corbyn's Cove beach and the Cellular Jail light and sound show","Ferry to Havelock; sunset at Radhanagar beach","Havelock: Elephant beach (optional snorkelling and sea walk) or Kalapathar beach","Ferry back to Port Blair; Ross Island in the afternoon","Drop at Port Blair airport"]},
   {r:"in",n:"Andaman with Neil Island",grp:"Andaman",s:"andaman-6n7d",img:"andaman",c:"IXZ",d:"6N/7D",p:"22,100",t:["Port Blair","Havelock","Neil Island","Ross Island"],g:"linear-gradient(160deg,#2f8fc0,#0f3f5c)",i:["Arrive Port Blair: Corbyn's Cove beach and the Cellular Jail light and sound show","Ross Island and North Bay island (optional coral viewing and water sports)","Ferry to Havelock; sunset at Radhanagar beach","Havelock: Elephant beach (optional snorkelling and sea walk)","Ferry to Neil Island: Natural Bridge, Laxmanpur and Bharatpur beaches","Ferry back to Port Blair; sunset at Chidiya Tapu","Drop at Port Blair airport"]},
   {r:"in",n:"Goa Beach Break",grp:"Goa",s:"goa-4n5d",img:"goa-aguada",c:"GOI",d:"4N/5D",p:"10,160",t:["North Goa","Old Goa churches","Beaches"],g:"linear-gradient(160deg,#e08a4c,#7a3a18)",i:["Arrive in Goa, check in near Calangute, evening at Calangute and Baga beaches","North Goa: Fort Aguada, Sinquerim, Anjuna and Vagator beaches, Chapora Fort","Old Goa and Panjim: Basilica of Bom Jesus, Se Cathedral, Mangueshi temple, Dona Paula; optional evening Mandovi river cruise","Optional day trip to Dudhsagar falls and a spice plantation, or a free day for water sports at Baga","Check out and drop at the airport or railway station"]},
   {r:"in",n:"Goa North and South",grp:"Goa",s:"goa-5n6d",img:"goa-palolem",c:"GOI",d:"5N/6D",p:"11,475",t:["North Goa","South Goa","Old Goa churches","Palolem"],g:"linear-gradient(160deg,#e08a4c,#7a3a18)",i:["Arrive in Goa, check in near Calangute, evening at Calangute and Baga beaches","North Goa: Fort Aguada, Sinquerim, Anjuna and Vagator beaches, Chapora Fort","Old Goa and Panjim: Basilica of Bom Jesus, Se Cathedral, Mangueshi temple, Dona Paula; optional evening Mandovi river cruise","South Goa beaches: Colva and Benaulim, Cabo de Rama fort, Palolem","Optional day trip to Dudhsagar falls and a spice plantation, or a free day for water sports at Baga","Check out and drop at the airport or railway station"]},
   {r:"in",n:"Goa Long Stay",grp:"Goa",s:"goa-6n7d",img:"goa-colva",c:"GOI",d:"6N/7D",p:"15,045",t:["3 nights North Goa","3 nights South Goa","Dudhsagar (optional)"],g:"linear-gradient(160deg,#e08a4c,#7a3a18)",i:["Arrive in Goa, check in near Calangute, evening at Calangute and Baga beaches","North Goa: Fort Aguada, Sinquerim, Anjuna and Vagator beaches, Chapora Fort","Old Goa and Panjim: Basilica of Bom Jesus, Se Cathedral, Mangueshi temple, Dona Paula; optional evening Mandovi river cruise","Move to a South Goa hotel near Colva, afternoon at Colva and Benaulim beaches","South Goa: Cabo de Rama fort, Palolem beach, optional boat trip to Butterfly beach","Optional day trip to Dudhsagar falls and a spice plantation, or a free beach day","Check out and drop at the airport or railway station"]},
   {r:"in",n:"Mysore and Ooty",grp:"Mysore, Coorg & Ooty",s:"mysore-ooty-4n5d",img:"mysore-palace",c:"MYQ",d:"4N/5D",p:"12,750",t:["Mysore","Ooty","Coonoor"],g:"linear-gradient(160deg,#7a6a3f,#2f2a17)",i:["Arrive Bengaluru, drive to Mysore with a stop at Srirangapatna; evening at Brindavan Gardens for the fountain show","Mysore: Mysore Palace, Chamundi Hills, St. Philomena's Church and the Devaraja market","Drive to Ooty through the Bandipur and Mudumalai forests; evening at Ooty lake","Ooty and Coonoor: Doddabetta peak, Botanical Garden, a tea factory, Sim's Park and Dolphin's Nose; optional Nilgiri toy train ride","Drive down to Coimbatore airport or railway station for your journey home"]},
   {r:"in",n:"Mysore, Coorg and Ooty",grp:"Mysore, Coorg & Ooty",s:"mysore-coorg-ooty-5n6d",img:"coorg-abbey",c:"MYQ",d:"5N/6D",p:"18,275",t:["Mysore","Coorg","Ooty"],g:"linear-gradient(160deg,#7a6a3f,#2f2a17)",i:["Arrive Bengaluru, drive to Mysore with a stop at Srirangapatna; evening at Brindavan Gardens for the fountain show","Mysore Palace and Chamundi Hills, then drive to Coorg","Coorg: Abbey Falls, Raja's Seat, Omkareshwara temple and a coffee plantation walk; optional Dubare elephant camp","Drive to Ooty via the Golden Temple at Bylakuppe and the Mudumalai forest","Ooty and Coonoor: Doddabetta peak, Botanical Garden, a tea factory, Sim's Park and Dolphin's Nose; optional Nilgiri toy train ride","Drive down to Coimbatore airport or railway station for your journey home"]},
   {r:"in",n:"Bengaluru, Mysore, Coorg and Ooty",grp:"Mysore, Coorg & Ooty",s:"bengaluru-mysore-coorg-ooty-6n7d",img:"ooty-train",c:"BLR",d:"6N/7D",p:"24,650",t:["Bengaluru","Mysore","Coorg","Ooty"],g:"linear-gradient(160deg,#7a6a3f,#2f2a17)",i:["Arrive Bengaluru: Lalbagh, Bangalore Palace and Cubbon Park","Drive to Mysore via Srirangapatna; Mysore Palace; evening at Brindavan Gardens","Chamundi Hills, then drive to Coorg via the Golden Temple at Bylakuppe","Coorg: Abbey Falls, Raja's Seat, Omkareshwara temple and a coffee plantation walk; optional Dubare elephant camp","Drive to Ooty through the Bandipur and Mudumalai forests","Ooty and Coonoor: Doddabetta peak, Botanical Garden, a tea factory, Sim's Park and Dolphin's Nose; optional Nilgiri toy train ride","Drive down to Coimbatore airport or railway station for your journey home"]},
   {r:"in",n:"Coorg and Chikmagalur",grp:"Coorg & Chikmagalur",s:"coorg-chikmagalur-4n5d",img:"chikmagalur",c:"IXE",d:"4N/5D",p:"12,965",t:["Chikmagalur","Coorg","Coffee estates"],g:"linear-gradient(160deg,#4f7a5a,#1c3424)",i:["Arrive Bengaluru, drive to Chikmagalur; evening walk on a coffee estate","Chikmagalur: Mullayanagiri peak, Baba Budangiri hills and the coffee museum; optional jeep trip to Jhari or Hebbe falls","Drive to Coorg with a stop at the Belur temple","Coorg: Abbey Falls, Raja's Seat, Omkareshwara temple and a coffee plantation walk; optional Dubare elephant camp","Drive back to Bengaluru via the Golden Temple at Bylakuppe; drop at the airport or railway station"]},
   {r:"in",n:"Wayanad",grp:"Wayanad",s:"wayanad-4n5d",img:"wayanad-pookode",c:"CCJ",d:"4N/5D",p:"14,450",t:["Edakkal caves","Banasura dam","Pookode lake"],g:"linear-gradient(160deg,#3f7f6a,#14352b)",i:["Arrive Kozhikode, drive up the Thamarassery ghat to Wayanad","Edakkal caves, the Ambalavayal heritage museum and Soochipara falls","Banasura Sagar dam, Pookode lake and the Lakkidi viewpoint","Thirunelli temple and Kuruva island (open in season); optional Muthanga wildlife safari","Drive down to Kozhikode airport or railway station"]},
   {r:"in",n:"Ooty and Kodaikanal",grp:"Ooty & Kodaikanal",s:"ooty-kodaikanal-5n6d",img:"kodaikanal-lake",c:"IXM",d:"5N/6D",p:"17,110",t:["Ooty","Coonoor","Kodaikanal"],g:"linear-gradient(160deg,#5d6f8a,#1f2836)",i:["Arrive Coimbatore, drive up to Ooty; evening at Ooty lake","Ooty: Botanical Garden, Doddabetta peak, a tea factory and the rose garden","Coonoor: Sim's Park, Dolphin's Nose and Lamb's Rock; optional Nilgiri toy train ride","Drive to Kodaikanal","Kodaikanal: the lake, Coaker's Walk, Pillar Rocks, Bryant Park and the pine forest","Drive down to Madurai airport or railway station"]},
   {r:"in",n:"Coorg, Ooty and Kodaikanal",grp:"Ooty & Kodaikanal",s:"coorg-ooty-kodaikanal-6n7d",img:"ooty-train",c:"IXM",d:"6N/7D",p:"20,825",t:["Coorg","Ooty","Kodaikanal"],g:"linear-gradient(160deg,#5d6f8a,#1f2836)",i:["Arrive Bengaluru, drive to Coorg","Coorg: Abbey Falls, Raja's Seat, Omkareshwara temple and a coffee plantation walk; optional Dubare elephant camp","Drive to Ooty, with a stop at Mysore Palace on the way","Ooty and Coonoor: Doddabetta peak, Botanical Garden, a tea factory, Sim's Park and Dolphin's Nose; optional Nilgiri toy train ride","Drive to Kodaikanal","Kodaikanal: the lake, Coaker's Walk, Pillar Rocks, Bryant Park and the pine forest","Drive down to Madurai airport or railway station"]},
   {r:"in",n:"Royal Rajasthan",grp:"Rajasthan",s:"rajasthan-5n6d",img:"raj-amber",c:"JAI",d:"5N/6D",p:"11,050",t:["Jaipur","Jodhpur","Udaipur"],g:"linear-gradient(160deg,#c9853f,#5a2f12)",i:["Arrive Jaipur: Birla Mandir and an evening in the old city bazaars","Jaipur: Amber Fort, Hawa Mahal, City Palace and Jantar Mantar","Drive to Jodhpur: Mehrangarh Fort and Jaswant Thada","Drive to Udaipur via the Ranakpur Jain temple","Udaipur: City Palace, Saheliyon ki Bari and Jagdish temple; optional boat ride on Lake Pichola","Drop at Udaipur airport or railway station"]},
   {r:"in",n:"Rajasthan with Pushkar",grp:"Rajasthan",s:"rajasthan-6n7d",img:"raj-udaipur",c:"JAI",d:"6N/7D",p:"17,425",t:["Jaipur","Pushkar","Jodhpur","Udaipur"],g:"linear-gradient(160deg,#c9853f,#5a2f12)",i:["Arrive Jaipur: Birla Mandir and an evening in the old city bazaars","Jaipur: Amber Fort, Hawa Mahal, City Palace and Jantar Mantar","Drive to Pushkar: Brahma temple and the ghats of Pushkar lake","Drive to Jodhpur: Mehrangarh Fort and Jaswant Thada","Drive to Udaipur via the Ranakpur Jain temple","Udaipur: City Palace, Saheliyon ki Bari and Jagdish temple; optional boat ride on Lake Pichola","Drop at Udaipur airport or railway station"]},
   {r:"in",n:"Gangtok and Darjeeling",grp:"Sikkim & Darjeeling",s:"gangtok-darjeeling-4n5d",img:"sik-tsomgo",c:"IXB",d:"4N/5D",p:"13,175",t:["Gangtok","Tsomgo lake","Darjeeling"],g:"linear-gradient(160deg,#4f8a7a,#173a33)",i:["Arrive Bagdogra or New Jalpaiguri, drive to Gangtok; evening on MG Marg","Tsomgo lake and Baba Mandir (permit and weather permitting)","Gangtok monasteries in the morning, then drive to Darjeeling","Darjeeling: sunrise at Tiger Hill, Batasia Loop, Ghoom monastery, the Himalayan Mountaineering Institute and a tea estate","Drive down to Bagdogra airport or New Jalpaiguri station"]},
   {r:"in",n:"Sikkim and Darjeeling",grp:"Sikkim & Darjeeling",s:"gangtok-darjeeling-5n6d",img:"sik-gangtok",c:"IXB",d:"5N/6D",p:"17,850",t:["Gangtok","Tsomgo lake","Darjeeling","Tiger Hill"],g:"linear-gradient(160deg,#4f8a7a,#173a33)",i:["Arrive Bagdogra or New Jalpaiguri, drive to Gangtok; evening on MG Marg","Tsomgo lake and Baba Mandir (permit and weather permitting)","Gangtok: Rumtek monastery, Enchey monastery, Do Drul Chorten and the ropeway","Drive to Darjeeling through the tea country","Darjeeling: sunrise at Tiger Hill, Batasia Loop, Ghoom monastery, the Himalayan Mountaineering Institute and a tea estate","Drive down to Bagdogra airport or New Jalpaiguri station"]},
   {r:"in",n:"Ladakh",grp:"Ladakh",s:"ladakh-5n6d",img:"lad-nubra",c:"IXL",d:"5N/6D",p:"18,700",t:["Leh","Nubra Valley","Pangong lake","Khardung La"],g:"linear-gradient(160deg,#6a8fb8,#22344d)",i:["Arrive Leh and rest for the day to adjust to the altitude","Leh: Shanti Stupa, Leh Palace, Hall of Fame, Magnetic Hill, Gurudwara Pathar Sahib and the Indus–Zanskar sangam","Drive over Khardung La to Nubra Valley: Diskit monastery and the Hunder sand dunes","Drive from Nubra to Pangong lake along the Shyok river","Pangong lake at sunrise, then back to Leh over Chang La","Drop at Leh airport"]},
   {r:"in",n:"Mussoorie, Corbett and Nainital",grp:"Uttarakhand",s:"uttarakhand-5n6d",img:"utk-nainital",c:"DEL",d:"5N/6D",p:"8,500",t:["Mussoorie","Jim Corbett","Nainital"],g:"linear-gradient(160deg,#5f8a5a,#203a1f)",i:["Arrive Delhi, drive to Mussoorie; evening on the Mall Road","Mussoorie: Kempty Falls, Gun Hill and Company Garden","Drive to Jim Corbett; optional jeep safari","Drive to Nainital; boating on Naini lake","Nainital: Snow View point, Tiffin Top and the lakes of Bhimtal and Sattal","Drive back to Delhi airport or railway station"]},
   {r:"in",n:"Golden Triangle",grp:"Golden Triangle",s:"golden-triangle-5n6d",img:"gt-taj",c:"DEL",d:"5N/6D",p:"19,060",t:["Delhi","Agra","Taj Mahal","Jaipur"],g:"linear-gradient(160deg,#b0623e,#4a2213)",i:["Arrive Delhi: India Gate, Rashtrapati Bhavan (outside) and an evening at Connaught Place","Delhi: Qutub Minar, Humayun's Tomb, Lotus temple and a drive past the Red Fort","Drive to Agra: the Taj Mahal (closed on Fridays) and Agra Fort","Fatehpur Sikri, then drive to Jaipur","Jaipur: Amber Fort, Hawa Mahal, City Palace and Jantar Mantar","Drop at Jaipur airport or railway station"]},
   {r:"in",n:"Meghalaya and Kaziranga",grp:"Meghalaya & Kaziranga",s:"meghalaya-kaziranga-5n6d",img:"ne-nohkalikai",c:"GAU",d:"5N/6D",p:"19,010",t:["Kaziranga","Shillong","Cherrapunji","Dawki"],g:"linear-gradient(160deg,#3f7f6a,#14352b)",i:["Arrive Guwahati: Kamakhya temple, then drive to Kaziranga","Optional early jeep safari in Kaziranga, then drive to Shillong past Umiam lake","Shillong: Elephant Falls, Shillong Peak, Don Bosco museum and Police Bazaar","Drive to Cherrapunji: Nohkalikai falls, Mawsmai cave and Seven Sisters falls","Day trip to Dawki and Mawlynnong: the clear Umngot river and the living root bridge","Drive back to Guwahati airport or railway station"]},
   {r:"in",n:"Varanasi, Prayagraj and Ayodhya",grp:"Varanasi & Ayodhya",s:"varanasi-prayagraj-ayodhya-4n5d",img:"up-varanasi",c:"VNS",d:"4N/5D",p:"10,880",t:["Varanasi","Prayagraj","Ayodhya"],g:"linear-gradient(160deg,#c96f3f,#5a2412)",i:["Arrive Varanasi; evening Ganga aarti at Dashashwamedh ghat","Sunrise boat ride on the Ganga, Kashi Vishwanath temple and Sarnath","Drive to Prayagraj: Triveni Sangam, Bade Hanuman temple and Anand Bhavan","Drive to Ayodhya: Shri Ram Janmabhoomi temple, Hanuman Garhi and the Saryu aarti","Drop at Ayodhya airport or railway station"]},
   {r:"in",n:"Madurai, Rameswaram and Kanyakumari",grp:"Madurai, Rameswaram & Kanyakumari",s:"madurai-rameswaram-kanyakumari-4n5d",img:"tn-meenakshi",c:"IXM",d:"4N/5D",p:"9,350",t:["Madurai","Rameswaram","Kanyakumari"],g:"linear-gradient(160deg,#a0603f,#46230f)",i:["Arrive Madurai: Meenakshi Amman temple and Thirumalai Nayakkar palace","Drive to Rameswaram over the Pamban bridge: Ramanathaswamy temple and Dhanushkodi","Drive to Kanyakumari; sunset at the sea","Kanyakumari: Vivekananda Rock Memorial and Thiruvalluvar statue by ferry, sunrise point and Suchindram temple","Drive to Thiruvananthapuram airport or railway station"]},
   {r:"in",n:"Puri, Konark and Bhubaneswar",grp:"Puri & Konark",s:"puri-konark-4n5d",img:"od-konark",c:"BBI",d:"4N/5D",p:"7,055",t:["Puri","Konark","Chilika","Bhubaneswar"],g:"linear-gradient(160deg,#3f6f9a,#14283d)",i:["Arrive Bhubaneswar, drive to Puri; evening on Puri beach","Puri: darshan at the Jagannath temple and the old town","Konark Sun Temple, Chandrabhaga beach and the marine drive","Chilika lake at Satapada: boat ride to see dolphins (optional)","Bhubaneswar: Lingaraj temple and the Udayagiri caves; drop at the airport or railway station"]},
   {r:"in",n:"Dwarka, Somnath and Gir",grp:"Gujarat",s:"gujarat-4n5d",img:"gj-somnath",c:"RAJ",d:"4N/5D",p:"12,750",t:["Dwarka","Somnath","Sasan Gir"],g:"linear-gradient(160deg,#b07a3f,#4a3013)",i:["Arrive Jamnagar or Rajkot, drive to Dwarka; evening aarti at the Dwarkadhish temple","Dwarka: Bet Dwarka by boat, Nageshwar Jyotirlinga, Rukmini temple and Gomti ghat","Drive to Somnath via Porbandar and Kirti Mandir; evening light and sound show at the Somnath temple","Somnath darshan, then drive to Sasan Gir","Optional early lion safari in Gir (permit needed), then drive to Rajkot airport or railway station"]},
   {r:"in",n:"Amritsar, Dalhousie and Dharamshala",grp:"Amritsar & Dharamshala",s:"amritsar-dalhousie-dharamshala-5n6d",img:"pb-golden",c:"ATQ",d:"5N/6D",p:"10,200",t:["Amritsar","Dalhousie","Khajjiar","Dharamshala"],g:"linear-gradient(160deg,#7f6aa0,#2c2340)",i:["Arrive Amritsar: Golden Temple, Jallianwala Bagh and the Wagah border ceremony","Drive to Dalhousie in the Chamba hills","Khajjiar day trip and Dalhousie's Mall Road","Drive to Dharamshala; evening in McLeod Ganj","Dharamshala: the Dalai Lama temple, Bhagsu falls and the cricket stadium","Drive back to Amritsar airport or railway station"]},
   {r:"in",n:"Pondicherry and Mahabalipuram",grp:"Pondicherry",s:"pondicherry-4n5d",img:"py-promenade",c:"MAA",d:"4N/5D",p:"11,220",t:["Kanchipuram","Mahabalipuram","Pondicherry","Auroville"],g:"linear-gradient(160deg,#3f8fa0,#163f4a)",i:["Arrive Chennai, drive to Mahabalipuram via the temples of Kanchipuram","Mahabalipuram: Shore Temple, Five Rathas and Arjuna's Penance; drive to Pondicherry","Pondicherry: the French Quarter, the Promenade, Aurobindo Ashram and Paradise beach","Auroville and the Matrimandir viewpoint; afternoon trip to the Nataraja temple at Chidambaram","Drive back to Chennai airport or railway station"]},
   {r:"intl",n:"Thailand",c:"BKK",d:"5N/6D",p:"15,900",t:["Pattaya","Bangkok","Coral Island"],g:"linear-gradient(160deg,#c3478a,#55173b)",i:["Arrive Bangkok, transfer to Pattaya","Coral Island speedboat tour","Alcazar show, transfer to Bangkok","Bangkok temple and city tour","Safari World and Marine Park","Departure"]},
   {r:"intl",n:"Bangkok & Phuket",s:"thailand-bangkok-phuket",img:"thailand",c:"BKK",d:"6N/7D",p:"37,500",t:["Bangkok","Phuket","Phi Phi Islands","Safari World"],g:"linear-gradient(160deg,#3ca39b,#14504d)",i:["Arrive Bangkok, private transfer from Suvarnabhumi airport (BKK) to hotel, day at leisure","Safari World and Marine Park, shared tour with admission and lunch","Private transfer to Don Mueang airport for the journey to Phuket (not included), private transfer to your resort","Private Phuket city tour: cultural sights and viewpoints","Phi Phi Islands by speedboat, shared tour with lunch (national park fees paid locally)","Phuket at leisure","Departure from Phuket: private transfer to Phuket airport (HKT)"]},
   {r:"intl",n:"Turkey",s:"turkey-istanbul-cappadocia",img:"turkey",c:"IST",d:"10N/11D",p:"935",cur:"€",b:"per adult, twin sharing, land only",t:["Istanbul","Antalya","Pamukkale","Cappadocia"],g:"linear-gradient(160deg,#b0623e,#4a2213)",i:["Arrive Istanbul, transfer from Istanbul (IST) or Sabiha Gökçen (SAW) airport to hotel, day at leisure","Istanbul afternoon tour: Bosphorus cruise, Eyup Sultan Mosque and cable car to Pierre Loti Hill","Istanbul old city: Hippodrome, Blue Mosque, Hagia Sophia (outside) and the Grand Bazaar (closed on Sundays)","Transfer to the airport for the journey to Antalya (not included), transfer to hotel, free time","Antalya old city: Kaleiçi marina, Clock Tower, Hadrian's Gate, Broken Minaret and Hidirlik Tower; local lunch; Düden Waterfalls","Day trip to the Pamukkale travertine terraces and the ruins of Hierapolis, with local lunch","Journey to Cappadocia (not included), transfer to hotel","Optional sunrise balloon ride (extra); North Cappadocia tour: Uchisar Castle, Devrent Valley, Pasabag, Avanos pottery and Zelve Open Air Museum, with local lunch","Journey from Kayseri or Nevsehir to Istanbul (not included), transfer to hotel","Istanbul at leisure","Departure from Istanbul: transfer to the airport"]},
   {r:"intl",n:"Dubai & Abu Dhabi",s:"dubai",img:false,c:"DXB",d:"5N/6D",p:"35,000",t:["Dubai","Abu Dhabi","Desert safari","Global Village"],g:"linear-gradient(160deg,#c9973f,#5a3a12)",i:["Arrive Dubai, private airport transfer to your hotel; evening dhow cruise with dinner at Al Seef on Dubai Creek","Dubai city tour, the Dubai Mall and the Dubai Fountain show, and the Address Sky Views observation deck with its glass slide","Free morning; afternoon desert safari with BBQ dinner and live shows","Guided day tour to Abu Dhabi: the BAPS Hindu Mandir and a photo stop outside Ferrari World (rides not included)","Dubai Miracle Garden and Global Village, with entry tickets","Departure: transfer to Dubai airport"]},
   {r:"intl",n:"Vietnam",img:false,c:"HAN",d:"8N/9D",p:"32,000",b:"per adult, for 4 travelling together, double or triple sharing (standard rooms)",t:["Hanoi","Ha Long Bay","Hoi An","Phu Quoc"],g:"linear-gradient(160deg,#4f9a6b,#1d4a35)",i:["Arrive Hanoi, private transfer to hotel; afternoon private guided city tour: Temple of Literature and Hoa Lo Prison Museum, then Train Street","Ha Long Bay day cruise on a 5-star day boat with shared transfers: Surprising Cave, kayak or bamboo boat at Luon Cave and Titop Island, with an Indian set lunch on board; back in Hanoi around 21:00","Transfer to Hanoi airport for the journey to Da Nang (not included); afternoon at Non Nuoc stone-carving village, a basket boat in the Cam Thanh coconut forest and Hoi An Ancient Town (Japanese Covered Bridge, assembly halls and old houses), with a lantern boat ride","Ba Na Hills: cable car, Golden Bridge, French village and Fantasy Park (lunch and some attractions extra)","Journey from Da Nang to Phu Quoc (not included), transfer to hotel","Phu Quoc 4-island canoe trip with snorkelling, Hon Thom cable car and Aquatopia Water Park, with a local buffet lunch","Vinpearl Safari and VinWonders (combo ticket), then Grand World (visit only); transfers included","Journey from Phu Quoc to Ho Chi Minh City (not included), transfer to hotel","Departure from Ho Chi Minh City: transfer to the airport"]},
   {r:"in",n:"Himachal",grp:"Himachal",c:"IXC",d:"6N/7D",p:"9,600",t:["Shimla","Manali","Solang"],g:"linear-gradient(160deg,#6f7fb3,#272f55)",i:["Arrive Chandigarh, drive to Shimla","Kufri and Mall Road","Drive to Manali via Kullu","Solang valley","Atal Tunnel and Sissu","Manali local sightseeing","Return to Chandigarh, depart"]},
   {r:"in",n:"Shimla and Manali Short Break",grp:"Himachal",s:"shimla-manali-4n5d",img:"himachal",c:"IXC",d:"4N/5D",p:"8,840",t:["Shimla","Kufri","Manali","Solang"],g:"linear-gradient(160deg,#6f7fb3,#272f55)",i:["Arrive Chandigarh, drive to Shimla; evening on the Mall Road and the Ridge","Kufri in the morning, then drive to Manali along the Beas river via Kullu","Manali: Hadimba temple, Vashisht hot springs, Tibetan monastery and the Mall Road","Solang valley and the Atal Tunnel to Sissu (subject to weather)","Drive back to Chandigarh airport or railway station"]},
   {r:"in",n:"Shimla and Manali",grp:"Himachal",s:"shimla-manali-5n6d",img:"himachal",c:"IXC",d:"5N/6D",p:"11,900",t:["Shimla","Kufri","Manali","Solang","Atal Tunnel"],g:"linear-gradient(160deg,#6f7fb3,#272f55)",i:["Arrive Chandigarh, drive to Shimla; evening on the Mall Road and the Ridge","Kufri, Jakhoo temple and Christ Church","Drive to Manali via the Kullu valley and the Pandoh dam","Solang valley and the Atal Tunnel to Sissu (subject to weather)","Manali: Hadimba temple, Vashisht hot springs and Old Manali; optional Naggar castle","Drive back to Chandigarh airport or railway station"]},
   {r:"in",n:"Kashmir Getaway",grp:"Kashmir",s:"kashmir-4n5d",img:"kashmir-gulmarg",c:"SXR",d:"4N/5D",p:"10,050",b:"per person in a group of 16 or more (₹16,000 each for 2)",t:["Srinagar","Sonamarg","Pahalgam","Gulmarg"],g:"linear-gradient(160deg,#5b8db8,#203a55)",i:["Arrive Srinagar, transfer to hotel, Srinagar local sightseeing","Sonamarg day trip from Srinagar","Drive to Pahalgam, overnight in Pahalgam","Gulmarg day trip, then back to Srinagar for the night","Departure from Srinagar"]},
   {r:"intl",n:"Singapore",c:"SIN",d:"4N/5D",p:"47,499",t:["Universal Studios","Sentosa","Gardens by the Bay"],g:"linear-gradient(160deg,#d94f5c,#5a1a24)",i:["Arrive Singapore, private transfer to hotel","Singapore city tour, evening at Gardens by the Bay (Flower Dome, Cloud Forest)","Universal Studios Singapore","Sentosa Island with one-way cable car","Departure"]},
   {r:"intl",n:"Bali Pool Villa",s:"bali-pool-villa",img:"bali",c:"DPS",d:"6N/7D",p:"33,499",t:["Private pool villa","Floating breakfast","Water sports"],g:"linear-gradient(160deg,#3ca39b,#14504d)",i:["Arrive Bali, private transfer to hotel","Water sports: jet ski, parasailing, banana boat","Tandem ATV ride and Aloha swing","Gates of Heaven, Besakih temple and Tirta Gangga","Ubud, Kintamani volcano view and Tegenungan waterfall; check in to private pool villa","Floating breakfast; Uluwatu temple, GWK and Kecak dance at sunset","Departure"]},
   {r:"intl",n:"Bali Beach Break",s:"bali-kuta-legian-3n4d",img:"bali",c:"DPS",d:"3N/4D",p:"15,000",t:["Kuta or Legian","Water sports","Uluwatu and Kecak dance","Ubud rice terraces"],g:"linear-gradient(160deg,#e08a4c,#7a3a18)",i:["Arrive Bali, private transfer from Denpasar airport (DPS) to your hotel in Kuta or Legian, with a welcome kit (flower garland, wet tissues and water)","Water sports at Tanjung Benoa (one round each of parasailing, banana boat and jet ski), Uluwatu Temple and the Kecak fire dance at sunset; car with driver for up to 12 hours","Tegenungan Waterfall, Tegallalang rice terraces, a stop at a jungle swing park and the Kintamani view of Mount Batur; car with driver for up to 12 hours","Departure from Bali: private transfer to Denpasar airport"]},
   {r:"intl",n:"Europe Highlights",s:"europe-highlights",img:"europe-highlights",c:"CDG",d:"7N/8D",p:"86,499",t:["Paris","Salzburg","Budapest","Dec & Jan dates"],g:"linear-gradient(160deg,#4b5d9b,#1b2244)",i:["Arrive Paris","Paris sightseeing","Travel to Munich","Salzburg","Ljubljana","Travel to Budapest","Budapest sightseeing","Departure from Budapest"]},
   {r:"intl",n:"Central Europe",s:"central-europe",img:"central-europe",c:"MUC",d:"6N/7D",p:"1,02,499",t:["Munich","Salzburg","Ljubljana","Budapest"],g:"linear-gradient(160deg,#7a5c9e,#2e1f45)",i:["Arrive Munich","Munich sightseeing","Salzburg","Ljubljana","Travel to Budapest","Budapest sightseeing","Departure from Budapest"]},
   {r:"intl",n:"Europe Grand Tour",s:"europe-grand",img:"europe-grand",c:"ZRH",d:"9N/10D",p:"1,19,500",t:["Paris","Zurich","Munich","Budapest"],g:"linear-gradient(160deg,#3f7f9e,#13334a)",i:["Arrive Paris","Paris sightseeing","Travel to Zurich","Zurich and Switzerland","Travel to Munich","Salzburg","Ljubljana","Travel to Budapest","Budapest sightseeing","Departure from Budapest"]},
   {r:"intl",n:"Paris Swiss Italy",s:"paris-swiss-italy",img:"paris-swiss-italy",c:"FCO",d:"9N/10D",p:"1,65,499",t:["Paris","Zurich","Venice","Rome"],g:"linear-gradient(160deg,#b0623e,#4a2213)",i:["Arrive Paris","Paris sightseeing","Travel to Zurich","Zurich and Switzerland","Travel to Milan","Venice","Travel to Rome","Rome sightseeing","Vatican and Rome at leisure","Departure from Rome"]},
   // Europamundo escorted coach tours (2026-27 brochure). cur = price currency (default ₹).
   {r:"intl",n:"Rhine, Amsterdam & Paris",s:"europe-rhine-amsterdam-paris",img:false,c:"FRA",d:"6N/7D",p:"967",cur:"€",t:["Frankfurt","Amsterdam","Brussels","Paris","Escorted coach tour"],g:"linear-gradient(160deg,#4b5d9b,#1b2244)",i:["Arrive Frankfurt, transfer to hotel","Frankfurt to Amsterdam via Rhine cruise and Cologne","Amsterdam: guided sightseeing","Amsterdam to Paris via Brussels","Paris: guided sightseeing","Paris at leisure, optional excursions","Tour ends in Paris after breakfast"]},
   {r:"intl",n:"Italy & Vienna",s:"europe-italy-vienna",img:false,c:"FCO",d:"7N/8D",p:"1,143",cur:"€",t:["Rome","Florence","Venice","Vienna","Escorted coach tour"],g:"linear-gradient(160deg,#7a5c9e,#2e1f45)",i:["Arrive Rome, transfer to hotel","Rome: guided sightseeing","Rome to Florence","Florence to Venice","Venice to Salzburg via Innsbruck","Salzburg to Vienna via Lake Traunsee","Vienna: guided sightseeing","Tour ends in Vienna after breakfast"]},
   {r:"intl",n:"Prague to Paris",s:"europe-prague-to-paris",img:false,c:"PRG",d:"7N/8D",p:"1,187",cur:"€",t:["Prague","Rhine cruise","Amsterdam","Paris","Escorted coach tour"],g:"linear-gradient(160deg,#3f7f9e,#13334a)",i:["Arrive Prague, transfer to hotel","Prague: guided sightseeing","Prague to Frankfurt via Pilsen and Rothenburg","Frankfurt to Amsterdam via Rhine cruise and Cologne","Amsterdam: guided sightseeing","Amsterdam to Paris via Brussels","Paris: guided sightseeing","Tour ends in Paris after breakfast"]},
   {r:"intl",n:"Paris & Switzerland",s:"europe-paris-switzerland",img:false,c:"CDG",d:"7N/8D",p:"1,353",cur:"€",t:["Paris","Lyon","Geneva","Lucerne","Escorted coach tour"],g:"linear-gradient(160deg,#b0623e,#4a2213)",i:["Arrive Paris, transfer to hotel","Paris: guided sightseeing","Paris at leisure, optional excursions","Paris to Lyon via Burgundy and Beaune","Lyon to Zurich via Geneva","Zurich: guided sightseeing","Day trip from Zurich to Lucerne","Tour ends in Zurich after breakfast"]},
   {r:"intl",n:"Prague, Swiss Alps & Rome",s:"europe-prague-swiss-alps-rome",img:false,c:"PRG",d:"8N/9D",p:"1,359",cur:"€",t:["Prague","Innsbruck","Lucerne","Rome","Escorted coach tour"],g:"linear-gradient(160deg,#4f7a5a,#1c3424)",i:["Arrive Prague, transfer to hotel","Prague: guided sightseeing","Prague to Innsbruck via Munich","Innsbruck to Zurich","Day trip from Zurich to Lucerne","Zurich to Milan via Bellinzona and Como","Milan to Rome via Pisa","Rome: guided sightseeing","Tour ends in Rome after breakfast"]},
   {r:"intl",n:"Amsterdam, Paris & Switzerland",s:"europe-amsterdam-paris-switzerland",img:false,c:"AMS",d:"9N/10D",p:"1,633",cur:"€",t:["Amsterdam","Paris","Geneva","Lucerne","Escorted coach tour"],g:"linear-gradient(160deg,#9e4b5d,#3d1622)",i:["Arrive Amsterdam, transfer to hotel","Amsterdam: guided sightseeing","Amsterdam to Paris via Brussels","Paris: guided sightseeing","Paris at leisure, optional excursions","Paris to Lyon via Burgundy and Beaune","Lyon to Zurich via Geneva","Zurich: guided sightseeing","Day trip from Zurich to Lucerne","Tour ends in Zurich after breakfast"]},
   {r:"intl",n:"Italy & Eastern Europe",s:"europe-italy-eastern-europe",img:false,c:"FCO",d:"11N/12D",p:"1,652",cur:"€",t:["Rome","Venice","Vienna","Budapest","Escorted coach tour"],g:"linear-gradient(160deg,#5d6f8a,#1f2836)",i:["Arrive Rome, transfer to hotel","Rome: guided sightseeing","Rome to Florence","Florence to Venice","Venice to Salzburg via Innsbruck","Salzburg to Vienna via Lake Traunsee","Vienna: guided sightseeing","Vienna to Budapest","Budapest to Prague via Bratislava","Prague: guided sightseeing","Prague to Frankfurt via Pilsen and Rothenburg","Tour ends in Frankfurt after breakfast"]},
   {r:"intl",n:"Italy, Switzerland & Paris",s:"europe-italy-switzerland-paris",img:false,c:"FCO",d:"9N/10D",p:"1,653",cur:"€",t:["Rome","Venice","Lucerne","Paris","Escorted coach tour"],g:"linear-gradient(160deg,#4b5d9b,#1b2244)",i:["Arrive Rome, transfer to hotel","Rome: guided sightseeing","Rome to Florence","Florence to Venice","Venice to Zurich via Innsbruck","Day trip from Zurich to Lucerne","Zurich to Paris via Strasbourg","Paris: guided sightseeing","Paris at leisure, optional excursions","Tour ends in Paris after breakfast"]},
   {r:"intl",n:"Switzerland, Italy & Austria",s:"europe-switzerland-italy-austria",img:false,c:"ZRH",d:"11N/12D",p:"1,852",cur:"€",t:["Lucerne","Milan","Rome","Venice","Escorted coach tour"],g:"linear-gradient(160deg,#7a5c9e,#2e1f45)",i:["Arrive Zurich, transfer to hotel","Zurich: guided sightseeing","Day trip from Zurich to Lucerne","Zurich to Milan via Bellinzona and Como","Milan to Rome via Pisa","Rome: guided sightseeing","Rome to Florence","Florence to Venice","Venice to Salzburg via Innsbruck","Salzburg to Vienna via Lake Traunsee","Vienna: guided sightseeing","Tour ends in Vienna after breakfast"]},
   {r:"intl",n:"London, Paris & Zurich",s:"europe-london-paris-zurich",img:false,c:"LHR",d:"10N/11D",p:"1,888",cur:"€",t:["London","Paris","Geneva","Lucerne","Escorted coach tour"],g:"linear-gradient(160deg,#3f7f9e,#13334a)",i:["Arrive London, transfer to hotel","London: guided sightseeing","London at leisure, optional excursions","London to Paris via Calais and Amiens","Paris: guided sightseeing","Paris at leisure, optional excursions","Paris to Lyon via Burgundy and Beaune","Lyon to Zurich via Geneva","Zurich: guided sightseeing","Day trip from Zurich to Lucerne","Tour ends in Zurich after breakfast"]},
   {r:"intl",n:"Prague to London",s:"europe-prague-to-london",img:false,c:"PRG",d:"10N/11D",p:"1,940",cur:"€",t:["Prague","Munich","Lucerne","Paris","Escorted coach tour"],g:"linear-gradient(160deg,#b0623e,#4a2213)",i:["Arrive Prague, transfer to hotel","Prague: guided sightseeing","Prague to Innsbruck via Munich","Innsbruck to Zurich","Day trip from Zurich to Lucerne","Zurich to Paris via Strasbourg","Paris: guided sightseeing","Paris to Rouen","Rouen to London via English Channel crossing and Canterbury","London: guided sightseeing","Tour ends in London after breakfast"]},
   {r:"intl",n:"Amsterdam, Berlin, Prague & Paris",s:"europe-amsterdam-berlin-prague-paris",img:false,c:"AMS",d:"12N/13D",p:"2,003",cur:"€",t:["Amsterdam","Berlin","Prague","Lucerne","Escorted coach tour"],g:"linear-gradient(160deg,#4f7a5a,#1c3424)",i:["Arrive Amsterdam, transfer to hotel","Amsterdam: guided sightseeing","Amsterdam to Berlin via Hamelin","Berlin: guided sightseeing","Berlin to Prague via Dresden","Prague: guided sightseeing","Prague to Innsbruck via Munich","Innsbruck to Zurich","Day trip from Zurich to Lucerne","Zurich to Paris via Strasbourg","Paris: guided sightseeing","Paris at leisure, optional excursions","Tour ends in Paris after breakfast"]},
   {r:"intl",n:"Spain to Amsterdam",s:"europe-spain-to-amsterdam",img:false,c:"MAD",d:"14N/15D",p:"2,413",cur:"€",t:["Madrid","Barcelona","Lucerne","Paris","Escorted coach tour"],g:"linear-gradient(160deg,#9e4b5d,#3d1622)",i:["Arrive Madrid, transfer to hotel","Madrid: guided sightseeing","Madrid to Barcelona via Zaragoza and Poblet","Barcelona to Girona","Girona to Chambéry via Carrières de Lumières","Chambéry to Leysin via Geneva and Gruyeres","Leysin to Zurich via Interlaken and Lucerne","Zurich to Paris via Strasbourg","Paris: guided sightseeing","Paris to Rouen","Rouen to London via English Channel crossing and Canterbury","London: guided sightseeing","London to Colchester, overnight ferry to the Netherlands","Arrive by ferry, Volendam, then Amsterdam","Tour ends in Amsterdam after breakfast"]},
   {r:"intl",n:"Rome to Berlin",s:"europe-rome-to-berlin",img:false,c:"FCO",d:"15N/16D",p:"2,588",cur:"€",t:["Rome","Venice","Paris","London","Escorted coach tour"],g:"linear-gradient(160deg,#5d6f8a,#1f2836)",i:["Arrive Rome, transfer to hotel","Rome: guided sightseeing","Rome to Florence","Florence to Venice","Venice to Zurich via Innsbruck","Day trip from Zurich to Lucerne","Zurich to Paris via Strasbourg","Paris: guided sightseeing","Paris to Rouen","Rouen to London via English Channel crossing and Canterbury","London: guided sightseeing","London to Colchester, overnight ferry to the Netherlands","Arrive by ferry, Volendam, then Amsterdam","Amsterdam to Berlin via Hamelin","Berlin: guided sightseeing","Tour ends in Berlin after breakfast"]},
   {r:"intl",n:"Danube Christmas River Cruise",s:"danube-christmas-river-cruise",img:false,c:"VIE",d:"4N/5D",p:"969",cur:"€",t:["Vienna","Budapest","Bratislava","Full board","River cruise"],g:"linear-gradient(160deg,#2f6f8f,#102a3a)",i:["Arrive Vienna, transfer to the ship, welcome dinner on board","Vienna at leisure (optional city tour), sail for Budapest in the afternoon","Budapest (optional guided tour), sail for Bratislava","Bratislava (optional guided tour), sail back to Vienna","Disembark in Vienna after breakfast"]}];
  // Offers from suppliers (marketing/add-package.js) have u, their last day; hide them after it (India time).
  {const today=new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10);for(let k=P.length-1;k>=0;k--)if(P[k].u&&P[k].u<today)P.splice(k,1)}

  // Optional fields: s = page name (default: name in lower case), img = photo in images/ (default: same; false = no photo),
  // b = price basis when it isn't "per person, twin sharing" (e.g. group prices). fp = the photo's focal point in the card's
  // 16:9 frame (CSS object-position, e.g. "50% 70%"); only needed when a photo is not itself 16:9.
  const slug=x=>(x.s||x.n.toLowerCase())+'-tour-package.html';
  const imgSrc=x=>x.img===false?null:`images/${x.img||x.n.toLowerCase()}.jpg`;
  const photo=x=>imgSrc(x)?`url(${imgSrc(x)}),`:'';
  const money=x=>(x.cur||'₹')+x.p;
  const basis=x=>x.b||(x.cur==='€'?'per person, twin sharing, land only':'per person, twin sharing');
  const startCity=x=>{const m=/^Arrive (?:in )?([^,:;]+)/.exec(x.i[0]||'');return m?m[1].replace(/\s+and\s+[a-z].*$/,'').trim():''};
  // Where a trip ends, from its last day (same rule as scripts/build-package-pages.js, which prints it on each package page)
  const endCity=x=>{const m=/(?:drop at|drive (?:down |back )?to|departure from|ends in|disembark in|return to|then drive to)\s+(?:the\s+)?([A-Z][A-Za-z]+(?:\s(?:or\s)?[A-Z][A-Za-z]+)*)/i.exec(x.i[x.i.length-1]||'');
    const c=m?m[1].replace(/(?:^|\s+)(?:airport|railway|station|after|via)\b.*$/i,'').replace(/\s+or\s+.*$/,'').trim():'';return !c||/^(the|airport)$/i.test(c)?startCity(x):c};
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const nightsOf=x=>parseInt(x.d,10);
  // Traveller types used by the homepage tiles and the packages filter (by destination group or package name).
  const TYPES={
    honeymoon:{l:'Couples & honeymoons',g:['Kashmir','Andaman','Kerala','Goa','Bali Pool Villa','Bali Beach Break','Thailand','Bangkok & Phuket','Ooty & Kodaikanal','Coorg & Chikmagalur']},
    family:{l:'Family holidays',g:['Mysore, Coorg & Ooty','Ooty & Kodaikanal','Goa','Kerala','Singapore','Dubai & Abu Dhabi','Thailand','Bangkok & Phuket','Golden Triangle','Wayanad','Andaman','Himachal']},
    pilgrimage:{l:'Pilgrimage & heritage',g:['Varanasi & Ayodhya','Madurai, Rameswaram & Kanyakumari','Puri & Konark','Gujarat','Amritsar & Dharamshala','Rajasthan','Golden Triangle']},
    hills:{l:'Hills & snow',g:['Kashmir','Himachal','Ladakh','Sikkim & Darjeeling','Uttarakhand','Meghalaya & Kaziranga','Ooty & Kodaikanal','Amritsar & Dharamshala']},
    europe:{l:'Europe tours',test:x=>x.r==='intl'&&!/^(Thailand|Bangkok & Phuket|Turkey|Vietnam|Dubai & Abu Dhabi|Singapore|Bali Pool Villa|Bali Beach Break)$/.test(x.n)},
  };
  const isType=(x,t)=>!TYPES[t]||(TYPES[t].test?TYPES[t].test(x):TYPES[t].g.includes(x.grp||x.n));
  const DUR={short:[1,4],mid:[5,6],long:[7,9],xl:[10,99]};
  // Packages page data written at build time (see listCard); empty on other pages
  const PKD=(()=>{const el=document.getElementById('pk-data');try{return el?JSON.parse(el.textContent):{}}catch(_){return {}}})();
  const inDur=(x,d)=>!DUR[d]||(nightsOf(x)>=DUR[d][0]&&nightsOf(x)<=DUR[d][1]);

  // "What travellers say" on the homepage (#reviews): published reviews only, with the owner's permission to show them.
  // Copy each one exactly: the reviewer's own words (a shortened review is one continuous excerpt, with … where text
  // is left out), the star rating, and the name and date only as the review site shows them. url links to that review;
  // checked is the day someone compared the entry with the live review (a record, not shown). Nothing shows until
  // there are at least three. GOOGLE_PROFILE is the verified Google Maps link of the KPHB office listing (name,
  // address and phone matching contact.html), used for "Read more reviews on Google"; leave it empty until verified.
  // {name:'Sunita P.', date:'November 2026', stars:5, text:'…', url:'https://…', source:'Google', checked:'2026-12-08'}
  const REVIEWS=[];
  const GOOGLE_PROFILE='';

  // ---- Analytics: distinct events, never names, phone numbers or emails ----
  const track=(name,params)=>{if(typeof gtag==='function')gtag('event',name,Object.assign({transport_type:'beacon'},params))};

  // ---- Photos further down a page (img[data-src]) load when the visitor scrolls within 400px of them. The browser's
  // own loading="lazy" starts much earlier (over 1,250px away), so first visits downloaded photos nobody had seen yet.
  // Hidden ones (the other region's cards on the homepage) wait until they are shown. <noscript> copies cover no-JS.
  const showLater=im=>{if(im.dataset.src){im.src=im.dataset.src;im.removeAttribute('data-src')}};
  const laterIO='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){laterIO.unobserve(e.target);showLater(e.target)}}),{rootMargin:'400px 0px'}):null;
  // (hero slides are left to the hero carousel, which loads each one just before it is shown)
  const watchLater=root=>(root||document).querySelectorAll('img[data-src]').forEach(im=>{if(!im.closest('.slide'))laterIO?laterIO.observe(im):showLater(im)});
  watchLater();

  // ---- Header menu ----
  const m=$('#menu'),n=$('#nav');
  // Below 1181px the links open as a panel under the bar. It closes with Escape (focus back on Menu), a click
  // outside the header, choosing a link (including Plan my trip, which opens the enquiry), or widening the window.
  if(m&&n){const txt=m.querySelector('.mb-txt')||m;
    const setMenu=(o,back)=>{n.classList.toggle('open',o);m.setAttribute('aria-expanded',o);txt.textContent=o?'Close':'Menu';if(!o&&back)m.focus()};
    m.addEventListener('click',()=>setMenu(!n.classList.contains('open')));
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&n.classList.contains('open'))setMenu(false,true)});
    document.addEventListener('click',e=>{if(n.classList.contains('open')&&!e.target.closest('header'))setMenu(false)});
    n.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false)});
    document.addEventListener('click',e=>{if(e.target.closest('[data-plan]')&&n.classList.contains('open'))setMenu(false)},true);
    matchMedia('(min-width:1181px)').addEventListener?.('change',e=>{if(e.matches)setMenu(false)})}

  // ---- Package cards (homepage "Popular this season" and the Packages page) ----
  // Packages with the same grp share one card with a duration switch. Photo (no text on it), destination, length in
  // words, route, durations, price with its basis, then View itinerary. The parts sit in five rows that line up
  // across a row of cards (style.css .pkg-f).
  // o.later: the photo loads when scrolled near (homepage; see showLater). o.enq: add the secondary Enquire link (Packages page). o.lead: the page's first card, whose photo is the largest
  // thing on a phone screen, loads first (not on the homepage, where the hero photo comes first).
  const featCard=(g,k=0,o={})=>{const x=g[k],img=imgSrc(x),len=x.d.replace(/^(\d+)N\/(\d+)D$/,(m,n,d)=>`${n} night${n==='1'?'':'s'} / ${d} day${d==='1'?'':'s'}`);
    return `<article class="pkg pkg-f"${g.length>1?` data-grp="${esc(x.grp)}"`:''} data-n="${esc(x.n)}" data-r="${x.r}" data-nights="${nightsOf(x)}"><a class="art" href="${slug(x)}" tabindex="-1" aria-hidden="true" style="background-image:${x.g}">${img?(o.later?`<img data-src="${img}" alt="" width="800" height="450"${x.fp?` style="object-position:${esc(x.fp)}"`:''} loading="lazy" decoding="async"><noscript><img src="${img}" alt="" width="800" height="450" loading="lazy"></noscript>`:`<img src="${img}" alt="" width="800" height="450"${x.fp?` style="object-position:${esc(x.fp)}"`:''} ${o.lead?'fetchpriority="high"':'loading="lazy"'} decoding="async">`):''}</a>
<div class="f-head"><h3><a href="${slug(x)}">${esc(x.grp||x.n)}</a></h3><p class="f-len">${len}</p>${x.t.length?`<p class="f-route">${x.t.slice(0,4).map(esc).join(' · ')}</p>`:''}</div>
<div class="f-opts">${g.length>1?`<div class="dur" role="group" aria-label="Choose duration for ${esc(x.grp)}">${g.map((v,j)=>`<button type="button" data-v="${j}" aria-pressed="${j===k}">${v.d}</button>`).join('')}</div>`:''}</div>
<div class="f-price"><p class="f-amt"><span>From</span> <b>${money(x)}</b></p><p class="f-basis">${esc(basis(x))}</p></div>
<div class="f-acts"><a class="btn f-go" href="${slug(x)}">View itinerary<span class="sr-only">: ${esc(x.n)}, ${x.d}</span></a>${o.enq?`<button type="button" class="f-enq" data-enq="${esc(x.n)}">Enquire<span class="sr-only"> about ${esc(x.n)}, ${x.d}</span></button>`:''}</div></article>`};
  const groups=list=>{const out=[],seen={};list.forEach(x=>{if(!x.grp)return out.push([x]);if(!seen[x.grp])out.push(seen[x.grp]=[]);seen[x.grp].push(x)});out.forEach(g=>g.sort((a,b)=>nightsOf(a)-nightsOf(b)));return out};
  // Cards open on the shortest duration with the standard price basis (not a group-only price).
  const first=g=>Math.max(0,g.findIndex(x=>!x.b));
  // Packages page card (packages.html only; the homepage keeps featCard). Five rows that line up across a row of cards:
  // photo (or a panel naming the place when the site has no photo yet), title block, inclusions and duration switch,
  // price with its basis, actions. PKD comes from the page's #pk-data block, written by scripts/build-package-pages.js:
  // t = inclusion tags from each package's own "Included" list, np = no photo file, w = photos with a WebP copy, fx = set departure dates.
  const listCard=(g,k=0,o={})=>{const x=g[k],D=typeof PKD==='object'&&PKD?PKD:{},img=imgSrc(x),tags=(D.t||{})[x.n],len=x.d.replace(/^(\d+)N\/(\d+)D$/,(m,n,d)=>`${n} nights / ${d} days`);
    const where=x.r==='in'?'India':({BKK:'Thailand',IST:'Turkey',DXB:'United Arab Emirates',HAN:'Vietnam',SIN:'Singapore',DPS:'Bali, Indonesia'})[x.c]||'Europe';
    const nophoto=!img||(D.np||[]).includes(x.n),webp=img&&(D.w||[]).includes(x.img||x.n.toLowerCase());
    const pic=nophoto?`<span class="pk-np"><span>${esc(where)}</span><b>${esc(x.grp||x.n)}</b></span>`
      :`${webp?`<picture><source srcset="${img.replace(/\.jpg$/,'.webp')}" type="image/webp">`:''}<img src="${img}" alt="" width="800" height="500"${x.fp?` style="object-position:${esc(x.fp)}"`:''} ${o.lead?'fetchpriority="high"':'loading="lazy"'} decoding="async">${webp?'</picture>':''}`;
    const lbl=(D.fx||[]).includes(x.n)?'Set departure dates':x.b?'Group price':'';
    const wa=`https://wa.me/917075040406?text=${encodeURIComponent(`Hello Hyderabad Holidays Co., I am interested in the ${x.n} package (${x.d}). Please share the itinerary, dates and price. https://www.hydholidays.com/${slug(x)}`)}`;
    return `<article class="pkg pk-card"${g.length>1?` data-grp="${esc(x.grp)}"`:''} data-n="${esc(x.n)}" data-r="${x.r}" data-nights="${nightsOf(x)}"><a class="pk-ph" href="${slug(x)}" tabindex="-1" aria-hidden="true">${pic}${lbl?`<span class="pk-lbl">${lbl}</span>`:''}</a>
<div class="pk-hd"><h3><a href="${slug(x)}">${esc(x.grp||x.n)}</a></h3><p class="pk-meta"><b>${len}</b> · ${esc(x.grp?x.n:where)}</p>${x.t.length?`<p class="pk-route">${x.t.slice(0,4).map(esc).join(' · ')}</p>`:''}</div>
<div class="pk-mid">${tags&&tags.length?`<ul class="pk-incl" aria-label="Included">${tags.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:'<p class="pk-incl-none">Inclusions listed on the itinerary</p>'}${g.length>1?`<div class="dur" role="group" aria-label="Choose duration for ${esc(x.grp)}">${g.map((v,j)=>`<button type="button" data-v="${j}" aria-pressed="${j===k}">${v.d}</button>`).join('')}</div>`:''}</div>
<div class="pk-pr"><p class="pk-amt"><span>From</span> <b>${money(x)}</b></p><p class="pk-bs">${esc(basis(x))}</p></div>
<div class="pk-act"><a class="btn f-go" href="${slug(x)}">View package<span class="sr-only">: ${esc(x.n)}, ${x.d}</span></a><a class="pk-wa" href="${wa}" target="_blank" rel="noopener" aria-label="WhatsApp us about ${esc(x.n)}, ${x.d}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z"/></svg></a><button type="button" class="f-enq" data-enq="${esc(x.n)}">Send an enquiry<span class="sr-only"> about ${esc(x.n)}, ${x.d}</span></button></div></article>`};
  const fill=(el,list,lim=99,o)=>{el.innerHTML=groups(list).slice(0,lim).map(g=>featCard(g,first(g),o)).join('')};
  document.addEventListener('click',e=>{const b=e.target.closest('.dur [data-v]');if(!b)return;const a=b.closest('.pkg');
    const all=a.closest('[data-list]');const pool=all&&all._list?all._list:P;
    const g=groups(pool.filter(x=>x.grp===a.dataset.grp))[0];const t=document.createElement('div');t.innerHTML=a.classList.contains('pk-card')?listCard(g,+b.dataset.v):featCard(g,+b.dataset.v,{enq:!!a.querySelector('.f-enq')});
    a.replaceWith(t.firstElementChild);document.querySelector(`.pkg[data-n="${CSS.escape(g[+b.dataset.v].n)}"] .dur [data-v="${b.dataset.v}"]`)?.focus()});

  // A package card opened, and from which list
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('.pkg a[href$="-tour-package.html"]');if(!a)return;
    const l=a.closest('#pkgs')?'home':a.closest('#pkgs-list')?'packages':a.closest('.jr')?'blog':'related';
    track('select_item',{item_id:a.getAttribute('href').replace('-tour-package.html',''),item_list_name:l,page_path:location.pathname})});

  // Homepage: "Popular this season" follows the Domestic / International tab (d or i), each in a chosen order
  const feat=$('#pkgs'),featAll=$('#pkgs-all');
  const showFeat=t=>{if(!feat)return;const r=t==='i'?'intl':'in',list=featList(t);
    fill(feat,list,+feat.dataset.limit||6,{later:true});watchLater(feat);feat.dataset.t=t;
    if(featAll){featAll.href='packages.html?r='+r;featAll.textContent=t==='i'?'View all international packages':'View all India packages'}
    showStarts(t,list)};
  // "What your quote covers": where each featured trip begins (the card shown for it), and the switch's state
  const featList=t=>{const r=t==='i'?'intl':'in',want=(feat.dataset['featured'+t.toUpperCase()]||'').split('|').filter(Boolean),pool=P.filter(x=>x.r===r);
    return want.length?pool.filter(x=>want.includes(x.grp||x.n)).sort((a,b)=>want.indexOf(a.grp||a.n)-want.indexOf(b.grp||b.n)):pool};
  const showStarts=(t,list=featList(t))=>{
    const st=$('#hm-starts');
    if(st)st.innerHTML=groups(list).slice(0,+feat.dataset.limit||6).map(g=>{const x=g[first(g)];
      // one rule for every trip (travel from Hyderabad isn't included) sits above the table; a trip that ends somewhere
      // else says so here, because the journey home starts from there
      const s=startCity(x),e=endCity(x);
      return `<tr><th scope="row">${esc(x.grp||x.n)}</th><td>${esc(s||'See the itinerary')}${s&&e&&e!==s?`<span class="hm-ends">ends in ${esc(e)}</span>`:''}</td></tr>`}).join('')};
  if(feat&&$('#hm-starts'))showStarts(feat.dataset.t||'d');
  // The Domestic / International switch beside "Popular this season" drives the same tabs as the trip finder
  if(feat&&!$('#qs'))showFeat('d');

  // ---- Packages page: search, category strip, budget and length filters, sort, "show more". State is kept in the URL
  // (q, r, type, bud, dur, sort, plus m and pax from the homepage) so Back and shared links keep it.
  const lst=$('#pkgs-list');
  if(lst){
    const form=$('#filters'),cnt=$('#count'),note=$('#snote'),sortSel=$('#sort');
    const reset=$('#reset'),chips=$('#achips'),fcount=$('#fcount'),fshow=$('#fshow'),more=$('#pk-more'),cats=$('#pk-cats');
    // The sidebar's Clear all button has id="reset", which hides the form's own reset() behind it (form.reset is the button)
    const resetForm=()=>{HTMLFormElement.prototype.reset.call(form);form.elements.r.value='';form.elements.type.value=''};
    const baseTitle=document.title;
    cnt.tabIndex=-1; // focus lands on the result count after a chip or filter is removed
    // Budget per person: ₹ bands from the real starting prices; euro land tours are their own choice (no conversion)
    const PR=x=>+String(x.p).replace(/,/g,'');
    const BUD={u12:['Under ₹12,000',x=>!x.cur&&PR(x)<12000],b20:['₹12,000 – ₹20,000',x=>!x.cur&&PR(x)>=12000&&PR(x)<20000],b40:['₹20,000 – ₹40,000',x=>!x.cur&&PR(x)>=20000&&PR(x)<40000],o40:['Over ₹40,000',x=>!x.cur&&PR(x)>=40000],eur:['Priced in euros (land tours)',x=>x.cur==='€']};
    const inBud=(x,b)=>!BUD[b]||BUD[b][1](x);
    const DURL={short:'Up to 4 nights',mid:'5–6 nights',long:'7–9 nights',xl:'10 nights or more'};
    const CATS=[['','All packages'],['in','India'],['intl','International'],['honeymoon','Couples & honeymoons'],['family','Family'],['pilgrimage','Pilgrimage & heritage'],['hills','Hills & snow'],['europe','Europe tours']];
    const label=(k,v)=>k==='bud'?(BUD[v]||[v])[0]:k==='dur'?DURL[v]||v:v;
    const sp=new URLSearchParams(location.search);
    const set=(name,v)=>{const els=[...form.elements].filter(e=>e.name===name);if(!els.length)return;if(els[0].type==='hidden'){els[0].value=v||'';return}const el=els.find(e=>e.value===(v||''));if(el)el.checked=true};
    set('r',sp.get('r')||({'#domestic':'in','#international':'intl'})[location.hash]||'');set('type',TYPES[sp.get('type')]?sp.get('type'):'');set('dur',DURL[sp.get('dur')]?sp.get('dur'):'');set('bud',BUD[sp.get('bud')]?sp.get('bud'):'');
    if(sp.get('sort')&&[...sortSel.options].some(o=>o.value===sp.get('sort')))sortSel.value=sp.get('sort');
    const q=(sp.get('q')||'').trim();
    const qWords=q.toLowerCase().replace(/\(.*?\)/g,' ').split(/[^a-z]+/).filter(w=>w.length>2&&!['and','the','tour','trip','package','packages'].includes(w));
    // Words match at the start of a word ("agra" is not found inside "Prayagraj"). The closest tier with any result wins:
    // every word in a package's name or highlights, then any word there, then any word anywhere in the itinerary.
    const head=x=>[x.n,x.grp||'',(x.s||'').replace(/-/g,' '),...x.t].join(' ').toLowerCase();
    const text=x=>head(x)+' '+x.i.join(' ').toLowerCase();
    const has=(s,w)=>new RegExp('(^|[^a-z])'+w).test(s);
    const qBase=q.toLowerCase().replace(/\(.*?\)/g,'').trim();
    const TIERS=[x=>qWords.every(w=>has(head(x),w)),x=>qWords.some(w=>has(head(x),w)),x=>qWords.some(w=>has(text(x),w))];
    const tier=qWords.includes('europe')?-1:Math.max(0,TIERS.findIndex(t=>P.some(x=>(x.grp||x.n).toLowerCase()===qBase||t(x))));
    const matchQ=x=>!q||(tier<0?isType(x,'europe'):(x.grp||x.n).toLowerCase()===qBase||(!!qWords.length&&TIERS[tier](x)));
    const live=P.filter(x=>!(x.u&&x.u<new Date(Date.now()+5.5*3600e3).toISOString().slice(0,10)));
    // every filter but one, for the counts beside that filter's choices
    const pass=(x,f,skip)=>matchQ(x)&&(skip==='r'||!f.r||x.r===f.r)&&(skip==='r'||isType(x,f.type))&&(skip==='dur'||inDur(x,f.dur))&&(skip==='bud'||inBud(x,f.bud));
    const nDest=list=>groups(list).length;
    const LIMIT=12;let shown=LIMIT;
    // price sorts compare rupees with rupees: tours priced in euros follow the rupee ones (no exchange rate is assumed)
    const low=g=>{const inr=g.filter(x=>!x.cur).map(PR);return inr.length?Math.min(...inr):1e9+Math.min(...g.map(PR))};
    const high=g=>{const inr=g.filter(x=>!x.cur).map(PR);return inr.length?Math.min(...inr):-1e9+Math.min(...g.map(PR))};
    const render=(push,keepShown)=>{
      const f=Object.fromEntries(new FormData(form));const srt=sortSel.value;
      const list=live.filter(x=>pass(x,f));
      let gs=groups(list);
      if(srt==='price')gs.sort((a,b)=>low(a)-low(b));else if(srt==='price-d')gs.sort((a,b)=>high(b)-high(a));
      else if(srt==='days')gs.sort((a,b)=>nightsOf(a[0])-nightsOf(b[0]));else if(srt==='days-d')gs.sort((a,b)=>nightsOf(b[b.length-1])-nightsOf(a[a.length-1]));
      else gs.sort((a,b)=>(a[0].r==='in'?0:1)-(b[0].r==='in'?0:1));
      if(!keepShown)shown=LIMIT;
      // Keep the pre-rendered cards when they already show this list: rebuilding them repaints the largest photo
      // late and slows the page's Largest Contentful Paint on phones.
      const same=!push&&[...lst.children].map(a=>a.dataset.n).join('|')===gs.map(g=>g[first(g)].n).join('|');
      lst._list=list;if(!same)lst.innerHTML=gs.map((g,i)=>listCard(g,first(g),{lead:!i})).join('');
      [...lst.children].forEach((c,i)=>c.hidden=i>=shown);
      if(more){const left=gs.length-shown;more.innerHTML=left>0?`<p>Showing ${shown} of ${gs.length} destinations</p><button type="button" class="btn ghost" id="pk-more-b">Show ${Math.min(LIMIT,left)} more</button>`:''}
      cnt.textContent=gs.length?`${gs.length} destination${gs.length>1?'s':''}, ${list.length} package${list.length>1?'s':''}`:'No packages match';
      // the category strip: one choice (India, International or a trip type), each with its destination count
      const curCat=f.type||f.r||'';
      if(cats)cats.innerHTML=CATS.map(([v,l])=>{const n=nDest(live.filter(x=>pass(x,f,'r')&&(!v||(v==='in'||v==='intl'?x.r===v:isType(x,v)))));
        return `<li><button type="button" data-cat="${v}" aria-pressed="${curCat===v}">${l} <small>${n}</small></button></li>`}).join('');
      // counts beside each budget and length; a choice with nothing to show is disabled (unless it is the current one)
      [['bud',BUD],['dur',DURL]].forEach(([k])=>form.querySelectorAll(`input[name=${k}]`).forEach(i=>{if(!i.value)return;
        const n=nDest(live.filter(x=>pass(x,f,k)&&(k==='bud'?inBud(x,i.value):inDur(x,i.value))));const s=i.closest('label').querySelector('small');if(s)s.textContent=n;i.disabled=!n&&!i.checked}));
      const on=['bud','dur'].filter(k=>f[k]);
      if(reset)reset.hidden=!(f.r||f.type||f.dur||f.bud);
      const x='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      const keep=u=>{['r','type','bud','dur'].forEach(k=>f[k]&&u.set(k,f[k]));if(srt!=='rec')u.set('sort',srt);return u};
      const noQ=()=>{const u=keep(new URLSearchParams());return 'packages.html'+(u.toString()?'?'+u:'')};
      if(chips)chips.innerHTML=(q?`<a class="achip achip-q" href="${noQ()}">Search: ${esc(q)}<span class="sr-only">: remove the search</span>${x}</a>`:'')
        +on.map(k=>`<button type="button" class="achip" data-k="${k}">${esc(label(k,f[k]))}<span class="sr-only">: remove this filter</span>${x}</button>`).join('')
        +(on.length>1?'<button type="button" class="achips-clear" data-clear>Clear all</button>':'');
      if(fcount){fcount.hidden=!on.length;fcount.textContent=on.length}
      if(fshow)fshow.textContent=gs.length?`Show ${gs.length} destination${gs.length>1?'s':''}`:'No packages match: close';
      const ec=$('#empty-clear');if(ec)ec.hidden=!(q||f.r||f.type||f.dur||f.bud);
      // Month and travellers from the homepage don't narrow the list; say that they go into the enquiry instead.
      const mo=/^\d{4}-\d{2}$/.test(sp.get('m')||'')?new Date(sp.get('m')+'-01T00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'}):'';
      const trip=[mo,(sp.get('pax')||'').slice(0,40)].filter(Boolean).join(', ');
      const some=tier>0&&qWords.length>1&&gs.length?`<p class="trip-note">No single package includes all of these, so this shows packages for each of them.</p>`:'';
      const eur=(srt==='price'||srt==='price-d')&&list.some(x=>x.cur==='€')&&list.some(x=>!x.cur)?'<p class="trip-note">Tours priced in euros are listed after the rupee prices.</p>':'';
      note.innerHTML=(q?`${some}${trip?`<p class="trip-note">${esc(trip)}: we'll add this to your enquiry and confirm prices for your dates.</p>`:''}`:'')+eur;
      $('#empty').hidden=!!gs.length;
      if(!gs.length)$('#empty-enq').dataset.enq=q?`${q} holiday`:'Custom holiday';
      const u=new URLSearchParams();if(q)u.set('q',q);keep(u);['m','pax'].forEach(k=>sp.get(k)&&u.set(k,sp.get(k)));
      const url=location.pathname+(u.toString()?'?'+u:'');if(push)history.replaceState(null,'',url);
      // Heading and tab title say what is shown, so tabs comparing destinations can be told apart. A search phrase
      // that already ends in "tour packages" (or "packages from Hyderabad") is not repeated: "Kashmir tour packages"
      // gives "Kashmir tour packages from Hyderabad", like "Kashmir"; a phrase that is only those words keeps the
      // plain heading.
      const place=q.replace(/\s+/g,' ').replace(/\b(?:(?:tour|holiday|holidays|trip|travel)\s+)?packages?\b(?:\s+from\s+hyderabad)?\s*$/i,'').replace(/\s+from\s+hyderabad\s*$/i,'').replace(/\s+(?:tours?|holidays?|trips?)\s*$/i,'').trim();
      const heading=place?`${place.charAt(0).toUpperCase()+place.slice(1)} tour packages from Hyderabad`
        :f.r==='intl'?'International holiday packages from Hyderabad':f.r==='in'?'India holiday packages from Hyderabad':'Holiday packages from Hyderabad';
      const h=$('.pl-hero h1')||$('.pagehead h1');if(h)h.textContent=heading;
      document.title=heading==='Holiday packages from Hyderabad'?baseTitle:`${heading} | Hydholidays`;
    };
    const filtered=()=>{const f=Object.fromEntries(new FormData(form));track('filter_apply',{region:f.r||'all',duration:f.dur||'any',trip_type:f.type||'all',budget:f.bud||'any',sort:sortSel.value,page_path:location.pathname})};
    // Controls inside the form (and any with form="filters") filter as they change
    document.addEventListener('change',e=>{if(e.target.form===form){render(true);filtered()}});sortSel.addEventListener('change',()=>{render(true);filtered()});
    cats?.addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;const v=b.dataset.cat;
      form.elements.r.value=v==='in'||v==='intl'?v:'';form.elements.type.value=v&&v!=='in'&&v!=='intl'?v:'';render(true);filtered();
      cats.querySelector(`[data-cat="${v}"]`)?.focus()});
    more?.addEventListener('click',e=>{if(!e.target.closest('#pk-more-b'))return;const from=shown;shown+=LIMIT;render(false,true);
      (lst.children[from]?.querySelector('h3 a')||cnt).focus()});
    reset?.addEventListener('click',()=>{resetForm();sortSel.value='rec';history.replaceState(null,'',location.pathname+(q?'?q='+encodeURIComponent(q):''));render(true);(form.querySelector('input:checked')||form).focus()});
    // Empty results: clear the filters (and the search, which reloads the list without it)
    $('#empty-clear')?.addEventListener('click',()=>{if(q){location.href='packages.html';return}resetForm();sortSel.value='rec';render(true);filtered();cnt.focus()});
    chips?.addEventListener('click',e=>{if(e.target.closest('[data-clear]')){['dur','bud'].forEach(k=>set(k,''));render(true);filtered();cnt.focus();return}
      const b=e.target.closest('button.achip');if(!b)return;set(b.dataset.k,'');render(true);filtered();
      (chips.querySelector('button.achip')||cnt).focus()});
    // Search bar: suggestions are real destinations and the places trips visit; searching keeps the other filters
    const sf=$('#pk-search'),si=$('#pk-q'),sl=$('#pk-q-list');
    if(sf&&si&&sl){si.value=q;const bs=$('#pk-bud');if(bs)bs.value=form.elements.bud?[...form.elements.bud].find(r=>r.checked)?.value||'':'';
      const norm=s=>s.toLowerCase().replace(/[^a-z ]/g,' ');let items=[],act=-1;
      const suggest=t=>{if(t.length<2)return [];const r=new RegExp('(^|[^a-z])'+norm(t).trim().replace(/\s+/g,' ')),out=new Map();
        live.forEach(x=>{const d=x.grp||x.n;if(r.test(norm(d))&&!out.has(d))out.set(d,{l:d,k:x.r==='in'?'India':'International',n:live.filter(y=>(y.grp||y.n)===d).length})});
        live.forEach(x=>x.t.forEach(p=>{if(out.size<8&&r.test(norm(p))&&!out.has(p))out.set(p,{l:p,k:'On '+(x.grp||x.n),n:live.filter(y=>y.t.includes(p)).length})}));return [...out.values()].slice(0,7)};
      const draw=()=>{sl.innerHTML=items.map((s,i)=>`<li role="option" id="pk-q-${i}" aria-selected="${i===act}"><b>${esc(s.l)}</b><span>${esc(s.k)} · ${s.n} package${s.n>1?'s':''}</span></li>`).join('');
        sl.hidden=!items.length;si.setAttribute('aria-expanded',!!items.length);act>=0?si.setAttribute('aria-activedescendant','pk-q-'+act):si.removeAttribute('aria-activedescendant')};
      si.addEventListener('input',()=>{items=suggest(si.value);act=-1;draw()});
      si.addEventListener('keydown',e=>{if(e.key==='ArrowDown'&&items.length){act=(act+1)%items.length;draw();e.preventDefault()}else if(e.key==='ArrowUp'&&items.length){act=(act-1+items.length)%items.length;draw();e.preventDefault()}
        else if(e.key==='Enter'&&act>=0){si.value=items[act].l;items=[];draw();e.preventDefault();sf.requestSubmit()}else if(e.key==='Escape'){items=[];draw()}});
      sl.addEventListener('mousedown',e=>{const li=e.target.closest('li');if(!li)return;e.preventDefault();si.value=items[+li.id.split('-').pop()].l;items=[];draw();sf.requestSubmit()});
      si.addEventListener('blur',()=>setTimeout(()=>{items=[];draw()},120));
      sf.addEventListener('submit',e=>{e.preventDefault();const f=Object.fromEntries(new FormData(form)),u=new URLSearchParams(),t=si.value.trim(),bv=bs?bs.value:'';
        if(t)u.set('q',t);['r','type','dur'].forEach(k=>f[k]&&u.set(k,f[k]));if(bv)u.set('bud',bv);if(sortSel.value!=='rec')u.set('sort',sortSel.value);
        track('search',{search_term:live.some(x=>(x.grp||x.n)===t)?t:'(typed destination)',search_type:'packages_page',page_path:location.pathname});
        location.href='packages.html'+(u.toString()?'?'+u:'')})}
    // Phones and tablets (900px and below): the filters open as a full-screen panel over the page
    const tog=$('#ftoggle'),small=matchMedia('(max-width:900px)');
    const openF=o=>{form.classList.toggle('open',o);tog?.setAttribute('aria-expanded',o);document.documentElement.classList.toggle('f-lock',o);
      if(o){form.setAttribute('role','dialog');form.setAttribute('aria-modal','true')}else{form.removeAttribute('role');form.removeAttribute('aria-modal')}
      // everything outside the panel is inert while it is open
      for(let n=form;n.parentElement&&n!==document.body;n=n.parentElement)for(const s of n.parentElement.children)if(s!==n&&s.tagName!=='SCRIPT')s.inert=o;
      if(o)$('#f-title')?.focus();};
    tog?.addEventListener('click',()=>openF(true));
    $('#fclose')?.addEventListener('click',()=>{openF(false);tog?.focus()});
    fshow?.addEventListener('click',()=>{openF(false);tog?.focus();$('#count')?.scrollIntoView({block:'start'})});
    form.addEventListener('keydown',e=>{if(e.key==='Escape'&&form.classList.contains('open')){openF(false);tog?.focus()}});
    small.addEventListener('change',()=>{if(!small.matches&&form.classList.contains('open'))openF(false)});
    render(false);
  }

  // ---- Traveller reviews (verified only) ----
  const rv=$('#reviews');
  // an entry missing its link, rating, words or name is left out rather than shown unattributed
  const okRev=r=>r&&/^https:\/\//.test(r.url||'')&&Number.isInteger(r.stars)&&r.stars>=1&&r.stars<=5&&String(r.text||'').trim()&&String(r.name||'').trim();
  const revs=REVIEWS.filter(okRev).slice(0,6);
  if(rv&&revs.length>=3){
    rv.querySelector('.revs').innerHTML=revs.map(r=>`<li><figure class="rev"><span class="stars" role="img" aria-label="Rated ${r.stars} out of 5">${'★'.repeat(r.stars)}<span class="off">${'★'.repeat(5-r.stars)}</span></span><blockquote><p>${esc(r.text)}</p></blockquote><figcaption class="who"><b>${esc(r.name)}</b>${r.date?`<span>${esc(r.date)}</span>`:''}<a href="${esc(r.url)}" target="_blank" rel="noopener">Review on ${esc(r.source||'Google')}<span class="sr-only"> by ${esc(r.name)} (opens in a new tab)</span></a></figcaption></figure></li>`).join('');
    const more=$('#reviews-more');if(more&&/^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.app\.goo\.gl|g\.page|maps\.google\.)/.test(GOOGLE_PROFILE)){more.href=GOOGLE_PROFILE;more.hidden=false}
    rv.hidden=false}


  // ---- Homepage region: the trip finder's Domestic / International tabs are the one region control for the page.
  // The choice is kept as ?tab=i (Domestic is the default); sections listen for the "hh:region" event (detail 'd' or 'i').
  const homeRegion=()=>new URLSearchParams(location.search).get('tab')==='i'?'i':'d';

  // ---- Homepage hero carousel: three photos crossfade behind fixed text ----
  const slidesEl=$('#slides');
  if(slidesEl){
    const slides=[...slidesEl.querySelectorAll('.slide')],dots=$('#hero-dots'),pauseBtn=$('#hero-pause'),credit=$('#hero-credit');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let i=0,timer=null,paused=reduce.matches,hold=false;
    // Only the first photo loads with the page. The next one loads about 2s after the page has finished loading (well
    // before its turn at 4.2s), and each later one once the photo before it is showing; a paused or reduced-motion
    // visitor downloads only the photos they open.
    const loadSlide=k=>{const li=slides[(k+slides.length)%slides.length];li.querySelectorAll('[data-src],[data-srcset]').forEach(el=>{if(el.dataset.srcset){el.srcset=el.dataset.srcset;el.removeAttribute('data-srcset')}if(el.dataset.src){el.src=el.dataset.src;el.removeAttribute('data-src')}})};
    const soon=()=>setTimeout(()=>{if(!paused)loadSlide(i+1)},2000);
    if(document.readyState==='complete')soon();else addEventListener('load',soon);
    dots.innerHTML=slides.map((s,k)=>`<button type="button" aria-label="Show photo ${k+1}: ${s.getAttribute('aria-label').replace(/^\d+ of \d+: /,'')}"${k?'':' aria-current="true"'}></button>`).join('');
    const show=(k,user)=>{loadSlide(k);if(!paused)loadSlide(k+1);i=(k+slides.length)%slides.length;
      slides.forEach((s,j)=>{s.classList.toggle('on',j===i);s.setAttribute('aria-hidden',j!==i)});
      [...dots.children].forEach((d,j)=>d.setAttribute('aria-current',j===i));
      credit.firstChild.textContent=slides[i].dataset.credit+' · ';
      slidesEl.setAttribute('aria-live',user?'polite':'off')};
    const stop=()=>{clearInterval(timer);timer=null};
    // a new photo every 4.2s (the crossfade itself is 0.55s, style.css .slide)
    const play=()=>{stop();if(!paused&&!hold&&!document.hidden)timer=setInterval(()=>show(i+1),4200)};
    const setPaused=v=>{paused=v;pauseBtn.textContent=v?'Play':'Pause';pauseBtn.setAttribute('aria-pressed',v);pauseBtn.setAttribute('aria-label',v?'Play slideshow':'Pause slideshow');play()};
    $('#hero-prev').addEventListener('click',()=>{show(i-1,true);play()});
    $('#hero-next').addEventListener('click',()=>{show(i+1,true);play()});
    dots.addEventListener('click',e=>{const b=e.target.closest('button');if(b){show([...dots.children].indexOf(b),true);play()}});
    pauseBtn.addEventListener('click',()=>setPaused(!paused));
    // Hovering or focusing the photo controls holds the rotation; it resumes afterwards
    const ui=$('.hero-ui');['mouseenter','focusin'].forEach(ev=>ui.addEventListener(ev,()=>{hold=true;stop()}));['mouseleave','focusout'].forEach(ev=>ui.addEventListener(ev,()=>{hold=false;play()}));
    document.addEventListener('visibilitychange',play);
    reduce.addEventListener?.('change',()=>setPaused(reduce.matches));
    // the region opens on a matching photo (Kashmir for Domestic, Phi Phi for International); all three stay in the rotation
    document.addEventListener('hh:region',e=>{const k=e.detail==='i'?slides.length-1:0;if(k!==i){show(k,false);play()}});
    setPaused(paused);
  }

  // ---- "Find the right destination": the grid knows how many cards the region shows (data-n: 4 Domestic, 3
  // International, so neither leaves an empty column), and closed cards line up their first action across each row.
  // Rows are not shared (no subgrid / stretch), so opening one card's Trip details grows only that card.
  const cmp=$('.hm-cmp');
  if(cmp){const act=li=>li.querySelector('.hm-guide')||li.querySelector('.hm-trip');
    const lineUp=()=>{const cards=[...cmp.children].filter(li=>!li.hidden);cmp.dataset.n=cards.length;
      cards.forEach(li=>{act(li).style.marginTop=''});
      const rows=new Map();cards.forEach(li=>{const t=li.offsetTop;rows.set(t,[...(rows.get(t)||[]),li])});
      rows.forEach(r=>{if(r.length<2)return;const tops=r.map(li=>act(li).offsetTop),m=Math.max(...tops);
        r.forEach((li,k)=>{if(tops[k]<m){const el=act(li);el.style.marginTop=(parseFloat(getComputedStyle(el).marginTop)+m-tops[k])+'px'}})})};
    let raf=0;const later=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;lineUp()})};
    // the column count changes with the cards themselves (no frame with the wrong number of columns); alignment follows
    addEventListener('resize',later);document.addEventListener('hh:region',()=>{cmp.dataset.n=[...cmp.children].filter(li=>!li.hidden).length;later()});document.fonts?.ready.then(later);lineUp()}

  // ---- Homepage trip types: three-up carousel that steps left to right ----
  // The five original links stay in DOM order; copies at both ends are decorative
  // (hidden from assistive tech, not tabbable) so the loop never shows a gap or rewinds.
  const tTrack=$('#types'),tUi=$('#types-ui');
  if(tTrack&&tUi){
    // Every trip type for both regions (data-region); build() shows the set for the trip finder's Domestic / International tab
    const source=[...tTrack.querySelectorAll('.type')];
    let orig=[],N=0,all=[],region='';
    // MOVE matches the .5s slide in style.css (.types.tc-on); a new card reaches the centre every MOVE+HOLD = 2.8s
    const reduce=matchMedia('(prefers-reduced-motion: reduce)'),MOVE=500,HOLD=2300;
    const view=document.createElement('div');view.className='tc-view';view.setAttribute('role','region');view.setAttribute('aria-roledescription','carousel');view.setAttribute('aria-labelledby','types-h');
    tTrack.before(view);view.append(tTrack);tTrack.classList.add('tc-on');tUi.hidden=false;
    const pauseBtn=$('#types-pause');
    let p=0,busy=false,timer=null,paused=reduce.matches,hold=false,seen=false;
    const place=()=>{const c=all[p];tTrack.style.transform=`translateX(${view.clientWidth/2-(c.offsetLeft+c.offsetWidth/2)}px)`;
      all.forEach((el,j)=>el.classList.toggle('is-c',j===p))};
    // Jump between a copy and its original without any visible movement
    const jump=k=>{tTrack.classList.add('tc-jump');p=k;place();void tTrack.offsetWidth;tTrack.classList.remove('tc-jump')};
    const stop=()=>{clearTimeout(timer);timer=null};
    const play=()=>{stop();if(!paused&&!hold&&seen&&!document.hidden)timer=setTimeout(()=>go(-1),HOLD)};
    function go(d){if(busy)return;busy=true;p+=d;place();
      setTimeout(()=>{busy=false;if(p<N)jump(p+N);else if(p>=2*N)jump(p-N);play()},reduce.matches?0:MOVE)}
    const setPaused=v=>{paused=v;pauseBtn.textContent=v?'Play':'Pause';pauseBtn.setAttribute('aria-pressed',v);pauseBtn.setAttribute('aria-label',v?'Play trip types':'Pause trip types');play()};
    // "Next" continues the autoplay direction: the left card moves to the centre
    $('#types-next').addEventListener('click',()=>go(-1));
    $('#types-prev').addEventListener('click',()=>go(1));
    pauseBtn.addEventListener('click',()=>setPaused(!paused));
    // Pointer hover or keyboard focus anywhere in the section holds the rotation
    const box=tTrack.closest('.wrap');
    box.addEventListener('mouseenter',()=>{hold=true;stop()});box.addEventListener('mouseleave',()=>{hold=box.contains(document.activeElement);play()});
    box.addEventListener('focusin',e=>{hold=true;stop();const k=all.indexOf(e.target);if(k>=N&&k<2*N&&k!==p&&!busy){p=k;place()}});
    box.addEventListener('focusout',e=>{if(!box.contains(e.relatedTarget)){hold=box.matches(':hover');play()}});
    // Swipe on touch screens: right steps the same way as autoplay, left goes back
    let sx=null,sy=0,swiped=false;
    view.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){sx=e.clientX;sy=e.clientY;swiped=false}});
    view.addEventListener('pointerup',e=>{if(sx===null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;
      if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)){swiped=true;go(dx>0?-1:1)}});
    view.addEventListener('pointercancel',()=>{sx=null});
    view.addEventListener('click',e=>{if(swiped){e.preventDefault();swiped=false}},true);
    // Photos load (and autoplay starts) only once the section is near the screen
    const wake=()=>{if(seen)return;seen=true;all.forEach(a=>{const im=a.querySelector('img');if(im){showLater(im);im.loading='eager'}});play()};
    if('IntersectionObserver' in window)new IntersectionObserver((es,o)=>{if(es.some(x=>x.isIntersecting)){o.disconnect();wake()}},{rootMargin:'300px 0px'}).observe(view);else wake();
    if('ResizeObserver' in window)new ResizeObserver(()=>jump(p)).observe(view);else addEventListener('resize',()=>jump(p));
    document.addEventListener('visibilitychange',play);
    reduce.addEventListener?.('change',()=>setPaused(reduce.matches));
    // Show one region's trip types: the originals stay in DOM order, with decorative copies at both ends.
    // Copies are inserted as HTML, not cloneNode: a cloned <img> starts downloading before it is in the page,
    // which would skip loading="lazy" and fetch every photo up front.
    const build=t=>{const r=t==='i'?'intl':'in';if(r===region)return;region=r;stop();busy=false;
      orig=source.filter(a=>(a.dataset.region||r)===r);orig.forEach(a=>{a.hidden=false;a.classList.remove('is-c')});N=orig.length;
      tTrack.replaceChildren(...orig);const html=orig.map(a=>a.outerHTML).join('');
      tTrack.insertAdjacentHTML('afterbegin',html);tTrack.insertAdjacentHTML('beforeend',html);
      [...tTrack.children].forEach(c=>{if(!orig.includes(c)){c.setAttribute('aria-hidden','true');c.tabIndex=-1;c.classList.add('tc-copy')}});
      all=[...tTrack.children];if(seen)all.forEach(a=>{const im=a.querySelector('img');if(im){showLater(im);im.loading='eager'}});
      p=N;jump(p);play()};
    build(homeRegion());document.addEventListener('hh:region',e=>build(e.detail));
    setPaused(paused);
  }

  // ---- Reading progress bar above the header ----
  const bar=$('.progress');
  if(bar){const fillEl=bar.firstElementChild;let raf=0;
    const update=()=>{raf=0;const max=document.documentElement.scrollHeight-innerHeight;
      bar.hidden=max<=8;fillEl.style.transform=`scaleX(${max>0?Math.min(1,Math.max(0,scrollY/max)):0})`};
    const queue=()=>{if(!raf)raf=requestAnimationFrame(update)};
    addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);
    if('ResizeObserver' in window)new ResizeObserver(queue).observe(document.body);
    update()}

  // ---- Blog (blog.html and blog/*.html, rendered by scripts/build-blog.js) ----
  // Pages in blog/ have <base href="/">, which would send "#…" links (the skip link) to the homepage: keep them here.
  if($('base[href]'))$$('a[href^="#"]').forEach(a=>a.setAttribute('href',location.pathname+a.getAttribute('href')));
  // Package cards for the story's destination, with live prices from the catalogue (the link stays without script)
  $$('[data-jr-grp]').forEach(el=>{const g=groups(P.filter(x=>(x.grp||x.n)===el.dataset.jrGrp))[0];if(g)el.innerHTML=featCard(g,first(g))});
  const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Listing: type buttons, region tiles and search narrow the list (and the address, so a filtered list can be shared);
  // without filters the first stories show with "Show more". Every story stays in the page for search engines.
  const jl=$('#jr-list');
  if(jl){const rows=[...jl.children],q=$('#jr-q'),st=$('#jr-status'),empty=$('#jr-empty'),more=$('#jr-showmore'),chip=$('#jr-region'),head=$('#jr-all-h'),step=+jl.dataset.show||12;
    const names={};$$('.jr-tile[data-jr-r]').forEach(t=>names[t.dataset.jrR]=t.querySelector('b').textContent);
    const norm=t=>t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();
    const sp=new URLSearchParams(location.search),s={c:sp.get('c')||'',r:sp.get('r')||'',q:(sp.get('q')||'').slice(0,80),n:step};
    if(![...$$('.jr-cats [data-jr-c]')].some(b=>b.dataset.jrC===s.c))s.c='';
    if(!names[s.r])s.r='';
    q.value=s.q;
    const apply=save=>{const words=norm(s.q).split(' ').filter(Boolean),on=!!(s.c||s.r||words.length);let m=0,shown=0;
      rows.forEach(li=>{const ok=(!s.c||li.dataset.jrC===s.c)&&(!s.r||li.dataset.jrR===s.r)&&words.every(w=>norm(li.dataset.jrS).includes(w));
        if(ok)m++;li.hidden=!(ok&&(on||m<=s.n));if(!li.hidden)shown++});
      $$('.jr-cats [data-jr-c]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.jrC===s.c));
      chip.hidden=!s.r;if(s.r){chip.textContent=names[s.r];chip.setAttribute('aria-label','Remove the region filter: '+names[s.r])}
      empty.hidden=m>0;more.hidden=on||m<=s.n;
      st.textContent=on?(m?`${m} ${m===1?'story':'stories'} found`:'No stories found'):`Showing ${shown} of ${rows.length} stories`;
      if(save){const u=new URLSearchParams();if(s.c)u.set('c',s.c);if(s.r)u.set('r',s.r);if(s.q)u.set('q',s.q);history.replaceState(null,'',location.pathname+(u.toString()?'?'+u:'')+(u.toString()?'#stories':''))}
      return m};
    $$('.jr-cats [data-jr-c]').forEach(b=>b.addEventListener('click',()=>{s.c=b.dataset.jrC;apply(true);track('filter_apply',{filter_type:'blog_type',filter_value:s.c||'all',page_path:location.pathname})}));
    let tq;q.addEventListener('input',()=>{clearTimeout(tq);tq=setTimeout(()=>{s.q=q.value.slice(0,80);apply(true)},120)});
    // what people type is not sent, only that they searched and how many stories matched
    q.addEventListener('change',()=>{if(q.value.trim().length>1)track('search',{search_term:'(typed blog search)',search_type:'blog',results:apply(false),page_path:location.pathname})});
    chip.addEventListener('click',()=>{s.r='';apply(true);head.focus()});
    $$('[data-jr-clear]').forEach(b=>b.addEventListener('click',()=>{s.c='';s.r='';s.q='';q.value='';apply(true);q.focus()}));
    more.addEventListener('click',()=>{const from=s.n;s.n+=step;apply(false);const a=rows.filter(li=>!li.hidden)[from];if(a)a.querySelector('.jr-title a').focus()});
    $$('.jr-tile[data-jr-r]').forEach(t=>t.addEventListener('click',e=>{e.preventDefault();s.r=t.dataset.jrR;s.c='';apply(true);
      track('filter_apply',{filter_type:'blog_region',filter_value:s.r,page_path:location.pathname});
      $('#stories').scrollIntoView({behavior:calm()?'auto':'smooth'});head.focus({preventScroll:true})}));
    apply(false)}
  // Article: contents beside the text on wide screens (a closed list on phones) with the section in view marked,
  // copy link, and one "read to the end" event per view
  if($('.jr-post')){
    const tocD=$('.jr-toc details'),wide=matchMedia('(min-width:1200px)');
    if(tocD){const open=()=>{if(wide.matches)tocD.open=true};open();wide.addEventListener?.('change',open);
      const links=[...$$('.jr-toc a[data-jr-to]')],heads=links.map(a=>document.getElementById(a.dataset.jrTo));let raf=0;
      const mark=()=>{raf=0;let k=-1;heads.forEach((h,i)=>{if(h&&h.getBoundingClientRect().top<innerHeight*.3)k=i});
        links.forEach((a,i)=>i===k?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))};
      addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(mark)},{passive:true});mark();
      links.forEach(a=>a.addEventListener('click',()=>{if(!wide.matches)tocD.open=false}))}
    $$('[data-jr-copy]').forEach(b=>b.addEventListener('click',()=>{const url=b.dataset.jrCopy,out=b.parentElement.querySelector('.jr-copied');
      const say=t=>{if(out){out.textContent=t;clearTimeout(out._t);out._t=setTimeout(()=>out.textContent='',3000)}};
      const old=()=>{const t=document.createElement('textarea');t.value=url;t.setAttribute('readonly','');t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();
        let ok=false;try{ok=document.execCommand('copy')}catch(_){}t.remove();return ok};
      (navigator.clipboard&&window.isSecureContext?navigator.clipboard.writeText(url).then(()=>true,old):Promise.resolve(old()))
        .then(ok=>{say(ok?'Link copied':'Copy this link: '+url);if(ok)track('share',{method:'copy_link',content_type:'article',item_id:location.pathname})})}));
    $$('[data-jr-share]').forEach(a=>a.addEventListener('click',()=>track('share',{method:'whatsapp',content_type:'article',item_id:location.pathname})));
    const end=$('[data-jr-end]');
    if(end&&'IntersectionObserver' in window){const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)){io.disconnect();track('blog_read_complete',{page_path:location.pathname})}});io.observe(end)}}
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('.jr-more a[href^="blog/"]');
    if(a)track('select_content',{content_type:a.closest('.jr-pn')?'blog_older_newer':'blog_related',item_id:a.getAttribute('href'),page_path:location.pathname})});

  // ---- Back to top: below WhatsApp, shown once the visitor has scrolled down ----
  const topBtn=$('.mbar .totop');
  if(topBtn){const t=()=>topBtn.classList.toggle('show',scrollY>Math.min(600,innerHeight*.8));addEventListener('scroll',t,{passive:true});t();
    topBtn.addEventListener('click',()=>{scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
      const target=document.querySelector('.skip')||document.body;setTimeout(()=>{(document.querySelector('header .brand')||target).focus({preventScroll:true})},matchMedia('(prefers-reduced-motion: reduce)').matches?0:500)})}
  // The floating buttons step aside while they would cover a form control (search, filters, enquiry fields)
  const mb=$('.mbar');
  if(mb){let raf=0;const ctl='form input:not([type=hidden]):not(.hp),form select,form textarea,form button,.filters .f-opt,.seg label';
    // Phones have a bottom bar with its own space (body padding), so it never needs to step aside
    const check=()=>{raf=0;mb.classList.remove('dodge');if(matchMedia('(max-width:700px)').matches)return;const r=mb.getBoundingClientRect(),pad=8;
      const hit=[...document.querySelectorAll(ctl)].some(el=>{if(el.closest('dialog'))return false;const c=el.getBoundingClientRect();return c.width&&c.right>r.left-pad&&c.left<r.right+pad&&c.bottom>r.top-pad&&c.top<r.bottom+pad});
      mb.classList.toggle('dodge',hit)};
    const q2=()=>{if(!raf)raf=requestAnimationFrame(check)};addEventListener('scroll',q2,{passive:true});addEventListener('resize',q2);check()}
  // On phones, the floating buttons step aside while the keyboard is open for a form field
  document.addEventListener('focusin',e=>{if(matchMedia('(max-width:700px)').matches&&e.target.matches('input,select,textarea'))document.body.classList.add('typing')});
  document.addEventListener('focusout',()=>document.body.classList.remove('typing'));

  // ---- WhatsApp and phone ----
  // Ad attribution (D-10): the first Google Ads click ID / UTM tags seen in this visit (sessionStorage "hhc_attr"),
  // sent with enquiries and named in WhatsApp messages so a lead can be tied to its campaign. Never overwritten in the session.
  const ATTR_KEYS=['gclid','gbraid','wbraid','utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
  // One line of text, control/bidi/line-separator characters replaced, cut at 200 characters without splitting an emoji
  // and with no lone surrogate left (encodeURIComponent throws on one, which would stop this script).
  const attrVal=v=>typeof v!=='string'?'':Array.from(Array.from(v).filter(c=>!(c.length===1&&c.charCodeAt(0)>=0xD800&&c.charCodeAt(0)<=0xDFFF)).join('')
    .replace(/[\u0000-\u001F\u007F-\u009F\u061C\u200E\u200F\u2028\u2029\u202A-\u202E\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim()).slice(0,200).join('').trim();
  // Rebuild a record from the allow-list only; null unless it holds at least one ad key.
  const attrRec=(src,extra)=>{const r={};ATTR_KEYS.forEach(k=>{const v=attrVal(src[k]);if(v)r[k]=v});
    if(!Object.keys(r).length)return null;['landing_path','ts'].forEach(k=>{const v=attrVal((extra||src)[k]);if(v)r[k]=v});return r};
  const attr=(()=>{if(typeof URLSearchParams!=='function'||!Array.from)return null; // very old browsers: no attribution, enquiries still work
    let a=null;try{a=JSON.parse(sessionStorage.getItem('hhc_attr')||'null')}catch(_){}
    if(a&&typeof a==='object'&&!Array.isArray(a)&&(a=attrRec(a)))return a;
    try{sessionStorage.removeItem('hhc_attr')}catch(_){}
    const sp=new URLSearchParams(location.search),f={};ATTR_KEYS.forEach(k=>f[k]=sp.get(k)||'');
    a=attrRec(f,{landing_path:location.pathname,ts:new Date().toISOString()});
    if(a)try{sessionStorage.setItem('hhc_attr',JSON.stringify(a))}catch(_){}
    return a})();
  // Live chat and visitor alerts (live-chat.js), loaded on every page that has app.js.
  const me=document.currentScript;
  if(me){const s=document.createElement("script");s.src=new URL("live-chat.js",me.src).href;s.async=true;document.body.appendChild(s)}

  // Only a plain campaign name goes into WhatsApp text, so a crafted link cannot add misleading words to it.
  const waRef=attr&&/^[A-Za-z0-9_.-]{1,100}$/.test(attr.utm_campaign||'')?' (ref: '+attr.utm_campaign+')':'';
  const WA='https://wa.me/917075040406?text=';
  const h1=$('h1');
  $$('.mbar a.wa, a.wa-link').forEach(a=>a.href=WA+encodeURIComponent('Hello Hyderabad Holidays Co., I found you on hydholidays.com'+(h1&&location.pathname.length>1&&!/index\.html$/.test(location.pathname)?' (page: '+h1.textContent.trim()+')':'')+'. I would like some help planning a trip.'+waRef));
  // Package pages' "WhatsApp us" buttons carry a prefilled message written at build time; add the campaign to it.
  if(waRef)$$('a.wa-go[href*="wa.me/"]').forEach(a=>{try{const u=new URL(a.href),t=u.searchParams.get('text');if(t&&u.origin==='https://wa.me'&&u.pathname==='/917075040406'){u.searchParams.set('text',t+waRef);a.href=u.toString()}}catch(_){}});
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a)return;
    // only chats with us: a "Share on WhatsApp" link (wa.me/?text=) is a share, not a contact
    if(a.href.indexOf('wa.me/917075040406')>-1)track('whatsapp_click',{link_url:'https://wa.me/917075040406',page_path:location.pathname});
    else if(a.href.indexOf('tel:')===0)track('phone_click',{page_path:location.pathname})});
  // Package detail pages: one view_item event per view
  const pv=$('[data-view-item]');
  if(pv){const [name,id,dur,price,cur]=pv.dataset.viewItem.split('|');track('view_item',{item_name:name,item_id:id,item_variant:dur,value:+price.replace(/,/g,''),currency:cur,page_path:location.pathname});
    // Phones: the bottom bar shows this package's starting price, and its quote button asks about this package
    const bar=$('.mbar'),qb=$('.mbar .quote');
    if(bar&&qb){qb.removeAttribute('data-plan');qb.dataset.enq=name;bar.classList.add('pk');bar.insertAdjacentHTML('afterbegin',`<span class="mprice"><small>From</small>${cur==='EUR'?'€':'₹'}${esc(price)}</span>`)}}

  // ---- Enquiries: emailed by the /api/enquiry function on Vercel (Zoho Mail SMTP) ----
  // Absolute URL so the form also works on hydholidays.com, which is hosted on AWS.
  const MAIL_API='https://hydholidays-website.vercel.app/api/enquiry';
  const sendMail=data=>fetch(MAIL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(attr?Object.assign({},data,{attribution:attr}):data)})
    .then(r=>r.json().then(j=>r.ok&&j.ok===true)).catch(()=>false)
    .then(ok=>{if(ok)track('generate_lead',{form_name:data.form,enquiry_type:data.kind,lead_id:data.lead_id,page_path:location.pathname});else track('enquiry_fail',{form_name:data.form,page_path:location.pathname});return ok});
  // Lead reference (e.g. HH-7F3K): in the email, the WhatsApp text and GA4, so a booking can be traced to its source.
  // Random, so it says nothing about the person.
  const newLeadId=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint8Array(4));return 'HH-'+[...r].map(b=>A[b%32]).join('')};
  const pad=k=>String(k).padStart(2,'0');
  const monthAhead=k=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()+k);return d.getFullYear()+'-'+pad(d.getMonth()+1)};
  const CC=[['+91','India +91'],['+971','UAE +971'],['+966','Saudi Arabia +966'],['+974','Qatar +974'],['+968','Oman +968'],['+965','Kuwait +965'],['+973','Bahrain +973'],['+1','USA / Canada +1'],['+44','UK +44'],['+61','Australia +61'],['+65','Singapore +65'],['+60','Malaysia +60'],['+64','New Zealand +64'],['+49','Germany +49'],['other','Other']];
  const PAX=['2 adults','2 adults, 1 child','2 adults, 2 children','1 adult','3–5 adults','Group (6+)'];
  const opt=a=>a.map(x=>Array.isArray(x)?`<option value="${x[0]}">${x[1]}</option>`:`<option>${x}</option>`).join('');
  const phoneOk=(cc,num)=>{const d=num.replace(/\D/g,'');return cc==='+91'?/^[6-9]\d{9}$/.test(d.replace(/^(91|0)(?=\d{10}$)/,'')):d.length>=6&&d.length<=15};
  // The number as staff should dial it: the chosen code is added once, never on top of a code the visitor typed
  // (India: 919876543210, +91 98765 43210 or 09876543210 all become +91 98765 43210).
  const fullPhone=(cc,num)=>{num=num.trim();const d=num.replace(/\D/g,'');
    if(cc==='+91'&&d.length!==10){const n=d.replace(/^(91|0)(?=\d{10}$)/,'');if(/^\d{10}$/.test(n))return '+91 '+n.slice(0,5)+' '+n.slice(5)}
    if(/^(\+|00)/.test(num))return num.replace(/^00/,'+');
    return (cc&&cc!=='other'?cc+' ':'')+num};

  const dlg=document.createElement('dialog');
  dlg.className='enq-dlg';dlg.setAttribute('aria-labelledby','dq-title');
  dlg.innerHTML=`<form id="dq-form" novalidate>
    <div class="dq-head"><div class="dq-art" id="dq-art"></div><div><span class="eyebrow" id="dq-eyebrow">Package enquiry</span><h2 id="dq-title">Enquire</h2><p id="dq-sub"></p></div>
      <button type="button" class="dq-x" id="dq-close" aria-label="Close">✕</button></div>
    <div class="dq-body" id="dq-fields">
      <input class="hp" id="dq-company" name="company" tabindex="-1" autocomplete="off" aria-hidden="true">
      <p class="dq-err full" id="dq-err" role="alert" hidden>Please fix the highlighted fields.</p>
      <label class="full" for="dq-name">Full name<input id="dq-name" required autocomplete="name" aria-describedby="dq-name-e"><span class="field-err" id="dq-name-e" hidden>Enter your name.</span></label>
      <div class="full"><label for="dq-phone">Phone / WhatsApp</label><div class="tel" style="margin-top:6px"><select id="dq-cc" aria-label="Country code" autocomplete="tel-country-code">${opt(CC)}</select><input id="dq-phone" required type="tel" inputmode="tel" autocomplete="tel-national" placeholder="98765 43210" aria-describedby="dq-phone-e"></div><span class="field-err" id="dq-phone-e" hidden>Enter a valid mobile number.</span></div>
      <label class="full" for="dq-email">Email <span class="opt">(optional)</span><input id="dq-email" type="email" autocomplete="email" aria-describedby="dq-email-e"><span class="field-err" id="dq-email-e" hidden>Check the email address.</span></label>
      <label class="full dq-dest" for="dq-dest">Where do you want to go?<input id="dq-dest" autocomplete="off" placeholder="e.g. Kashmir, Kerala or Europe"></label>
      <label class="dq-trip" for="dq-month">Travel month<input id="dq-month" type="month"></label>
      <label class="dq-trip" for="dq-pax">Travellers<select id="dq-pax">${opt(PAX)}</select></label>
      <label class="full" for="dq-msg">Anything else? <span class="opt">(optional)</span><textarea id="dq-msg" rows="3" placeholder="Hotel category, children's ages, special requests"></textarea></label>
      <button class="btn full" type="submit" id="dq-send">Send enquiry</button>
      <p class="dq-note full">We reply within one working day. Prefer to talk? <a href="tel:+917075040406"><b>+91 70750 40406</b></a></p>
    </div>
    <div class="dq-body dq-done" id="dq-done" hidden>
      <div class="full dq-ok" id="dq-ok" role="status"><b>Thanks, your enquiry has been sent.</b> We'll reply by phone or email within one working day.<span id="dq-ref"></span></div>
      <div class="full dq-fail" id="dq-fail" role="alert" hidden><b>We couldn't send your enquiry.</b> Please check your connection and try again, or send it to us on WhatsApp.</div>
      <a class="btn full" id="dq-wa" target="_blank" rel="noopener" href="#">Send on WhatsApp instead</a>
      <button type="button" class="btn ghost full" id="dq-back">Close</button>
    </div></form>`;
  document.body.appendChild(dlg);
  const q=id=>dlg.querySelector('#'+id);
  let shownAt=0;
  const show=fields=>{q('dq-fields').hidden=!fields;q('dq-done').hidden=fields;shownAt=Date.now()};
  const monthIn=q('dq-month');monthIn.min=monthAhead(0);monthIn.value=monthAhead(2);
  let cur=null,mode='package',lastSent='',leadId='',started=false;
  const openEnq=(name,o={})=>{cur=o.plan||o.title?null:(P.find(x=>x.n===name)||null);mode=cur?'package':o.plan?'plan':'custom';
    leadId=newLeadId();started=false;
    track('enquiry_open',{form_name:'enquiry_popup',enquiry_type:mode,...(cur?{item_id:slug(cur).replace('-tour-package.html','')}:{}),page_path:location.pathname});
    if(/hotels\.html$/.test(location.pathname))track('hotel_enquiry',{page_path:location.pathname});
    q('dq-title').textContent=cur?`${cur.n} · ${cur.d}`:o.title||(mode==='plan'?'Plan my trip':name||'Plan my trip');
    q('dq-sub').textContent=cur?`From ${money(cur)} ${basis(cur)}${startCity(cur)?` · starts in ${startCity(cur)}`:''}`:o.sub||'Tell us where and when; we send a written quote with hotel names.';
    q('dq-eyebrow').textContent=cur?'Package enquiry':o.eyebrow||'Trip enquiry';
    q('dq-msg').value=o.msg||'';
    dlg.querySelectorAll('.dq-trip').forEach(l=>l.hidden=!!o.title);
    dlg.querySelector('.dq-dest').hidden=!!cur||!!o.title;q('dq-dest').value=!cur&&name&&!o.plan?name.replace(/ holiday$/,''):'';
    q('dq-art').style.backgroundImage=cur?`${photo(cur)}${cur.g}`:'';q('dq-art').hidden=!cur;
    // Start in Full name, but never pull focus away from a field the visitor has already clicked or tapped into.
    clearErr();show(true);dlg.showModal();q('dq-name').focus();
    setTimeout(()=>{const a=document.activeElement;if(dlg.open&&!(a&&a!==q('dq-company')&&dlg.contains(a)&&a.matches('input,select,textarea')))q('dq-name').focus()},30)};
  const clearErr=()=>{q('dq-err').hidden=true;['name','phone','email'].forEach(f=>{q('dq-'+f).removeAttribute('aria-invalid');q('dq-'+f+'-e').hidden=true})};
  document.addEventListener('click',e=>{const p=e.target.closest('[data-plan]');if(p){e.preventDefault();openEnq('',{plan:true});return}
    const b=e.target.closest('[data-enq]');if(b){e.preventDefault();openEnq(b.dataset.enq)}});
  // Travel month and travellers from the homepage search: read from the URL, kept for this browser session so they
  // follow the customer from the results to a package page.
  {const sp=new URLSearchParams(location.search);let m=sp.get('m'),pax=sp.get('pax');
   try{if(m||pax)sessionStorage.setItem('hh-trip',JSON.stringify({m,pax}));else({m,pax}=JSON.parse(sessionStorage.getItem('hh-trip')||'{}'))}catch(_){}
   if(/^\d{4}-\d{2}$/.test(m||'')&&m>=monthIn.min)monthIn.value=m;
   if(pax&&[...q('dq-pax').options].some(o=>o.text===pax))q('dq-pax').value=pax;}
  q('dq-close').addEventListener('click',()=>dlg.close());
  // First field typed in, once per opening (how many visitors who open the form start filling it in)
  q('dq-fields').addEventListener('input',e=>{if(!started&&!e.target.classList.contains('hp')){started=true;track('enquiry_start',{form_name:'enquiry_popup',page_path:location.pathname})}});
  q('dq-wa').addEventListener('click',()=>{if(!q('dq-fail').hidden)track('whatsapp_fallback_click',{form_name:'enquiry_popup',page_path:location.pathname})});
  // Ignore a second tap of a double-tap on Send that lands on this button as the result appears.
  q('dq-back').addEventListener('click',()=>{if(Date.now()-shownAt<700)return;if(q('dq-fail').hidden)dlg.close();else show(true)});
  dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
  q('dq-form').addEventListener('submit',e=>{e.preventDefault();clearErr();
    const name=q('dq-name').value.trim(),cc=q('dq-cc').value,num=q('dq-phone').value.trim(),em=q('dq-email').value.trim();
    const bad=[];if(!name)bad.push('name');if(!phoneOk(cc,num))bad.push('phone');if(em&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em))bad.push('email');
    if(bad.length){bad.forEach(f=>{q('dq-'+f).setAttribute('aria-invalid','true');q('dq-'+f+'-e').hidden=false});q('dq-err').hidden=false;q('dq-'+bad[0]).focus();
      track('enquiry_error',{form_name:'enquiry_popup',field:bad.join(','),page_path:location.pathname});return}
    const phone=fullPhone(cc,num), trip=!q('dq-month').closest('label').hidden, dest=q('dq-dest').value.trim();
    const title=q('dq-title').textContent;
    const txt=['Hello Hyderabad Holidays Co., I would like a quote.',cur?`Package: ${cur.n} ${cur.d} (from ${money(cur)} ${basis(cur)})`:`Enquiry: ${title}`,dest?`Destination: ${dest}`:'',`Name: ${name}`,`Phone: ${phone}`,...(trip?[`Travel month: ${monthIn.value||'-'}`,`Travellers: ${q('dq-pax').value}`]:[]),q('dq-msg').value.trim()?`Details:\n${q('dq-msg').value.trim()}`:'',`Ref: ${leadId}`,waRef.trim()].filter(Boolean).join('\n');
    q('dq-wa').href=WA+encodeURIComponent(txt);
    const data={subject:'Website enquiry: '+title+(dest?' – '+dest:''),name,phone,email:em,enquiry:title,summary:q('dq-sub').textContent,...(dest?{destination:dest}:{}),
      ...(trip?{travel_month:monthIn.value,travellers:q('dq-pax').value}:{}),details:q('dq-msg').value.trim()||'-',page:location.pathname.split('/').pop()||'index.html',company:q('dq-company').value,form:'enquiry_popup',kind:mode,lead_id:leadId};
    const sig=JSON.stringify(data);
    if(sig===lastSent){q('dq-ok').hidden=false;q('dq-fail').hidden=true;q('dq-wa').hidden=true;q('dq-back').textContent='Close';show(false);return}
    const btn=q('dq-send');btn.disabled=true;btn.textContent='Sending…';
    sendMail(data).then(ok=>{if(ok)lastSent=sig;q('dq-ok').hidden=!ok;q('dq-fail').hidden=ok;q('dq-wa').hidden=ok;q('dq-back').textContent=ok?'Close':'Try again';show(false);if(ok){q('dq-ref').textContent=` Your reference: ${leadId}.`;q('dq-form').reset();monthIn.value=monthAhead(2)}q(ok?'dq-ok':'dq-fail').focus?.()})
      .finally(()=>{btn.disabled=false;btn.textContent='Send enquiry'})});

  // ---- Homepage discovery: Domestic / International tabs and search ----
  const qs=$('#qs');
  if(qs){
    const DEST={d:['Kashmir','Kerala','Goa','Andaman','Himachal (Shimla & Manali)','Rajasthan','Golden Triangle (Delhi, Agra, Jaipur)','Ladakh','Sikkim & Darjeeling','Uttarakhand (Nainital, Mussoorie)','Meghalaya & Kaziranga','Varanasi & Ayodhya','Madurai, Rameswaram & Kanyakumari','Puri & Konark','Gujarat (Dwarka, Somnath)','Amritsar & Dharamshala','Pondicherry','Ooty','Coorg','Mysore','Kodaikanal','Chikmagalur','Wayanad'],
      i:['Europe','Thailand','Singapore','Bali','Dubai & Abu Dhabi','Vietnam','Turkey']};
    // Built from the catalogue as well: a package that no listed destination finds is added under its own name,
    // so a new trip appears in the list without editing it here (the curated order above stays first).
    {const words=s=>s.toLowerCase().replace(/\(.*?\)/g,' ').split(/[^a-z]+/).filter(w=>w.length>2&&!['and','the','tour','trip','package','packages'].includes(w));
     const headOf=x=>[x.n,x.grp||'',(x.s||'').replace(/-/g,' '),...x.t].join(' ').toLowerCase();
     const covers=(d,x)=>words(d).includes('europe')?isType(x,'europe'):words(d).some(w=>new RegExp('(^|[^a-z])'+w).test(headOf(x)));
     for(const t of ['d','i'])P.filter(x=>x.r===(t==='d'?'in':'intl')).forEach(x=>{const n=x.grp||x.n;if(!DEST[t].some(d=>covers(d,x))&&!DEST[t].includes(n))DEST[t].push(n)})}
    const QUICK={d:['Kashmir','Kerala','Goa','Andaman','Himachal'],i:['Europe','Thailand','Singapore','Bali']};
    const box=$('#qs-fields'),err=$('#qs-err'),quick=$('#quick');
    const tabs=[...$$('[role=tab][data-t]')];
    let tab=homeRegion();
    // These tabs are the homepage's only region control: switching shows that region's cards, guides and links
    // everywhere on the page (elements with data-region; the carousels and Popular this season follow "hh:region").
    const regionEls=$$('[data-region]:not(.type)'),allTrips=$('#choose-all');
    const render=()=>{
      // the month and travellers carry over; the destination only if the new list has it
      const keep={to:$('#qs-to')?.value,m:$('#qs-month')?.value,pax:$('#qs-pax')?.value};
      box.innerHTML=`<label for="qs-to">Going to<select id="qs-to" aria-describedby="qs-err"><option value="">Select destination</option>${opt(DEST[tab])}<option value="__other">Somewhere else…</option></select></label>
<label for="qs-month"><span>Travel month <span class="opt">for your quote</span></span><input id="qs-month" type="month" value="${monthAhead(2)}" min="${monthAhead(0)}"></label>
<label for="qs-pax"><span>Travellers <span class="opt">for your quote</span></span><select id="qs-pax">${opt(PAX)}</select></label>`;
      qs.style.setProperty('--n',3);$('#qs-panel').setAttribute('aria-labelledby','tab-'+tab);err.hidden=true;
      $('#qs-to').addEventListener('change',e=>{err.hidden=true;e.target.removeAttribute('aria-invalid');if(e.target.value!=='__other')return;
        const inp=document.createElement('input');inp.type='text';inp.id='qs-to';inp.placeholder='Type a destination';inp.setAttribute('aria-describedby','qs-err');e.target.replaceWith(inp);inp.focus()});
      quick.innerHTML=`<span>Popular:</span>${QUICK[tab].map(d=>`<a href="packages.html?q=${encodeURIComponent(d)}&r=${tab==='d'?'in':'intl'}">${d}</a>`).join('')}`;
      if(keep.m)$('#qs-month').value=keep.m;
      if(keep.pax)$('#qs-pax').value=keep.pax;
      if(keep.to&&DEST[tab].includes(keep.to))$('#qs-to').value=keep.to;
      tabs.forEach(b=>{const on=b.dataset.t===tab;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});
      if(feat&&feat.dataset.t!==tab)showFeat(tab);
      const r=tab==='i'?'intl':'in';
      regionEls.forEach(el=>{el.hidden=el.dataset.region!==r;const d=el.querySelector('details[open]');if(d&&el.hidden)d.open=false});
      if(allTrips){allTrips.href='packages.html?r='+r;allTrips.textContent=tab==='i'?'View all international trips':'View all India trips'}
      document.dispatchEvent(new CustomEvent('hh:region',{detail:tab}));
    };
    tabs.forEach((b,i)=>{b.addEventListener('click',()=>{tab=b.dataset.t;render();history.replaceState(null,'',tab==='i'?'?tab=i':location.pathname)});
      b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();
        const j=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[j].focus();tabs[j].click()})});
    render();
    qs.addEventListener('submit',e=>{e.preventDefault();
      const el=$('#qs-to'),to=el.value.trim();
      if(!to||to==='__other'){el.setAttribute('aria-invalid','true');err.hidden=false;el.focus();return}
      const fromList=DEST[tab].includes(to);
      const u=new URLSearchParams({q:to,r:tab==='d'?'in':'intl',m:$('#qs-month').value,pax:$('#qs-pax').value});
      track('search',{search_term:fromList?to:'(typed destination)',search_type:tab==='d'?'domestic':'international',page_path:location.pathname});
      history.replaceState(null,'',tab==='i'?'?tab=i':location.pathname);
      location.href='packages.html?'+u.toString()});
  }

  // ---- Hotels & Transfers quote form (hotels.html) ----
  // Hotel, transfer or both in one request. Field sets are only hidden, never removed, so answers survive switching tabs.
  // Sent through the same /api/enquiry as every other form: the stay and transfer details go into the email's Summary
  // and Details lines (no new server fields). Success is shown only after the server accepts.
  const hq=$('#hq');
  if(hq){const q=id=>document.getElementById(id),qa=s=>[...hq.querySelectorAll(s)];
    const ccs=q('hq-cc');if(ccs&&!ccs.options.length)ccs.innerHTML=opt(CC);
    let svc='hotel',started=false;
    const iso=d=>{d=new Date(d);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
    const today=iso(new Date()),plus=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
    const nice=s=>s?new Date(s+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'';
    q('hq-in').min=today;q('hq-out').min=plus(today,1);q('hq-date').min=today;q('hq-ret').min=today;
    const n=id=>+q(id).textContent;
    const guests=()=>{const r=n('hq-rooms'),a=n('hq-ad'),c=n('hq-ch');return `${r} room${r>1?'s':''} · ${a} adult${a>1?'s':''}${c?` · ${c} child${c>1?'ren':''}`:''}`};
    const ages=()=>{const box=q('hq-ages'),old=[...box.querySelectorAll('select')].map(s=>s.value);
      box.innerHTML=Array.from({length:n('hq-ch')},(_,k)=>`<div class="hq-f"><label for="hq-age${k}">Child ${k+1} age</label><select id="hq-age${k}">${opt(['Under 1',...Array.from({length:17},(_,i)=>String(i+1))])}</select></div>`).join('');
      box.querySelectorAll('select').forEach((s,k)=>{s.value=old[k]||'5'});q('hq-g').textContent=guests()};
    const kind=()=>(hq.querySelector('[name=hq-kind]:checked')||{}).value||'pickup';
    const KIND={pickup:'airport pickup',drop:'airport drop',both:'airport pickup and drop',local:'local trips in a city',out:'outstation trip',day:'car with driver for sightseeing'};
    const tsync=()=>{const k=kind();qa('[data-hq-when]').forEach(el=>el.hidden=!el.dataset.hqWhen.split(' ').includes(k));
      q('hq-from-l').textContent=k==='drop'?'Pickup (hotel or address)':k==='pickup'||k==='both'?'Arriving at (airport)':'Pickup';
      q('hq-to-l').textContent=k==='drop'?'Airport':k==='out'?'Destination city':k==='day'?'Places to visit':'Drop (hotel or address)';
      q('hq-time-l').textContent=k==='pickup'||k==='both'?'Arrival time':'Pickup time'};
    // one sentence for the summary panel, the email's Summary line and the WhatsApp text (no name or phone in it)
    const hotelTxt=()=>{const d=q('hq-dest').value.trim()||'your chosen place';return `hotel accommodation in ${d}${q('hq-in').value?` from ${nice(q('hq-in').value)}`:''}${q('hq-out').value?` to ${nice(q('hq-out').value)}`:''} for ${guests().replace(/ · /g,', ')}`};
    const trTxt=()=>{const t=KIND[kind()],f=q('hq-from').value.trim(),to=q('hq-to').value.trim(),p=n('hq-pax');return `${/^[aeiou]/.test(t)?'an':'a'} ${t}${f?` from ${f}`:''}${to?` to ${to}`:''}${q('hq-date').value?` on ${nice(q('hq-date').value)}`:''} for ${p} passenger${p>1?'s':''}`};
    const sentence=()=>svc==='hotel'?hotelTxt():svc==='transfer'?trTxt():`${hotelTxt()}, and ${trTxt()}`;
    const waText=()=>`Hello Hyderabad Holidays Co., I ${svc==='transfer'?'need':'am interested in'} ${sentence()}. Please share ${svc==='transfer'?'vehicle options and a quote':'suitable options and prices'}.${waRef}`;
    const sum=()=>{const s=sentence();q('hq-sum').textContent=s.charAt(0).toUpperCase()+s.slice(1)+'.';q('hq-wa').href=WA+encodeURIComponent(waText())};
    const tabs=qa('[role=tab]');
    const set=s=>{svc=s;q('hq-hotel').hidden=s==='transfer';q('hq-transfer').hidden=s==='hotel';hq.classList.toggle('both',s==='both');
      tabs.forEach(t=>{const on=t.dataset.svc===s;t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1});
      hq.querySelector('.hq-send').textContent=s==='hotel'?'Request hotel quote':s==='transfer'?'Request transfer quote':'Get my custom quote';sum()};
    tabs.forEach((t,i)=>{t.addEventListener('click',()=>set(t.dataset.svc));
      t.addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;e.preventDefault();const x=tabs[(i+d+tabs.length)%tabs.length];x.focus();set(x.dataset.svc)})});
    const pop=q('hq-gpop'),gb=q('hq-g'),closePop=f=>{pop.hidden=true;gb.setAttribute('aria-expanded','false');if(f)gb.focus()};
    hq.addEventListener('click',e=>{const b=e.target.closest('[data-hq-step]');if(b){const [id,by]=b.dataset.hqStep.split(','),o=q(id);o.textContent=Math.min(+o.dataset.max,Math.max(+o.dataset.min,+o.textContent+ +by));if(id!=='hq-pax'&&id!=='hq-bags')ages();sum()}
      if(e.target.closest('#hq-g')){const open=pop.hidden;pop.hidden=!open;gb.setAttribute('aria-expanded',open)}
      if(e.target.closest('.hq-gdone'))closePop(true)});
    // listened on the page: Safari does not focus a button when it is clicked, so focus may be outside the form
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){e.preventDefault();closePop(true)}});
    document.addEventListener('click',e=>{if(!pop.hidden&&!e.target.closest('.hq-guests'))closePop(false)});
    q('hq-in').addEventListener('change',()=>{const v=q('hq-in').value;if(v){q('hq-out').min=plus(v,1);if(!q('hq-out').value||q('hq-out').value<=v)q('hq-out').value=plus(v,2)}sum()});
    q('hq-date').addEventListener('change',()=>{if(q('hq-date').value)q('hq-ret').min=q('hq-date').value});
    hq.addEventListener('input',e=>{sum();if(!started&&!e.target.classList.contains('hp')){started=true;track('enquiry_start',{form_name:'hotels_page',page_path:location.pathname})}});
    hq.addEventListener('change',e=>{if(e.target.name==='hq-kind')tsync();sum()});
    // the pickers further down the page fill the form and bring it into view
    const toForm=el=>{hq.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});el.focus({preventScroll:true})};
    document.addEventListener('click',e=>{const v=e.target.closest('[data-hq-veh]'),st=e.target.closest('[data-hq-style]');
      if(v){set(svc==='hotel'?'transfer':svc);q('hq-veh').value=v.dataset.hqVeh;toForm(q('hq-veh'))}
      if(st){set(svc==='transfer'?'both':svc);q('hq-style').value=st.dataset.hqStyle;hq.querySelector('.hq-more').open=true;toForm(q('hq-style'))}});
    const err=(id,msg)=>{const el=q(id),m=q(id+'-e');if(msg){el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby',id+'-e');m.textContent=msg;m.hidden=false}else{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby');m.hidden=true}return !msg};
    const check=()=>{const bad=[],on=x=>!q(x).hidden;
      if(on('hq-hotel')){if(!err('hq-dest',q('hq-dest').value.trim()?'':'Tell us the city, area or landmark.'))bad.push('hq-dest');
        const a=q('hq-in').value,b=q('hq-out').value;
        if(!err('hq-in',!a?'Choose a check-in date.':a<today?'Check-in can’t be in the past.':''))bad.push('hq-in');
        if(!err('hq-out',!b?'Choose a check-out date.':a&&b<=a?'Check-out must be after check-in.':''))bad.push('hq-out')}
      if(on('hq-transfer')){if(!err('hq-from',q('hq-from').value.trim()?'':'Tell us where to pick you up.'))bad.push('hq-from');
        if(!err('hq-to',q('hq-to').value.trim()?'':'Tell us where you are going.'))bad.push('hq-to');
        const d=q('hq-date').value;if(!err('hq-date',!d?'Choose the date.':d<today?'The date can’t be in the past.':''))bad.push('hq-date');
        if(kind()==='both'){const r=q('hq-ret').value;if(!err('hq-ret',!r?'Choose the return date.':d&&r<d?'The return can’t be before the first transfer.':''))bad.push('hq-ret')}else err('hq-ret','')}
      if(!err('hq-n',q('hq-n').value.trim()?'':'Enter your name.'))bad.push('hq-n');
      if(!err('hq-ph',phoneOk(q('hq-cc').value||'+91',q('hq-ph').value)?'':'Enter a mobile number we can call, for example 98765 43210.'))bad.push('hq-ph');
      const em=q('hq-em').value.trim();if(!err('hq-em',!em||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)?'':'Check the email address, for example name@example.com.'))bad.push('hq-em');
      return bad};
    hq.addEventListener('submit',e=>{e.preventDefault();const btn=hq.querySelector('.hq-send');if(btn.disabled)return;
      const bad=check();if(bad.length){q(bad[0]).focus();track('enquiry_error',{form_name:'hotels_page',field:bad.map(x=>x.slice(3)).join(','),page_path:location.pathname});return}
      const lead=newLeadId(),phone=fullPhone(q('hq-cc').value,q('hq-ph').value),v=id=>q(id).value.trim();
      const hotelLines=[`Stay: ${v('hq-dest')}, ${nice(v('hq-in'))} to ${nice(v('hq-out'))}, ${guests()}`,...[...q('hq-ages').querySelectorAll('select')].map((s,k)=>`Child ${k+1} age: ${s.value}`),`Stay style: ${v('hq-style')}; meal plan: ${v('hq-meal')}; budget per room per night: ${v('hq-bud')}`];
      const trLines=[`Transfer: ${KIND[kind()]}`,`From: ${v('hq-from')}`,`To: ${v('hq-to')}`,`Date and time: ${nice(v('hq-date'))}${v('hq-time')?' '+v('hq-time'):''}`,...(kind()==='both'?[`Return: ${nice(v('hq-ret'))}${v('hq-rtime')?' '+v('hq-rtime'):''}`]:[]),...(['pickup','both'].includes(kind())&&v('hq-arr')?[`Arrival details: ${v('hq-arr')}`]:[]),...(['day','out'].includes(kind())?[`Days: ${v('hq-days')}`]:[]),`Passengers: ${n('hq-pax')}; bags: ${n('hq-bags')}; vehicle: ${v('hq-veh')}`];
      const details=[...(svc!=='transfer'?hotelLines:[]),...(svc!=='hotel'?trLines:[]),v('hq-msg')?`Notes: ${v('hq-msg')}`:''].filter(Boolean).join('\n');
      const label={hotel:'Hotel quote',transfer:'Transfer quote',both:'Hotel and transfer quote'}[svc];
      const txt=['Hello Hyderabad Holidays Co., I would like a quote.',`${label}: ${sentence()}`,`Name: ${v('hq-n')}`,`Phone: ${phone}`,details,`Ref: ${lead}`,waRef.trim()].filter(Boolean).join('\n');
      btn.disabled=true;btn.setAttribute('aria-busy','true');const lbl=btn.textContent;btn.textContent='Sending…';
      sendMail({subject:`Website enquiry: ${label}${svc!=='transfer'&&v('hq-dest')?' – '+v('hq-dest'):''}`,name:v('hq-n'),phone,email:v('hq-em'),service:label,summary:sentence(),destination:svc==='transfer'?v('hq-to'):v('hq-dest'),travellers:svc==='transfer'?`${n('hq-pax')} passengers`:guests(),details,page:'hotels.html',company:q('hq-company').value,form:'hotels_page',kind:svc,lead_id:lead})
        .then(ok=>{const out=q('hq-result');
          out.innerHTML=ok?`<div class="hq-state ok" tabindex="-1"><h3>Thank you. Your request is with us.</h3><p>We&#8217;ll send ${svc==='transfer'?'vehicle options and a quote':'hotel names, room types, meal plans and prices for your dates'} in writing. Nothing is booked until you confirm and pay.</p><p class="hq-ref">Your reference: <b>${lead}</b></p></div>`
            :`<div class="hq-state bad" tabindex="-1"><h3>Your request didn&#8217;t reach us</h3><p>Nothing was sent, and your details are still in the form. Please try again, or <a href="${WA+encodeURIComponent(txt)}" target="_blank" rel="noopener" data-hq-fallback>send the same request on WhatsApp</a>.</p></div>`;
          out.firstElementChild.focus()})
        .finally(()=>{btn.disabled=false;btn.removeAttribute('aria-busy');btn.textContent=lbl})});
    document.addEventListener('click',e=>{if(e.target.closest('[data-hq-fallback]'))track('whatsapp_fallback_click',{form_name:'hotels_page',page_path:location.pathname})});
    ages();tsync();set('hotel')}

  // ---- Contact page form (contact.html) ----
  // Service tiles change the questions (holiday, custom, hotels & transfers, group, something else); every set is only
  // hidden, so answers survive switching. Errors sit under their field (outside the label). Sent through /api/enquiry;
  // #ok shows only after the server accepts, #fail keeps the form and offers the same enquiry on WhatsApp.
  const f=$('#enq');
  if(f){const ccSel=$('#f-cc');if(ccSel&&!ccSel.options.length)ccSel.innerHTML=opt(CC);
    const SV={holiday:['Holiday package','Send my enquiry','Anything else we should know?','Hello Hyderabad Holidays Co., I would like help planning my next holiday. Please share suitable destinations and packages.'],
      custom:['Custom holiday','Let’s plan my holiday','Tell us about the trip you have in mind','Hello Hyderabad Holidays Co., I would like a holiday planned around my own ideas. Please help me with an itinerary and quote.'],
      hotel:['Hotels & transfers','Send my enquiry','Hotel style, meal plan or pickup details','Hello Hyderabad Holidays Co., I would like help arranging accommodation and transfers for my upcoming trip.'],
      group:['Group or corporate trip','Send my enquiry','Anything else about the group?','Hello Hyderabad Holidays Co., I would like a quote for a group trip.'],
      general:['General enquiry','Send my message','Your message','Hello Hyderabad Holidays Co., I would like more information about your travel services.']};
    const months=['Not decided yet'];{const d=new Date();d.setDate(1);for(let k=0;k<12;k++){months.push(d.toLocaleDateString('en-IN',{month:'long',year:'numeric'}));d.setMonth(d.getMonth()+1)}}
    f.querySelectorAll('[data-ct-month]').forEach(s=>{if(!s.options.length)s.innerHTML=opt(months)});
    f.querySelectorAll('[data-ct-budget]').forEach(s=>{if(!s.options.length)s.innerHTML=opt(['Not sure yet','Under ₹15,000','₹15,000 – ₹30,000','₹30,000 – ₹60,000','Over ₹60,000'])});
    const today=(()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)})();
    const v=id=>($('#'+id)||{}).value?.trim()||'';
    if($('#ct-t-f')){$('#ct-t-f').min=today;$('#ct-t-t').min=today;$('#ct-t-f').addEventListener('change',()=>{$('#ct-t-t').min=v('ct-t-f')||today})}
    const cur=()=>(f.querySelector('[name=ct-svc]:checked')||{}).value||'holiday';
    const err=(id,msg)=>{const el=$('#'+id),m=$('#'+id+'-e');if(!el||!m)return !msg;if(msg){el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby',id+'-e');m.textContent=msg;m.hidden=false}else{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby');m.hidden=true}return !msg};
    const svcWa=$('#ct-wa-svc'),chosen=$('#ct-chosen');
    const sync=()=>{const s=cur(),d=SV[s];f.querySelectorAll('.ct-set').forEach(x=>{x.hidden=x.dataset.ct!==s;if(x.hidden)x.querySelectorAll('.ct-err').forEach(e=>{if(!e.hidden){err(e.id.replace(/-e$/,''),'')}})});
      if(s!=='general')err('f-msg','');
      f.querySelector('.ct-send').textContent=d[1];$('#f-msg-l').innerHTML=d[2]+(s==='general'?' <span class="req" aria-hidden="true">*</span><span class="sr-only">(required)</span>':' <span class="opt">(optional)</span>');
      if(chosen)chosen.textContent=d[0];if(svcWa)svcWa.href=WA+encodeURIComponent(d[3]+waRef)};
    f.addEventListener('change',e=>{if(e.target.name==='ct-svc'){sync();track('select_content',{content_type:'contact_service',item_id:cur(),page_path:location.pathname})}});
    $('#f-msg')?.addEventListener('input',()=>{const n=$('#f-msg-n');if(n)n.textContent=v('f-msg').length.toLocaleString('en-IN')});
    let fStarted=false;
    f.addEventListener('input',e=>{if(!fStarted&&!e.target.classList.contains('hp')){fStarted=true;track('enquiry_start',{form_name:'contact_page',page_path:location.pathname})}});
    $('#ok-wa')?.addEventListener('click',()=>track('whatsapp_fallback_click',{form_name:'contact_page',page_path:location.pathname}));
    f.querySelector('[data-ct-retry]')?.addEventListener('click',()=>f.requestSubmit());
    f.addEventListener('submit',e=>{e.preventDefault();const btn=f.querySelector('.ct-send');if(btn.disabled)return;const s=cur(),d=SV[s],bad=[];
      if(s==='hotel'){const a=v('ct-t-f'),b=v('ct-t-t');
        if(!err('ct-t-c',v('ct-t-c')?'':'Tell us the city or area.'))bad.push('ct-t-c');
        if(!err('ct-t-f',!a?'Choose a date.':a<today?'The date can’t be in the past.':''))bad.push('ct-t-f');
        if(!err('ct-t-t',b&&a&&b<=a?'This must be after the first date.':''))bad.push('ct-t-t')}
      if(s==='general'&&!err('f-msg',v('f-msg')?'':'Tell us what your message is about.'))bad.push('f-msg');
      if(!err('f-name',v('f-name')?'':'Enter your name.'))bad.push('f-name');
      if(!err('f-phone',phoneOk(v('f-cc')||'+91',v('f-phone'))?'':'Enter a mobile number we can call, for example 98765 43210.'))bad.push('f-phone');
      const em=v('f-email');if(!err('f-email',!em||/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)?'':'Check the email address, for example name@example.com.'))bad.push('f-email');
      $('#ok').hidden=true;$('#fail').hidden=true;
      if(bad.length){$('#'+bad[0]).focus();track('enquiry_error',{form_name:'contact_page',field:bad.map(x=>x.replace(/^(f|ct)-/,'')).join(','),page_path:location.pathname});return}
      // what each service adds to the email, as plain lines
      const dest=s==='holiday'?v('f-dest'):s==='group'?v('ct-g-d'):s==='hotel'?v('ct-t-c'):'';
      const mRaw=s==='holiday'?v('ct-h-m'):s==='custom'?v('ct-c-m'):s==='group'?v('ct-g-m'):'',month=mRaw==='Not decided yet'?'':mRaw;
      const pax=s==='holiday'?`${v('ct-h-a')} adult(s)${v('ct-h-c')!=='0'?`, ${v('ct-h-c')} child(ren)`:''}`:s==='custom'?v('ct-c-t'):s==='group'?`Group of ${v('ct-g-s')} (${v('ct-g-k')})`:'';
      const extra=s==='holiday'?[`Budget per person: ${v('ct-h-b')}`]:s==='custom'?[v('ct-c-i')?`Places or kind of trip: ${v('ct-c-i')}`:'',`Trip length: ${v('ct-c-l')}`,`Budget per person: ${v('ct-c-b')}`]
        :s==='hotel'?[`Needs: ${(f.querySelector('[name=ct-need]:checked')||{}).value||'A hotel'}`,`Dates: ${v('ct-t-f')}${v('ct-t-t')?' to '+v('ct-t-t'):''}`]:s==='general'&&v('ct-s')?[`Subject: ${v('ct-s')}`]:[];
      const details=[...extra.filter(Boolean),v('f-msg')?`Message: ${v('f-msg')}`:''].filter(Boolean).join('\n')||'-';
      const phone=fullPhone(v('f-cc'),v('f-phone')),lead=newLeadId();
      const txt=['Hello Hyderabad Holidays Co., I have an enquiry.',`Name: ${v('f-name')}`,`Phone: ${phone}`,`Service: ${d[0]}`,dest?`Destination: ${dest}`:'',month&&month!=='Not decided yet'?`Travel month: ${month}`:'',pax?`Travellers: ${pax}`:'',details!=='-'?`Details: ${details.replace(/\n/g,'; ')}`:'',`Ref: ${lead}`,waRef.trim()].filter(Boolean).join('\n');
      const a=$('#ok-wa');if(a)a.href=WA+encodeURIComponent(txt);
      btn.disabled=true;btn.setAttribute('aria-busy','true');const lbl=btn.textContent;btn.textContent='Sending…';
      sendMail({subject:'Website enquiry: '+d[0]+(dest?' – '+dest:''),name:v('f-name'),phone,email:em,service:d[0],destination:dest||'-',...(month?{travel_month:month}:{}),...(pax?{travellers:pax}:{}),details,page:'contact.html',company:v('f-company'),form:'contact_page',kind:s,lead_id:lead})
        .then(ok=>{$('#ok').hidden=!ok;$('#fail').hidden=ok;if(ok){f.querySelectorAll('input:not([type=radio]):not(.hp),textarea').forEach(x=>{x.value=''});const n=$('#f-msg-n');if(n)n.textContent='0';const r=$('#ok-ref');if(r)r.textContent=`Your reference: ${lead}.`}$('#'+(ok?'ok':'fail')).focus()})
        .finally(()=>{btn.disabled=false;btn.removeAttribute('aria-busy');btn.textContent=lbl})});
    document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a');if(!a)return;
      if(a.hasAttribute('data-ct-email'))track('email_click',{page_path:location.pathname});
      if(a.hasAttribute('data-ct-directions'))track('directions_click',{page_path:location.pathname})});
    // Open now? Worked out from the published hours (Monday to Saturday, 10:00–19:30, India time)
    const op=$('#ct-open');
    if(op){try{const n=new Date(new Date().toLocaleString('en-US',{timeZone:'Asia/Kolkata'})),day=n.getDay(),m=n.getHours()*60+n.getMinutes(),open=day!==0&&m>=600&&m<1170;
      op.lastElementChild.textContent=open?'Open now · until 7:30 pm':`Closed now · opens ${day===6&&m>=1170||day===0?'Monday':m>=1170?'tomorrow':'today'} at 10:00 am`;op.classList.toggle('off',!open);op.hidden=false}catch(_){}}
    // "On this page": the link for the section in view is marked
    const jl=[...document.querySelectorAll('.ct-jump a')],js=jl.map(a=>document.querySelector(a.getAttribute('href')));
    if(jl.length){let raf=0;const mark=()=>{raf=0;let k=-1;js.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<innerHeight*.4)k=i});if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)k=js.length-1;
        jl.forEach((a,i)=>i===k?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))};
      addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(mark)},{passive:true});mark()}
    sync()}
  if(location.hash==='#enquire'&&!$('#enq'))openEnq('',{plan:true});

  $$('.copy').forEach(b=>b.addEventListener('click',()=>{const el=document.getElementById(b.dataset.c),t=el.textContent;
    const sel=()=>{const r=document.createRange();r.selectNodeContents(el);getSelection().removeAllRanges();getSelection().addRange(r)};
    try{navigator.clipboard.writeText(t).then(()=>b.textContent='Copied',sel)}catch(_){sel()}}));
})();
