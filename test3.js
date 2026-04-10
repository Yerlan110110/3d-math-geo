import * as THREE from 'three';
var v = new THREE.Vector3(1, 0, 0);
v.applyAxisAngle(new THREE.Vector3(0,1,0), Math.PI/2);
console.log("Vector rotated by PI/2:", v);
