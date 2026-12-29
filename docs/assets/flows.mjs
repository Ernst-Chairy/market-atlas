export const fields=['start','end','flow','valuation','other'];
export const cases=[
 {id:'rising',start:'100',end:'105',flow:'-3',valuation:'8',other:'0'},
 {id:'falling',start:'100',end:'96',flow:'5',valuation:'-9',other:'0'},
 {id:'residual',start:'100',end:'106',flow:'-3',valuation:'8',other:'0'},
 {id:'missing',start:'100',end:'105',flow:'-3',valuation:'',other:'0'},
 {id:'other',start:'100',end:'107',flow:'-3',valuation:'8',other:'2'}
];
export function parseAmount(value) {
 const s=String(value).trim();
 if (!s) return null;
 const m=/^([+-]?)(\d+)(?:\.(\d{1,2}))?$/.exec(s);
 if(!m) throw Error('number');
 const cents=BigInt(m[2])*100n+BigInt((m[3]||'').padEnd(2,'0'));
 if(cents>100000000000n) throw Error('number');
 return Number(m[1]==='-'?-cents:cents);
}
export function reconcile(raw) {
 const v=Object.fromEntries(fields.map(k=>[k,parseAmount(raw[k]??'')]));
 if((v.start!==null&&v.start<0)||(v.end!==null&&v.end<0))throw Error('assets');
 const expected=[v.start,v.flow,v.valuation,v.other].some(n=>n===null)?null:v.start+v.flow+v.valuation+v.other;
 const change=v.start===null||v.end===null?null:v.end-v.start;
 const residual=expected===null||v.end===null?null:v.end-expected;
 return {v,expected,change,residual,state:residual===null?'missing':residual===0?'balanced':'unreconciled',direction:v.flow===null?'unknown':v.flow>0?'inflow':v.flow<0?'outflow':'flat'};
}
export function format(n,signed=false) {
 if(n===null)return '—';
 let v=(n/100).toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:2});
 return signed&&n>0?'+'+v:v;
}
// Absolute cumulative bridge. The residual is shown as a distinct step;
// do not invent a component if a required input is missing.
export function bridge(result){
 const {v,residual}=result;
 if(v.start===null||v.end===null||residual===null)return null;
 let current=v.start;
 const bars=[{key:'start',from:0,to:current,value:current}];
 for(const key of ['valuation','flow','other']){
   const next=current+v[key];bars.push({key,from:current,to:next,value:v[key]});current=next;
 }
 if(residual!==0){bars.push({key:'residual',from:current,to:v.end,value:residual});}
 bars.push({key:'end',from:0,to:v.end,value:v.end});
 return bars;
}
