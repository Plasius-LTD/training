import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import build from '../tsup.config.ts';
import config from '../vitest.config.js';
test('declares the optional concept entry and preserves the legacy root',()=>{
 assert.deepEqual(build.entry,['src/index.ts','src/concepts.ts']);
 const p=JSON.parse(readFileSync('package.json','utf8'));
 assert.deepEqual(p.exports['./concepts'],{types:'./dist/concepts.d.ts',import:'./dist/concepts.js',require:'./dist/concepts.cjs'});
 assert.doesNotMatch(readFileSync('src/index.ts','utf8'),/from ["']\.\/concepts/);
});
test('every coverage metric retains at least the repository80%floor',()=>{
 for(const k of ['lines','functions','branches','statements'])assert(config.test.coverage.thresholds[k]>=80);
});
