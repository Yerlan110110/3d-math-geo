import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { setupLighting } from './lighting.js';

export function setupScene() {
  const scene = new THREE.Scene();
  // Premium off-white Light Mode background
  scene.background = new THREE.Color(0xf1f5f9);
  scene.fog = new THREE.Fog(0xf1f5f9, 18, 35);

  // GeoGebra-style Gray Base Plane
  const planeGeo = new THREE.PlaneGeometry(16, 16);
  const planeMat = new THREE.MeshPhysicalMaterial({ 
    color: 0xcbd5e1, 
    transparent: true, 
    opacity: 0.65,
    roughness: 1.0,
    metalness: 0.1,
    side: THREE.DoubleSide
  });
  const plane = new THREE.Mesh(planeGeo, planeMat);
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -5.0;
  scene.add(plane);
  scene.userData.floor = plane;

  // ─── Enhanced XYZ Axes at Origin ───
  const axesGroup = new THREE.Group();
  const axisLen = 4;
  
  // Axis colors — bright, high-contrast for educational clarity
  const axisColors = {
    x: 0xef4444,  // Red
    y: 0x3b82f6,  // Blue (UP in Three.js)
    z: 0x22c55e,  // Green
  };

  function createAxis(color, dir, label) {
    const g = new THREE.Group();
    
    // Positive part (solid, thicker)
    const mat = new THREE.LineBasicMaterial({ color, linewidth: 2 });
    const posGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      dir.clone().multiplyScalar(axisLen),
    ]);
    const posLine = new THREE.Line(posGeo, mat);
    g.add(posLine);
    
    // Negative part (dashed)
    const negMat = new THREE.LineDashedMaterial({ color, dashSize: 0.2, gapSize: 0.2, transparent: true, opacity: 0.5 });
    const negGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      dir.clone().multiplyScalar(-axisLen),
    ]);
    const negLine = new THREE.Line(negGeo, negMat);
    negLine.computeLineDistances();
    g.add(negLine);
    
    // Arrowhead
    const coneGeo = new THREE.ConeGeometry(0.12, 0.4, 8);
    const coneMat = new THREE.MeshBasicMaterial({ color });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.copy(dir.clone().multiplyScalar(axisLen));
    
    const quaternion = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    quaternion.setFromUnitVectors(up, dir);
    cone.setRotationFromQuaternion(quaternion);
    g.add(cone);

    // Ticks
    for (let i = 1; i < axisLen; i++) {
      let perp = new THREE.Vector3(0, 0, 1);
      if (Math.abs(dir.z) > 0.5) perp.set(1, 0, 0);
      
      const p = perp.clone().multiplyScalar(0.08);
      const addTick = (pos) => {
        const tickGeo = new THREE.BufferGeometry().setFromPoints([
          pos.clone().sub(p),
          pos.clone().add(p),
        ]);
        g.add(new THREE.Line(tickGeo, mat));
      };
      
      addTick(dir.clone().multiplyScalar(i));
      addTick(dir.clone().multiplyScalar(-i));
    }

    // ─── Axis Label (CSS2D) ───
    const div = document.createElement('div');
    div.className = 'axis-label';
    div.textContent = label;
    div.style.color = `#${color.toString(16).padStart(6, '0')}`;
    const cssLabel = new CSS2DObject(div);
    cssLabel.position.copy(dir.clone().multiplyScalar(axisLen + 0.5));
    g.add(cssLabel);

    return g;
  }

  // X Axis (Red)
  axesGroup.add(createAxis(axisColors.x, new THREE.Vector3(1, 0, 0), 'X'));
  // Y Axis (Blue — UP in Three.js)
  axesGroup.add(createAxis(axisColors.y, new THREE.Vector3(0, 1, 0), 'Y'));
  // Z Axis (Green — Depth)
  axesGroup.add(createAxis(axisColors.z, new THREE.Vector3(0, 0, 1), 'Z'));

  // Axes at ORIGIN — cylinder sits centered on axes
  axesGroup.position.y = 0;
  scene.add(axesGroup);
  scene.userData.axes = axesGroup;

  setupLighting(scene);

  return scene;
}
