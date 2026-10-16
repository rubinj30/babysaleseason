// Run: npm test   (affiliate links carry the right tags)
import assert from 'node:assert/strict';
import { amazonSearch, amazonRegistry, targetSearch } from '../../src/lib/links';
import { AFFILIATES, isPlaceholder } from '../../src/config/affiliates';
assert.equal(AFFILIATES.amazon.tag, 'babysaleseaso-20');
const s = new URL(amazonSearch('UPPAbaby Vista V3'));
assert.equal(s.hostname, 'www.amazon.com'); assert.equal(s.searchParams.get('tag'), 'babysaleseaso-20'); assert.equal(s.searchParams.get('k'), 'UPPAbaby Vista V3');
const r = new URL(amazonRegistry());
assert.equal(r.origin + r.pathname, 'https://www.amazon.com/baby-reg/homepage'); assert.equal(r.searchParams.get('tag'), 'babysaleseaso-20');
assert.ok(isPlaceholder(AFFILIATES.target.impactPublisherId), 'Target stays a placeholder');
assert.ok(!targetSearch('x').includes('TODO'));
console.log('links: all tests passed');
