# Tessel House: a scroll-driven 3D launch site

A marketing site for a fictional 38-storey tower where the building is the page. As you scroll, the site plan
draws itself, the outline rises, the neighbourhood grows in, the core and floor plates stack up, 1,700 glass
panels fly into place, the tower pulls apart into podium, body and crown, turns from blueprint to daylight,
and the lights come on at dusk.

Live: https://smasupwork.github.io/tessel-house-scroll-site/

Everything in the scene is generated in code. There are no model files and no textures.

## Stack

- [Three.js](https://threejs.org/) for the 3D scene
- [GSAP](https://gsap.com/) with ScrollTrigger for tying the animation to scroll
- [Vite](https://vite.dev/) to bundle
- Instrument Serif and Instrument Sans, self-hosted through Fontsource

## How it fits together

```
index.html          the eight chapters of text
src/main.js         renderer, resize, the redraw loop (draws only when something changed)
src/state.js        every number scrolling can change: 8 story values and 5 camera values
src/story.js        the storyboard: one GSAP timeline tied to scroll that tweens the state
src/scene.js        builds the tower, plan and city, and redraws them from the state
src/camera.js       turns the 5 camera numbers into a position and a look direction
src/sky.js          a sky dome with a small GLSL gradient shader, recoloured by the day and dusk values
src/math.js         stagger(), easing and a seeded random, with tests in math.test.js
```

The rule that keeps it simple: scrolling only ever changes numbers in `state.js`. The scene and the camera
read those numbers and redraw. Neither of them knows what scroll position is.

## Run it

```
npm install
npm run dev       # http://localhost:5173
npm test
npm run build     # static site in dist/
```

Pushing to `main` builds and deploys to GitHub Pages through `.github/workflows/pages.yml`. The same
`npm run build` with publish directory `dist` deploys it on Netlify or Cloudflare Pages.

## Notes

- `prefers-reduced-motion` turns off the opening draw animation and the easing on scroll; the page still works.
- The register form is a demo and sends nothing.
- Tessel House is not a real building.
