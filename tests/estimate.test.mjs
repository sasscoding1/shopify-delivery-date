// Run with: node --test
// Pulls the JavaScript out of the section file, so the tests check the code that ships.
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const file = readFileSync(new URL('../sections/delivery-date.liquid', import.meta.url), 'utf8');
const script = file.match(/{% javascript %}([\s\S]*?){% endjavascript %}/)[1];
const DeliveryDate = new Function('HTMLElement', 'customElements', `${script}; return DeliveryDate;`)(
  class {},
  { get() {}, define() {} }
);

const settings = {
  offset: '+0000', locale: 'en-GB', cutoff: '14', processMin: '1', processMax: '2',
  shipMin: '2', shipMax: '4', saturday: 'false', closedFrom: '', closedTo: ''
};

const run = (now, changes = {}) => {
  const result = DeliveryDate.estimate(DeliveryDate.readConfig({ ...settings, ...changes }), Date.parse(now));
  const day = (date) => (date ? date.toISOString().slice(0, 10) : null);
  return result && [day(result.from), day(result.to), day(result.reopens)];
};

test('schema is valid JSON and every setting used in Liquid exists', () => {
  const schema = JSON.parse(file.match(/{% schema %}([\s\S]*?){% endschema %}/)[1]);
  const ids = schema.settings.map((setting) => setting.id).filter(Boolean);
  const used = [...file.matchAll(/section\.settings\.(\w+)/g)].map((match) => match[1]);
  assert.deepEqual([...new Set(used)].sort(), [...ids].sort());
});

test('weekday before the cut-off counts from today', () => {
  // Monday 11 Jan 2027, 10:00
  assert.deepEqual(run('2027-01-11T10:00:00Z'), ['2027-01-14', '2027-01-19', null]);
});

test('after the cut-off counts from the next working day', () => {
  assert.deepEqual(run('2027-01-11T14:00:00Z'), ['2027-01-15', '2027-01-20', null]);
});

test('weekend orders count from Monday', () => {
  // Saturday 16 Jan 2027
  assert.deepEqual(run('2027-01-16T10:00:00Z'), ['2027-01-21', '2027-01-26', null]);
});

test('Saturday delivery makes it arrive sooner', () => {
  // Thursday 14 Jan 2027, ships Friday, two carrier days: Saturday and Monday
  assert.equal(run('2027-01-14T10:00:00Z')[0], '2027-01-19');
  assert.equal(run('2027-01-14T10:00:00Z', { saturday: 'true' })[0], '2027-01-18');
});

test('holiday break moves the dates and gives the reopening day', () => {
  // Thursday 24 Dec 2026, closed until Sunday 3 Jan, back on Monday 4 Jan
  const closed = { closedFrom: '2026-12-24', closedTo: '2027-01-03' };
  assert.deepEqual(run('2026-12-24T10:00:00Z', closed), ['2027-01-07', '2027-01-12', '2027-01-04']);
});

test('an order just before the break is packed after it', () => {
  // Wednesday 23 Dec 2026, 10:00: one packing day does not fit before the break
  const closed = { closedFrom: '2026-12-24', closedTo: '2027-01-03' };
  assert.deepEqual(run('2026-12-23T10:00:00Z', closed), ['2027-01-06', '2027-01-11', null]);
});

test("uses the shop's clock, not the shopper's", () => {
  // 02:00 UTC on Tuesday is still Monday evening in New York, after the cut-off
  assert.equal(run('2027-01-12T02:00:00Z', { offset: '-0500' })[0], '2027-01-15');
  // 23:00 UTC on Sunday is already Monday morning in Dhaka
  assert.equal(run('2027-01-10T23:00:00Z', { offset: '+0600' })[0], '2027-01-14');
});

test('wrong settings are ignored or fall back', () => {
  assert.equal(run('2027-01-11T10:00:00Z', { processMin: '5' }), null);
  const normal = run('2027-01-11T10:00:00Z');
  assert.deepEqual(run('2027-01-11T10:00:00Z', { closedFrom: '11/01/2027', closedTo: '2027-02-31' }), normal);
  assert.deepEqual(run('2027-01-11T10:00:00Z', { closedFrom: '2027-01-20', closedTo: '2027-01-01' }), normal);
});

test('dates that already end with a dot do not get a second one', () => {
  assert.equal(DeliveryDate.fill('Between [from] and [to].', '[to]', 'Do., 7. Jan.'), 'Between [from] and Do., 7. Jan.');
  assert.equal(DeliveryDate.fill('Back on [back].', '[back]', 'Mon, Jan 4'), 'Back on Mon, Jan 4.');
  assert.equal(DeliveryDate.fill('[from] - [to]', '[from]', 'Mo., 4. Jan.'), 'Mo., 4. Jan. - [to]');
});
