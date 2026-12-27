// بناء الخريطة والمؤثرات البصرية
import * as THREE from 'three';
import { MAPS } from '/shared/maps.js';
import { bounds } from '/shared/physics.js';

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 300);
export const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('game'), antialias: true });
camera.rotation.order = 'YXZ';
scene.add(camera);
scene.add(new THREE.HemisphereLight('#ffffff', '#444455', 1.8));
const sun = new THREE.DirectionalLight('#fff2d0', 1.4);
sun.position.set(10, 20, 6);
scene.add(sun);

function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

let level = new THREE.Group();
scene.add(level);

export function loadMap(id) {
  const map = MAPS[id];
  scene.remove(level);
  level = new THREE.Group();
  scene.add(level);
  scene.background = new THREE.Color(map.sky);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(...map.size), new THREE.MeshLambertMaterial({ color: map.floor }));
  floor.rotation.x = -Math.PI / 2;
  level.add(floor, new THREE.GridHelper(Math.max(...map.size), Math.max(...map.size) / 2, '#333333', '#555555'));
  level.children[1].position.y = 0.01;
  for (const [x, z, w, h, d, color] of map.boxes) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
    mesh.position.set(x, h / 2, z);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: '#1f1f1f' }));
    mesh.add(edges);
    level.add(mesh);
  }
  return { map, boxes: map.boxes.map(bounds) };
}

const effects = [];
function effect(obj, life, grow = 0) {
  scene.add(obj);
  effects.push({ obj, life, grow });
}
export function tracer(from, to) {
  const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...from), new THREE.Vector3(...to)]);
  effect(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#ffd27a' })), 0.06);
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.05), new THREE.MeshBasicMaterial({ color: '#ffdd99' }));
  spark.position.set(...to);
  effect(spark, 0.12);
}
export function explosion(p) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: 0.8 }));
  ball.position.set(...p);
  effect(ball, 0.35, 25);
}
export function stepEffects(dt) {
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i];
    e.life -= dt;
    if (e.grow) e.obj.scale.addScalar(e.grow * dt);
    if (e.life <= 0) {
      scene.remove(e.obj);
      e.obj.geometry.dispose(); e.obj.material.dispose();
      effects.splice(i, 1);
    }
  }
}
