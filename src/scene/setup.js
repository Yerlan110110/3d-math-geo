import * as THREE from 'three';
import { setupLighting } from './lighting.js';

export function setupScene() {
  const scene = new THREE.Scene();
  // Premium off-white Light Mode background
  scene.background = new THREE.Color(0xf1f5f9);
  scene.fog = new THREE.Fog(0xf1f5f9, 15, 30);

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

  // GeoGebra-style XYZ Axes
  const axesGroup = new THREE.Group();
  const axisLen = 6;
  
  function createAxis(color, dir) {
    const g = new THREE.Group();
    
    // Positive part (solid)
    const mat = new THREE.LineBasicMaterial({ color, linewidth: 2 });
    const posGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0), dir.clone().multiplyScalar(axisLen)]);
    const posLine = new THREE.Line(posGeo, mat);
    g.add(posLine);
    
    // Negative part (dashed)
    const negMat = new THREE.LineDashedMaterial({ color, dashSize: 0.2, gapSize: 0.2 });
    const negGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,0,0), dir.clone().multiplyScalar(-axisLen)]);
    const negLine = new THREE.Line(negGeo, negMat);
    negLine.computeLineDistances();
    g.add(negLine);
    
    // Arrowhead
    const coneGeo = new THREE.ConeGeometry(0.12, 0.4, 8);
    const coneMat = new THREE.MeshBasicMaterial({ color });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.copy(dir.clone().multiplyScalar(axisLen));
    
    // Align cone to direction
    const quaternion = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    quaternion.setFromUnitVectors(up, dir);
    cone.setRotationFromQuaternion(quaternion);
    g.add(cone);

    // Ticks
    for(let i = 1; i < axisLen; i++) {
      let perp = new THREE.Vector3(0, 0, 1);
      if (Math.abs(dir.z) > 0.5) perp.set(1, 0, 0); // If pointing Z, tick on X
      
      const p = perp.clone().multiplyScalar(0.08);

      const addTick = (pos) => {
        const tickGeo = new THREE.BufferGeometry().setFromPoints([
          pos.clone().sub(p),
          pos.clone().add(p)
        ]);
        g.add(new THREE.Line(tickGeo, mat));
      };
      
      addTick(dir.clone().multiplyScalar(i));
      addTick(dir.clone().multiplyScalar(-i));
    }
    return g;
  }

  // X Axis (Red)
  axesGroup.add(createAxis(0xef4444, new THREE.Vector3(1, 0, 0)));
  // Y Axis in Threejs is UP. In GeoGebra, Z is UP (Blue). So we map Blue to Y.
  axesGroup.add(createAxis(0x3b82f6, new THREE.Vector3(0, 1, 0)));
  // Z Axis (Depth). In GeoGebra, this is Y (Green). We map Green to Z.
  axesGroup.add(createAxis(0x22c55e, new THREE.Vector3(0, 0, 1)));

  // Put axes closely layered over the plane
  axesGroup.position.y = -4.99;
  scene.add(axesGroup);
  scene.userData.axes = axesGroup;

  setupLighting(scene);

  return scene;
}
