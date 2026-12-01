/** Curated starter bank, grounded in existing Brief guides.
 * A city can supply its own bank later; never show Lake Geneva questions
 * on another city's edition. No model generation or community vote counts. */
export type LakeQuestion = {
  id: string; prompt: string; options: readonly string[]; answer: number; explanation: string; guide: string; guideLabel: string;
};
export const LAKE_QUESTIONS: readonly LakeQuestion[] = [
  { id:"yerkes-lens", prompt:"How wide is the famous refracting telescope lens at Yerkes Observatory?", options:["24 inches","40 inches","60 inches"],answer:1,explanation:"The 40-inch refractor is the historic telescope under the great dome in Williams Bay.",guide:"/guides/yerkes-observatory",guideLabel:"The Yerkes Observatory guide" },
  { id:"map-miles", prompt:"According to the official Shore Path map, approximately how many miles do its seven legs total?",options:["12 miles","21 miles","30 miles"],answer:1,explanation:"The Williams Bay Recreation Department map totals about 21 miles. Actual walking distance can vary with the winding path.",guide:"/guides/lake-geneva-shore-path",guideLabel:"The Shore Path guide" },
  { id:"edgewater", prompt:"Which community is home to Edgewater Park?",options:["Fontana","Lake Geneva","Williams Bay"],answer:2,explanation:"Edgewater Park is on the Williams Bay lakefront, beside the village beach.",guide:"/guides/lake-geneva-public-access-guide",guideLabel:"Explore the lake's public access points" },
  { id:"wooden-boats", prompt:"Who began building the wooden boats that became the Streblow fleet?",options:["Larry Streblow","Edwin Hubble","Charles Yerkes"],answer:0,explanation:"Larry Streblow began building wooden boats in Wisconsin in the early 1950s.",guide:"/guides/streblow-boats-geneva-lake",guideLabel:"The Streblow boat story" },
  { id:"shore-leg", prompt:"On the official Shore Path map, how far is the Williams Bay to Fontana leg, one way?",options:["1 mile","3.5 miles","7 miles"],answer:1,explanation:"The map lists this leg at 3.5 miles one way. A return on foot is approximately seven miles.",guide:"/guides/lake-geneva-shore-path",guideLabel:"Plan your Shore Path walk" },
  { id:"yerkes-town", prompt:"Which village is home to Yerkes Observatory?",options:["Williams Bay","Delavan","Elkhorn"],answer:0,explanation:"Yerkes sits above Geneva Lake in Williams Bay.",guide:"/guides/yerkes-observatory",guideLabel:"Explore Yerkes Observatory" },
  { id:"state-park", prompt:"Which of these lakefront destinations is a Wisconsin state park?",options:["Riviera Beach","Edgewater Park","Big Foot Beach"],answer:2,explanation:"Big Foot Beach State Park offers camping, trails and day-use access on Geneva Lake.",guide:"/guides/big-foot-beach-state-park",guideLabel:"The Big Foot Beach guide" },
  { id:"reid-park", prompt:"Which community is home to Reid Park on the west end of Geneva Lake?",options:["Fontana","Williams Bay","Lake Geneva"],answer:0,explanation:"Reid Park and Fontana Beach are neighboring destinations at the west end.",guide:"/guides/lake-geneva-public-access-guide",guideLabel:"Explore the public lakefront" },
];
export function questionForDate(date: string): LakeQuestion {
  const day = Math.floor(Date.parse(date + "T00:00:00Z") / 86400000);
  const index = Number.isFinite(day) ? ((day % LAKE_QUESTIONS.length) + LAKE_QUESTIONS.length) % LAKE_QUESTIONS.length : 0;
  return LAKE_QUESTIONS[index]!;
}
export function questionStorageKey(date: string, questionId: string): string {
  return "brief:default:lake-question:v1:" + date + ":" + questionId;
}
export function savedAnswer(raw: string | null, question: LakeQuestion): number | null {
  if (raw === null || !/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return value >= 0 && value < question.options.length ? value : null;
}
