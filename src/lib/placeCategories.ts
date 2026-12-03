/** Curated labels for the specific place types already present in the directory.
 * Ignore generic provider tags and unrecognized values. These are listing
 * classifications, not evidence of current menus, stock, hours or availability. */
const types:Record<string,{label:string;keywords:string}> = {
 coffee_shop:{label:"Coffee shop",keywords:"coffee cafe espresso"},
 cafe:{label:"Café",keywords:"coffee cafe"},
 pizza_restaurant:{label:"Pizza",keywords:"pizza pizzeria"},
 breakfast_restaurant:{label:"Breakfast",keywords:"breakfast"},
 brunch_restaurant:{label:"Brunch",keywords:"brunch"},
 italian_restaurant:{label:"Italian restaurant",keywords:"italian restaurant"},
 mexican_restaurant:{label:"Mexican restaurant",keywords:"mexican restaurant"},
 american_restaurant:{label:"American restaurant",keywords:"american restaurant"},
 seafood_restaurant:{label:"Seafood",keywords:"seafood restaurant"},
 steak_house:{label:"Steakhouse",keywords:"steak steakhouse steak house restaurant"},
 hamburger_restaurant:{label:"Burgers",keywords:"burger hamburger restaurant"},
 fine_dining_restaurant:{label:"Fine dining",keywords:"fine dining restaurant"},
 fast_food_restaurant:{label:"Fast food",keywords:"fast food restaurant"},
 barbecue_restaurant:{label:"Barbecue",keywords:"barbecue bbq restaurant"},
 sushi_restaurant:{label:"Sushi",keywords:"sushi restaurant"},
 bar_and_grill:{label:"Bar & grill",keywords:"bar grill"},
 pub:{label:"Pub",keywords:"pub tavern"},
 bar:{label:"Bar",keywords:"bar"},
 bakery:{label:"Bakery",keywords:"bakery baked goods"},
 ice_cream_shop:{label:"Ice cream",keywords:"ice cream dessert"},
 dessert_shop:{label:"Desserts",keywords:"dessert"},
 deli:{label:"Deli",keywords:"deli"},
 grocery_store:{label:"Grocery store",keywords:"grocery groceries supermarket"},
 supermarket:{label:"Supermarket",keywords:"supermarket groceries grocery"},
 hardware_store:{label:"Hardware",keywords:"hardware"},
 home_improvement_store:{label:"Home improvement",keywords:"home improvement hardware"},
 clothing_store:{label:"Clothing",keywords:"clothing clothes apparel"},
 gift_shop:{label:"Gift shop",keywords:"gifts gift shop"},
 florist:{label:"Florist",keywords:"flowers florist"},
 department_store:{label:"Department store",keywords:"department store"},
 electronics_store:{label:"Electronics",keywords:"electronics"},
 furniture_store:{label:"Furniture",keywords:"furniture"},
 sporting_goods_store:{label:"Sporting goods",keywords:"sporting goods"},
 general_contractor:{label:"General contractor",keywords:"contractor general contractor"},
 plumber:{label:"Plumber",keywords:"plumber plumbing"},
 electrician:{label:"Electrician",keywords:"electrician electrical"},
 roofing_contractor:{label:"Roofing contractor",keywords:"roof roofer roofing contractor"},
 hair_salon:{label:"Hair salon",keywords:"hair salon haircut"},
 beauty_salon:{label:"Beauty salon",keywords:"beauty salon"},
 car_repair:{label:"Auto repair",keywords:"auto car repair mechanic"},
 dentist:{label:"Dentist",keywords:"dentist dental"},
 hospital:{label:"Hospital",keywords:"hospital"},
 pharmacy:{label:"Pharmacy",keywords:"pharmacy"},
 golf_course:{label:"Golf course",keywords:"golf course golfing"},
 park:{label:"Park",keywords:"park"},
 state_park:{label:"State park",keywords:"state park"},
 playground:{label:"Playground",keywords:"playground"},
 museum:{label:"Museum",keywords:"museum"},
 historical_landmark:{label:"Historic landmark",keywords:"historic historical landmark"},
 botanical_garden:{label:"Botanical garden",keywords:"botanical garden"},
 performing_arts_theater:{label:"Theater",keywords:"theater theatre performing arts"},
 concert_hall:{label:"Concert hall",keywords:"concert hall music venue"},
 wedding_venue:{label:"Wedding venue",keywords:"wedding venue"},
 event_venue:{label:"Event venue",keywords:"event venue"},
 marina:{label:"Marina",keywords:"marina"},
 hotel:{label:"Hotel",keywords:"hotel lodging"},
 resort_hotel:{label:"Resort",keywords:"resort hotel lodging"},
 bed_and_breakfast:{label:"Bed & breakfast",keywords:"bed breakfast lodging"},
 motel:{label:"Motel",keywords:"motel lodging"},
 spa:{label:"Spa",keywords:"spa"},
 gas_station:{label:"Gas station",keywords:"gas station fuel"},
};
function knownTypes(tags?:readonly string[]|null){
 return [...new Set((tags||[]).map(x=>x.trim().toLowerCase()))].filter(key=>Object.prototype.hasOwnProperty.call(types,key)).map(key=>types[key]!);
}
export function placeTypeLabels(tags?:readonly string[]|null){
 return [...new Set(knownTypes(tags).map(t=>t.label))].slice(0,3);
}
export function placeTypeKeywords(tags?:readonly string[]|null){
 return knownTypes(tags).map(t=>t.keywords);
}
export const DINING_EXAMPLES=["Coffee","Pizza","Breakfast","Brunch","Seafood","Steakhouse"] as const;
export function hasCafeCounter(tags?:readonly string[]|null){
 return !!tags?.some(t=>["coffee_shop","cafe","deli"].includes(t.trim().toLowerCase()));
}
