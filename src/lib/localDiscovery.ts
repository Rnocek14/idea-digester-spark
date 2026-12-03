import { localSearchScore, normalizeSearch, searchWords } from "./localSearchRanking";

export type LocalDestination = {
  key: string;
  label: string;
  description: string;
  to: string;
  keywords: string;
  pilotOnly?: boolean;
};

const destinations: LocalDestination[] = [
  { key: "today", label: "Today", description: "News, weather and local conditions", to: "/today", keywords: "news updates current weather lake report morning briefing latest closures" },
  { key: "events", label: "Things to do", description: "What’s on around town", to: "/events", keywords: "festival concert calendar family kids activities entertainment tonight tomorrow weekend" },
  { key: "food", label: "Food & drink", description: "Find a local favorite", to: "/eats", keywords: "restaurant restaurants coffee breakfast brunch lunch dinner bar drinks cafe dining food pizza pizzeria bakery espresso ice cream" },
  { key: "places", label: "Local shops & services", description: "Find a place or local expert", to: "/directory", keywords: "directory shop shopping store contractor plumber electrician salon landscaping services local business" },
  { key: "community", label: "Our community", description: "Neighbors, stories and good news", to: "/community/local-love", keywords: "people stories announcements neighbors schools volunteer community local love shoutout fundraiser" },
  { key: "board", label: "Neighborhood bulletin board", description: "Lost and found, garage sales, fundraisers and community notices", to: "/?section=explore#neighborhood-board", keywords: "lost found missing pets dog cat garage yard sale fundraiser volunteer announcement notices bulletin board" },
  { key: "photos", label: "Photo of the day & local history", description: "Dated local photographs and Then & Now", to: "/?section=explore#town-photos", keywords: "photo photograph picture history historic then now yerkes observatory", pilotOnly: true },
  { key: "favorites", label: "My favorite places", description: "Saved local places", to: "/?section=explore#local-favorites", keywords: "favorite favorites saved places bookmarks" },
  { key: "jobs", label: "Local jobs", description: "Work and opportunities near you", to: "/jobs", keywords: "hiring jobs employment work career vacancy" },
  { key: "alerts", label: "Local alerts", description: "Roads, incidents and public updates", to: "/incidents", keywords: "traffic road closure police fire safety emergency incident" },
  { key: "music", label: "Live music", description: "Find upcoming performances", to: "/events?category=music", keywords: "band concert music nightlife entertainment performers gig acoustic jazz live performance" },
  { key: "weekend", label: "This weekend", description: "Make a plan for Friday through Sunday", to: "/events?when=weekend", keywords: "weekend friday saturday sunday events family fun" },
  { key: "guides", label: "Explore the area", description: "Useful guides and local discoveries", to: "/guides", keywords: "history outdoors parks hike walking visitor tourism things to do attractions", pilotOnly: true },
  { key: "fish", label: "Fish fry", description: "Find the Friday fish fry guide", to: "/eats/fish-fry", keywords: "fish fry friday dinner food restaurant", pilotOnly: true },
  { key: "shore", label: "Walk the Shore Path", description: "Parking, routes and narrated stops", to: "/guides/lake-geneva-shore-path", keywords: "shore path trail walk hiking lake path parking", pilotOnly: true },
  { key: "voices", label: "Community voices", description: "Stories from around town", to: "/community/voices", keywords: "history stories essays memories voices" },
  { key: "deals", label: "Local offers", description: "Deals and specials", to: "/deals", keywords: "deal deals coupons discount sale specials savings" },
  { key: "share", label: "Share something local", description: "Submit an event, shout-out or story tip", to: "/submit", keywords: "submit share announcement event tip business update contribute" },
  { key: "homes", label: "Local real estate", description: "Housing market and neighborhood information", to: "/market-report", keywords: "homes housing real estate market house sale property", pilotOnly: true },
];

export function localDestinations(cityId: string) {
  return destinations.filter(item => !item.pilotOnly || cityId === "default");
}

export function matchesLocalQuery(query:string,values:readonly (string|null|undefined)[]){
  return localSearchScore(query,{title:values[0]||"",context:values.slice(1)})>=0;
}

export function findDestinations(cityId:string,query:string){
  if(!normalizeSearch(query))return [];
  const params=localEventSearchParams(query),topic=params.get("category"),when=params.get("when");
  const boost=(key:string)=>key==="music"&&topic==="music"?1200:key==="weekend"&&when==="weekend"&&!topic?1200:key==="events"&&(when||topic)&&topic!=="music"?600:0;
  return localDestinations(cityId).map(item=>{
    const score=localSearchScore(query,{title:item.label,context:[item.description],keywords:[item.keywords]});
    return {item,score:boost(item.key)?Math.max(0,score)+boost(item.key):score};
  }).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score||a.item.label.localeCompare(b.item.label)).map(({item})=>
    (item.key==="music"&&topic==="music")||(item.key==="weekend"&&when==="weekend")||(item.key==="events"&&(when||topic))?{...item,to:localEventSearchPath(query)}:item
  ).slice(0,5);
}

/** Short, recognizable examples of real searches, not another navigation menu. */
export function localSearchExamples(cityId: string) {
  return cityId === "default"
    ? ["Fish fry", "Live music", "Weekend", "Coffee"]
    : ["Coffee", "Live music", "Weekend", "Local jobs"];
}

/** Interpret explicit date and topic phrases, retaining the remaining search words.
 * Avoid treating a business name containing "music" or "weekend" as a calendar command.
 */
export function localEventSearchParams(query:string){
  let intent=searchWords(query).join(" ");
  const params=new URLSearchParams();
  const music= /^(?:music)$/.test(intent)||/\bmusic (?:this )?(?:weekend|today|tonight|tomorrow)\b/.test(intent) ? /\b(?:live music|music|live entertainment|concerts?|gigs?)\b/ : /\b(?:live music|live entertainment|concerts?|gigs?)\b/;
  const family=/\b(?:family friendly|family activities|kids activities|things do with kids|family events|kids events)\b/;
  const community=/\b(?:community events|community gatherings)\b/;
  const dates:readonly [string,RegExp][]=[
    ["weekend",/\b(?:this )?weekend\b/],
    ["today",/\b(?:today|tonight)\b/],
    ["week",/\b(?:next|this) (?:7|seven) days\b|\bthis week\b/],
    ["tomorrow",/\btomorrow\b/],
  ];
  const calendar=/\b(?:events?|things|activities|fish fry|festivals?|fundraisers?|whats on|whats happening|what happening|what is going on|whats going on|happening)\b/;
  if(/^(?:(?:this|next) )?(?:weekend|today|tonight|tomorrow|week|7 days|seven days)$/.test(intent)||music.test(intent)||family.test(intent)||community.test(intent)||calendar.test(intent)){
    for(const [value,pattern] of dates)if(pattern.test(intent)){
      params.set("when",value);intent=intent.replace(pattern," ").trim();break;
    }
  }
  for(const [value,pattern] of [["music",music],["family",family],["community",community]] as const)if(pattern.test(intent)){
    params.set("category",value);intent=intent.replace(pattern," ").trim();break;
  }
  intent=intent.replace(/^(?:whats happening|what is happening|whats on|what is on|whats going on|what is going on|things do|events|activities)\s*$/,"").trim().replace(/\s+/g," ");
  if(!params.size)return new URLSearchParams(query.trim()?{q:query.trim().slice(0,100)}:{});
  if(intent)params.set("q",intent.slice(0,100));
  return params;
}
export function localEventSearchPath(query:string){
  const params=localEventSearchParams(query);
  return params.size===1&&params.has("q")?localSearchPath("/events",params.get("q")||""):params.size?"/events?"+params.toString():"/events";
}

export function localSearchPath(path: "/directory" | "/events", query: string) {
  const q = query.trim().slice(0, 100);
  return q ? path + "?q=" + encodeURIComponent(q) : path;
}

/** The town's edition date, not the visitor's device timezone. */
export function townDateLabel(timezone: string | undefined, now = new Date()) {
  const options: Intl.DateTimeFormatOptions = { weekday: "long", month: "long", day: "numeric", timeZone: timezone || "UTC" };
  try { return new Intl.DateTimeFormat("en-US", options).format(now); }
  catch { return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(now); }
}
