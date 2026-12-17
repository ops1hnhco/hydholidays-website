import assert from 'node:assert/strict';
import test from 'node:test';
import { COUNTRIES, FORMATS, REGIONS, checkWorldPost, nextWorldPlan, worldCalendar } from '../worldwide.js';

const from = new Date('2026-12-16T16:23:00Z'), year = worldCalendar([], from, 365);

test('every country gets a turn before any gets a second one', () => {
  assert.equal(new Set(COUNTRIES.map(c => c.country)).size, COUNTRIES.length, 'a country is listed twice');
  assert.equal(new Set(year.slice(0, COUNTRIES.length).map(p => p.country)).size, COUNTRIES.length);
});
test('neighbouring posts differ in country, theme, format and music', () => {
  for (let i = 1; i < year.length; i++) for (const k of ['country', 'theme', 'format', 'mood']) assert.notEqual(year[i][k], year[i - 1][k], `${k} repeats on ${year[i].date}`);
});
test('the first weeks reach every region, and all themes and formats are used', () => {
  assert.equal(new Set(year.slice(0, 12).map(p => p.region)).size, Object.keys(REGIONS).length);
  assert.equal(new Set(year.map(p => p.theme)).size, 15);
  assert.equal(new Set(year.map(p => p.format)).size, Object.keys(FORMATS).length);
});
test('a country that was turned down rests, and the next plan is another one', () => {
  const first = nextWorldPlan([], from), skipped = { date: '2026-12-16', world: first, skipped: true };
  assert.notEqual(nextWorldPlan([skipped], from).country, first.country);
  assert.equal(nextWorldPlan([{ ...skipped, date: '2026-10-01' }], from).country, first.country);
});
test('old history entries without worldwide details are fine', () => {
  assert.ok(nextWorldPlan([{ date: '2026-12-01', kind: 'domestic package', topic: 'Kerala', package: 'x' }], from).country);
});

const plan = { country: 'Japan', region: 'x', theme: 'Beaches', format: 'top5', mood: 'relaxing' };
const good = () => ({
  topic: 'Five beaches in Japan', place: 'Japan', place_words: ['japan', 'okinawa'], card: { kicker: 'Top 5', headline: 'Beaches of Japan', subline: '' },
  facebook: 'Have you seen these beaches?', instagram: 'x', x: 'x', youtube: { title: 'x', description: 'x' }, sources: ['https://example.com'],
  scenes: [1, 2, 3, 4, 5].map(n => ({ label: String(n), place: `Beach ${n}`, detail: '', query: 'Okinawa' })),
});
test('a worldwide post that follows its format passes', () => assert.deepEqual(checkWorldPost(good(), plan), []));
test('prices, services we do not offer, urgency, wrong numbering and missing sources are caught', () => {
  const bad = change => { const p = good(); change(p); return checkWorldPost(p, plan).length; };
  assert.ok(bad(p => { p.facebook += ' Only ₹40,000!'; }));
  assert.ok(bad(p => { p.x = 'Rooms from $90'; }));
  assert.ok(bad(p => { p.instagram = 'We arrange your visa'; }));
  assert.ok(bad(p => { p.youtube.description = 'Hurry!'; }));
  assert.ok(bad(p => { p.scenes[2].label = '5'; }));
  assert.ok(bad(p => { p.scenes.pop(); }));
  assert.ok(bad(p => { p.sources = []; }));
  assert.ok(bad(p => { p.place = 'Bali'; p.topic = 'Bali'; p.place_words = ['bali']; }));
});
