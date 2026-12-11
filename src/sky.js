// A sky dome with a small GLSL shader: a vertical gradient from horizon to zenith.
// Its colours are uniforms, so the story can lerp it from blueprint paper to a daylight sky to dusk.

import * as THREE from 'three';
import { S } from './state.js';

const vert = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const frag = /* glsl */ `
  uniform vec3 uHorizon;
  uniform vec3 uZenith;
  uniform float uGlow;    // warm band at the horizon, used at dusk
  varying vec3 vWorld;
  void main() {
    float h = clamp(normalize(vWorld).y, 0.0, 1.0);
    vec3 c = mix(uHorizon, uZenith, pow(h, 0.6));
    c += vec3(0.95, 0.55, 0.25) * uGlow * exp(-h * 9.0);
    gl_FragColor = vec4(c, 1.0);
  }
`;

const STOPS = {
  ink:  { horizon: new THREE.Color('#102b4d'), zenith: new THREE.Color('#071428'), glow: 0 },
  day:  { horizon: new THREE.Color('#e9eef1'), zenith: new THREE.Color('#9fbdd6'), glow: 0 },
  dusk: { horizon: new THREE.Color('#24233a'), zenith: new THREE.Color('#0b0e1c'), glow: 0.16 },
};

export function buildSky() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uHorizon: { value: new THREE.Color() }, uZenith: { value: new THREE.Color() }, uGlow: { value: 0 } },
    vertexShader: vert,
    fragmentShader: frag,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), mat);
  mesh.frustumCulled = false;

  function update() {
    const u = mat.uniforms;
    u.uHorizon.value.copy(STOPS.ink.horizon).lerp(STOPS.day.horizon, S.day).lerp(STOPS.dusk.horizon, S.dusk);
    u.uZenith.value.copy(STOPS.ink.zenith).lerp(STOPS.day.zenith, S.day).lerp(STOPS.dusk.zenith, S.dusk);
    u.uGlow.value = STOPS.dusk.glow * S.dusk;
  }
  // the colour at the horizon right now, so the fog and the ground can match the sky
  const horizon = () => mat.uniforms.uHorizon.value;
  return { mesh, update, horizon };
}
