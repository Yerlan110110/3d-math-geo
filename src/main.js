import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { setupScene } from './scene/setup.js';
import { CreationMode } from './cylinder/creation.js';
import { SectionsMode } from './cylinder/sections.js';
import { UnfoldingMode } from './cylinder/unfolding.js';
import gsap from 'gsap';

// ─── Core ───
let scene, camera, renderer, labelRenderer, controls;
let currentMode = 'creation';

// ─── Mode Controllers ───
let creation, sections, unfolding;

// ─── Shared Playback State ───
const playback = {
  isPlaying: false,
  scrubber: null,
  scrubberFill: null,
  progressLabel: null,
  btnPlay: null,
  btnReverse: null,
  iconPlay: null,
  iconPause: null,
};

function init() {
  scene = setupScene();

  // Camera — good for viewing a cylinder from slight above-right
  camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(6, 4, 8);

  // Renderer — into the dedicated container
  const container = document.getElementById('canvas-container');
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  container.appendChild(renderer.domElement);

  // CSS2DRenderer for Math Labels
  labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.domElement.style.position = 'absolute';
  labelRenderer.domElement.style.top = '0px';
  labelRenderer.domElement.style.pointerEvents = 'none'; // Don't block OrbitControls
  container.appendChild(labelRenderer.domElement);

  // Controls — damped orbit
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.maxDistance = 22;
  controls.minDistance = 3;
  controls.maxPolarAngle = Math.PI * 0.85;
  controls.target.set(0, 0, 0);
  controls.update();

  // Initialize all modes
  creation = new CreationMode(scene);
  sections = new SectionsMode(scene);
  unfolding = new UnfoldingMode(scene);

  // Cache DOM elements
  playback.scrubber = document.getElementById('scrubber');
  playback.scrubberFill = document.getElementById('scrubber-fill');
  playback.progressLabel = document.getElementById('progress-label');
  playback.btnPlay = document.getElementById('btn-play-pause');
  playback.btnReverse = document.getElementById('btn-reverse');
  playback.iconPlay = document.getElementById('icon-play');
  playback.iconPause = document.getElementById('icon-pause');

  setupUI();
  switchMode('creation');

  window.addEventListener('resize', onResize);
  renderer.setAnimationLoop(animate);
}

// ─── Camera Transitions ───
const cameraPresets = {
  creation:  { pos: [7, 4, 7],   target: [0, 0, 0] },
  sections:  { pos: [5, 3, 6],   target: [0, 0, 0] },
  unfolding: { pos: [0, 3, 12],  target: [0, 0, 0] },
};

function animateCameraTo(preset) {
  const { pos, target } = preset;
  gsap.to(camera.position, {
    x: pos[0], y: pos[1], z: pos[2],
    duration: 1.0,
    ease: 'power2.inOut',
  });
  gsap.to(controls.target, {
    x: target[0], y: target[1], z: target[2],
    duration: 1.0,
    ease: 'power2.inOut',
  });
}

// ─── Mode Descriptions ───
const modeDescriptions = {
  creation: 'Двигайте ползунок — прямоугольник вращается вокруг оси, формируя цилиндр.',
  sections: 'Включайте плоскости сечения в панели справа. Перемещайте положение ползунками.',
  unfolding: 'Нажмите ▶ или перетяните ползунок, чтобы развернуть цилиндр в плоскую развёртку.',
};

// ─── Mode Switching ───
function switchMode(mode) {
  // Stop any current playback
  stopPlayback();

  currentMode = mode;

  // Update buttons
  document.querySelectorAll('.mode-btn').forEach(btn => {
    const isActive = btn.dataset.mode === mode;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', isActive);
  });

  // Update info text
  document.getElementById('info-text').textContent = modeDescriptions[mode];

  // Show/hide bottom panel and shape switcher
  const panel = document.getElementById('animation-controls');
  const shapeSwitcher = document.getElementById('shape-switcher');
  if (mode === 'creation' || mode === 'unfolding') {
    panel.classList.remove('hidden');
  } else {
    panel.classList.add('hidden');
  }
  
  if (mode === 'creation') {
    shapeSwitcher.classList.remove('hidden');
  } else {
    shapeSwitcher.classList.add('hidden');
  }

  // Toggle mode visibility
  creation.setActive(mode === 'creation');
  sections.setActive(mode === 'sections');
  unfolding.setActive(mode === 'unfolding');

  // Floor only in creation mode, axes always visible
  if (scene.userData.floor) scene.userData.floor.visible = (mode === 'creation');
  // Axes are ALWAYS visible for educational emphasis
  if (scene.userData.axes) scene.userData.axes.visible = true;

  // Sync scrubber to current mode's progress
  const progress = getActiveProgress();
  updateScrubberVisual(progress);

  // Animate camera
  animateCameraTo(cameraPresets[mode]);
}

function getActiveMode() {
  if (currentMode === 'creation') return creation;
  if (currentMode === 'unfolding') return unfolding;
  return null;
}

function getActiveProgress() {
  const mode = getActiveMode();
  return mode ? mode.getProgress() : 0;
}

// ─── Playback Controls ───
function updateScrubberVisual(progress) {
  playback.scrubber.value = progress;
  playback.scrubberFill.style.width = `${progress * 100}%`;
  playback.progressLabel.textContent = `${Math.round(progress * 100)}%`;
}

function setPlayIcon(playing) {
  playback.iconPlay.style.display = playing ? 'none' : 'block';
  playback.iconPause.style.display = playing ? 'block' : 'none';
}

function stopPlayback() {
  playback.isPlaying = false;
  setPlayIcon(false);
  const mode = getActiveMode();
  if (mode) mode.pause();
}

function setupUI() {
  // Mode buttons
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  // Scrubber input
  playback.scrubber.addEventListener('input', () => {
    const mode = getActiveMode();
    if (!mode) return;
    const val = parseFloat(playback.scrubber.value);
    mode.setProgress(val);
    updateScrubberVisual(val);
    stopPlayback();
  });

  // Shape switcher (Creation Mode)
  document.querySelectorAll('input[name="shape"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      if (creation) {
        creation.setShape(e.target.value);
        stopPlayback();
        updateScrubberVisual(0);
      }
    });
  });

  // Play / Pause
  playback.btnPlay.addEventListener('click', () => {
    const mode = getActiveMode();
    if (!mode) return;

    if (playback.isPlaying) {
      stopPlayback();
    } else {
      if (mode.getProgress() >= 0.99) mode.setProgress(0);
      mode.play();
      playback.isPlaying = true;
      playback.isReversing = false;
      setPlayIcon(true);
    }
  });

  // Reverse
  playback.btnReverse.addEventListener('click', () => {
    const mode = getActiveMode();
    if (!mode) return;

    if (mode.getProgress() <= 0.01) mode.setProgress(1);
    mode.reverse();
    playback.isPlaying = true;
    playback.isReversing = true;
    setPlayIcon(true);
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === '1') switchMode('creation');
    else if (e.key === '2') switchMode('sections');
    else if (e.key === '3') switchMode('unfolding');
    else if (e.key === ' ' || e.code === 'Space') {
      e.preventDefault();
      playback.btnPlay.click();
    }
    else if (e.key === 'r' || e.key === 'R') {
      playback.btnReverse.click();
    }
  });
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
}

// ─── Animation Loop ───
function animate() {
  controls.update();

  // Sync scrubber during playback
  if (playback.isPlaying) {
    const mode = getActiveMode();
    if (mode) {
      const p = mode.getProgress();
      updateScrubberVisual(p);
      // Auto-stop at edges if it reached the actual end
      if ((p >= 1) || (p <= 0 && playback.isReversing)) {
        stopPlayback();
      }
    }
  }

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

// Boot
init();
