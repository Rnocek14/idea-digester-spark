import {supabase} from "@/integrations/supabase/client";
export type PublicBusinessStory={id:string;business_id:string|null;business_name:string;story_type:string|null;headline:string;body:string;photo_url:string|null;source_citation:string|null;published_at:string};
export const businessStoryPath=(id?:string)=>id?"/businesses?story="+encodeURIComponent(id):"/businesses#main-street";
export const BUSINESS_STORY_LABELS:Record<string,string>={new_on_menu:"On the menu",owner_spotlight:"Owner spotlight",behind_the_business:"Behind the business",seasonal_update:"Seasonal update",history:"Business history",event:"At the business",reopening:"Launch"};
export async function fetchPublicBusinessStories(city_id:string,id?:string,business_id?:string){
 const {data,error}=await supabase.functions.invoke("public-business-stories",{body:{city_id,...(id?{id}:{}),...(business_id?{business_id}:{})}});
 if(error||!Array.isArray(data?.stories))throw Error("Business stories unavailable");
 return data.stories as PublicBusinessStory[];
}
