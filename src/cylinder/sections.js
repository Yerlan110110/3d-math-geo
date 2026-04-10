import * as THREE from 'three';
import gsap from 'gsap';
import GUI from 'lil-gui';

/**
 * Epic 2: Cross-Sections (Сечения)
 * 3 visual layers:
 *   1. Green translucent cylinder (the solid)
 *   2. Purple cutting plane (extends beyond the cylinder)
 *   3. Orange result shape (exact cross-section inside the cylinder)
 *
 * Section types:
 *   - vertical (axial)    → rectangle (2r × h)
 *   - horizontal          → circle (radius r)
 *   - diagonal (angled)   → ellipse (semi-axes: r and r/sin(α))
 */
export class SectionsMode {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);

    this.radius = 2;
    this.height = 4;

    this.sectionConfigs = {
      vertical: {
        label: 'Осевое (вертикальное)',
        active: false,
      },
      horizontal: {
        label: 'Поперечное (горизонтальное)',
        active: false,
      },
      diagonal: {
        label: 'Наклонное (диагональное)',
        active: false,
      },
    };

    this.sections = {};
    this.tweens = {};

    this._buildCylinder();
    this._buildSections();
    this._buildGUI();

    this.group.visible = false;
  }

  _buildCylinder() {
    this.cylinderMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x84cc16,
      roughness: 0.35,
      metalness: 0.0,
      clearcoat: 0.1,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    });

    const geo = new THREE.CylinderGeometry(this.radius, this.radius, this.height, 80);
    this.cylinder = new THREE.Mesh(geo, this.cylinderMaterial);
    this.cylinder.renderOrder = 0;

    const edges = new THREE.EdgesGeometry(geo, 15);
    this.edgeLines = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
      color: 0x4d7c0f, transparent: true, opacity: 0.4,
    }));
    this.edgeLines.renderOrder = 1;

    this.group.add(this.cylinder);
    this.group.add(this.edgeLines);
  }

  _buildSections() {
    // ── VERTICAL section ──
    {
      const container = new THREE.Group();
      container.rotation.y = Math.PI / 4;
      container.visible = false;

      // Layer 1: Purple cutting plane (extends beyond cylinder)
      const cutMat = new THREE.MeshBasicMaterial({
        color: 0x9333ea, transparent: true, opacity: 0,
        side: THREE.DoubleSide, depthWrite: false,
      });
      const cutGeo = new THREE.PlaneGeometry((this.radius * 2) + 2, this.height + 2);
      const cutMesh = new THREE.Mesh(cutGeo, cutMat);
      cutMesh.renderOrder = 2;
      container.add(cutMesh);

      // Purple edge
      const cutEdgeMat = new THREE.LineBasicMaterial({
        color: 0x7e22ce, transparent: true, opacity: 0,
      });
      const cutEdge = new THREE.LineSegments(new THREE.EdgesGeometry(cutGeo), cutEdgeMat);
      cutEdge.renderOrder = 3;
      container.add(cutEdge);

      // Layer 2: Orange result rectangle (exact size inside cylinder)
      const resMat = new THREE.MeshPhysicalMaterial({
        color: 0xf97316, roughness: 0.3, metalness: 0.0,
        side: THREE.DoubleSide, transparent: true, opacity: 0,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      const resGeo = new THREE.PlaneGeometry(this.radius * 2, this.height);
      const resMesh = new THREE.Mesh(resGeo, resMat);
      resMesh.renderOrder = 4;
      container.add(resMesh);

      // Orange edge
      const resEdgeMat = new THREE.LineBasicMaterial({
        color: 0xc2410c, transparent: true, opacity: 0, linewidth: 2,
      });
      const resEdge = new THREE.LineSegments(new THREE.EdgesGeometry(resGeo), resEdgeMat);
      resEdge.renderOrder = 5;
      container.add(resEdge);

      this.group.add(container);
      this.sections.vertical = {
        container, cutMat, cutEdgeMat, resMat, resEdgeMat,
      };
    }

    // ── HORIZONTAL section ──
    {
      const container = new THREE.Group();
      container.visible = false;

      // Layer 1: Purple cutting plane (extends beyond)
      const cutMat = new THREE.MeshBasicMaterial({
        color: 0x9333ea, transparent: true, opacity: 0,
        side: THREE.DoubleSide, depthWrite: false,
      });
      const cutGeo = new THREE.PlaneGeometry(
        (this.radius + 1.5) * 2, (this.radius + 1.5) * 2
      );
      const cutMesh = new THREE.Mesh(cutGeo, cutMat);
      cutMesh.rotation.x = -Math.PI / 2;
      cutMesh.renderOrder = 2;
      container.add(cutMesh);

      // Purple edge
      const cutEdgeMat = new THREE.LineBasicMaterial({
        color: 0x7e22ce, transparent: true, opacity: 0,
      });
      const cutEdge = new THREE.LineSegments(new THREE.EdgesGeometry(cutGeo), cutEdgeMat);
      cutEdge.rotation.x = -Math.PI / 2;
      cutEdge.renderOrder = 3;
      container.add(cutEdge);

      // Layer 2: Orange result circle (exact radius inside cylinder)
      const resMat = new THREE.MeshPhysicalMaterial({
        color: 0xf97316, roughness: 0.3, metalness: 0.0,
        side: THREE.DoubleSide, transparent: true, opacity: 0,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      const resGeo = new THREE.CircleGeometry(this.radius, 64);
      const resMesh = new THREE.Mesh(resGeo, resMat);
      resMesh.rotation.x = -Math.PI / 2;
      resMesh.renderOrder = 4;
      container.add(resMesh);

      // Orange edge
      const resEdgeMat = new THREE.LineBasicMaterial({
        color: 0xc2410c, transparent: true, opacity: 0, linewidth: 2,
      });
      const resEdge = new THREE.LineSegments(new THREE.EdgesGeometry(resGeo), resEdgeMat);
      resEdge.rotation.x = -Math.PI / 2;
      resEdge.renderOrder = 5;
      container.add(resEdge);

      this.group.add(container);
      this.sections.horizontal = {
        container, cutMat, cutEdgeMat, resMat, resEdgeMat,
      };
    }

    // ── DIAGONAL section (Ellipse) ──
    {
      const container = new THREE.Group();
      container.visible = false;

      const angle = Math.PI / 4; // 45 degrees

      // Layer 1: Purple cutting plane — tilted at 45°
      const cutMat = new THREE.MeshBasicMaterial({
        color: 0x9333ea, transparent: true, opacity: 0,
        side: THREE.DoubleSide, depthWrite: false,
      });
      // Plane large enough to extend beyond the cylinder
      const planeSize = (this.radius + 1.5) * 2;
      const cutGeo = new THREE.PlaneGeometry(planeSize, planeSize);
      const cutMesh = new THREE.Mesh(cutGeo, cutMat);
      cutMesh.rotation.x = -angle; // tilt the plane
      cutMesh.renderOrder = 2;
      container.add(cutMesh);

      // Purple edge
      const cutEdgeMat = new THREE.LineBasicMaterial({
        color: 0x7e22ce, transparent: true, opacity: 0,
      });
      const cutEdge = new THREE.LineSegments(new THREE.EdgesGeometry(cutGeo), cutEdgeMat);
      cutEdge.rotation.x = -angle;
      cutEdge.renderOrder = 3;
      container.add(cutEdge);

      // Layer 2: Orange result ELLIPSE
      // When a plane cuts a cylinder at angle α to the base:
      //   minor semi-axis = r (the cylinder radius)
      //   major semi-axis = r / sin(α) = r / sin(45°) = r * √2
      const semiMinor = this.radius;          // r
      const semiMajor = this.radius * Math.sqrt(2); // r√2

      // Build ellipse shape from EllipseCurve
      const ellipseCurve = new THREE.EllipseCurve(
        0, 0,           // center
        semiMinor,      // xRadius (minor — horizontal)
        semiMajor,      // yRadius (major — along the tilt)
        0, 2 * Math.PI, // full ellipse
        false, 0
      );
      const ellipsePoints = ellipseCurve.getPoints(80);
      const ellipseShape = new THREE.Shape(ellipsePoints);

      const resMat = new THREE.MeshPhysicalMaterial({
        color: 0xf97316, roughness: 0.3, metalness: 0.0,
        side: THREE.DoubleSide, transparent: true, opacity: 0,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      });
      const resGeo = new THREE.ShapeGeometry(ellipseShape);
      const resMesh = new THREE.Mesh(resGeo, resMat);
      // Rotate the ellipse to match the cutting plane angle
      resMesh.rotation.x = -angle;
      resMesh.renderOrder = 4;
      container.add(resMesh);

      // Orange edge for the ellipse
      const resEdgeMat = new THREE.LineBasicMaterial({
        color: 0xc2410c, transparent: true, opacity: 0, linewidth: 2,
      });
      // Create line loop for the ellipse outline
      const edgePoints3D = ellipsePoints.map(p => new THREE.Vector3(p.x, p.y, 0));
      edgePoints3D.push(edgePoints3D[0].clone()); // close the loop
      const edgeGeo = new THREE.BufferGeometry().setFromPoints(edgePoints3D);
      const resEdge = new THREE.Line(edgeGeo, resEdgeMat);
      resEdge.rotation.x = -angle;
      resEdge.renderOrder = 5;
      container.add(resEdge);

      this.group.add(container);
      this.sections.diagonal = {
        container, cutMat, cutEdgeMat, resMat, resEdgeMat,
      };
    }
  }

  _animateSection(key, show) {
    const s = this.sections[key];
    if (!s) return;

    // Kill previous tweens
    if (this.tweens[key]) this.tweens[key].forEach(t => t.kill());
    this.tweens[key] = [];

    if (show) {
      s.container.visible = true;

      // Scale from zero
      s.container.scale.set(0.001, 0.001, 0.001);

      this.tweens[key].push(
        // Container scales in
        gsap.to(s.container.scale, {
          x: 1, y: 1, z: 1,
          duration: 0.7, ease: 'back.out(1.2)',
        }),
        // Purple cutting plane fades in first
        gsap.to(s.cutMat, { opacity: 0.35, duration: 0.5, ease: 'power2.out' }),
        gsap.to(s.cutEdgeMat, { opacity: 0.7, duration: 0.5, ease: 'power2.out' }),
        // Orange result shape fades in with slight delay
        gsap.to(s.resMat, {
          opacity: 0.9, duration: 0.5, delay: 0.2, ease: 'power2.out',
        }),
        gsap.to(s.resEdgeMat, {
          opacity: 1.0, duration: 0.5, delay: 0.2, ease: 'power2.out',
        }),
      );
    } else {
      this.tweens[key].push(
        gsap.to(s.cutMat, { opacity: 0, duration: 0.35, ease: 'power2.in' }),
        gsap.to(s.cutEdgeMat, { opacity: 0, duration: 0.35, ease: 'power2.in' }),
        gsap.to(s.resMat, { opacity: 0, duration: 0.35, ease: 'power2.in' }),
        gsap.to(s.resEdgeMat, { opacity: 0, duration: 0.35, ease: 'power2.in' }),
        gsap.to(s.container.scale, {
          x: 0.001, y: 0.001, z: 0.001,
          duration: 0.4, ease: 'power2.in',
          onComplete: () => { s.container.visible = false; },
        }),
      );
    }
  }

  _updateVisibility() {
    for (const [key, cfg] of Object.entries(this.sectionConfigs)) {
      this._animateSection(key, cfg.active);
    }
  }

  _buildGUI() {
    const container = document.getElementById('gui-container');
    this.gui = new GUI({ container, title: 'Сечения цилиндра', closeFolders: false });

    for (const [key, cfg] of Object.entries(this.sectionConfigs)) {
      this.gui.add(cfg, 'active').name(cfg.label).onChange(() => this._updateVisibility());
    }

    this.gui.close();
    this.gui.domElement.style.display = 'none';
  }

  setActive(active) {
    this.group.visible = active;
    this.gui.domElement.style.display = active ? '' : 'none';
    if (active) {
      this.gui.open();
      this.cylinder.material.opacity = 0;
      gsap.to(this.cylinder.material, { opacity: 0.25, duration: 0.8, ease: 'power2.out' });
    } else {
      // Reset everything
      for (const [key, cfg] of Object.entries(this.sectionConfigs)) {
        cfg.active = false;
        const s = this.sections[key];
        s.cutMat.opacity = 0;
        s.cutEdgeMat.opacity = 0;
        s.resMat.opacity = 0;
        s.resEdgeMat.opacity = 0;
        s.container.visible = false;
      }
      this.gui.controllersRecursive().forEach(c => c.updateDisplay());
    }
  }
}
