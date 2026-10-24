// Run: npm test   (affiliate links carry the right tags; buy links go to Amazon)
import assert from 'node:assert/strict';
import { amazonSearch, amazonRegistry, targetSearch, amazonProductLink, amazonQuery, sourceHref, amazonTagged } from '../../src/lib/links';
import { AFFILIATES, isPlaceholder } from '../../src/config/affiliates';
assert.equal(AFFILIATES.amazon.tag, 'babysaleseaso-20');
const s = new URL(amazonSearch('UPPAbaby Vista V3'));
assert.equal(s.hostname, 'www.amazon.com'); assert.equal(s.searchParams.get('tag'), 'babysaleseaso-20'); assert.equal(s.searchParams.get('k'), 'UPPAbaby Vista V3');
const r = new URL(amazonRegistry());
assert.equal(r.origin + r.pathname, 'https://www.amazon.com/baby-reg/homepage'); assert.equal(r.searchParams.get('tag'), 'babysaleseaso-20');
assert.ok(isPlaceholder(AFFILIATES.target.impactPublisherId), 'Target stays a placeholder');
assert.ok(!targetSearch('x').includes('TODO'));
// Product buy link: Amazon product URL when we have one, else a tagged search on "<brand> <name>".
assert.equal(amazonQuery({ brand: 'UPPAbaby', name: 'UPPAbaby Vista V3' }), 'UPPAbaby Vista V3');
assert.equal(amazonQuery({ brand: 'Happiest Baby', name: 'SNOO' }), 'Happiest Baby SNOO');
const a = amazonProductLink({ brand: 'X', name: 'X Y', retailers: [{ retailer: 'macrobaby', url: 'https://www.macrobaby.com/p' }, { retailer: 'amazon', url: 'https://www.amazon.com/dp/B000TEST?tag=wrong-20' }] });
assert.equal(a.kind, 'product'); assert.equal(new URL(a.href).searchParams.get('tag'), 'babysaleseaso-20'); assert.ok(a.href.startsWith('https://www.amazon.com/dp/B000TEST'));
const b = amazonProductLink({ brand: 'Doona', name: 'Doona+', retailers: [{ retailer: 'brand', url: 'https://www.doona.com/x' }] });
assert.equal(b.kind, 'search'); assert.equal(new URL(b.href).hostname, 'www.amazon.com'); assert.equal(new URL(b.href).searchParams.get('tag'), 'babysaleseaso-20');
// Source links: Amazon ones get tagged, others pass through untouched.
assert.equal(new URL(sourceHref('https://www.amazon.com/gp/help/customer/display.html?nodeId=1')).searchParams.get('tag'), 'babysaleseaso-20');
assert.equal(sourceHref('https://corporate.target.com/x'), 'https://corporate.target.com/x');
assert.equal(new URL(amazonTagged('https://www.amazon.com/dp/B1')).searchParams.get('tag'), 'babysaleseaso-20');
console.log('links: all tests passed');
