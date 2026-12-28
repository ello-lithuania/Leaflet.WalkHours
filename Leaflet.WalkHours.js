/*! Leaflet.WalkHours 1.0.0 | MIT | https://github.com/ello-lithuania/Leaflet.WalkHours */
(function (factory) {
	if (typeof define === 'function' && define.amd) { define(['leaflet'], factory); }
	else if (typeof module === 'object' && module.exports) { module.exports = factory(require('leaflet')); }
	else { factory(window.L); }
}(function (L) {
	'use strict';

	L.WalkHours = L.FeatureGroup.extend({
		options: {
			speed: 5,             // km/h on the flat
			ascentPerHour: 600,   // metres of climb that cost one extra hour (Naismith's rule); 0 = ignore climb
			interval: 60,         // minutes of walking between two markers
			start: null,          // Date of departure; markers then show the clock instead of the hours walked
			restMinutes: 0,       // rest taken at every marker, counted in the clock times
			lineStyle: {color: '#c2410c', weight: 4},
			label: null           // function (stop) returning the text of a marker
		},

		initialize: function (latlngs, options) {
			L.FeatureGroup.prototype.initialize.call(this, []);
			L.setOptions(this, options);
			this.setLatLngs(latlngs);
		},

		setLatLngs: function (latlngs) {
			this._latlngs = latlngs.map(function (p) { return L.latLng(p); });
			return this.redraw();
		},

		redraw: function () {
			var o = this.options, pts = this._latlngs;
			if (!(o.speed > 0) || !(o.interval > 0)) { throw new Error('WalkHours: speed and interval must be above 0'); }
			var minutes = 0, metres = 0, ascent = 0, next = o.interval, stops = [];
			for (var i = 1; i < pts.length; i++) {
				var a = pts[i - 1], b = pts[i], d = a.distanceTo(b);
				var climb = a.alt !== undefined && b.alt !== undefined ? Math.max(0, b.alt - a.alt) : 0;
				var t = d / 1000 / o.speed * 60 + (o.ascentPerHour > 0 ? climb / o.ascentPerHour * 60 : 0);
				while (t > 0 && next <= minutes + t + 1e-9) {
					var f = (next - minutes) / t;
					stops.push({latlng: L.latLng(a.lat + (b.lat - a.lat) * f, a.lng + (b.lng - a.lng) * f),
						minutes: next, metres: metres + d * f, number: stops.length + 1});
					next += o.interval;
				}
				minutes += t; metres += d; ascent += climb;
			}
			this._total = {minutes: minutes, metres: metres, ascent: ascent};
			// No rest is needed at a marker that falls on the finish.
			var rests = stops.filter(function (s) { return s.minutes < minutes - 1e-6; }).length;
			this._total.rest = rests * o.restMinutes;
			if (o.start) {
				stops.forEach(function (s, n) { s.time = new Date(+o.start + (s.minutes + n * o.restMinutes) * 60000); });
				this._total.arrival = new Date(+o.start + (minutes + this._total.rest) * 60000);
			}
			this._stops = stops;
			this.clearLayers();
			this.addLayer(L.polyline(pts, o.lineStyle));
			stops.forEach(function (s) {
				var text = document.createElement('span');
				text.textContent = o.label ? o.label(s) : s.time ?
					s.time.getHours() + ':' + ('0' + s.time.getMinutes()).slice(-2) : L.WalkHours.format(s.minutes);
				this.addLayer(L.marker(s.latlng, {icon: L.divIcon({className: 'leaflet-walk-hours', html: text, iconSize: null}),
					keyboard: false}));
			}, this);
			return this.fire('walk', this._total);
		},

		getStops: function () { return this._stops; },
		getTotal: function () { return this._total; }
	});

	L.WalkHours.format = function (minutes) {
		var m = Math.round(minutes), h = Math.floor(m / 60);
		return (h ? h + ' h' : '') + (h && m % 60 ? ' ' : '') + (m % 60 || !h ? m % 60 + ' min' : '');
	};
	L.walkHours = function (latlngs, options) { return new L.WalkHours(latlngs, options); };
	return L.WalkHours;
}));
