// ---------- Tips: one-off opportunities people put your way ----------
// Each is a fresh job, so the repetition penalty never applies. They pay well, last two days,
// and build your reputation. More appear as you know more people and your name grows.
const OPPS=[
 {k:'van',loc:'retail',who:'ricky',l:'Empty the unlocked delivery van',tip:'There\'s a delivery van behind the retail park. Driver never locks it on his break.',k2:'goods',item:'Van goods',lo:80,hi:160,p:.75,att:2,ev:.15,facts:['retailcctv']},
 {k:'flat',loc:'ferndale',who:'sully',l:'Do the empty flat in North Tower',tip:'Family on the fourth floor of North Tower have gone to Lagos for a fortnight. Just saying.',cash:90,p:.7,att:2,ev:.2,facts:['burglary']},
 {k:'collect',loc:'ferndale',who:'taz',l:'Collect Taz\'s debt',tip:'Lad on the estate owes me £200. Get it off him and keep sixty.',cash:60,p:.85,att:1,ev:.1,facts:['threats'],rep:1},
 {k:'locker',loc:'station',who:'ricky',l:'Collect a bag from left luggage',tip:'Bloke I know needs a bag picked up from the station lockers. £80, no questions.',cash:80,p:.9,att:1,ev:.1,facts:['station']},
 {k:'cards',open:0,loc:'crown',who:'ricky',l:'Sit in on the back-room card game',tip:'Card game in the Crown\'s back room tonight. £50 to sit in. Half of them can\'t play.',game:1,stake:50,win:130,p:.5},
 {k:'trainers',open:1,loc:'retail',who:'bernie',l:'Lift a box of trainers for Bernie\'s buyer',tip:'I\'ve got a buyer wants a whole box of the new trainers. Bring them to me by tomorrow and it\'s £150.',deliver:{item:'Box of trainers',to:'bernie',pay:150,v:40,days:1},p:.65,att:2.5,ev:.2,facts:['retailcctv']},
 {k:'scooter',loc:'high',who:'jaz',l:'Take the delivery scooter',tip:'Some delivery rider leaves his scooter running outside the chicken shop. Every night.',k2:'goods',item:'Scooter',lo:90,hi:140,p:.7,att:2,ev:.2,facts:['highst']},
 {k:'converters',loc:'market',who:'fergal',l:'Steal catalytic converters from the market car park',tip:'Catalytic converters. I\'m paying silly money this week. There\'s a car park behind the market full of them. Bring them to the yard.',k2:'scrap',item:'Catalytic converters',lo:110,hi:170,p:.65,att:2,ev:.2,facts:['copper']},
 {k:'rolex',open:0,loc:'wine',who:'freddie',l:'Lift the Rolex at the Vine',tip:'Hugo\'s nephew is at the Vine flashing a Rolex. He\'ll be hammered by nine.',k2:'goods',item:'Watch',lo:150,hi:250,p:.6,att:2.5,ev:.25,facts:['ashbycctv']},
 {k:'fags',loc:'gate',who:'dawn',l:'Empty the cigarette lorry',tip:'Lorry full of cigarettes parked outside the dock gate till {until}. Driver\'s in the Anchor.',k2:'goods',item:'Cigarettes',lo:120,hi:220,p:.65,att:2.5,ev:.2,facts:['docks']},
 {k:'party',loc:'halls',who:'theo',l:'Supply the halls party',tip:'Massive party in halls {until}. I need ten deals and I can\'t get them myself.',cash:180,p:.75,att:2,ev:.15,facts:['ashdeal'],needSupply:3},
 {k:'boat',open:0,loc:'pier',who:'yusuf',l:'Help Yusuf with a night crossing',tip:'Got a big crossing tonight. Need a second pair of hands. £120.',cash:120,p:.8,att:1.5,ev:.15,facts:['river']}
];
export { OPPS };
