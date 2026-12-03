import { placeTypeKeywords } from "./placeCategories";
/**
 * Lightweight, deterministic search for the public local index.
 * No generated facts, external calls, hidden listings, or sponsor boost.
 * A match must account for every meaningful query word.
 */
export function normalizeSearch(value:string):string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase()
    .replace(/['’‘]/g,"")
    .replace(/([a-z])(\d)/g,"$1 $2").replace(/(\d)([a-z])/g,"$1 $2")
    .replace(/\bfishfry\b/g,"fish fry").replace(/\bcoffeeshop\b/g,"coffee shop")
    .replace(/[^a-z0-9]+/g," ").trim();
}
const filler = new Set(["a","an","the","to","at","in","of","for","and","me","my"]);
export function searchWords(query:string):string[]{
  const text=normalizeSearch(query)
    .replace(/^(?:please\s+)?(?:where can i (?:get|find)|where to|show me|find me|find|looking for|i want to find|i am looking for|im looking for)\s+/,"")
    .replace(/\bnear me\b|\bnearby\b|\baround here\b|\bclose to me\b/g," ")
    .replace(/\bcoffee shops?\b/g,"coffee");
  const words=text.split(/\s+/).filter(Boolean);
  const meaningful=words.filter(w=>!filler.has(w));
  return [...new Set(meaningful.length?meaningful:words)];
}
const groups=[
  ["coffee","cafe","espresso"],
  ["pizza","pizzeria"],
  ["bbq","barbecue","barbeque"],
  ["restaurant","dining","eatery"],
  ["shop","store","retail"],
  ["job","hiring","employment","career"],
  ["deal","discount","coupon","special"],
  ["hotel","lodging","inn","motel"],
  ["hike","hiking","trail"],
  ["concert","performance","gig"],
  ["doctor","physician"],
] as const;
function forms(w:string):string[]{
  if(w.length>4&&w.endsWith("ies"))return [w,w.slice(0,-3)+"y"];
  if(w.length>3&&w.endsWith("s")&&!w.endsWith("ss"))return [w,w.slice(0,-1)];
  return [w];
}
function sameForm(a:string,b:string){const bs=forms(b);return forms(a).some(x=>bs.includes(x))}
function synonymous(a:string,b:string){
  return groups.some(g=>g.some(x=>sameForm(a,x))&&g.some(x=>sameForm(b,x)));
}
/** At most one edited character, or a transposition; no typo guessing for numbers. */
function nearWord(a:string,b:string){
  if(Math.min(a.length,b.length)<4||/\d/.test(a+b)||Math.abs(a.length-b.length)>1)return false;
  if(a===b)return false;
  if(a.length===b.length){
    const diff:number[]=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i])diff.push(i);
    if(diff.length===2&&diff[1]===diff[0]!+1&&a[diff[0]!]===b[diff[1]!]&&a[diff[1]!]===b[diff[0]!])return true;
    return a.length>=5&&diff.length===1&&a[0]===b[0];
  }
  if(Math.min(a.length,b.length)<5||a[0]!==b[0])return false;
  const [short,long]=a.length<b.length?[a,b]:[b,a];
  let i=0;while(i<short.length&&short[i]===long[i])i++;
  return short.slice(i)===long.slice(i+1);
}
type Field={words:string[];weight:number;fuzzy:boolean};
function field(values:readonly (string|null|undefined)[],weight:number,fuzzy:boolean):Field{
  return {words:normalizeSearch(values.filter(Boolean).join(" ").slice(0,2000)).split(" ").filter(Boolean),weight,fuzzy};
}
export type LocalSearchFields={title:string;context?:readonly (string|null|undefined)[];details?:readonly (string|null|undefined)[];keywords?:readonly (string|null|undefined)[];structured?:readonly string[]};
/** -1 means no match; 0 is an unfiltered browse. Exact names outrank broad metadata. */
export function localSearchScore(query:string,record:LocalSearchFields):number{
  if(!query.trim())return 0;
  const q=searchWords(query);if(!q.length)return -1;
  const fields=[field([record.title],12,true),field(record.context||[],7,true),field(record.structured||[],9,false),field(record.details||[],3,false),field(record.keywords||[],4,false)];
  let total=0,typos=0;
  for(const token of q){
    let best=0,usedTypo=false;
    for(const f of fields)for(const word of f.words){
      let quality=0,typo=false;
      if(token===word)quality=10;
      else if(sameForm(token,word))quality=9;
      else if(token.length>=3&&!/\d/.test(token)&&word.startsWith(token))quality=6;
      else if(synonymous(token,word))quality=5;
      else if(f.fuzzy&&nearWord(token,word)){quality=2;typo=true;}
      const score=quality*f.weight;
      // Never prefer a speculative typo over a supported match in a lower-weight field.
      if(score>0&&((usedTypo&&!typo)||((usedTypo===typo||!best)&&score>best))){best=score;usedTypo=typo;}
    }
    if(!best)return -1;
    if(usedTypo&&++typos>1)return -1;
    total+=best;
  }
  const phrase=q.join(" "),title=normalizeSearch(record.title);
  if(title===phrase)total+=1000;
  else if((" "+title+" ").includes(" "+phrase+" "))total+=160;
  else if(title.startsWith(phrase))total+=80;
  return total;
}
export type SearchablePlace={name:string;category?:string|null;address?:string|null;description?:string|null;categories?:readonly string[]|null};
export function placeSearchScore(query:string,p:SearchablePlace){
  return localSearchScore(query,{title:p.name,context:[p.category,p.address],structured:placeTypeKeywords(p.categories),details:[p.description]});
}
export function rankLocalPlaces<T extends SearchablePlace>(query:string,places:readonly T[]):T[]{
  return places.map(place=>({place,score:placeSearchScore(query,place)})).filter(x=>x.score>=0)
    .sort((a,b)=>b.score-a.score||a.place.name.localeCompare(b.place.name)).map(x=>x.place);
}
