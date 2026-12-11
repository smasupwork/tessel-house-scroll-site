// The camera orbits a point on the tower. Scrolling changes the five numbers in S (az, pol, rad, ty, shift);
// this file turns them into a position and a look direction.

import * as THREE from 'three';
import { S } from './state.js';

const _target = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

let sideRoom = 1; // 0 on portrait screens, where the text sits under the tower instead of beside it

export function makeCamera() {
  const camera = new THREE.PerspectiveCamera(38, 1, 1, 4000);

  function update() {
    const pol = Math.max(0.02, Math.min(Math.PI / 2 - 0.05, S.pol));
    _target.set(0, S.ty, 0);
    camera.position.set(
      Math.sin(pol) * Math.sin(S.az) * S.rad,
      Math.cos(pol) * S.rad + S.ty,
      Math.sin(pol) * Math.cos(S.az) * S.rad,
    );
    camera.lookAt(_target);
    // push the tower to one side of the screen so the text has room on the other
    _right.setFromMatrixColumn(camera.matrix, 0);
    // positive shift puts the tower on the right of the screen (text on the left), negative on the left
    const slide = -S.shift * S.rad * 0.4 * sideRoom;
    camera.position.addScaledVector(_right, slide);
    _target.addScaledVector(_right, slide);
    camera.lookAt(_target);
  }

  function resize(w, h) {
    camera.aspect = w / h;
    // on tall phone screens pull back so the tower still fits
    camera.fov = w < h ? 52 : 38;
    sideRoom = w < 720 ? 0 : 1;
    camera.updateProjectionMatrix();
  }

  return { camera, update, resize };
}
