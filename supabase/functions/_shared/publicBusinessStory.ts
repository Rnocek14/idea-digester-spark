export const PUBLIC_STORY_FIELDS="id,business_id,business_name,story_type,headline,final_body,photo_url,source_citation,published_at,city_id,status,approved_at,approved_by";
export function validPublicStoryId(value:unknown):value is string{return typeof value==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)}
export function publicStoryCity(value:unknown){return typeof value==="string"&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(value)?value:null}
export function projectPublicStory(row:Record<string,unknown>,city:string,now=Date.now()){
 const published=Date.parse(String(row.published_at||"")),approved=Date.parse(String(row.approved_at||""));
 if(row.city_id!==city||row.status!=="published"||!validPublicStoryId(row.id)||!validPublicStoryId(row.approved_by)||!Number.isFinite(published)||published>now||!Number.isFinite(approved)||approved>now||typeof row.final_body!=="string"||!row.final_body.trim()||typeof row.headline!=="string"||!row.headline.trim()||typeof row.business_name!=="string"||!row.business_name.trim())return null;
 const text=(x:unknown)=>typeof x==="string"?x:null;
 let photo_url:string|null=null;
 if(typeof row.photo_url==="string"){try{const u=new URL(row.photo_url);if(u.protocol==="https:"&&!u.username&&!u.password)photo_url=u.toString()}catch{}}
 return {id:row.id,business_id:validPublicStoryId(row.business_id)?row.business_id:null,business_name:row.business_name,story_type:text(row.story_type),headline:row.headline,body:row.final_body,photo_url,source_citation:text(row.source_citation),published_at:row.published_at};
}
