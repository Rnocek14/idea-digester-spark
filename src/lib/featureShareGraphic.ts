/** On-demand artwork made from approved public text. No API, invented awards,
 * background image generation, tracking IDs, or uploads. */
export const FEATURE_FORMATS={
 square:{label:"Square",width:1080,height:1080},
 portrait:{label:"Portrait",width:1080,height:1350},
 story:{label:"Story",width:1080,height:1920},
} as const;
export type FeatureFormat=keyof typeof FEATURE_FORMATS;
export type FeatureGraphicInput={siteName:string;siteDomain:string;cityName:string;motif:string;section:string;subject:string;headline:string;photoUrl?:string|null;accent?:string};
export function cleanGraphicText(s:string){return s.replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim()}
export function featureCaption(input:FeatureGraphicInput,url:string){
 return cleanGraphicText(input.headline)+" — "+cleanGraphicText(input.subject)+". Read the feature in "+cleanGraphicText(input.siteName)+": "+url;
}
export function featureFilename(subject:string,format:FeatureFormat){
 const slug=subject.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,64);
 return "brief-"+(slug||"local-feature")+"-"+format+".png";
}
export function featureLines(text:string,measure:(s:string)=>number,maxWidth:number):string[]{
 const lines:string[]=[],words=cleanGraphicText(text).split(" ").filter(Boolean);
 let line="";
 for(const word of words){
  if(line&&measure(line+" "+word)<=maxWidth){line+=" "+word;continue}
  if(line){lines.push(line);line=""}
  let part="";
  for(const ch of Array.from(word)){
   if(part&&measure(part+ch)>maxWidth){lines.push(part);part=ch}else part+=ch;
  }
  line=part;
 }
 if(line)lines.push(line);
 return lines;
}
function textBlock(ctx:CanvasRenderingContext2D,value:string,top:number,width:number,maxHeight:number,size:number,minSize:number,font:string,color:string){
 let lines:string[]=[],step=0;
 for(let fontSize=size;fontSize>=minSize;fontSize-=2){
  ctx.font=font.replace("SIZE",String(fontSize));
  step=fontSize*1.16;
  lines=featureLines(value,v=>ctx.measureText(v).width,width);
  if(lines.length*step<=maxHeight)break;
 }
 const cap=Math.max(1,Math.floor(maxHeight/step));
 if(lines.length>cap){
  lines=lines.slice(0,cap);let last=lines[cap-1]||"";
  while(last&&ctx.measureText(last+"…").width>width)last=Array.from(last).slice(0,-1).join("");
  lines[cap-1]=last+"…";
 }
 ctx.fillStyle=color;ctx.textAlign="center";ctx.textBaseline="top";
 lines.forEach((line,i)=>ctx.fillText(line,540,top+i*step,width));
 return lines.length*step;
}
function wave(ctx:CanvasRenderingContext2D,y:number,color:string,motif:string){
 ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(96,y);
 if(motif==="lake"||motif==="river"||motif==="coast"){
  for(let x=96;x<984;x+=111)ctx.quadraticCurveTo(x+55,y+(Math.round((x-96)/111)%2===0?-10:10),x+111,y);
 }else ctx.lineTo(984,y);
 ctx.stroke();
}
async function approvedPhoto(url:string):Promise<HTMLImageElement|null>{
 if(!/^https:\/\//i.test(url))return null;
 return new Promise(resolve=>{
  const img=new Image();let done=false;
  const finish=(value:HTMLImageElement|null)=>{if(done)return;done=true;clearTimeout(timer);img.onload=null;img.onerror=null;resolve(value)};
  const timer=setTimeout(()=>finish(null),4500);
  img.crossOrigin="anonymous";img.referrerPolicy="no-referrer";
  img.onload=()=>finish(img.naturalWidth>0&&img.naturalHeight>0?img:null);
  img.onerror=()=>finish(null);img.src=url;
 });
}
function cover(ctx:CanvasRenderingContext2D,img:HTMLImageElement,x:number,y:number,w:number,h:number){
 const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/scale,sh=h/scale;
 ctx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,x,y,w,h);
}
export async function renderFeatureGraphic(input:FeatureGraphicInput,format:FeatureFormat,includePhoto=false){
 const {width,height}=FEATURE_FORMATS[format],canvas=document.createElement("canvas");
 canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext("2d");if(!ctx)throw Error("Image export not supported");
 const photo=includePhoto&&input.photoUrl?await approvedPhoto(input.photoUrl):null;
 const ink="#24485c",muted="#527b90",paper="#f8f5ed",brass="#a88456";
 // Keep a conservative, high-contrast palette across city editions.
 const accent=input.motif==="lake"?muted:input.motif==="river"?"#476c67":input.motif==="coast"?"#436e7a":"#58685c";
 ctx.fillStyle=paper;ctx.fillRect(0,0,width,height);
 ctx.strokeStyle="#d2c6b3";ctx.lineWidth=2;ctx.strokeRect(38,38,width-76,height-76);
 ctx.strokeStyle=accent;ctx.lineWidth=6;ctx.strokeRect(55,55,width-110,height-110);
 const tall=format==="story",top=tall?252:100,bottom=height-(tall?240:105);
 const masthead=textBlock(ctx,input.siteName,top,840,110,53,28,"bold SIZEpx Georgia, serif",ink);
 wave(ctx,top+masthead+22,accent,input.motif);
 const labelTop=top+masthead+60;
 const labelH=textBlock(ctx,input.section.toUpperCase(),labelTop,840,70,29,20,"bold SIZEpx Arial, sans-serif",brass);
 const bodyTop=labelTop+labelH+28,bodyBottom=bottom-123;
 let contentTop=bodyTop;
 if(photo){
  const h=Math.min(tall?540:format==="portrait"?395:270,Math.max(120,(bodyBottom-bodyTop)*0.48));
  ctx.save();ctx.beginPath();ctx.rect(100,contentTop,880,h);ctx.clip();cover(ctx,photo,100,contentTop,880,h);ctx.restore();
  contentTop+=h+32;
 }
 const available=Math.max(120,bodyBottom-contentTop);
 const subjectHeight=Math.min(available*0.42,tall?190:135);
 const subjectH=textBlock(ctx,input.subject,contentTop,870,subjectHeight,photo?54:76,24,"bold SIZEpx Georgia, serif",ink);
 const headlineTop=contentTop+subjectH+28;
 textBlock(ctx,input.headline,headlineTop,848,Math.max(32,bodyBottom-headlineTop),photo?44:58,22,"SIZEpx Georgia, serif",ink);
 wave(ctx,bottom-76,accent,input.motif);
 textBlock(ctx,"READ THE FEATURE",bottom-42,850,38,26,20,"bold SIZEpx Arial, sans-serif",accent);
 textBlock(ctx,input.siteDomain,bottom+2,850,60,32,22,"SIZEpx Arial, sans-serif",ink);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Could not create PNG")),"image/png"));
 return {blob,photoIncluded:!!photo,width,height};
}
