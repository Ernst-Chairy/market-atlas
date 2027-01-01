import {dailyRows,months} from './curves.mjs';
export const pairs=[{key:'10y2y',long:120,short:24},{key:'10y3m',long:120,short:3},{key:'10y5y',long:120,short:60}];
export const observedDates=dailyRows.map(row=>row[0]);

// Only consecutive published observations are counted. A zero breaks a strict
// negative run. Boundary flags deliberately concern the selected window.
export function inversionEpisodes(rows,pairKey,start,end){
 const pair=pairs.find(p=>p.key===pairKey);
 if(!pair)throw Error('Unknown maturity pair');
 const i=rows.findIndex(r=>r[0]===start),j=rows.findIndex(r=>r[0]===end);
 if(i<0||j<i)throw Error('Invalid observed-date window');
 const l=months.indexOf(pair.long)+1,s=months.indexOf(pair.short)+1;
 const series=rows.slice(i,j+1).map((row,n)=>{
  if(!Number.isSafeInteger(row[l])||!Number.isSafeInteger(row[s])||row.length!==months.length+1||(n&&row[0]<=rows[i+n-1][0]))throw Error('Missing, duplicated or misordered observations');
  return {date:row[0],spread:row[l]-row[s]};
 });
 const episodes=[];let a=null,negative=0,flat=0,positive=0,min=series[0];
 for(let n=0;n<series.length;n++){
  const p=series[n];if(p.spread<min.spread)min=p;
  if(p.spread<0){negative++;if(a===null)a=n}else{
   if(p.spread===0)flat++;else positive++;
   if(a!==null){episodes.push(makeEpisode(a,n-1));a=null}
  }
 }
 if(a!==null)episodes.push(makeEpisode(a,series.length-1));
 function makeEpisode(a,b){
  let low=series[a];for(let n=a+1;n<=b;n++)if(series[n].spread<low.spread)low=series[n];
  return {start:series[a].date,lastNegative:series[b].date,count:b-a+1,min:low.spread,minDate:low.date,
   nextNonnegative:b+1<series.length?series[b+1]:null,leftCensored:a===0,rightCensored:b===series.length-1,startIndex:a,endIndex:b};
 }
 const longest=episodes.length?Math.max(...episodes.map(e=>e.count)):0;
 return {sample:series.length,negative,flat,positive,min,minDate:min.date,minSpread:min.spread,latest:series.at(-1),longest,episodes,series};
}
export function analyzeInversion(pair,start,end){return inversionEpisodes(dailyRows,pair,start,end)}
