import * as THREE from 'three';

export function setupLighting(scene) {
  // Bright ambient light for the white background
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
  scene.add(ambientLight);

  // Main Key Light from front-top-right
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
  keyLight.position.set(8, 12, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 50;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  keyLight.shadow.bias = -0.001;
  scene.add(keyLight);

  // Soft fill light from the left
  const fillLight = new THREE.DirectionalLight(0xf1f5f9, 0.7);
  fillLight.position.set(-6, 4, 3);
  scene.add(fillLight);

  // Backlight to give edge definition against the white background
  const rimLight = new THREE.PointLight(0xffffff, 1.0, 30);
  rimLight.position.set(-5, 8, -8);
  scene.add(rimLight);
}
