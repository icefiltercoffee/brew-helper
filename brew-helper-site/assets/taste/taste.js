/* Taste Guide: a tasting reference for working baristas (map, flavour line, note tracer).
   It reads nothing from the brew session and changes nothing in it. Styles: taste.css. */
(()=>{
'use strict';
const root=document.getElementById('taste-guide');if(!root)return;
const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];

/* ---------- content. Picks are Joseph's own words. Where the rest came from: Intelligence/Taste-Guide-Sources.md ---------- */
const go=(c)=>`<button class="link" data-go="${c}">${c}</button>`;
const how=(m,t=m)=>`<button class="link" data-how="${m}">${t}</button>`;
const PLACES={
Singapore:{lead:'A café city. What you taste here comes from the origins its roasters buy.',
 picks:[{name:'Homeground',why:'Consistently good coffee, especially the espresso blends.'}]},
Ethiopia:{lead:'Flowers and fruit. Process changes the cup as much as region does.',regions:[
 ['Yirgacheffe, washed',['Jasmine','Citrus','Bergamot'],'Mostly washed. Medium body, lively acidity.'],['Yirgacheffe, natural',['Blueberry','Strawberry'],'Syrupy body.'],['Guji',['Stone fruit','Berry'],'Stone fruit when washed. Naturals get big and wild.'],['Sidama',['Floral','Citrus'],'A touch more body than Yirgacheffe.'],['Harrar',['Winey','Spice'],'Mostly natural.']]},
Kenya:{lead:`Dark fruit on bright acidity. SL28 and SL34 trees and long washing, including ${how('Kenya 72')}, shape the classic cup.`,regions:[
 ['Nyeri',['Blackcurrant','Plum','Prune']],['Kirinyaga',['Blackcurrant','Grapefruit','Caramel']]]},
Rwanda:{lead:'Red fruit and tea, with a soft texture.',regions:[['Ruli',['Plum','Cranberry','Black tea']]]},
Burundi:{lead:'Berry-led and floral. Easy to mistake for Kenya in a blind cup.',regions:[['Rama',['Raspberry','Blackcurrant','Molasses']],['Wider Burundi',['Jasmine','Lavender']]]},
Colombia:{lead:'The south runs bright and complex. Further north turns rounder and more chocolatey.',regions:[
 ['Huila',['Dark chocolate','Red fruit','Caramel'],'Full body, bright acidity.'],['Nariño',['Citrus','Floral'],'High-grown. High acidity, light body.'],['Tolima',['Citrus','Sweet']],['Antioquia',['Chocolate','Nutty'],'Balanced, mellow acidity.']]},
Brazil:{lead:'Chocolate, nuts and body. A common base for espresso blends.',regions:[
 ['Cerrado Mineiro',['Chocolate','Nutty'],'Medium to full body.'],['Sul de Minas',['Milk chocolate','Nutty','Caramel'],'Medium acidity.'],['Mogiana',['Caramel','Red fruit','Chocolate'],'Soft acidity, sweet.']]},
Guatemala:{lead:'Volcanic valleys taste of chocolate and spice. The high, non-volcanic north-west turns fruity.',regions:[
 ['Antigua',['Chocolate','Spice'],'Full body.'],['Huehuetenango',['Berry','Apple','Citrus'],'High and non-volcanic, so brighter.'],['Atitlán',['Citrus'],'Full body with citric acidity.']]},
'Costa Rica':{lead:`Crisp and sweet. Check the bag for ${how('Honey','honey processing')}.`,regions:[
 ['Tarrazú',['Bright acidity'],'Crisp, intense, good body.'],['West Valley',['Stone fruit','Orange blossom','Toffee']]]},
Panama:{lead:'Known for Geisha. Here the variety is the main clue.',regions:[
 ['Boquete, washed Geisha',['Jasmine','Bergamot','Peach']],['Volcán, washed Geisha',['Bergamot','Jasmine','Lemon','Cocoa']]]},
Indonesia:{lead:`Deep, earthy and low in acidity. ${how('Wet-hulled','Wet hulling')} does much of that work.`,regions:[
 ['Sumatra',['Earthy','Cedar','Tobacco','Spice']],['Gayo, Aceh',['Cranberry','Citrus','Black tea'],'Lighter and higher toned.'],['Toraja, Sulawesi',['Strawberry','Dark chocolate','Walnut'],'Less earthy, creamy body.'],['Java',['Syrupy'],'Full body, mellow acidity.']]},
Mexico:{lead:'Mild, sweet and balanced, with chocolate and nut. High-grown Chiapas lots are brighter and more intense.',regions:[
 ['Chiapas',['Chocolate','Nutty','Citrus','Cherry'],'Rounder body, often the brightest'],['Oaxaca',['Caramel','Orange','Floral','Hazelnut'],'Creamy body, softer acidity'],['Veracruz',['Caramel','Red fruit','Orange','Nutty'],'Delicate, usually lower grown']]},
Honduras:{lead:'Balanced, smooth and sweet, with chocolate and caramel. The western highlands grow the most admired lots.',regions:[
 ['Copán',['Chocolate','Caramel','Citrus'],'Creamy body, delicate acidity'],['Opalaca',['Tropical fruit','Berry','Grape'],'Fine, delicate acidity'],['Montecillos',['Peach','Citrus','Stone fruit','Caramel'],'Velvety body, bright acidity'],['El Paraíso',['Citrus','Tropical fruit','Grape'],'Smooth, creamy, floral acidity']]},
'El Salvador':{lead:'Sweet, smooth and clean. Bourbon gives fruit and citrus; Pacamara is deeper, more savoury and floral.',regions:[
 ['Apaneca-Ilamatepec',['Dark chocolate','Citrus','Hazelnut','Berry'],'Sweet, syrupy to medium body'],['Santa Ana',['Dark chocolate','Floral','Hazelnut','Cedar'],'Washed lots, balanced acidity'],['Chalatenango',['Dark chocolate','Cedar','Walnut','Peach'],'Lightly syrupy; one washed lot']]},
Nicaragua:{lead:'Sweet, balanced and often full-bodied, with chocolate and stone fruit. Acidity is usually moderate.',regions:[
 ['Jinotega',['Chocolate','Floral','Caramel','Grapefruit'],'Mild to gentle acidity'],['Matagalpa',['Cocoa','Stone fruit','Jasmine','Almond'],'Full body, gentle acidity'],['Nueva Segovia',['Chocolate','Almond','Floral','Apple'],'Full body, more floral than citrus']]},
Peru:{lead:'Soft, balanced and gently bright, with nut, delicate chocolate and quiet fruit. Much of it is organic.',regions:[
 ['Cajamarca',['Dark chocolate','Hazelnut','Orange','Floral'],'Round acidity, balanced body'],['Cusco',['Chocolate','Cedar','Molasses','Floral'],'Creamy body; one washed lot'],['San Martín',['Chocolate','Nutty','Caramel'],'Medium body'],['Chanchamayo',['Chocolate','Nutty','Citrus'],'Medium body, soft and sweet']]},
Ecuador:{lead:'Specialty lots are sweet, floral and fruity. Much of the wider crop goes to instant coffee.',regions:[
 ['Loja',['Chocolate','Citrus','Peach','Jasmine'],'Very sweet, vibrant acidity'],['Pichincha',['Cocoa','Floral','Citrus','Almond'],'Light, silky body, juicy acidity'],['Zamora Chinchipe',['Peach','Grape','Jasmine','Lemon'],'Very sweet and juicy']]},
Bolivia:{lead:'Small volumes, all arabica and high grown. Chocolate, almond, orange and heavy florals are typical.',regions:[
 ['Caranavi',['Cocoa','Almond','Floral','Orange'],'Syrupy body, balanced acidity'],['Samaipata',['Chocolate','Toffee','Orange','Apple'],'Silky body']]},
Venezuela:{lead:'Sweet and balanced. Western Andean coffees lead, but most of the crop is drunk at home.',regions:[
 ['Mérida',['Floral','Orange','Caramel'],'One anaerobic washed lot']]},
Jamaica:{lead:'Round, full and low in acidity. Mist slows ripening in the Blue Mountains and gives denser beans.',regions:[
 ['Blue Mountain',['Chocolate','Orange','Floral'],'Low acidity, silky and balanced']]},
'Dominican Rep.':{lead:'Classic Caribbean cup: full body, quiet acidity, chocolate and nut. Uneven processing can add mustiness.',regions:[
 ['Cibao',['Nutty','Earthy'],'Full body, low acidity'],['Jarabacoa',['Cocoa','Nutty','Raspberry'],'Velvety; raspberry from a honey lot'],['San José de Ocoa',['Hazelnut','Caramel','Orange','Floral'],'Lightly creamy; one reviewed lot']]},
Haiti:{lead:'Low-toned, sweet and smooth, with cocoa and nut. Most of the crop is dry-processed and drunk locally.',regions:[
 ['Thiotte',['Caramel','Walnut','Pear'],'Delicate body, brisk acidity'],['Dondon',['Almond','Cocoa','Orange'],'Washed; round acidity'],['Blue Pine Forest',['Hazelnut','Cocoa','Cedar'],'Washed; velvety, gentle acidity']]},
Cuba:{lead:'About 60% arabica and 40% robusta. Traditionally roasted dark and brewed as strong, sweet espresso.',regions:[
 ['Guantánamo',['Tobacco','Spice','Hazelnut','Dark chocolate'],'One peaberry lot']]},
'Puerto Rico':{lead:'Soft, sweet Caribbean style with chocolate, nut and orange. Hurricane Maria badly damaged production in 2017.',regions:[
 ['Yauco',['Chocolate','Cedar','Berry','Orange'],'Sweet; reviewed lot had some mustiness'],['Adjuntas',['Floral','Orange','Honey','Cocoa'],'Soft, sweet acidity'],['Utuado',['Dark chocolate','Nutty','Apple'],'Brisk acidity, smooth']]},
Hawaii:{lead:'Smooth, sweet and mild. Low growing altitudes generally keep the acidity soft.',regions:[
 ['Kona',['Milk chocolate','Caramel','Floral'],'Silky body, delicate'],['Ka’u',['Floral','Stone fruit','Citrus','Chocolate'],'Richer and more complex than Kona'],['Maui',['Nutty','Caramel','Citrus'],'Smooth and approachable'],['Kauai',['Cocoa','Peach','Almond','Grapefruit'],'Soft body; one washed lot']]},
Tanzania:{lead:'Sweetly tart washed arabica with citrus, honey and dark fruit. Northern cups run brighter, southern ones softer.',regions:[
 ['Kilimanjaro',['Lemon','Berry','Floral','Nutty'],'Medium body, soft round acidity'],['Arusha',['Red fruit','Dark chocolate','Orange'],'Syrupy body, juicy acidity'],['Mbeya',['Red fruit','Floral','Honey','Dark chocolate'],'Bright acidity'],['Ruvuma',['Blackcurrant','Citrus','Peach','Honey'],'Lively acidity, smooth body']]},
Uganda:{lead:'Mostly robusta, nutty and chocolatey with spice. Mountain arabica is fruitier, with citrus and chocolate.',regions:[
 ['Mount Elgon',['Winey','Citrus','Raisin','Dark chocolate'],'Washed arabica, syrupy body'],['Rwenzori',['Dried fruit','Peach','Lemon','Chocolate'],'Often natural, full syrupy body'],['West Nile',['Orange','Floral','Caramel','Chocolate'],'Arabica, juicy body, spicy finish'],['Lake Victoria Crescent',['Tropical fruit','Floral','Chocolate','Caramel'],'Robusta, nutty with a spicy finish']]},
'Dem. Rep. Congo':{lead:'Kivu and Ituri arabica is sweet, citrusy and fruity. Robusta also grows here, often nutty and cocoa-like.',regions:[
 ['Ituri',['Blackcurrant','Grapefruit','Prune','Sugarcane'],'Balanced body and acidity'],['North Kivu',['Tropical fruit','Lemon','Honey','Blackberry'],'Medium body, citrus acidity'],['South Kivu',['Floral','Orange','Apple','Caramel'],'Brisk acidity'],['Ruzizi',['Lemon','Tropical fruit','Melon'],'Medium body']]},
Malawi:{lead:'Soft, balanced washed arabica, with stone fruit and chocolate in the north and spice further south.',regions:[
 ['Misuku Hills',['Caramel','Raisin','Citrus','Chocolate'],'Sweet, medium to tart acidity'],['Phoka Hills',['Peach','Red fruit','Toffee','Milk chocolate'],'Washed, juicy'],['Zomba',['Cedar','Cocoa','Spice'],'Lightly syrupy, soft acidity']]},
Zambia:{lead:'Clean, balanced washed arabica with citrus fruit, cocoa and caramel. Body is medium to full.',regions:[
 ['Northern Province',['Cocoa','Caramel','Hazelnut','Grapefruit'],'Hazelnut and grapefruit from naturals']]},
Zimbabwe:{lead:'Balanced, medium-bodied arabica from the Eastern Highlands, with bright berry or citrus acidity and chocolate.',regions:[
 ['Chipinge',['Cherry','Strawberry','Chocolate','Nutty'],'Washed, light silky body in one lot'],['Honde Valley',['Red fruit','Cranberry'],'Rounded body, bright acidity']]},
Cameroon:{lead:'Mostly robusta, full-bodied and nutty. Washed highland arabica from the north-west shows berry and chocolate.',regions:[
 ['Oku',['Blackberry','Cocoa','Caramel','Lemon'],'Fully washed arabica'],['Boyo',['Dark chocolate','Red fruit'],'Washed arabica, good body']]},
"Côte d'Ivoire":{lead:'Mainly robusta: heavy body, low acidity, with cocoa, nutty and earthy flavours.'},
Madagascar:{lead:'Mostly robusta, smoother than most. Scarce highland arabica can show hazelnut, lime and chocolate.'},
Angola:{lead:'Mainly robusta, described as earthy, with chocolate and hazelnut, and smoother than most robusta.'},
Guinea:{lead:'Almost all robusta, earthy and bittersweet. Ziama-Macenta robusta is sweeter, brighter and less bitter.'},
Togo:{lead:'Mainly robusta, much of it the old Niaouli type: bold, earthy and low in acidity.'},
'Sierra Leone':{lead:'Mainly robusta, full-bodied with chocolate and citrus. Rare native stenophylla tastes closer to good arabica.'},
Liberia:{lead:'Mostly robusta, though known for liberica. The cup is described as bold, woody and slightly smoky.'},
'Central African Rep.':{lead:'A small robusta producer whose output has fallen sharply. No reliable published tasting notes were found.'},
Gabon:{lead:'A tiny robusta producer, with revival work in Haut-Ogooué. No reliable published tasting notes were found.'},
Ghana:{lead:'Mainly low-grown robusta: full body, low acidity and earthy, with chocolate and peanut butter.'},
Nigeria:{lead:'Mostly robusta. Highland arabica from Taraba and Cross River is scarce and has no settled flavour profile.'},
Mozambique:{lead:'Small, young arabica origin, sweet and balanced with soft citrus. Native racemosa also grows, tasting herbal and bittersweet.',regions:[
 ['Gorongosa',['Walnut','Lemon','Toast'],'Sweet, balanced, soft citrus acidity']]},
'S. Sudan':{lead:'Mostly known for robusta: aromatic and mild, with woody flavours and a balanced body.',regions:[
 ['Yei',['Cereal','Woody'],'Wet-processed robusta, silky body']]},
Yemen:{lead:'Sun-dried in the whole fruit: winey, spiced and full-bodied, with dried fruit, chocolate and some rustic earth.',regions:[
 ['Haraaz',['Blackcurrant','Spice','Dark chocolate','Floral'],'Full body, natural process'],['Bani Matar (Matari)',['Date','Spice','Tobacco','Cocoa'],'Rustic, deeply bittersweet']]},
India:{lead:'Shade-grown arabica is sweet, clean and gentle in acidity; India also grows highly regarded washed robusta.',regions:[
 ['Chikmagalur',['Grapefruit','Citrus','Floral','Winey'],'Bright Sln 9 estate lot'],['Coorg',['Orange','Nutty','Cedar','Chocolate'],'Medium body, low acidity'],['Malabar coast (monsooned)',['Tobacco','Dark chocolate','Earthy','Spice'],'Heavy body, monsooned after drying']]},
Vietnam:{lead:'About 95% robusta; the small arabica crop from the Da Lat highlands is mild, sweet and chocolatey.',regions:[
 ['Da Lat (Cau Dat)',['Dark chocolate','Hazelnut','Peach','Apple'],'Arabica, gentle to medium acidity']]},
Laos:{lead:'Mostly robusta by volume; the arabica is mild, low in acidity and tea-like, with walnut and cocoa.',regions:[
 ['Bolaven Plateau (Paksong)',['Walnut','Caramel','Cocoa','Tobacco'],'Mild body, washed arabica']]},
Thailand:{lead:'Northern highland arabica: sweet and cocoa-led with citrus, shaped strongly by honey and natural processing.',regions:[
 ['Doi Chang, Chiang Rai',['Dark chocolate','Orange','Strawberry','Honey'],'Tasted as espresso'],['Doi Pangkhon, Chiang Rai',['Toffee','Cocoa','Apple'],'Washed; naturals are spicier'],['Chiang Mai',['Cocoa','Citrus','Floral'],'Gentle acidity, black honey process']]},
Myanmar:{lead:'Shan State naturals are sweet, syrupy and berry-led; washed lots are brighter and more floral.',regions:[
 ['Ywangan, Shan State',['Berry','Citrus','Floral','Chocolate'],'Creamy to syrupy; natural and washed']]},
China:{lead:'Mostly Catimor arabica: cocoa, nut and caramel are common, but variety and processing change the cup greatly.',regions:[
 ['Baoshan',['Dark chocolate','Cherry','Almond','Grapefruit'],'Washed Geisha; full, syrupy body'],['Lincang',['Dark chocolate','Lemon','Almond'],'Honey-process Catimor, tasted as espresso']]},
Philippines:{lead:'Grows arabica, robusta, liberica and excelsa; highland arabica is fruity with cocoa, while liberica barako is bold.',regions:[
 ['Benguet',['Cocoa','Tropical fruit','Citrus','Cedar'],'Syrupy; often anaerobic or natural'],['Davao del Sur',['Almond','Toffee','Lemon','Cedar'],'Brisk acidity, honey process'],['Sultan Kudarat',['Nutty','Caramel','Cocoa'],'Medium-roast arabica'],['Batangas (barako)',['Berry','Chocolate','Floral','Spice'],'Liberica']]},
'Timor-Leste':{lead:'Mostly washed arabica, including the local Timor Hybrid: brighter and lighter-bodied than Indonesia’s wet-hulled coffees.',regions:[
 ['Ermera (Letefoho)',['Apple','Floral','Milk chocolate'],'Clean, washed'],['Ermera (Aifu)',['Molasses','Tobacco'],'Low acidity, broad and deep'],['Maubisse, Ainaro',['Dark chocolate','Cedar'],'Rich body, washed']]},
'Papua New Guinea':{lead:'Sits between earthy Sumatra and clean washed coffees: sweet, softly fruity and floral, usually with gentle acidity.',regions:[
 ['Eastern Highlands',['Plum','Floral','Chocolate','Hazelnut'],'Gentle, round acidity; washed'],['Western Highlands',['Orange','Caramel','Cocoa','Cedar'],'Washed estate lots, satiny body'],['Jiwaka',['Tropical fruit','Cocoa','Spice','Molasses'],'Natural process, silky body']]},
Malaysia:{lead:'Mostly liberica, about 87%, with little arabica: dense, sweet, low in brightness, often recalling jackfruit.',regions:[
 ['Johor',['Jackfruit','Banana','Spice','Tobacco'],'Liberica; full body, natural process']]},
Cambodia:{lead:'A small, mostly robusta crop centred on Mondulkiri; no reliable regional tasting notes were found.'},
'Sri Lanka':{lead:'A small origin rebuilding its arabica; one exporter’s coffee is called smooth and chocolatey, little else is documented.'},
Nepal:{lead:'Small highland arabica crop: clean, gentle and almost tea-like when washed, fruitier when fermented as a natural.',regions:[
 ['Nuwakot',['Dark chocolate','Almond','Plum','Floral'],'Light and crisp, satiny body'],['Sindupalchowk',['Stone fruit','Apple','Floral'],'Washed, tea-like finish'],['Taplejung',['Cranberry','Citrus','Papaya'],'Creamy, anaerobic natural'],['Kavre',['Raisin','Tropical fruit','Vanilla','Citrus'],'Dense and sweet, anaerobic natural']]},
Taiwan:{lead:'Tiny, costly arabica crop: sweet, floral and nutty, with a smooth, often syrupy body.',regions:[
 ['Alishan, Chiayi',['Floral','Honey','Dark chocolate','Hazelnut'],'Plush to syrupy body'],['Gukeng, Yunlin',['Floral','Melon','Citrus','Hazelnut'],'Washed Typica, satiny body'],['Nantou',['Strawberry','Cocoa','Almond'],'Natural Typica, silky body']]}
};
// Map names that differ from the everyday name. Hawaii has a pin only: the outline is the whole United States.
const TITLE={'Dem. Rep. Congo':'DR Congo','Dominican Rep.':'Dominican Republic','Central African Rep.':'Central African Republic','S. Sudan':'South Sudan','China':'China (Yunnan)'},title=n=>TITLE[n]||n;
const METHODS={
Washed:{lead:'Fruit comes off before drying, so the bean speaks for itself.',
 taste:'Acidity first, then separate, easy-to-name notes and a clean finish.',notes:['Citrus','Jasmine','Bergamot'],shift:[['More','Clarity'],['More','Floral notes'],['Less','Body']],fault:'Vinegar or rotting fruit points to fermentation that ran too long.'},
'Kenya 72':{lead:'A washed process with a longer clock. The 72 is the total hours of fermentation.',
 taste:'Sharp, sparkling acidity, dark berry and a very clean finish. It should not taste funky.',notes:['Blackcurrant','Grapefruit','Plum'],shift:[['More','Clarity'],['More','Bright acidity'],['Less','Ferment flavour']],fault:'Vinegar or compost means the long ferment got away from them.'},
Honey:{lead:'Skin off, sticky mucilage left on to dry. No honey is added.',
 taste:'Round sweetness, with more body than washed and cleaner fruit than natural.',notes:['Caramel','Stone fruit'],shift:[['More','Sweetness'],['More','Body']],fault:'Sticky beans dry unevenly. Look for ferment in some cups and not others.'},
Natural:{lead:'The whole cherry dries around the bean.',
 taste:'Ripe berry up front, heavier texture and notes that blend together.',notes:['Blueberry','Strawberry','Winey'],shift:[['More','Sweetness'],['More','Body'],['Less','Clarity']],fault:'Boozy, vinegar or compost notes point to slow or uneven drying.'},
'Wet-hulled':{lead:'Indonesia’s giling basah. Parchment comes off while the bean is still wet.',
 taste:'Low acidity, heavy body and savoury depth.',notes:['Earthy','Cedar','Tobacco'],shift:[['More','Body'],['Less','Acidity']],fault:'Musty or mouldy is a defect. Earthy should still taste clean.'},
Anaerobic:{lead:'Fermented in a sealed tank without oxygen, then finished as a washed, honey or natural.',
 taste:'Loud aroma, dense tropical fruit and a winey edge.',notes:['Tropical fruit','Winey'],shift:[['More','Sweetness'],['More','Body and juiciness'],['Less','Clarity']],fault:'Boozy or solvent-like. Brewing too hot makes it worse.'},
'Carbonic maceration':{lead:'Borrowed from wine. Whole cherries ferment inside a tank filled with carbon dioxide.',
 taste:'Vivid red fruit and wine-like aroma. Often cleaner than other anaerobics.',notes:['Winey','Strawberry','Tropical fruit'],shift:[['More','Fruit aroma'],['More','Juiciness'],['Less','Clarity than washed']],fault:'Tips into boozy fast. Use cooler water and gentle pours.'},
'Nitro washed':{lead:'A trade name with no agreed definition. The closest match is a washed coffee fermented under nitrogen.',
 taste:'Expect a washed cup, sometimes with a light red or tropical fruit lift.',notes:['Citrus','Tropical fruit'],shift:[['More','Clarity'],['Less','Body']],fault:'Any heavy booze here is a warning, since the washed base should stay clean.'},
'Thermal shock':{lead:'After fermentation the beans get a hot rinse, then a cold one.',
 taste:'Candy-like tropical fruit that stays surprisingly clean.',notes:['Candy','Tropical fruit'],shift:[['More','Sweetness'],['More','Juiciness'],['More','Floral notes']],fault:'Can taste perfumed or one-note. Check the finish for real coffee sweetness.'},
'Co-ferment':{lead:'Fruit, spice or another ingredient ferments with the coffee at the farm.',
 taste:'One very obvious fruit, often exactly the one that was added.',notes:['Strawberry','Tropical fruit','Candy'],shift:[['More','Aroma'],['More','Sweetness'],['Less','Origin character']],fault:'Boozy, or fruit that smells huge and tastes hollow.'}
};
const ALIAS={floral:'Jasmine','orange blossom':'Jasmine',orange:'Citrus',lavender:'Jasmine',lemon:'Citrus',grapefruit:'Citrus','bright acidity':'Citrus','stone fruit':'Peach',plum:'Peach',berry:'Red berry',nuts:'Nutty',almond:'Nutty',hazelnut:'Nutty','red fruit':'Red berry',strawberry:'Red berry',raspberry:'Red berry',cranberry:'Red berry','dark chocolate':'Chocolate','milk chocolate':'Chocolate',cocoa:'Chocolate',walnut:'Nutty',toffee:'Caramel',molasses:'Caramel',cedar:'Earthy',tobacco:'Earthy',candy:'Candy-like fruit',ferment:'Boozy',funky:'Boozy',sour:'Vinegar',ashy:'Ash',cardboard:'Papery'};
// cause: [strength, kind, [title, reason], link kind, link target]
const STRONG='Strong clue',MAYBE='Possible',RULE='Rule out';
const NOTES={
Jasmine:{c:'#DA0D68',why:[[STRONG,'Variety',['Geisha','Jasmine with bergamot is its signature.'],'go','Panama'],[STRONG,'Origin',['Ethiopia, washed','Yirgacheffe above all.'],'go','Ethiopia'],[MAYBE,'Process',['Washed','Keeps delicate notes easy to find.'],'how','Washed']],ask:'Is there bergamot too? Read the variety on the bag. Geisha and Ethiopian coffees overlap here.'},
Bergamot:{c:'#C2708F',why:[[STRONG,'Variety',['Geisha','Look for jasmine and peach beside it.'],'go','Panama'],[STRONG,'Origin',['Ethiopia, washed','A classic Yirgacheffe note.'],'go','Ethiopia']],ask:'Let it cool. Peach beside the bergamot leans towards Geisha.'},
Blackcurrant:{c:'#6B2D5C',why:[[STRONG,'Origin and variety',['Kenya, SL28 or SL34','Common in Nyeri and Kirinyaga lots.'],'go','Kenya'],[MAYBE,'Process',['Kenya 72','Helps keep it clean and bright. It has not been shown to create the note.'],'how','Kenya 72'],[MAYBE,'Origin',['Burundi','Can show it with raspberry.'],'go','Burundi']],ask:'Look for grapefruit and a slight savoury edge. Both push you towards Kenya.'},
Blueberry:{c:'#4C5B9B',why:[[STRONG,'Process',['Natural','The fruit dried on the bean.'],'how','Natural'],[STRONG,'Origin',['Ethiopia, natural','Classic in natural Yirgacheffe.'],'go','Ethiopia']],ask:'Feel the body. Syrupy supports natural.'},
'Red berry':{c:'#DA1D23',why:[[STRONG,'Process',['Natural','Ripe strawberry with heavier body.'],'how','Natural'],[MAYBE,'Process',['Carbonic maceration','Berry with a wine-like aroma.'],'how','Carbonic maceration'],[MAYBE,'Origin',['Burundi','Raspberry in a cleaner cup.'],'go','Burundi'],[MAYBE,'Process',['Co-ferment','One huge, obvious fruit.'],'how','Co-ferment']],ask:'Is it ripe, winey or artificial? That separates natural, carbonic and co-ferment.'},
Citrus:{c:'#E8A317',why:[[STRONG,'Process',['Washed','Acidity comes through clearly.'],'how','Washed'],[MAYBE,'Origin',['Colombia, Nariño','High-grown with high acidity.'],'go','Colombia'],[MAYBE,'Origin',['Kenya','Usually grapefruit, with dark berry.'],'go','Kenya'],[RULE,'Brewing',['Under-extraction','Sharp, hollow and short, with no sweetness.']]],ask:'Is there sweetness behind it? Yes means coffee acidity. No means grind finer.'},
Peach:{c:'#EE9A6B',why:[[STRONG,'Variety',['Geisha','With jasmine and bergamot.'],'go','Panama'],[MAYBE,'Origin',['Ethiopia, Guji','Washed Guji leans to stone fruit.'],'go','Ethiopia'],[MAYBE,'Origin',['Costa Rica, West Valley','With orange blossom and toffee.'],'go','Costa Rica']],ask:'Floral and light suggests Geisha or Guji. Toffee suggests Costa Rica.'},
'Black tea':{c:'#8A5A3B',why:[[MAYBE,'Origin',['Rwanda','With plum and cranberry.'],'go','Rwanda'],[MAYBE,'Origin',['Indonesia, Gayo','The lighter side of Sumatra.'],'go','Indonesia'],[RULE,'Brewing',['Over-agitation or grind too fine','Turns pleasant tea into a dry, rough tongue.']]],ask:'Does it dry your tongue? If so, pour more gently before you blame the bean.'},
Chocolate:{c:'#5B3A29',why:[[STRONG,'Origin',['Brazil','With nuts and full body.'],'go','Brazil'],[STRONG,'Roast',['Medium to dark roast','Roasting builds chocolate and lowers acidity.']],[MAYBE,'Origin',['Guatemala, Antigua','With spice.'],'go','Guatemala'],[MAYBE,'Origin',['Colombia, Huila','With red fruit and brighter acidity.'],'go','Colombia']],ask:'What sits beside it? Nuts, spice or red fruit picks the country.'},
Nutty:{c:'#A87B64',why:[[STRONG,'Origin',['Brazil','Cerrado and Sul de Minas.'],'go','Brazil'],[MAYBE,'Origin',['Colombia, Antioquia','Balanced with mellow acidity.'],'go','Colombia'],[RULE,'Roast',['Under-developed roast','Reads as raw peanut or flat grain.']]],ask:'Is it sweet like almond or raw like peanut skin? Raw points to the roast.'},
Caramel:{c:'#D28A3C',why:[[STRONG,'Roast',['Medium roast','Sugars browned but not burnt.']],[MAYBE,'Process',['Honey','Round sweetness and body.'],'how','Honey'],[MAYBE,'Origin',['Colombia, Huila','With red fruit.'],'go','Colombia'],[MAYBE,'Origin',['Brazil, Mogiana','With chocolate.'],'go','Brazil']],ask:'Check acidity. Bright points to Colombia, soft to Brazil.'},
'Tropical fruit':{c:'#F0A830',why:[[STRONG,'Process',['Anaerobic','Dense, loud and winey.'],'how','Anaerobic'],[STRONG,'Process',['Thermal shock','Candy-like but clean.'],'how','Thermal shock'],[MAYBE,'Process',['Co-ferment','One fruit dominates.'],'how','Co-ferment']],ask:'Funky, clean or single-fruit? Match it to the three above in that order.'},
'Candy-like fruit':{c:'#E56A8D',why:[[STRONG,'Process',['Thermal shock','Tropical, sweet and tidy.'],'how','Thermal shock'],[STRONG,'Process',['Co-ferment','Tastes like the fruit that was added.'],'how','Co-ferment']],ask:'Ask the roaster whether fruit went into the tank.'},
Winey:{c:'#7A2438',why:[[STRONG,'Process',['Carbonic maceration','The winemaking method itself.'],'how','Carbonic maceration'],[STRONG,'Process',['Natural','More so in Ethiopia’s Harrar.'],'how','Natural'],[MAYBE,'Process',['Anaerobic','With heavier funk.'],'how','Anaerobic']],ask:'Follow the finish. Clean is a style. Hot or sour is a fault.'},
Boozy:{c:'#EBB40D',why:[[STRONG,'Process',['Anaerobic','Its most common failure.'],'how','Anaerobic'],[STRONG,'Process',['Carbonic maceration','Fragile, so it tips over quickly.'],'how','Carbonic maceration'],[MAYBE,'Process',['Natural','Slow or uneven drying.'],'how','Natural'],[RULE,'Brewing',['Water too hot or too long a brew','Pushes ferment forward.']]],ask:'Brew again cooler, at 88 to 91°C. If the booze stays, it is in the bean.'},
Vinegar:{c:'#C9B42B',why:[[STRONG,'Fault',['Over-fermentation','Often with rotting fruit or compost, and cup to cup it varies.']],[RULE,'Brewing',['Under-extraction','Sour and hollow, but clean and the same in every cup.']]],ask:'Brew it one step finer. Under-extraction improves. A ferment fault does not.'},
Earthy:{c:'#7A6A45',why:[[STRONG,'Process',['Wet-hulled','The main reason Sumatra tastes this way.'],'how','Wet-hulled'],[STRONG,'Origin',['Indonesia, Sumatra','Low acidity, heavy body.'],'go','Indonesia'],[RULE,'Fault',['Damp storage or mould','Musty, stale and flat.']]],ask:'If it isn’t Indonesian, suspect storage or drying.'},
Grassy:{c:'#5F8A3A',why:[[STRONG,'Roast',['Under-developed roast','The bean’s raw side was never roasted out.']],[MAYBE,'Fault',['Unripe cherries','Often with a rough, dry finish.']]],ask:'Taste another coffee from the same roast day. If both are grassy, it’s the roast.'},
Ash:{c:'#6E6A66',why:[[STRONG,'Roast',['Dark roast','Origin character is mostly gone.']],[RULE,'Brewing',['Over-extraction','Dark roasts give up flavour fast.']]],ask:'Brew it at 88 to 90°C, coarser and shorter. If ash stays, it’s the roast.'},
Papery:{c:'#B9AD98',why:[[STRONG,'Age',['Past its peak','Common after 30 days off roast.']],[STRONG,'Brewing',['Unrinsed filter','The easiest one to fix.']]],ask:'Rinse the paper well and brew again. If it stays, check the roast date.'}
};

// Label positions on the outline map.
const PINS={"Singapore":[1515.5,511.3],"Ethiopia":[1155.1,468.6],"Kenya":[1148.9,518.1],"Rwanda":[1105,532.2],"Burundi":[1104.9,541.8],"Colombia":[530.9,494.3],"Brazil":[663,590.7],"Guatemala":[443.5,420.3],"Costa Rica":[474.6,456.3],"Panama":[495,465.4],"Indonesia":[1569.4,529.6],"Mexico":[387.5,366],"Honduras":[463.2,424.7],"El Salvador":[450,431.6],"Nicaragua":[470.6,437.4],"Peru":[527.9,578.8],"Ecuador":[503.5,529.3],"Bolivia":[585.1,627.5],"Venezuela":[572.3,474.2],"Jamaica":[516.9,403.2],"Dominican Rep.":[554.8,398.4],"Haiti":[542.9,398.2],"Cuba":[511.3,380.8],"Puerto Rico":[576.2,402.7],"Hawaii":[89.2,386.1],"Tanzania":[1131.9,560.3],"Uganda":[1118.7,511.8],"Dem. Rep. Congo":[1070.1,538.5],"Malawi":[1128.3,605],"Zambia":[1092.4,606.5],"Zimbabwe":[1103,642.3],"Cameroon":[1009.6,483.4],"Côte d'Ivoire":[908.2,470.9],"Madagascar":[1194.8,644.6],"Angola":[1036.2,599.3],"Guinea":[878.8,452.9],"Togo":[944.4,465.2],"Sierra Leone":[873.9,464.9],"Liberia":[887.3,478.5],"Central African Rep.":[1052.5,477.8],"Gabon":[1004.4,523.8],"Ghana":[932.3,468.9],"Nigeria":[983.9,458.3],"Mozambique":[1134.4,631],"S. Sudan":[1106.7,473],"Yemen":[1200.6,417.5],"India":[1371.1,372.8],"Vietnam":[1536,440],"Laos":[1506.9,401],"Thailand":[1494.4,422.6],"Myanmar":[1464.6,383.4],"China":[1494,349],"Philippines":[1606.1,417.4],"Timor-Leste":[1636.1,576.7],"Papua New Guinea":[1738.6,562.5],"Malaysia":[1508,493],"Cambodia":[1517.8,438.2],"Sri Lanka":[1386.2,471.1],"Nepal":[1389.8,337.9],"Taiwan":[1594.7,367]};
const BOXES={"belt":[50,320,1773.6,694],"americas":[352.5,336,747.2,687.5],"africa":[838.9,391.2,1238.9,669.6],"asia":[1165.6,307.9,1773.6,603.6]};


const key=n=>ALIAS[n.toLowerCase()]||n;
const chip=n=>NOTES[key(n)]?`<button class="note" data-note="${key(n)}">${n}</button>`:`<span class="note">${n}</span>`;
const link=(kind,v,t=v)=>`<button class="link" data-${kind}="${v}">${t}</button>`;

/* tabs */
const tabs=['map','processing','notes'];
const show=t=>{for(const x of tabs){$(`#tg-${x}-view`).hidden=x!==t;const b=$(`#tg-t-${x}`);b.setAttribute('aria-selected',x===t);b.tabIndex=x===t?0:-1}if(t==='map')place()};
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const visit=t=>{show(t);root.scrollIntoView({behavior:calm()?'auto':'smooth',block:'start'})};
$$('[role=tab]').forEach((b,i)=>{b.onclick=()=>show(tabs[i]);b.onkeydown=e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){const n=(i+d+3)%3;show(tabs[n]);$(`#tg-t-${tabs[n]}`).focus()}}});

/* map */
const map=$('#tg-map'),land=$('#tg-land'),tip=$('#tg-tip');let v={k:1,x:0,y:0},country='Singapore',box='',raf=0;
// Country outlines are heavy, so they load only as the section comes near.
function outlines(){const s=document.createElement('script');s.src='assets/taste/world.js';s.onload=()=>{land.innerHTML=window.BH_WORLD.map(c=>`<path d="${c.d}" data-c="${c.n}" class="${PLACES[c.n]&&!PLACES[c.n].picks?'has':''}"/>`).join('');light()};
 s.onerror=()=>{tip.textContent='The map did not load. Use the country names, or refresh.';tip.hidden=false;tip.style.left='18px';tip.style.top='72px'};document.head.append(s)}
const light=()=>$$('#tg-land path').forEach(p=>p.classList.toggle('tg-on',p.dataset.c===country));
if('IntersectionObserver'in window){const near=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){near.disconnect();outlines()}},{rootMargin:'1200px'});near.observe(root)}else outlines();
$('#tg-pins').innerHTML=Object.keys(PLACES).map(n=>`<div class="pin ${PLACES[n].picks?'cafe':''}" data-p="${n}"><i></i><button>${title(n)}</button></div>`).join('');
const pins=$$('.pin');
function place(){const w=map.clientWidth,h=map.clientHeight;if(!w)return;
 v.x=Math.min(w*.5,Math.max(w*.5-2000*v.k,v.x));v.y=Math.min(h*.5,Math.max(h*.5-1040*v.k,v.y));
 land.setAttribute('transform',`translate(${v.x} ${v.y}) scale(${v.k})`);
 const used=pins.map(p=>{const[a,b]=PINS[p.dataset.p];return[a*v.k+v.x,b*v.k+v.y,4,4,p]});
 used.push([w-37,h-61,29,58]); // the zoom buttons
 for(const p of [...pins].sort((a,b)=>(b.dataset.p===country)-(a.dataset.p===country))){
  const n=p.dataset.p,[px,py]=PINS[n],x=px*v.k+v.x,y=py*v.k+v.y,b=p.lastChild;p.style.transform=`translate(${x}px,${y}px)`;p.classList.remove('tuck');
  const W=b.offsetWidth/2+3,H=b.offsetHeight/2+3,opts=[[0,-26],[W+12,0],[-W-12,0],[0,26],[W+8,26],[-W-8,26],[W+8,-26],[-W-8,-26],[W+8,40],[-W-8,40],[-W-8,-42],[W+8,-42]];
  const o=opts.find(([a,c])=>x+a-W>0&&x+a+W<w&&y+c-H>62&&!used.some(u=>u[4]!==p&&Math.abs(u[0]-x-a)<u[2]+W&&Math.abs(u[1]-y-c)<u[3]+H));
  if(o){b.style.left=o[0]+'px';b.style.top=o[1]+'px';used.push([x+o[0],y+o[1],W,H])}else p.classList.add('tuck');
 }}
const fitBox=b=>{const[x0,y0,x1,y1]=BOXES[b],w=map.clientWidth,h=map.clientHeight,k=Math.min(w/(x1-x0),(h-60)/(y1-y0));return{k,x:w/2-k*(x0+x1)/2,y:h/2+16-k*(y0+y1)/2}};
function fly(t){cancelAnimationFrame(raf);const a={...v},s=performance.now();if(calm()){v=t;return place()}
 const f=now=>{const p=Math.min(1,(now-s)/500),e=1-(1-p)**3;v={k:a.k+(t.k-a.k)*e,x:a.x+(t.x-a.x)*e,y:a.y+(t.y-a.y)*e};place();if(p<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
const mark=b=>{box=b;$$('[data-box]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.box===b))};
$$('[data-box]').forEach(b=>b.onclick=()=>{mark(b.dataset.box);fly(fitBox(box))});
$$('[data-z]').forEach(b=>b.onclick=()=>{const w=map.clientWidth/2,h=map.clientHeight/2,k=Math.min(9,Math.max(.3,v.k*b.dataset.z)),r=k/v.k;mark('');fly({k,x:w-(w-v.x)*r,y:h-(h-v.y)*r})});
let hold=null,moved=0;
map.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;cancelAnimationFrame(raf);hold=[e.clientX,e.clientY,v.x,v.y];moved=0});
addEventListener('pointermove',e=>{if(!hold)return;const a=e.clientX-hold[0],b=e.clientY-hold[1];moved=Math.max(moved,Math.hypot(a,b));if(moved>5){map.classList.add('tg-drag');v.x=hold[2]+a;v.y=hold[3]+b;place();mark('')}});
const drop=()=>{hold=null;map.classList.remove('tg-drag')};addEventListener('pointerup',drop);addEventListener('pointercancel',drop);
// A dot whose name is hidden still opens its country, even a small island.
map.addEventListener('click',e=>{if(e.target.closest('button')||moved>5)return;const r=map.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
 const near=Object.keys(PINS).map(n=>[n,Math.hypot(PINS[n][0]*v.k+v.x-x,PINS[n][1]*v.k+v.y-y)]).sort((a,b)=>a[1]-b[1])[0],n=near[1]<=16?near[0]:e.target.dataset?.c;if(n)pick(n)});
map.addEventListener('mousemove',e=>{const n=e.target.dataset?.c;tip.hidden=!n||!!hold;if(n){const r=map.getBoundingClientRect();tip.textContent=title(n);tip.style.left=Math.min(e.clientX-r.left+14,r.width-tip.offsetWidth-8)+'px';tip.style.top=e.clientY-r.top+16+'px'}});
map.addEventListener('mouseleave',()=>tip.hidden=true);
pins.forEach(p=>p.lastChild.onclick=()=>pick(p.dataset.p));
function pick(n){country=n;const c=PLACES[n];
 light();pins.forEach(p=>p.classList.toggle('tg-on',p.dataset.p===n));
 $('#tg-panel').innerHTML=`<h3>${title(n)}</h3>`+(c?`<p class="soft">${c.lead}</p>`:`<p class="soft">No flavours or café picks here yet.</p>`)
 +(c?.picks?`<section><h4>Joseph’s picks</h4>${c.picks.map(p=>`<div class="pick"><b>${p.name}</b><p>${p.why}</p></div>`).join('')}</section>`:'')
 +(c?.regions?`<section><h4 style="margin-bottom:10px">Flavours by region</h4>${c.regions.map(r=>`<div class="tg-row"><h4>${r[0]}</h4>${r[2]?`<p class="small">${r[2]}</p>`:''}<div class="notes">${r[1].map(chip).join('')}</div></div>`).join('')}</section>`:'')
 +(c&&!c.picks?`<section class="tg-row"><h4>Roasters and cafés</h4><p class="small">Joseph’s picks coming.</p></section>`:'');
 $('#tg-panel').scrollTop=0;
 if(PINS[n]&&map.clientWidth){const x=PINS[n][0]*v.k+v.x,y=PINS[n][1]*v.k+v.y,w=map.clientWidth,h=map.clientHeight;if(x<30||x>w-30||y<70||y>h-30){mark('');fly({k:v.k,x:v.x+w/2-x,y:v.y+h/2-y});return}}
 place()}

/* processing */
// c colour, r stops in order, end what lands in the cup
const X={
'Natural':{c:'#C2332F',r:['on','dry','no','fruit'],end:'Ripe berry, heavy'},
'Carbonic maceration':{c:'#7C2148',r:['on','co2','no','fruit'],end:'Red fruit, wine'},
'Anaerobic':{c:'#DC5F1E',r:['on','seal','no','fruit'],end:'Tropical, funky'},
'Co-ferment':{c:'#D43A84',r:['off','add','no','sticky'],end:'One loud fruit'},
'Thermal shock':{c:'#E88BA0',r:['off','seal2','shock','parch'],end:'Candy, tropical'},
'Nitro washed':{c:'#6E9CC4',r:['off','n2','wash','parch'],end:'Clean, light lift'},
'Kenya 72':{c:'#4B2A6B',r:['off','h72','wash','parch'],end:'Dark berry, sparkling'},
'Washed':{c:'#2E8C99',r:['off','open','wash','parch'],end:'Citrus, floral, clean'},
'Honey':{c:'#E3A41F',r:['off','dry2','no2','muc'],end:'Caramel, round'},
'Wet-hulled':{c:'#66683A',r:['off','dry2','hull','bare'],end:'Earthy, deep'}};
const K=Object.keys(X);
const S={on:['Skin on','Fruit sugars stay against the bean. Sweetness and body start here.'],off:['Skin off','Most of the fruit leaves. A cleaner start.'],
dry:['No tank','It ferments inside the drying fruit instead. Ripe berry.'],co2:['CO₂ tank','Whole cherries ferment from the inside. Red fruit and wine.'],seal:['Sealed tank','No oxygen. Tropical, winey and at risk of boozy.'],add:['Fruit added','Another ingredient ferments with it. One loud, obvious fruit.'],seal2:['Sealed tank','No oxygen. Builds the tropical fruit.'],n2:['Nitrogen tank','Oxygen pushed out. Perhaps a light fruit lift.'],h72:['72 hours','Three 24-hour rounds, washed each time. Bright and very clean.'],open:['Open tank','Loosens the sticky layer. Little flavour of its own.'],dry2:['No long tank','Little ferment flavour is added here.'],
no:['No wash','Ferment flavour stays on. More sweetness, less clarity.'],shock:['Hot, then cold','Keeps loud fruit tidy. Candy-like and clean.'],wash:['Wash','Rinses ferment away. Clarity jumps and body drops.'],no2:['No wash','The sticky layer stays. Round sweetness.'],hull:['Hulled wet','Parchment off early. Acidity falls and earth arrives.'],
fruit:['Dry in the fruit','Slow and sweet. Heavier texture and blended notes.'],sticky:['Dry as is','The added fruit character is kept.'],parch:['Dry in parchment','Protected bean. Clean and light.'],muc:['Dry in mucilage','Caramel and body build as it dries.'],bare:['Dry bare','Exposed bean. Savoury depth.']};
const OWN={'Kenya 72 wash':'Then an overnight soak in clean water. Clarity jumps and body drops.'};
const metro=$('#tg-metro');let up=null,pickd={n:'Kenya 72'};
function drawLine(){const v=innerWidth<1200;if(v===up)return;up=v;metro.classList.toggle('up',v);metro.setAttribute('viewBox',v?'0 0 350 850':'0 0 1240 640');
 const at=v?[128,268,400,532,650]:[150,380,590,800,985],lane=v?10:15,H=v?318:530,mid=v?175:345,start=v?22:26,cap=v?100:230,L=[];
 at.forEach((_,c)=>{const g=[];K.forEach(n=>{const s=c<4?X[n].r[c]:n;g.at(-1)?.s===s?g.at(-1).n.push(n):g.push({s,n:[n]})});
  const thick=g.reduce((a,b)=>a+(b.n.length-1)*lane,0),gap=g.length>1?Math.min(cap,(H-thick)/(g.length-1)):0;let y=mid-(thick+gap*(g.length-1))/2;L[c]={g};
  g.forEach(b=>{b.a=y;b.n.forEach((n,i)=>L[c][n]=y+i*lane);y+=(b.n.length-1)*lane;b.b=y;y+=gap})});
 const P=(a,b)=>v?`${b} ${a}`:`${a} ${b}`,r=v?8:11;
 const path=n=>{let a=start,b=mid+(K.indexOf(n)-4.5)*(v?8:11),d='M'+P(a,b);at.forEach((x,c)=>{const y=L[c][n],m=(x-a)/2;d+=`C${P(a+m,b)} ${P(x-m,y)} ${P(x,y)}`;a=x;b=y});return d};
 const Q=['Skin on or off?','Which tank?','Rinsed?','Dried how?','In the cup'];
 metro.innerHTML=K.map(n=>`<path class="ln" data-n="${n}" d="${path(n)}" stroke="${X[n].c}"/><path class="tg-hit" data-n="${n}" d="${path(n)}"/>`).join('')
 +(v?`<rect x="125" y="8" width="100" height="26" rx="13" fill="#2B2620"/><text x="175" y="26" text-anchor="middle" style="fill:#F6F1E9">Cherry</text>`:`<rect x="12" y="282" width="28" height="126" rx="14" fill="#2B2620"/><text x="26" y="432" text-anchor="middle">Cherry</text>`)
 +Q.map((t,i)=>v?(i<4?`<text class="q halo" x="2" y="${at[i]-28}">${t}</text>`:''):`<text class="q" x="${at[i]}" y="26" text-anchor="${i<4?'middle':'start'}">${t}</text>`).join('')
 +[0,1,2,3].map(c=>L[c].g.map(g=>{const w=g.b-g.a+2*r,m=(g.a+g.b)/2;return `<g class="st" tabindex="0" role="button" data-s="${g.s}" aria-label="Stop: ${S[g.s][0]}">`+(v?`<rect x="${g.a-r}" y="${at[c]-r}" width="${w}" height="${2*r}" rx="${r}"/><text x="${Math.min(290,Math.max(60,m))}" y="${at[c]+28}" text-anchor="middle">${S[g.s][0]}</text>`:`<rect x="${at[c]-r}" y="${g.a-r}" width="${2*r}" height="${w}" rx="${r}"/><text x="${at[c]}" y="${g.a-19}" text-anchor="middle">${S[g.s][0]}</text>`)+'</g>'}).join('')).join('')
 +K.map(n=>{const y=L[4][n];return v?`<circle class="ln" data-n="${n}" cx="${y}" cy="${at[4]}" r="10" style="fill:${X[n].c}"/><text class="end" tabindex="0" role="button" data-n="${n}" transform="translate(${y-5} ${at[4]+18}) rotate(90)">${n}</text>`:`<circle class="ln" data-n="${n}" cx="${at[4]}" cy="${y}" r="13" style="fill:${X[n].c}"/><text class="end" tabindex="0" role="button" data-n="${n}" x="${at[4]+26}" y="${y+1}">${n}<tspan x="${at[4]+26}" dy="18">${X[n].end}</tspan></text>`}).join('');
 pickd.s?stop(pickd.s):method(pickd.n);if(!v&&!pickd.by)dim(K)}
const dim=l=>$$('#tg-metro .ln,#tg-metro .end').forEach(e=>e.classList.toggle('off',!l.includes(e.dataset.n)));
const band=(c,html)=>{const b=$('#tg-ride');b.style.setProperty('--c',c);b.firstChild.innerHTML=html};
function method(n,by){pickd={n,by:by||pickd.by};const x=METHODS[n],r=X[n].r;dim([n]);$$('#tg-metro .st').forEach(e=>e.classList.toggle('tg-on',r.includes(e.dataset.s)));
 band(X[n].c,`<h3><i></i>${n}</h3><p class="tg-lead">${x.lead} ${x.taste}</p><div class="stops">${r.map(s=>`<div><b>${S[s][0]}</b>${OWN[n+' '+s]||S[s][1]}</div>`).join('')}</div>`);
 $('#tg-cup').innerHTML=`<div><h4>Notes to look for</h4><div class="notes">${x.notes.map(chip).join('')}</div></div><div><h4>How it moves the cup</h4><ul class="shift">${x.shift.map(a=>`<li><span>${a[0]}</span>${a[1]}</li>`).join('')}</ul></div><div><h4>When it goes wrong</h4><p>${x.fault}</p></div>`;}
function stop(s){pickd={s,by:1};const l=K.filter(n=>X[n].r.includes(s));dim(l);$$('#tg-metro .st').forEach(e=>e.classList.toggle('tg-on',e.dataset.s===s));$('#tg-cup').innerHTML='';
 band('#2B2620',`<h3>${S[s][0]}</h3><p class="tg-lead">${S[s][1]}</p><div class="through">${l.map(n=>`<button class="chip" data-n="${n}"><i style="background:${X[n].c}"></i>${n}</button>`).join('')}</div>`)}
const act=e=>{const t=e.target.closest('[data-s],[data-n]');if(t){e.preventDefault();t.dataset.s?stop(t.dataset.s):method(t.dataset.n,1)}};
metro.onclick=act;metro.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')act(e)};$('#tg-ride').onclick=act;addEventListener('resize',drawLine);

/* tracer: search, then follow the threads */
const FAM={'Floral and tea':['Jasmine','Bergamot','Black tea'],Fruit:['Citrus','Peach','Red berry','Blueberry','Blackcurrant','Tropical fruit','Candy-like fruit'],'Sweet and nutty':['Caramel','Chocolate','Nutty'],'Fermented':['Winey','Boozy','Vinegar'],'Earthy and roasted':['Earthy','Grassy','Ash','Papery']};
const cap=t=>t[0].toUpperCase()+t.slice(1),dot=n=>`<i style="background:${NOTES[n].c}"></i>`;
const WORDS=[...Object.keys(NOTES).map(n=>[n,n]),...Object.entries(ALIAS).filter(([a,n])=>a!==n.toLowerCase()&&!a.includes('acidity')).map(([a,n])=>[cap(a),n])];
let picks=[],focusOn=null,hits=[],at=0;const find=$('#tg-find'),pop=$('#tg-hits');
$('#tg-browse').innerHTML=Object.entries(FAM).map(([f,l])=>`<div><p class="label">${f}</p><div>${l.map(n=>`<button class="chip" data-t="${n}">${dot(n)}${n}</button>`).join('')}</div></div>`).join('');
const id=w=>w[3]?w[3]+w[4]:w[2][0],pts={'Strong clue':3,'Possible':2};
function suspects(){const m={};for(const n of picks)for(const w of NOTES[n].why){const k=id(w),v=pts[w[0]]||1,x=m[k]??={k,score:0,best:0,from:[]};if(!x.from.some(f=>f[0]===n)){x.from.push([n,v,w]);x.score+=v+(x.from.length>1?1.5:0)}if(v>x.best){x.best=v;x.w=w}}
 return Object.values(m).sort((a,b)=>(b.best>1)-(a.best>1)||b.score-a.score).map(x=>({...x,name:x.w[3]&&x.w[1]!=='Variety'?x.w[4]:x.w[2][0]}))}
function paint(){$('#tg-tokens').innerHTML=picks.map(n=>`<button class="token" data-t="${n}" aria-label="Remove ${n}">${dot(n)}${n}<span aria-hidden="true">×</span></button>`).join('');
 find.placeholder=picks.length?picks.length<3?'Add another flavour':'':'Search a flavour, like blackcurrant';
 $$('#tg-browse .chip').forEach(b=>b.setAttribute('aria-pressed',picks.includes(b.dataset.t)));$('#tg-result').hidden=!picks.length;if(!picks.length)return;
 const all=suspects(),l=[...all.filter(x=>x.best>1).slice(0,5),...all.filter(x=>x.best===1).slice(0,2)];if(!l.some(x=>x.k===focusOn))focusOn=l[0].k;
 $('#tg-from').innerHTML=picks.map(n=>`<span data-f="${n}">${n}${dot(n)}</span>`).join('');
 $('#tg-to').innerHTML=l.map(x=>`<button data-k="${x.k}" aria-pressed="${x.k===focusOn}"><b>${x.name}</b><small>${x.best===1?'Rule out first':x.from.length>1?`Fits ${x.from.length} of your flavours`:x.best===3?'Strong clue':'Possible'}</small></button>`).join('');
 const x=l.find(y=>y.k===focusOn),w=x.w,also=Object.keys(NOTES).filter(n=>!picks.includes(n)&&NOTES[n].why.some(z=>id(z)===x.k&&pts[z[0]])).slice(0,4);
 $('#tg-answer').innerHTML=`<p class="label" style="margin:0">${w[1]}</p><h3>${x.name}</h3>${x.from.map(([n,,z])=>`<p class="soft" style="margin-top:6px"><b style="color:var(--ink)">${n}:</b> ${z[2][0]!==x.name?z[2][0]+'. ':''}${z[2][1]}</p>`).join('')}`
 +(w[3]==='go'?`<button class="btn" data-go="${w[4]}">See ${w[4]} on the map</button>`:w[3]==='how'?`<button class="btn" data-how="${w[4]}">Follow the ${w[4]} line</button>`:'')
 +(also.length&&picks.length<3?`<section><p class="label">Taste again for</p><div class="add">${also.map(n=>`<button class="chip" data-t="${n}">${n}</button>`).join('')}</div></section>`:'')
 +`<section><p class="label">Check next</p><p>${NOTES[picks.at(-1)].ask}</p></section>`;
 threads(l)}
function threads(l){const T=$('#tg-trail'),o=T.getBoundingClientRect();if(!o.width||!picks.length)return;l??=suspects();
 T.querySelector('svg').innerHTML=l.flatMap(x=>{const b=$$('#tg-to button').find(e=>e.dataset.k===x.k)?.getBoundingClientRect();if(!b)return[];return x.from.map(([n,v],i)=>{const a=$$('#tg-from span').find(e=>e.dataset.f===n).querySelector('i').getBoundingClientRect(),x1=a.right-o.left-4,y1=a.top+a.height/2-o.top,x2=b.left-o.left-2,y2=b.top+b.height/2-o.top+(i-(x.from.length-1)/2)*11,m=(x2-x1)*.55;
  return `<path d="M${x1} ${y1}C${x1+m} ${y1} ${x2-m} ${y2} ${x2} ${y2}" stroke="${NOTES[n].c}" stroke-width="${v*2.6}" ${v===1?'stroke-dasharray="1 7"':''} opacity="${x.k===focusOn?1:.3}"/>`})}).join('')}
const set=l=>{picks=l;focusOn=null;paint()},toggle=n=>set(picks.includes(n)?picks.filter(x=>x!==n):[...picks,n].slice(-3)),trace=n=>set([n]);
const shut=()=>{pop.hidden=true;find.setAttribute('aria-expanded',false);find.removeAttribute('aria-activedescendant')};
function look(){const q=find.value.trim().toLowerCase();if(!q)return shut();hits=WORDS.filter(([a,n])=>a.toLowerCase().includes(q)).sort((a,b)=>b[0].toLowerCase().startsWith(q)-a[0].toLowerCase().startsWith(q)).slice(0,7);at=0;hint()}
function hint(){pop.hidden=false;find.setAttribute('aria-expanded',true);pop.innerHTML=hits.map(([a,n],i)=>`<div role="option" id="tg-hit${i}" aria-selected="${i===at}" data-i="${i}">${dot(n)}${a}${a!==n?`<small>Traced as ${n}</small>`:''}</div>`).join('')||'<p class="soft">Not in the guide yet. Try a broader word, like berry or nut.</p>';hits.length?find.setAttribute('aria-activedescendant','tg-hit'+at):find.removeAttribute('aria-activedescendant')}
const take=i=>{const h=hits[i];if(!h)return;find.value='';shut();if(!picks.includes(h[1]))toggle(h[1]);find.focus()};
find.oninput=()=>{if(/,/.test(find.value)){const parts=find.value.split(','),last=parts.pop(),known=parts.map(t=>WORDS.find(([a])=>a.toLowerCase()===t.trim().toLowerCase())?.[1]);if(known.every(Boolean)){set([...new Set([...picks,...known])].slice(-3));find.value=last.trimStart()}}look()};
find.onkeydown=e=>{if(e.key==='Backspace'&&!find.value&&picks.length)return set(picks.slice(0,-1));if(e.key==='Escape')return shut();if(pop.hidden||!hits.length)return;if(e.key==='Enter'){e.preventDefault();take(at)}const d={ArrowDown:1,ArrowUp:-1}[e.key];if(d){e.preventDefault();at=(at+d+hits.length)%hits.length;hint()}};
find.onblur=()=>setTimeout(shut,120);pop.onpointerdown=e=>{e.preventDefault()};pop.onclick=e=>{const o=e.target.closest('[data-i]');if(o)take(+o.dataset.i)};
$('#tg-box').onclick=e=>{if(!e.target.closest('button'))find.focus()};
$('#tg-notes-view').addEventListener('click',e=>{const t=e.target.closest('[data-t]'),k=e.target.closest('[data-k]');if(t)toggle(t.dataset.t);if(k){focusOn=k.dataset.k;paint();$$('#tg-to button').find(b=>b.dataset.k===focusOn)?.focus({preventScroll:true});if(innerWidth<=900)$('#tg-answer').scrollIntoView({block:'center',behavior:calm()?'auto':'smooth'})}});
const wide=new ResizeObserver(()=>threads());wide.observe($('#tg-trail'));

/* links between the three views */
root.addEventListener('click',e=>{const b=e.target.closest('[data-note],[data-go],[data-how]');if(!b)return;const d=b.dataset;
 if(d.note){trace(d.note);visit('notes')}else if(d.go){visit('map');pick(d.go)}else{method(d.how,1);visit('processing')}});
drawLine();set(['Blackcurrant','Citrus']);show('map');
const start=()=>{mark('asia');v=fitBox(box);place()};
start();pick('Singapore');
const size=new ResizeObserver(()=>{if(map.clientWidth){if(box)v=fitBox(box);else if(!v.k)start();place()}});size.observe(map);
document.fonts?.ready.then(place);
})();
