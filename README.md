# Undertow

A 74-second animated chase film drawn live in three.js: a courier steals a giant anglerfish's lamp and flees across a drowned world, while the picture jumps between cut paper, woodblock print, halftone comic, sonar wireframe and ink wash. Models, water, effects and score are all generated in code.

Contains fast cuts and brief flashes.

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
