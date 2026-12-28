# Leaflet.WalkHours

Shows how far you get along a route in one, two, three hours of walking. It puts a marker at every hour (or any other interval), adds time for climbing if the points have altitude, and can show clock times with rests included. Everything is worked out in the browser, no routing service needed.

[Demo](https://ello-lithuania.github.io/Leaflet.WalkHours/)

![Route with a marker at every hour](screenshot.png)

## Usage

```html
<link rel="stylesheet" href="Leaflet.WalkHours.css">
<script src="Leaflet.WalkHours.js"></script>
```

```js
// [lat, lng] or [lat, lng, altitude in metres]
const walk = L.walkHours(points, {speed: 4, restMinutes: 10, start: new Date(2027, 5, 1, 9)}).addTo(map);

walk.getTotal();  // {minutes, metres, ascent, rest, arrival}
walk.getStops();  // [{latlng, minutes, metres, number, time}, ...]
```

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `speed` | `5` | km/h on the flat |
| `ascentPerHour` | `600` | metres of climb that cost one extra hour; `0` ignores climb |
| `interval` | `60` | minutes of walking between two markers |
| `start` | `null` | `Date` of departure; markers then show the clock instead of hours walked |
| `restMinutes` | `0` | rest at every marker, counted in the clock times |
| `lineStyle` | | path options of the route |
| `label` | `null` | function that gets a stop and returns the marker text |

`setLatLngs(points)` changes the route. The `walk` event fires after every change with the totals.

## How the time is worked out

It is Naismith's rule: 5 km/h on the flat plus one hour for every 600 m of climb. Descent and ground are not taken into account, so with a pack, children or bad paths set a lower `speed`. Treat the result as an estimate, not a safety margin.

## Tests

`npm install && npm test`

## License

MIT. Made by [aktyviam.lt](https://aktyviam.lt/).
