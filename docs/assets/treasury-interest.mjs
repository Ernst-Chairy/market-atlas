import {interestRows} from './treasury-interest-data.mjs?v=a7b81f52450e';
export {interestRows};
export const history=interestRows.slice(12);
export function cents(v){if(!/^-?\d+\.\d{2}$/.test(v))throw new Error('Invalid signed source dollar amount');return BigInt(v.replace('.',''))}
export function usd(v){const s=v<0n?'−':'';const a=(v<0n?-v:v).toString().padStart(3,'0');return s+a.slice(0,-2).replace(/\B(?=(\d{3})+(?!\d))/g,',')+'.'+a.slice(-2)}
export const signed=v=>v>0n?'+'+usd(v):usd(v);
export function amounts(row,mode){if(mode!=='month'&&mode!=='fytd')throw Error('Invalid mode');return row.slice(mode==='month'?2:5,mode==='month'?5:8).map(cents)}
export function observe(i,mode){
 if(!Number.isInteger(i)||!history[i]||!['month','fytd'].includes(mode))return null;
 const row=history[i],prior=interestRows[i],current=amounts(row,mode),previous=amounts(prior,mode);
 if(Number(row[0].slice(0,4))-Number(prior[0].slice(0,4))!==1||row[0].slice(5,7)!==prior[0].slice(5,7))throw Error('Incorrect comparison month');
 return {date:row[0],priorDate:prior[0],fy:row[1],priorFy:prior[1],current,previous,change:current.map((v,k)=>v-previous[k])};
}
// Fiscal cumulative series must not connect September to October reset.
export function segments(mode){
 if(mode==='month')return [history.map((_,i)=>i)];
 if(mode!=='fytd')throw Error('Invalid mode');
 return history.reduce((groups,row,i)=>{if(!i||row[1]!==history[i-1][1])groups.push([]);groups.at(-1).push(i);return groups},[]);
}
