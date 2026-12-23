# Undertow

![The courier's red boat leaps in front of the title UNDERTOW and a red sun as the beast surfaces behind](docs/title.jpg)

A 74-second animated chase film drawn live in three.js: a courier steals a giant anglerfish's lamp and flees across a drowned world, while the picture jumps between cut paper, woodblock print, halftone comic, sonar wireframe and ink wash. Models, water, effects and score are all generated in code.

Contains fast cuts and brief flashes.

## Stills

| | |
|---|---|
| ![A giant anglerfish asleep among cut-paper kelp, its lamp glowing](docs/abyss.jpg)<br>Cut paper: the sleeping beast | ![The small red boat racing under a huge curling wave](docs/great-wave.jpg)<br>Woodblock: the great wave |
| ![Seen from above, the pink and black beast chases the boat between towers](docs/drowned-city.jpg)<br>Comic: the drowned city | ![The beast bursts through a tower beside the word KRAAKK!](docs/tower.jpg)<br>Comic: through the tower |
| ![The beast as a red wireframe over green contour lines](docs/sonar.jpg)<br>Sonar: held underwater | ![The red boat on a grey ink sea in heavy rain, the beast behind](docs/storm.jpg)<br>Ink wash: the storm |
| ![The courier holds up the lamp in front of the beast's open jaws](docs/turn.jpg)<br>Dusk: the courier stops running | ![The boat rides on the brow of the now colourful beast under a ringed moon](docs/home.jpg)<br>Night: the ride home |

## Run

It uses ES modules, so serve the folder rather than opening the file directly:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. There is no build step.

## Source

- `src/film.js` - the edit: shots, cameras, acting, timing
- `src/cast.js` - courier, boat, lamp, beast
- `src/world.js` - ocean, tube wave, city, abyss, spray, lettering
- `src/composite.js` - the rendering styles
- `src/engine.js`, `src/glsl.js` - renderer and shared shader code
- `src/score.js` - synthesised soundtrack
- `src/main.js` - player

`vendor/three.min.js` is three.js 0.188.0 (MIT). Fonts are Dela Gothic One and Bangers (SIL Open Font License).
