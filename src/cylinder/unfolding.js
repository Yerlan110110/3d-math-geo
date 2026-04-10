import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import gsap from 'gsap';

export class UnfoldingMode {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);

    this.radius = 2;
    this.height = 4;
    this.segments = 80;
    this.progress = 0;
    this.labels = [];

    this._buildLateral();
    this._buildCaps();
    this._buildLabels(); // NEW: Math labels
    this._buildTimeline();

    this.group.visible = false;
  }

  _buildLateral() {
    const geo = new THREE.CylinderGeometry(this.radius, this.radius, this.height, this.segments, 1, true);
    const pos = geo.attributes.position;
    this.cylPositions = new Float32Array(pos.array);
    this.flatPositions = new Float32Array(pos.count * 3);
    const width = 2 * Math.PI * this.radius;

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);

      let theta = Math.atan2(x, z);
      if (theta < 0) theta += Math.PI * 2;

      const flatX = (theta / (Math.PI * 2)) * width - width / 2;
      const flatZ = 0;

      this.flatPositions[i * 3] = flatX;
      this.flatPositions[i * 3 + 1] = y;
      this.flatPositions[i * 3 + 2] = flatZ;
    }

    this.lateralGeo = geo;

    // Textbook Green
    this.lateralMesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
      color: 0x84cc16,
      roughness: 0.35,
      metalness: 0.0,
      clearcoat: 0.1,
      side: THREE.DoubleSide,
    }));
    this.lateralMesh.castShadow = true;
    this.group.add(this.lateralMesh);

    // Lateral edge wireframe
    this.lateralEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo, 15),
      new THREE.LineBasicMaterial({ color: 0x4d7c0f, transparent: true, opacity: 0.3 })
    );
    this.group.add(this.lateralEdges);
  }

  _buildCaps() {
    const topGeo = new THREE.CircleGeometry(this.radius, this.segments);
    const botGeo = new THREE.CircleGeometry(this.radius, this.segments);

    // Lighter Green Cap
    this.topCap = new THREE.Mesh(topGeo, new THREE.MeshPhysicalMaterial({
      color: 0xa3e635,
      roughness: 0.4,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }));
    this.topCap.rotation.x = -Math.PI / 2;
    this.topCap.position.y = this.height / 2;
    this.topCap.castShadow = true;

    // Lighter Green Cap
    this.bottomCap = new THREE.Mesh(botGeo, new THREE.MeshPhysicalMaterial({
      color: 0xa3e635,
      roughness: 0.4,
      metalness: 0.0,
      side: THREE.DoubleSide,
    }));
    this.bottomCap.rotation.x = Math.PI / 2;
    this.bottomCap.position.y = -this.height / 2;
    this.bottomCap.castShadow = true;

    // Cap edges
    this.topCapWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(topGeo),
      new THREE.LineBasicMaterial({ color: 0x65a30d, transparent: true, opacity: 0.4 })
    );
    this.topCapWire.rotation.x = -Math.PI / 2;
    this.topCapWire.position.y = this.height / 2;

    this.bottomCapWire = new THREE.LineSegments(
      new THREE.EdgesGeometry(botGeo),
      new THREE.LineBasicMaterial({ color: 0x65a30d, transparent: true, opacity: 0.4 })
    );
    this.bottomCapWire.rotation.x = Math.PI / 2;
    this.bottomCapWire.position.y = -this.height / 2;

    this.group.add(this.topCap, this.bottomCap, this.topCapWire, this.bottomCapWire);
  }

  // Creates an HTML math label tracked to a 3D position
  _createLabel(text, formulaStr = '') {
    const div = document.createElement('div');
    div.className = 'math-label';
    div.innerHTML = text;
    if (formulaStr) {
      const span = document.createElement('span');
      span.className = 'formula';
      span.innerText = formulaStr;
      div.appendChild(span);
    }
    const cssObject = new CSS2DObject(div);
    this.labels.push(div);
    return cssObject;
  }

  _buildLabels() {
    // 1. Lateral Area Label (S_бок)
    this.lateralLabel = this._createLabel('S<sub>бок</sub>', '= 2πRh');
    this.lateralLabel.position.set(0, 0, 0.5); 
    this.group.add(this.lateralLabel);

    // 2. Width Label (2πR)
    this.widthLabel = this._createLabel('2πR');
    this.widthLabel.position.set(0, -this.height/2 - 0.5, 0);
    this.group.add(this.widthLabel);

    // 3. Height Label (h)
    this.heightLabel = this._createLabel('h');
    const width = 2 * Math.PI * this.radius;
    this.heightLabel.position.set(-width/2 - 0.5, 0, 0);
    this.group.add(this.heightLabel);

    // 4. Top Cap Area (S_осн) attached to top cap
    this.topAreaLabel = this._createLabel('S<sub>осн</sub>', '= πR²');
    this.topAreaLabel.position.set(0, 0, 0);
    this.topCap.add(this.topAreaLabel); // Track top cap implicitly!

    // 5. Radius (R) attached to bottom cap
    this.radiusLabel = this._createLabel('R');
    this.radiusLabel.position.set(this.radius/2, 0, 0);
    this.bottomCap.add(this.radiusLabel);
  }

  _buildTimeline() {
    const proxy = { value: 0 };
    this.proxy = proxy;

    this.timeline = gsap.timeline({ paused: true });

    this.timeline.to(proxy, {
      value: 1,
      duration: 2.5,
      ease: 'power2.inOut',
      onUpdate: () => {
        this.progress = proxy.value;
        this._lerpLateral(proxy.value);
        this._updateLabelVisibility(proxy.value); // Fade labels in/out
      },
    }, 0);

    const r = this.radius;
    // Top Cap movement
    this.timeline.to(this.topCap.position, { x: 0, y: this.height / 2 + r + 0.5, z: 0, duration: 2.0, ease: 'power2.inOut' }, 0.2);
    this.timeline.to(this.topCap.rotation, { x: 0, y: 0, z: 0, duration: 2.0, ease: 'power2.inOut' }, 0.2);
    
    // Bottom Cap movement
    this.timeline.to(this.bottomCap.position, { x: 0, y: -this.height / 2 - r - 0.5, z: 0, duration: 2.0, ease: 'power2.inOut' }, 0.2);
    this.timeline.to(this.bottomCap.rotation, { x: 0, y: 0, z: 0, duration: 2.0, ease: 'power2.inOut' }, 0.2);

    // Synchronize wireframes
    this.timeline.to(this.topCapWire.position, { x: 0, y: this.height / 2 + r + 0.5, z: 0, duration: 2.0, ease: 'power2.inOut' }, 0.2);
    this.timeline.to(this.topCapWire.rotation, { x: 0, y: 0, z: 0, duration: 2.0, ease: 'power2.inOut' }, 0.2);
    
    this.timeline.to(this.bottomCapWire.position, { x: 0, y: -this.height / 2 - r - 0.5, z: 0, duration: 2.0, ease: 'power2.inOut' }, 0.2);
    this.timeline.to(this.bottomCapWire.rotation, { x: 0, y: 0, z: 0, duration: 2.0, ease: 'power2.inOut' }, 0.2);
  }

  _lerpLateral(t) {
    const pos = this.lateralGeo.attributes.position;
    const cyl = this.cylPositions;
    const flat = this.flatPositions;

    for (let i = 0; i < pos.count; i++) {
      const i3 = i * 3;
      pos.setXYZ(
        i,
        THREE.MathUtils.lerp(cyl[i3], flat[i3], t),
        THREE.MathUtils.lerp(cyl[i3 + 1], flat[i3 + 1], t),
        THREE.MathUtils.lerp(cyl[i3 + 2], flat[i3 + 2], t),
      );
    }
    pos.needsUpdate = true;
    this.lateralGeo.computeVertexNormals();

    if (Math.round(t * 20) !== Math.round(this._lastEdgeT * 20 || -1)) {
      this.lateralEdges.geometry.dispose();
      this.lateralEdges.geometry = new THREE.EdgesGeometry(this.lateralGeo, 15);
      this._lastEdgeT = t;
    }
  }

  _updateLabelVisibility(t) {
    // Only fade labels in towards the final 10% of unfolding
    const isUnfolded = t > 0.8;
    this.labels.forEach(div => {
      if (isUnfolded) {
        div.classList.add('visible');
      } else {
        div.classList.remove('visible');
      }
    });

    // We can animate the width and height label positions if we want,
    // but they look best firmly planted where the edges end up.
  }

  getProgress() { return this.progress; }
  
  setProgress(p) {
    this.progress = p;
    this.proxy.value = p;
    this.timeline.progress(p);
    this.timeline.pause();
    this._updateLabelVisibility(p); // sync label visibility when scrubbing
  }

  play() {
    if (this.progress >= 0.99) this.setProgress(0);
    this.timeline.play();
  }

  pause() { this.timeline.pause(); }

  reverse() {
    if (this.progress <= 0.01) this.setProgress(1);
    this.timeline.reverse();
  }

  setActive(active) {
    this.group.visible = active;
    if (!active) this.pause();
  }
}
