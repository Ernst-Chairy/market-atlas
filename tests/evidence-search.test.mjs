import {test} from 'node:test';
import assert from 'node:assert/strict';
import {matchesEvidence,normalize} from '../docs/assets/evidence-search.mjs';
const labor={category:'rates',text:'劳动力市场 BLS CPS bls-labor-monthly.csv Unemployment participation'};
const oil={category:'commodity',text:'原油 EIA supply refinery eia-supply-weekly.csv'};
test('cross-language and NFKC search',()=>{
 assert.equal(normalize(' ＢＬＳ '),'bls');
 assert.equal(matchesEvidence(labor,'ＢＬＳ 劳动力'),true);
 assert.equal(matchesEvidence(oil,'EIA refinery'),true);
 assert.equal(matchesEvidence(labor,'bls-labor-monthly.csv'),true);
});
test('all terms and category combine; empty query gets all',()=>{
 assert.equal(matchesEvidence(labor,'bls oil'),false);
 assert.equal(matchesEvidence(labor,'bls','commodity'),false);
 assert.equal(matchesEvidence(labor,'','rates'),true);
 assert.equal(matchesEvidence(labor,'  '),true);
 assert.equal(matchesEvidence(oil,'refinery','commodity'),true);
 assert.equal(matchesEvidence(labor,'<script>'),false);
});
