import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import gsap from 'gsap';

/**
 * Epic 1: Cylinder Creation via Surface of Revolution
 * Shows a rectangle rotating around Y-axis to form a cylinder (LatheGeometry).
 */
export class CreationMode {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);

    this.radius = 2;
    this.height = 4;
    this.segments = 80;
    this.progress = 0;
    this.currentShape = 'cylinder';

    this._buildSourceShape();
    this._buildAxis();
    this._buildArrowHelper();
    this._buildLatheMesh();
    this._buildTimeline();

    this.group.visible = false;
  }

  setShape(shape) {
    if (this.currentShape === shape) return;
    this.currentShape = shape;
    this.pause();
    this.progress = 0;
    this.proxy.value = 0;
    this.timeline.progress(0);
    this._buildSourceShape();
    this._updateGeometry(0);
  }

  getProfilePoints() {
    const pts = [];
    if (this.currentShape === 'cylinder') {
      pts.push(
        new THREE.Vector2(0, -this.height / 2),
        new THREE.Vector2(this.radius, -this.height / 2),
        new THREE.Vector2(this.radius, this.height / 2),
        new THREE.Vector2(0, this.height / 2)
      );
    } else if (this.currentShape === 'cone') {
      pts.push(
        new THREE.Vector2(0, -this.height / 2),
        new THREE.Vector2(this.radius, -this.height / 2),
        new THREE.Vector2(0, this.height / 2)
      );
    } else if (this.currentShape === 'sphere') {
      const steps = 40;
      pts.push(new THREE.Vector2(0, -this.radius));
      for(let i=0; i<=steps; i++) {
        const a = -Math.PI/2 + (Math.PI * i / steps);
        pts.push(new THREE.Vector2(Math.cos(a)*this.radius, Math.sin(a)*this.radius));
      }
      // Ensure exact closure at top
      pts.push(new THREE.Vector2(0, this.radius));
    }
    return pts;
  }

  _buildSourceShape() {
    if (this.rectGroup) this.group.remove(this.rectGroup);
    this.rectGroup = new THREE.Group();

    let geo;
    if (this.currentShape === 'cylinder') {
      geo = new THREE.PlaneGeometry(this.radius, this.height);
      geo.translate(this.radius / 2, 0, 0);
    } else if (this.currentShape === 'cone') {
      const shape = new THREE.Shape();
      shape.moveTo(0, this.height / 2);
      shape.lineTo(this.radius, -this.height / 2);
      shape.lineTo(0, -this.height / 2);
      shape.lineTo(0, this.height / 2);
      geo = new THREE.ShapeGeometry(shape);
    } else if (this.currentShape === 'sphere') {
      const shape = new THREE.Shape();
      shape.absarc(0, 0, this.radius, -Math.PI/2, Math.PI/2, false);
      geo = new THREE.ShapeGeometry(shape);
      // ShapeGeometry creates geometry on XY plane, same as PlaneGeometry.
    }

    const matFill = new THREE.MeshBasicMaterial({
      color: 0x3b82f6, transparent: true, opacity: 0.7, side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const matWire = new THREE.LineBasicMaterial({
      color: 0x1d4ed8, transparent: true, opacity: 1.0
    });

    this.movingFill = new THREE.Mesh(geo, matFill);
    this.movingFill.renderOrder = 2;
    
    // Wireframes
    const edgesGeo = new THREE.EdgesGeometry(geo);
    this.movingWire = new THREE.LineSegments(edgesGeo, matWire);
    this.movingWire.renderOrder = 3;

    this.movingGroup = new THREE.Group();
    this.movingGroup.add(this.movingFill, this.movingWire);

    // Label F
    if (!this.labelF) {
      const div = document.createElement('div');
      div.className = 'math-label math-symbol';
      div.innerText = 'F';
      this.labelF = new CSS2DObject(div);
    }
    if (this.currentShape === 'cylinder') this.labelF.position.set(this.radius / 2, 0, 0);
    else if (this.currentShape === 'cone') this.labelF.position.set(this.radius / 3, -this.height/4, 0);
    else if (this.currentShape === 'sphere') this.labelF.position.set(this.radius / 2, 0, 0);
    this.movingGroup.add(this.labelF);

    this.rectGroup.add(this.movingGroup);
    this.group.add(this.rectGroup);
  }

  _buildAxis() {
    // Dashed rotation axis
    const pts = [
      new THREE.Vector3(0, -this.height * 0.8, 0),
      new THREE.Vector3(0, this.height * 0.8, 0),
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    this.axis = new THREE.Line(geo, new THREE.LineDashedMaterial({
      color: 0x94a3b8,
      dashSize: 0.3,
      gapSize: 0.15,
      transparent: true,
      opacity: 0.6,
    }));
    this.axis.computeLineDistances();
    this.group.add(this.axis);
  }

  _buildArrowHelper() {
    // Red curved arrow showing rotation direction (from textbook)
    this.arrowGroup = new THREE.Group();
    
    // The arc
    const curve = new THREE.EllipseCurve(0, 0, this.radius * 1.5, this.radius * 1.5, Math.PI, 2 * Math.PI, false, 0);
    const points = curve.getPoints(50);
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({ color: 0xef4444, linewidth: 2 });
    const arc = new THREE.Line(geo, mat);
    arc.rotation.x = Math.PI / 2;
    arc.position.y = this.height * 0.6;
    this.arrowGroup.add(arc);

    // Arrowhead
    const headGeo = new THREE.ConeGeometry(0.15, 0.4, 8);
    const headMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.set(this.radius * 1.5, this.height * 0.6, 0);
    head.rotation.x = Math.PI / 2;
    this.arrowGroup.add(head);

    this.group.add(this.arrowGroup);
  }

  _buildLatheMesh() {
    // Main material — Textbook Olive/Green
    this.material = new THREE.MeshPhysicalMaterial({
      color: 0x84cc16, // Textbook green
      roughness: 0.35,
      metalness: 0.0,
      clearcoat: 0.1,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    const points = this.getProfilePoints();
    const initGeo = new THREE.LatheGeometry(points, this.segments, 0, 0.001);
    this.mesh = new THREE.Mesh(initGeo, this.material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.group.add(this.mesh);

    // Edge wireframe overlay for educational clarity
    this.edgeMaterial = new THREE.LineBasicMaterial({
      color: 0x4d7c0f,
      transparent: true,
      opacity: 0.2,
    });
    this.edgeLines = new THREE.LineSegments(
      new THREE.EdgesGeometry(initGeo, 15),
      this.edgeMaterial,
    );
    this.group.add(this.edgeLines);

    // Add Label L on the axis
    const divL = document.createElement('div');
    divL.className = 'math-label math-symbol';
    divL.innerText = 'L';
    this.labelL = new CSS2DObject(divL);
    this.labelL.position.set(0, this.height * 0.8 + 0.5, 0);
    this.group.add(this.labelL);
  }

  _buildTimeline() {
    const proxy = { value: 0 };
    this.proxy = proxy;

    this.timeline = gsap.timeline({ paused: true });
    this.timeline.to(proxy, {
      value: 1,
      duration: 3,
      ease: 'power1.inOut',
      onUpdate: () => {
        this.progress = proxy.value;
        this._updateGeometry(proxy.value);
      },
    });
  }

  _updateGeometry(t) {
    const phiLength = Math.max(t * Math.PI * 2, 0.001);

    // Dispose old, create new Lathe
    if (this.mesh.geometry) this.mesh.geometry.dispose();
    if (this.edgeLines.geometry) this.edgeLines.geometry.dispose();

    const points = this.getProfilePoints();
    const newGeo = new THREE.LatheGeometry(points, this.segments, 0, phiLength);
    this.mesh.geometry = newGeo;
    this.edgeLines.geometry = new THREE.EdgesGeometry(newGeo, 15);

    // Move the 'F' plane to match the leading edge of the sweep.
    // LatheGeometry places phi=0 along +Z (x = r*sin(phi), z = r*cos(phi)),
    // but the flat ShapeGeometry extends along +X. Offset by -PI/2 to align.
    this.movingGroup.rotation.y = -Math.PI / 2 + phiLength;
  }

  // ─── Unified Playback API ───
  getProgress() { return this.progress; }

  setProgress(p) {
    this.progress = p;
    this.proxy.value = p;
    this.timeline.progress(p);
    this.timeline.pause();
    this._updateGeometry(p);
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
