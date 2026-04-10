import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import gsap from 'gsap';

/**
 * Epic 3: Unfolding (Развёртка)
 * - Scissor-cut effect before unfolding
 * - Classic net: rectangle (2πR × h) with circles touching the long sides
 * - Math labels: 2πR, h, R only
 */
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

    this._buildCutLine();
    this._buildLateral();
    this._buildCaps();
    this._buildLabels();
    this._buildTimeline();

    this.group.visible = false;
  }

  // ─── Scissor Cut Effect ───
  _buildCutLine() {
    // Vertical dashed red line on the cylinder surface showing where the "cut" happens
    // Positioned at the seam (theta=0 → z=radius on the cylinder surface)
    const cutLineGroup = new THREE.Group();

    // Main cut line — zigzag/dashed for scissor feel
    const cutPoints = [];
    const cutSegments = 30;
    for (let i = 0; i <= cutSegments; i++) {
      const t = i / cutSegments;
      const y = this.height / 2 - t * this.height;
      // Small zigzag offset for scissors effect
      const zOffset = (i % 2 === 0 ? 0.04 : -0.04);
      cutPoints.push(new THREE.Vector3(zOffset, y, this.radius + 0.01));
    }

    const cutGeo = new THREE.BufferGeometry().setFromPoints(cutPoints);
    this.cutLine = new THREE.Line(cutGeo, new THREE.LineDashedMaterial({
      color: 0xef4444,
      dashSize: 0.15,
      gapSize: 0.08,
      linewidth: 2,
      transparent: true,
      opacity: 0,
    }));
    this.cutLine.computeLineDistances();
    cutLineGroup.add(this.cutLine);

    // Scissor glow — a second slightly broader line behind for emphasis
    const glowGeo = new THREE.BufferGeometry().setFromPoints(cutPoints);
    this.cutGlow = new THREE.Line(glowGeo, new THREE.LineBasicMaterial({
      color: 0xfca5a5,
      transparent: true,
      opacity: 0,
      linewidth: 1,
    }));
    cutLineGroup.add(this.cutGlow);

    this.cutLineGroup = cutLineGroup;
    this.group.add(cutLineGroup);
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
  _createLabel(html, className = 'math-label') {
    const div = document.createElement('div');
    div.className = className;
    div.innerHTML = html;
    const cssObject = new CSS2DObject(div);
    this.labels.push(div);
    return cssObject;
  }

  _buildLabels() {
    const width = 2 * Math.PI * this.radius;

    // 1. Width Label — "2πR" under the rectangle (its width)
    this.widthLabel = this._createLabel('2πR', 'math-label math-label-primary');
    this.widthLabel.position.set(0, -this.height / 2 - 0.6, 0);
    this.group.add(this.widthLabel);

    // 2. Height Label — "h" to the left of the rectangle
    this.heightLabel = this._createLabel('h', 'math-label math-label-primary');
    this.heightLabel.position.set(-width / 2 - 0.6, 0, 0);
    this.group.add(this.heightLabel);

    // 3. Radius label on top cap — "R"
    this.topRadiusLabel = this._createLabel('R', 'math-label math-label-primary');
    this.topRadiusLabel.position.set(this.radius / 2, 0, 0);
    this.topCap.add(this.topRadiusLabel);

    // 4. Radius label on bottom cap — "R"
    this.bottomRadiusLabel = this._createLabel('R', 'math-label math-label-primary');
    this.bottomRadiusLabel.position.set(this.radius / 2, 0, 0);
    this.bottomCap.add(this.bottomRadiusLabel);
  }

  _buildTimeline() {
    const proxy = { value: 0 };
    this.proxy = proxy;

    this.timeline = gsap.timeline({ paused: true });

    const width = 2 * Math.PI * this.radius;
    const r = this.radius;

    // Phase 1 (0.0 → 0.12): Scissor cut line appears
    this.timeline.to(this.cutLine.material, {
      opacity: 1.0,
      duration: 0.3,
      ease: 'power2.out',
    }, 0);
    this.timeline.to(this.cutGlow.material, {
      opacity: 0.5,
      duration: 0.3,
      ease: 'power2.out',
    }, 0);

    // Phase 2 (0.12 → 0.85): Lateral unfolds + cut line fades
    this.timeline.to(this.cutLine.material, {
      opacity: 0,
      duration: 0.4,
      ease: 'power2.in',
    }, 0.35);
    this.timeline.to(this.cutGlow.material, {
      opacity: 0,
      duration: 0.4,
      ease: 'power2.in',
    }, 0.35);

    // Main lateral unfolding
    this.timeline.to(proxy, {
      value: 1,
      duration: 2.5,
      ease: 'power2.inOut',
      onUpdate: () => {
        this.progress = proxy.value;
        this._lerpLateral(proxy.value);
        this._updateLabelVisibility(proxy.value);
      },
    }, 0.15);

    // ─── Caps move to classic net layout ───
    // Top cap → moves UP and then positions above the rectangle's top-left area
    // touching the top long edge of the rectangle
    // Classic net: circles sit at the CENTER of the long sides (top and bottom)
    const capFinalY_top = this.height / 2 + r + 0.3;
    const capFinalY_bot = -this.height / 2 - r - 0.3;

    // Top Cap: detach upward, flatten, touch top edge center
    this.timeline.to(this.topCap.position, {
      x: 0, y: capFinalY_top, z: 0,
      duration: 2.0, ease: 'power2.inOut',
    }, 0.3);
    this.timeline.to(this.topCap.rotation, {
      x: 0, y: 0, z: 0,
      duration: 2.0, ease: 'power2.inOut',
    }, 0.3);

    // Bottom Cap: detach downward, flatten, touch bottom edge center
    this.timeline.to(this.bottomCap.position, {
      x: 0, y: capFinalY_bot, z: 0,
      duration: 2.0, ease: 'power2.inOut',
    }, 0.3);
    this.timeline.to(this.bottomCap.rotation, {
      x: 0, y: 0, z: 0,
      duration: 2.0, ease: 'power2.inOut',
    }, 0.3);

    // Sync wireframes with caps
    this.timeline.to(this.topCapWire.position, {
      x: 0, y: capFinalY_top, z: 0,
      duration: 2.0, ease: 'power2.inOut',
    }, 0.3);
    this.timeline.to(this.topCapWire.rotation, {
      x: 0, y: 0, z: 0,
      duration: 2.0, ease: 'power2.inOut',
    }, 0.3);

    this.timeline.to(this.bottomCapWire.position, {
      x: 0, y: capFinalY_bot, z: 0,
      duration: 2.0, ease: 'power2.inOut',
    }, 0.3);
    this.timeline.to(this.bottomCapWire.rotation, {
      x: 0, y: 0, z: 0,
      duration: 2.0, ease: 'power2.inOut',
    }, 0.3);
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
    // Labels fade in during the final phase of unfolding
    const isUnfolded = t > 0.75;
    this.labels.forEach(div => {
      if (isUnfolded) {
        div.classList.add('visible');
      } else {
        div.classList.remove('visible');
      }
    });
  }

  getProgress() { return this.progress; }
  
  setProgress(p) {
    this.progress = p;
    this.proxy.value = p;
    this.timeline.progress(p);
    this.timeline.pause();
    this._updateLabelVisibility(p);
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
