const {test} = require('node:test'), assert = require('node:assert'), {JSDOM} = require('jsdom');
const dom = new JSDOM('<div id="map" style="width:400px;height:400px"></div>');
global.window = dom.window; global.Element = dom.window.Element; global.document = dom.window.document;
Object.defineProperty(global, 'navigator', {value: dom.window.navigator, configurable: true});
dom.window.SVGSVGElement.prototype.createSVGRect = () => ({});   // jsdom lacks it, Leaflet looks for it
const L = require('leaflet');
require('../Leaflet.WalkHours.js');
const km = 1000 / (6371000 * Math.PI / 180);   // degrees of latitude per km in Leaflet
const line = (n, alt) => [[55, 23, 0], [55 + n * km, 23, alt || 0]];
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-4, a + ' != ' + b);

test('12 km at 5 km/h: 2 h 24 min and two markers', () => {
	const w = L.walkHours(line(12));
	near(w.getTotal().minutes, 144); near(w.getTotal().metres, 12000);
	assert.strictEqual(w.getStops().length, 2);
	near(w.getStops()[1].metres, 10000);
	assert.strictEqual(L.WalkHours.format(w.getTotal().minutes), '2 h 24 min');
});
test('climb adds an hour per 600 m, descent and missing altitude add nothing', () => {
	near(L.walkHours(line(5, 600)).getTotal().minutes, 120);
	near(L.walkHours(line(5, 600), {ascentPerHour: 0}).getTotal().minutes, 60);
	near(L.walkHours([[55, 23, 600], [55 + 5 * km, 23, 0]]).getTotal().minutes, 60);
	near(L.walkHours([[55, 23], [55 + 5 * km, 23]]).getTotal().minutes, 60);
});
test('markers do not depend on how the route is split', () => {
	const pts = []; for (let i = 0; i <= 120; i++) pts.push([55 + i / 10 * km, 23]);
	const w = L.walkHours(pts);
	assert.strictEqual(w.getStops().length, 2);
	near(w.getStops()[0].metres, 5000);
});
test('clock times count rests, but no rest at the finish', () => {
	const start = new Date(2027, 5, 1, 9);
	let w = L.walkHours(line(12), {start, restMinutes: 10});
	assert.strictEqual(w.getStops()[1].time.getTime(), new Date(2027, 5, 1, 11, 10).getTime());
	near((w.getTotal().arrival - start) / 60000, 164);
	w = L.walkHours(line(10), {start, restMinutes: 10});
	assert.strictEqual(w.getStops().length, 2);
	near(w.getTotal().rest, 10);
});
test('on a map: labels are text, empty routes and bad values', () => {
	const map = L.map('map').setView([55, 23], 12);
	const w = L.walkHours(line(6), {label: s => '<b>' + s.number + '</b>'}).addTo(map);
	const el = document.querySelector('.leaflet-walk-hours');
	assert.strictEqual(el.textContent, '<b>1</b>');
	w.setLatLngs([]);
	assert.strictEqual(w.getTotal().minutes, 0);
	w.setLatLngs([[55, 23], [55, 23]]);
	assert.strictEqual(w.getStops().length, 0);
	assert.throws(() => L.walkHours(line(1), {speed: 0}), /speed/);
});
