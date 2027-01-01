import {geographicRows} from './tic-geography-data.mjs?v=d066e67e0ce1';
import {periodForRows} from './tic.mjs?v=aad2eea1c50e';
export const locations=[
 {code:'13005',en:'United Kingdom',zh:'英国'},
 {code:'42609',en:'Japan',zh:'日本'},
 {code:'41408',en:'China, mainland',zh:'中国内地'},
 {code:'11703',en:'Luxembourg',zh:'卢森堡'},
 {code:'36137',en:'Cayman Islands',zh:'开曼群岛'}
];
export function geographicPeriod(code,asset,start,end){
 if(!locations.some(row=>row.code===code))throw Error('Unknown reporting location');
 return periodForRows(geographicRows[code],asset,start,end);
}
