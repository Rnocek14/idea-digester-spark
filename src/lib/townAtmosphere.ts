import { dailyPick } from "./townExperience";

export type TownPhoto = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  credit: string;
  source: string;
  license: string;
  licenseUrl: string;
  width: number;
  height: number;
  path: string;
  linkLabel: string;
};

/** Editorial photographs with item-specific credits and reuse terms.
 * These are not live views or photographs of the rotating business listing.
 * Remote thumbnails are deliberately small; failed images disappear gracefully.
 */
const riviera: TownPhoto = {
  id: "riviera-2025",
  src: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Lake_Geneva_April_2025_11_%28The_Riviera%29.jpg/960px-Lake_Geneva_April_2025_11_%28The_Riviera%29.jpg",
  alt: "The Riviera in Lake Geneva, Wisconsin",
  caption: "The Riviera · April 2025",
  credit: "Michael Barera",
  source: "https://commons.wikimedia.org/wiki/File:Lake_Geneva_April_2025_11_(The_Riviera).jpg",
  license: "CC BY-SA 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  width: 960, height: 720,
  path: "/guides/lake-geneva-public-access-guide",
  linkLabel: "Explore life around the lake",
};
const postcards: readonly TownPhoto[] = [
  {
    id: "main-street-2010",
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/07/Main_Street_Historic_District_Lake_Geneva.jpg/960px-Main_Street_Historic_District_Lake_Geneva.jpg",
    alt: "Main Street Historic District in Lake Geneva, Wisconsin",
    caption: "A familiar corner · Main Street, November 2010",
    credit: "Teemu08",
    source: "https://commons.wikimedia.org/wiki/File:Main_Street_Historic_District_Lake_Geneva.jpg",
    license: "CC BY-SA 3.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
    width: 960, height: 566,
    path: "/directory",
    linkLabel: "Discover the businesses around town",
  },
  {
    id: "yerkes-1900",
    src: "https://upload.wikimedia.org/wikipedia/commons/5/56/Yerkes_Observatory%2C_Williams_Bay_Wisconsin%2C_c._1900.jpg",
    alt: "Historical photograph of Yerkes Observatory in Williams Bay, Wisconsin",
    caption: "A page from our past · Yerkes Observatory, c. 1900",
    credit: "Inland Architect Press / University of Chicago Library, Special Collections",
    source: "https://commons.wikimedia.org/wiki/File:Yerkes_Observatory,_Williams_Bay_Wisconsin,_c._1900.jpg",
    license: "U.S. public domain",
    licenseUrl: "https://creativecommons.org/publicdomain/mark/1.0/",
    width: 1004, height: 766,
    path: "/guides/yerkes-observatory",
    linkLabel: "Discover the observatory's story",
  },
];

const yerkesRecent: TownPhoto = {
  id: "yerkes-2023",
  src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a5/Yerkes_Observatory%2C_Williams_Bay%2C_WI.jpg/500px-Yerkes_Observatory%2C_Williams_Bay%2C_WI.jpg",
  alt: "Yerkes Observatory exterior in Williams Bay, Wisconsin",
  caption: "Yerkes Observatory · September 22, 2023",
  credit: "Wickanninish",
  source: "https://commons.wikimedia.org/wiki/File:Yerkes_Observatory,_Williams_Bay,_WI.jpg",
  license: "CC BY-SA 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  width: 500, height: 667,
  path: "/guides/yerkes-observatory",
  linkLabel: "Explore Yerkes Observatory",
};
export function townThenNow(cityId:string) {
  const historical=postcards.find(p=>p.id==="yerkes-1900");
  return cityId==="default"&&historical?{historical,recent:yerkesRecent}:undefined;
}
export function townPhotoOfDay(cityId:string,date:string) {
  return cityId==="default"?dailyPick([riviera,...postcards,yerkesRecent],date):undefined;
}
export function townMastheadPhoto(cityId: string): TownPhoto | undefined {
  return cityId === "default" ? riviera : undefined;
}
export function townPostcard(cityId: string, date: string): TownPhoto | undefined {
  return cityId === "default" ? dailyPick(postcards,date) : undefined;
}

export function townGreeting(timezone: string | undefined, now: Date): string {
  let hour: number;
  try {
    hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: timezone || "UTC", hour: "numeric", hourCycle: "h23" }).format(now));
  } catch {
    hour = now.getUTCHours();
  }
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

export type TownSeason = "winter" | "spring" | "summer" | "autumn";
export function townSeason(date: string): TownSeason | undefined {
  const month = Number(date.slice(5,7));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || month < 1 || month > 12) return undefined;
  if (month === 12 || month <= 2) return "winter";
  if (month <= 5) return "spring";
  if (month <= 8) return "summer";
  return "autumn";
}

/** Seasonal editorial guide, never a claim about today's weather or opening hours.
 * Pilot-only until other cities have their own local seasonal content and climate.
 */
export function seasonalGuide(cityId: string, date: string) {
  if (cityId !== "default") return undefined;
  const season = townSeason(date);
  const guides = {
    winter: { label: "Winter around the lake", note: "Cozy stops and things to do this season.", path: "/guides/things-to-do-lake-geneva-in-winter", accent: "#526d70", surface: "#e9efed" },
    spring: { label: "Spring around the lake", note: "Find a walk or a favorite spot by the water.", path: "/guides/lake-geneva-public-access-guide", accent: "#526d60", surface: "#e8eee2" },
    summer: { label: "Summer around the lake", note: "Make time for the lake, outdoors and local favorites.", path: "/guides/best-things-to-do-lake-geneva-in-summer", accent: "#3f6675", surface: "#e5eeef" },
    autumn: { label: "Autumn around the lake", note: "Discover a new stretch of the Shore Path.", path: "/guides/lake-geneva-shore-path", accent: "#945c42", surface: "#f3e9dd" },
  } as const;
  return season ? guides[season] : undefined;
}
