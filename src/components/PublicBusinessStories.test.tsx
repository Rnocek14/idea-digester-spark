import {describe,it,expect,vi} from "vitest";
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import type {ReactNode} from "react";
import PublicBusinessStories from "./PublicBusinessStories";
const fixture=vi.hoisted(()=>({id:"11111111-1111-4111-8111-111111111111",city:{id:"default",site_name:"Lake Geneva Brief",site_domain:"lakegenevabrief.com",city_name:"Lake Geneva"},rows:[] as any[],share:vi.fn(async()=> "copied")}));
vi.mock("@tanstack/react-query",()=>({useQuery:()=>({data:fixture.rows,isLoading:false,isError:false})}));
vi.mock("@/hooks/useCityConfig",()=>({useCityConfig:()=>fixture.city}));
vi.mock("@/lib/router-compat",()=>({Link:({to,children,...props}:{to:string;children:ReactNode})=><a href={to} {...props}>{children}</a>}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{}}));
vi.mock("@/lib/trackStoryEvent",()=>({usePageView:vi.fn()}));
vi.mock("@/lib/shareBrief",()=>({shareBrief:fixture.share}));
vi.mock("@/components/FeatureShareKit",()=>({default:()=> <div>Feature graphic</div>}));
const story={id:fixture.id,business_id:null,business_name:"Fixture Shop",story_type:"owner_spotlight",headline:"A shop with a story",body:"Verified public story text.",photo_url:null,source_citation:"Owner-confirmed facts",published_at:"2026-12-01T12:00:00Z"};
describe("business story reader journey",()=>{
 it("puts the exact story first, shares the canonical edition URL, and offers useful next steps",async()=>{
  fixture.rows=[story];fixture.city.id="default";fixture.city.site_domain="lakegenevabrief.com";fixture.share.mockClear();
  render(<PublicBusinessStories storyParam={fixture.id}/>);
  expect(screen.getByRole("heading",{level:1,name:story.headline})).toBeInTheDocument();
  expect(screen.getByText(story.body)).toBeInTheDocument();
  expect(screen.getByRole("link",{name:"Read today's Brief"})).toHaveAttribute("href","/");
  expect(screen.getByRole("link",{name:"Find things to do"})).toHaveAttribute("href","/events");
  expect(screen.getByRole("link",{name:"Get the free weekly email"})).toHaveAttribute("href","/#subscribe");
  fireEvent.click(screen.getByRole("button",{name:"Share this story"}));
  expect(fixture.share).toHaveBeenCalledWith(story.headline,"https://lakegenevabrief.com/businesses?story="+fixture.id+"&campaign=story-"+fixture.id);
  await screen.findByText("Story link copied.");cleanup();
 });
 it("does not advertise a newsletter in an edition without enabled signup",()=>{
  fixture.rows=[story];fixture.city.id="other";fixture.city.site_domain="other.example";
  render(<PublicBusinessStories storyParam={fixture.id}/>);
  expect(screen.queryByRole("link",{name:"Get the free weekly email"})).toBeNull();cleanup();
 });
 it("does not show a conversion prompt or an unrelated story for missing IDs",()=>{
  fixture.rows=[story];fixture.city.id="default";fixture.city.site_domain="lakegenevabrief.com";
  render(<PublicBusinessStories storyParam="wrong"/>);
  expect(screen.queryByText(story.body)).toBeNull();expect(screen.queryByRole("link",{name:"Read today's Brief"})).toBeNull();expect(screen.getByText("This story is unavailable or no longer published.")).toBeInTheDocument();cleanup();
 });
});
