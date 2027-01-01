import {supplyRows} from './eia-supply-data.mjs?v=9f7bc0c567b9';
export {supplyRows};
export function observation(index){
 if(!Number.isInteger(index)||index<0||index>=supplyRows.length)return null;
 const [date,production,netImports,refinerInput,utilization,partialGap,totalStockChange,p4,n4,r4,u4]=supplyRows[index];
 return {date,production,netImports,refinerInput,utilization:utilization/10,partialGap,totalStockChange,average4:p4===null?null:{production:p4,netImports:n4,refinerInput:r4,utilization:u4/10}};
}
export function series(mode,field){
 if(!['week','avg4'].includes(mode)||!['production','netImports','refinerInput','utilization'].includes(field))return [];
 return supplyRows.map((_,i)=>{const o=observation(i);return mode==='week'?o[field]:o.average4?.[field]??null});
}
