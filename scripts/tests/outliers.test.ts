import assert from 'node:assert/strict';
import { findOutliers } from '../../src/lib/outliers.ts';
const r = (ts: string, price: number, retailer = 'brand') => ({ ts, price, retailer });
// Tripp Trapp, Nov 2-4 2026: $105 mis-read, normal $349 readings in between, then $105 again -> both ignored
const tt = [r('a1', 349), r('a2', 349), r('a3', 349), r('b1', 105), r('b2', 349), r('b3', 349), r('b4', 105)];
const out = findOutliers(tt);
assert.deepEqual([...out].map((x) => x.ts).sort(), ['b1', 'b4']);
// A real sale held on consecutive runs is kept
const sale = [r('a1', 400), r('a2', 400), r('a3', 400), r('a4', 400), r('a5', 150), r('a6', 150)];
assert.equal(findOutliers(sale).size, 0);
// Confirmed by another retailer on a different run, with no normal reading from the same retailer in between
const x = [r('a1', 400), r('a2', 400), r('a3', 400), r('a4', 400), r('b1', 150, 'albee'), r('b2', 150), r('b3', 400, 'albee')];
assert.equal(findOutliers(x).size, 0);
// One-off still ignored
assert.equal(findOutliers([r('a1', 400), r('a2', 400), r('a3', 100), r('a4', 400)]).size, 1);
console.log('outliers: all tests passed');
