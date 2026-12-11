// Entry point: sets up the renderer, builds the scene, wires scrolling to it, and redraws only when something changed.

import '@fontsource/instrument-serif';
import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/500.css';
import './style.css';
import * as THREE from 'three';
import { buildScene } from './scene.js';
import { makeCamera } from './camera.js';
import { buildStory } from './story.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const { scene, update: updateScene } = buildScene();
const cam = makeCamera();

let dirty = true;
const markDirty = () => { dirty = true; };

function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  cam.resize(w, h);
  // a real viewport-height unit, so phone browser bars do not make chapters jump
  document.documentElement.style.setProperty('--vh', `${h}px`);
  markDirty();
}
window.addEventListener('resize', resize);
resize();

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
buildStory({ onChange: markDirty, reducedMotion });

function frame() {
  if (dirty) {
    dirty = false;
    updateScene();
    cam.update();
    renderer.render(scene, cam.camera);
  }
  requestAnimationFrame(frame);
}
frame();

document.getElementById('loading').classList.add('gone');
