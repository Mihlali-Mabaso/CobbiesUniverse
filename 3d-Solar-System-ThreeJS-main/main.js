import * as THREE from "three";
import { supabase } from "./supabase.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { Lensflare, LensflareElement } from "three/examples/jsm/objects/Lensflare.js";

/* ═══════════════════════════════════════════
   SCENE / RENDERER / CAMERA
═══════════════════════════════════════════ */
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000814);
scene.fog = new THREE.Fog(0x000814, 180, 280);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 30, 70);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.rotateSpeed = 0.3;
controls.zoomSpeed = 0.8;
controls.minDistance = 4;
controls.maxDistance = 400;
controls.target.set(0, 0, 0);

/* ═══════════════════════════════════════════
   POST-PROCESSING
═══════════════════════════════════════════ */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  2.2,   // strength  — bright enough for stars
  0.6,   // radius
  0.82   // threshold — planets never reach this; toneMapped:false stars do
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

/* ═══════════════════════════════════════════
   LIGHTING
═══════════════════════════════════════════ */
const ambientLight = new THREE.AmbientLight(new THREE.Color(0.13, 0.13, 0.13), 0.5);
scene.add(ambientLight);
const pointLight = new THREE.PointLight(new THREE.Color(1, 1, 1), 10.0, 1000, 0.5);
pointLight.position.set(0, 0, 0);
scene.add(pointLight);
const fillLight = new THREE.PointLight(new THREE.Color(0.2, 0.4, 1.0), 2.0, 100, 1);
fillLight.position.set(50, 50, -100);
scene.add(fillLight);

/* ═══════════════════════════════════════════
   TEXTURES / STARFIELD
═══════════════════════════════════════════ */
const loader = new THREE.TextureLoader();
const starGeo = new THREE.SphereGeometry(200, 64, 64);
const starMat = new THREE.MeshBasicMaterial({
  map: loader.load("/textures/8k_stars.jpg"), side: THREE.BackSide, toneMapped: false,
  color: new THREE.Color(1.2, 1.2, 1.2),
});
scene.add(new THREE.Mesh(starGeo, starMat));

const skyGeo = new THREE.SphereGeometry(190, 64, 64);
const skyMat = new THREE.MeshBasicMaterial({
  map: loader.load("/textures/stars.jpg"), side: THREE.BackSide,
  transparent: true, opacity: 0.3, toneMapped: false,
  color: new THREE.Color(0.8, 0.9, 1.0),
});
scene.add(new THREE.Mesh(skyGeo, skyMat));

/* ═══════════════════════════════════════════
   SUN
═══════════════════════════════════════════ */
const sunMat = new THREE.MeshBasicMaterial({
  map: loader.load("/textures/sun.jpg"), toneMapped: false,
  color: new THREE.Color(1.2, 1.1, 0.9),
});
const sun = new THREE.Mesh(new THREE.SphereGeometry(5, 64, 64), sunMat);
scene.add(sun);

const textureFlare0 = loader.load("/textures/lensflare0.png");
const textureFlare2 = loader.load("/textures/lensflare2.png");
const lensflare = new Lensflare();
lensflare.addElement(new LensflareElement(textureFlare0, 512, 0, new THREE.Color(1, 0.9, 0.8)));
lensflare.addElement(new LensflareElement(textureFlare2, 128, 0.2, new THREE.Color(1, 1, 0.6)));
lensflare.addElement(new LensflareElement(textureFlare2, 64, 0.4, new THREE.Color(0.8, 0.8, 1)));
sun.add(lensflare);

/* ═══════════════════════════════════════════
   PLANET FACTORY
═══════════════════════════════════════════ */
const celestialBodies = [
  { name:"Mercury", size:0.5,  dist:8,  speed:0.0041,  initialAngle:2.1,  texture:"mercury.jpg", roughness:1,   metalness:0.02 },
  { name:"Venus",   size:0.9,  dist:11, speed:0.0016,  initialAngle:4.8,  texture:"venus.jpg",   roughness:0.6, metalness:0.05 },
  { name:"Earth",   size:1,    dist:15, speed:0.001,   initialAngle:3.45, texture:"earth.jpg",   roughness:0.5, metalness:0.01,
    moons:[{ name:"Moon", size:0.27, dist:2.5, speed:0.037, color:new THREE.Color(0.53,0.53,0.53), initialAngle:1.2 }] },
  { name:"Mars",    size:0.8,  dist:19, speed:0.00053, initialAngle:0.9,  texture:"mars.jpg",    roughness:0.75, metalness:0.02,
    moons:[
      { name:"Phobos", size:0.05, dist:1.5, speed:0.32, color:new THREE.Color(0.4,0.26,0.13), initialAngle:0.5 },
      { name:"Deimos", size:0.03, dist:2.2, speed:0.08, color:new THREE.Color(0.4,0.26,0.13), initialAngle:2.1 },
    ]},
  { name:"Jupiter", size:2,    dist:25, speed:0.000084, initialAngle:2.7, texture:"jupiter.jpg", roughness:0.9, metalness:0,
    moons:[
      { name:"Io",       size:0.15, dist:3.5, speed:0.56, color:new THREE.Color(1.0,1.0,0.6),   initialAngle:0.8 },
      { name:"Europa",   size:0.13, dist:4.2, speed:0.28, color:new THREE.Color(0.53,0.81,0.92),initialAngle:1.5 },
      { name:"Ganymede", size:0.22, dist:5.1, speed:0.14, color:new THREE.Color(0.55,0.49,0.42),initialAngle:3.2 },
      { name:"Callisto", size:0.20, dist:6.0, speed:0.06, color:new THREE.Color(0.41,0.41,0.41),initialAngle:4.9 },
    ]},
  { name:"Saturn",  size:1.7,  dist:31, speed:0.000034, initialAngle:5.8, texture:"saturn.jpg",  roughness:0.9, metalness:0, hasRings:true,
    moons:[
      { name:"Titan",     size:0.21, dist:5.5, speed:0.063, color:new THREE.Color(1.0,0.65,0.0), initialAngle:2.3 },
      { name:"Enceladus", size:0.08, dist:3.2, speed:0.73,  color:new THREE.Color(0.94,0.97,1.0),initialAngle:4.1 },
    ]},
  { name:"Uranus",  size:1.2,  dist:37, speed:0.000012, initialAngle:1.2, texture:"uranus.jpg",  roughness:0.85, metalness:0 },
  { name:"Neptune", size:1.1,  dist:42, speed:0.0000061,initialAngle:6.1, texture:"neptune.jpg", roughness:0.85, metalness:0,
    moons:[{ name:"Triton", size:0.11, dist:3.0, speed:0.17, color:new THREE.Color(0.53,0.81,0.92), initialAngle:0.9 }]},
];

const planetMeshes = [];

function makePlanet(body) {
  const pivot = new THREE.Object3D();
  scene.add(pivot);

  let mesh;
  if (body.texture) {
    // toneMapped:true (default) + zero emissive => never breaches bloom threshold
    const mat = new THREE.MeshStandardMaterial({
      map: loader.load(`/textures/${body.texture}`),
      roughness:  body.roughness ?? 0.7,
      metalness:  body.metalness ?? 0.0,
      emissive:   new THREE.Color(0, 0, 0),
      emissiveIntensity: 0,
    });
    mesh = new THREE.Mesh(new THREE.SphereGeometry(body.size, 64, 64), mat);
  } else {
    const mat = new THREE.MeshStandardMaterial({
      color:     body.color ?? new THREE.Color(0.7, 0.7, 0.7),
      roughness: body.roughness ?? 1,
      metalness: body.metalness ?? 0,
      emissive:  new THREE.Color(0, 0, 0),
      emissiveIntensity: 0,
    });
    mesh = new THREE.Mesh(new THREE.SphereGeometry(body.size, 32, 32), mat);
  }

  mesh.position.x = body.dist;
  pivot.add(mesh);
  pivot.rotation.y = body.initialAngle ?? 0;

  // Saturn rings
  if (body.hasRings) {
    const ringGeo = new THREE.RingGeometry(body.size * 1.3, body.size * 2.2, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      map: loader.load("/textures/saturn_ring.png"),
      side: THREE.DoubleSide, transparent: true, opacity: 0.85,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2.5;
    mesh.add(ring);
  }

  // Orbit line
  const orbitPts = [];
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    orbitPts.push(new THREE.Vector3(Math.cos(a) * body.dist, 0, Math.sin(a) * body.dist));
  }
  const orbitLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(orbitPts),
    new THREE.LineBasicMaterial({ color: 0xffd60a, transparent: true, opacity: 0.18 })
  );
  scene.add(orbitLine);

  // Moons
  const moonsData = [];
  (body.moons || []).forEach((m) => {
    const moonPivot = new THREE.Object3D();
    mesh.add(moonPivot);
    const moonMesh = new THREE.Mesh(
      new THREE.SphereGeometry(m.size, 24, 24),
      new THREE.MeshStandardMaterial({ color: m.color ?? new THREE.Color(0.6,0.6,0.6), roughness:1, metalness:0 })
    );
    moonMesh.position.x = m.dist;
    moonPivot.add(moonMesh);
    moonPivot.rotation.y = m.initialAngle ?? 0;
    moonsData.push({ pivot: moonPivot, speed: m.speed });
  });

  return { pivot, mesh, speed: body.speed, moons: moonsData };
}

celestialBodies.forEach((b) => planetMeshes.push(makePlanet(b)));

/* ═══════════════════════════════════════════
   ASTEROID BELT (main belt, simplified)
═══════════════════════════════════════════ */
const asteroids = [];
for (let i = 0; i < 400; i++) {
  const angle  = Math.random() * Math.PI * 2;
  const radius = 20.5 + Math.random() * 4.5;
  const size   = 0.01 + Math.random() * 0.07;
  const col    = new THREE.Color().setHSL(0.07, 0.3, 0.3 + Math.random() * 0.25);
  const ast = new THREE.Mesh(
    new THREE.SphereGeometry(size, 6, 6),
    new THREE.MeshStandardMaterial({ color: col, roughness:1, metalness:0.1 })
  );
  ast.position.set(Math.cos(angle) * radius, (Math.random()-0.5) * 0.8, Math.sin(angle) * radius);
  scene.add(ast);
  asteroids.push({ mesh: ast, radius, angle, speed: 0.0015 + Math.random() * 0.002 });
}

/* ═══════════════════════════════════════════
   ★ USER BLUE STARS — LocalStorage
   (swap loadStars/saveStars for Supabase later)
═══════════════════════════════════════════ */
const STORAGE_KEY = "cobbie_universe_stars"; // Keep for fallback or migration if needed

async function loadStars() {
  try {
    const { data, error } = await supabase.from('stars').select('*');
    if (error) throw error;
    
    return (data || []).map(row => ({
      id: row.id,
      name: row.name,
      skill: row.skill,
      fear: row.fear,
      goal: row.goal,
      message: row.message,
      confession: row.confession,
      position: { x: row.position_x, y: row.position_y, z: row.position_z },
      createdAt: row.created_at
    }));
  } catch (err) {
    console.error("Error loading stars from Supabase:", err.message);
    // Fallback to local storage if supabase fails or isn't set up
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
  }
}

async function saveStar(starData) {
  try {
    const { error } = await supabase.from('stars').insert({
      id: starData.id,
      name: starData.name,
      skill: starData.skill,
      fear: starData.fear,
      goal: starData.goal,
      message: starData.message,
      confession: starData.confession,
      position_x: starData.position.x,
      position_y: starData.position.y,
      position_z: starData.position.z,
      created_at: starData.createdAt
    });
    if (error) throw error;
    
    // Also save to local storage as backup
    const all = tryLoadLocal();
    all.push(starData);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    return true;
  } catch (err) {
    console.error("Error saving star to Supabase:", err.message);
    return false;
  }
}

function tryLoadLocal() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; }
}

/** Random position in a shell: inside the starfield but beyond the solar system */
function randomStarPos() {
  const theta = Math.random() * Math.PI * 2;
  const phi   = Math.acos(2 * Math.random() - 1);
  const r     = 60 + Math.random() * 110;
  return {
    x: r * Math.sin(phi) * Math.cos(theta),
    y: r * Math.sin(phi) * Math.sin(theta) * 0.4,  // flatten a bit like a galaxy
    z: r * Math.cos(phi),
  };
}

const userStarMeshes = [];   // { group, coreMesh, data }

/** Build a 3-D star geometry: a central core with N outward spikes.
 *  Each spike is a bipyramid (top + bottom triangle fan) giving the
 *  faceted look visible in the reference image.
 */
function makeStarGeometry(numPoints = 6, outerR = 0.38, innerR = 0.14, depth = 0.09) {
  const positions = [];
  const normals   = [];

  const angleStep = (Math.PI * 2) / numPoints;

  for (let i = 0; i < numPoints; i++) {
    const a0 = i * angleStep;
    const a1 = a0 + angleStep;
    const aMid = a0 + angleStep * 0.5;

    // Tip of the spike
    const tipX = Math.cos(a0) * outerR;
    const tipZ = Math.sin(a0) * outerR;

    // The two valley points flanking this tip
    const v0x = Math.cos(aMid - angleStep) * innerR;
    const v0z = Math.sin(aMid - angleStep) * innerR;
    const v1x = Math.cos(aMid) * innerR;
    const v1z = Math.sin(aMid) * innerR;

    // Top face of spike (y = +depth)
    // tri: tip-top, v0-top, v1-top
    positions.push(tipX, depth, tipZ,   v0x, depth, v0z,   v1x, depth, v1z);
    // Bottom face of spike (y = -depth) — reversed winding
    positions.push(tipX, -depth, tipZ,  v1x, -depth, v1z,  v0x, -depth, v0z);

    // Side faces connecting top/bottom
    // Left side: tip-top, v0-top, tip-bot, then v0-top, v0-bot, tip-bot
    positions.push(
      tipX, depth,  tipZ,  v0x, depth,  v0z,  tipX, -depth, tipZ,
      v0x,  depth,  v0z,   v0x, -depth, v0z,  tipX, -depth, tipZ
    );
    // Right side: tip-top, v1-top, tip-bot, then v1-top, v1-bot, tip-bot
    positions.push(
      v1x, depth,  v1z,   tipX,  depth,  tipZ,  tipX, -depth, tipZ,
      v1x, -depth, v1z,   v1x,   depth,  v1z,   tipX, -depth, tipZ
    );
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function createUserStar(data) {
  const g = new THREE.Group();
  g.position.set(data.position.x, data.position.y, data.position.z);

  // Faceted 3-D star — warm gold/white, with a subtle glow
  const coreMat = new THREE.MeshStandardMaterial({
    color:             new THREE.Color(1.0, 0.88, 0.55),
    emissive:          new THREE.Color(1.0, 0.8, 0.3),
    emissiveIntensity: 0.6, // Subtle glow
    roughness:         0.35,
    metalness:         0.45,
    toneMapped:        false, // Needed for bloom
  });
  const starGeo  = makeStarGeometry(6, 0.38, 0.14, 0.09);
  const coreMesh = new THREE.Mesh(starGeo, coreMat);
  g.add(coreMesh);

  scene.add(g);
  userStarMeshes.push({ group: g, coreMesh, data });
  updateStarCount();
}

function updateStarCount() {
  const el = document.getElementById("starCountNum");
  if (el) el.textContent = userStarMeshes.length;
}

// Load persisted stars
loadStars().then(stars => {
  stars.forEach(createUserStar);
});

/* ═══════════════════════════════════════════
   RAYCASTER — click on user stars
═══════════════════════════════════════════ */
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

function openStarCard(data) {
  document.getElementById("cardCreatorName").textContent = data.name;
  document.getElementById("cardSkill").textContent       = data.skill || "—";
  document.getElementById("cardFear").textContent        = data.fear || "—";
  document.getElementById("cardGoal").textContent        = data.goal || "—";
  document.getElementById("cardMessage").textContent     = data.message || "—";
  document.getElementById("cardConfession").textContent  = data.confession || "—";
  const d = new Date(data.createdAt);
  document.getElementById("cardDate").textContent =
    d.toLocaleDateString("en-US", { year:"numeric", month:"short", day:"numeric" });
  document.getElementById("starInfoCard").classList.add("visible");
}
function closeStarCard() { document.getElementById("starInfoCard").classList.remove("visible"); }
document.getElementById("starCardClose").addEventListener("click", closeStarCard);

window.addEventListener("click", (e) => {
  if (e.target.closest("#addStarModal") || e.target.closest("#addStarBtn") ||
      e.target.closest("#starInfoCard") || e.target.closest("#topBar")) return;

  mouse.x =  (e.clientX / window.innerWidth)  * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);

  const hits = raycaster.intersectObjects(userStarMeshes.map(s => s.coreMesh));
  if (hits.length) {
    const entry = userStarMeshes.find(s => s.coreMesh === hits[0].object);
    if (entry) openStarCard(entry.data);
  } else {
    closeStarCard();
  }
});

/* ═══════════════════════════════════════════
   PROXIMITY DETECTION
═══════════════════════════════════════════ */
const PROX_DIST = 45;
let frameCount = 0;

function checkProximity() {
  let closest = null, closestD = Infinity;
  userStarMeshes.forEach(s => {
    const d = camera.position.distanceTo(s.group.position);
    if (d < closestD) { closestD = d; closest = s; }
  });
  const hud = document.getElementById("proximityHUD");
  if (closest && closestD < PROX_DIST) {
    hud.classList.add("visible");
    document.getElementById("proximityText").textContent =
      `Near ${closest.data.name}'s star — click to read their message`;
  } else {
    hud.classList.remove("visible");
  }
}

/* ═══════════════════════════════════════════
   ANIMATE LOOP
═══════════════════════════════════════════ */
let speed = 1;
let paused = false;

function animate() {
  requestAnimationFrame(animate);
  frameCount++;
  if (!paused) {
    const s = speed;
    // Planets orbit
    planetMeshes.forEach((p, i) => {
      p.pivot.rotation.y += celestialBodies[i].speed * s;
      p.mesh.rotation.y  += 0.004 * s;
      p.moons.forEach(m => { m.pivot.rotation.y += m.speed * s; });
    });
    // Sun spin
    sun.rotation.y += 0.001 * s;
    // Asteroids
    asteroids.forEach(a => {
      a.angle += a.speed * s;
      a.mesh.position.x = Math.cos(a.angle) * a.radius;
      a.mesh.position.z = Math.sin(a.angle) * a.radius;
    });
    // Gently rotate user stars so they feel alive
    userStarMeshes.forEach((s) => {
      s.coreMesh.rotation.y += 0.003;
    });
  }
  if (frameCount % 12 === 0) checkProximity();
  controls.update();
  composer.render();
}
animate();

/* ═══════════════════════════════════════════
   CAMERA FLY-TO + HOME
═══════════════════════════════════════════ */
function flyTo(targetPos, cameraDestPos, duration = 2000) {
  const tgt      = new THREE.Vector3(targetPos.x,    targetPos.y,    targetPos.z);
  const dest     = new THREE.Vector3(cameraDestPos.x, cameraDestPos.y, cameraDestPos.z);
  const startPos = camera.position.clone();
  const startTgt = controls.target.clone();
  const t0 = performance.now();
  function step(now) {
    const p    = Math.min((now - t0) / duration, 1);
    const ease = p < 0.5 ? 4*p*p*p : 1 - Math.pow(-2*p+2, 3)/2;
    camera.position.lerpVectors(startPos, dest, ease);
    controls.target.lerpVectors(startTgt, tgt, ease);
    if (p < 1) requestAnimationFrame(step); else controls.update();
  }
  requestAnimationFrame(step);
}

function flyToStar(pos) {
  const tgt  = new THREE.Vector3(pos.x, pos.y, pos.z);
  const dir  = tgt.clone().length() > 0.01 ? tgt.clone().normalize() : new THREE.Vector3(0, 0, 1);
  const dest = tgt.clone().addScaledVector(dir, -9);
  flyTo({ x: tgt.x, y: tgt.y, z: tgt.z }, { x: dest.x, y: dest.y, z: dest.z });
}

function flyHome() {
  flyTo({ x: 0, y: 0, z: 0 }, { x: 0, y: 30, z: 70 }, 1800);
}

// Wire up home button
const homeBtn = document.getElementById("homeBtn");
if (homeBtn) homeBtn.addEventListener("click", flyHome);

/* ═══════════════════════════════════════════
   MODAL / FORM LOGIC
═══════════════════════════════════════════ */
const overlay       = document.getElementById("modalOverlay");
const addStarBtn    = document.getElementById("addStarBtn");
const modalClose    = document.getElementById("modalCloseBtn");
const submitBtn     = document.getElementById("submitStarBtn");

const nameInput     = document.getElementById("starCreatorName");
const skillInput    = document.getElementById("starSkill");
const fearInput     = document.getElementById("starFear");
const goalInput     = document.getElementById("starGoal");
const msgInput      = document.getElementById("starMessage");
const confInput     = document.getElementById("starConfession");

const openModal  = () => { overlay.classList.add("open"); nameInput.focus(); };
const closeModal = () => overlay.classList.remove("open");

addStarBtn.addEventListener("click", openModal);
modalClose.addEventListener("click", closeModal);
overlay.addEventListener("click", e => { if (e.target === overlay) closeModal(); });

function validate() {
  submitBtn.disabled = !(
    nameInput.value.trim() &&
    skillInput.value.trim() &&
    fearInput.value.trim() &&
    goalInput.value.trim() &&
    msgInput.value.trim() &&
    confInput.value.trim()
  );
}

[nameInput, skillInput, fearInput, goalInput, msgInput, confInput].forEach(el => {
  if (el) el.addEventListener("input", validate);
});

submitBtn.addEventListener("click", async () => {
  const name       = nameInput.value.trim();
  const skill      = skillInput.value.trim();
  const fear       = fearInput.value.trim();
  const goal       = goalInput.value.trim();
  const message    = msgInput.value.trim();
  const confession = confInput.value.trim();

  if (!name || !skill || !fear || !goal || !message || !confession) return;

  submitBtn.disabled = true;
  submitBtn.textContent = "Launching...";

  const newStar = {
    id:        crypto.randomUUID?.() ?? String(Date.now()),
    name, skill, fear, goal, message, confession,
    position:  randomStarPos(),
    createdAt: new Date().toISOString(),
  };

  const success = await saveStar(newStar);
  
  if (success) {
    createUserStar(newStar);
    closeModal();
    nameInput.value = ""; skillInput.value = ""; fearInput.value = "";
    goalInput.value = ""; msgInput.value = ""; confInput.value = "";
    showToast("✦ Your star is shining in the Cobbie Universe!", "success");
    flyToStar(newStar.position);
  } else {
    showToast("Error launching star. Try again later.", "error");
  }
  
  submitBtn.textContent = "✦ Launch My Star";
  validate();
});

/* ═══════════════════════════════════════════
   TOAST
═══════════════════════════════════════════ */
let toastTimer;
function showToast(text, type = "success") {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.className = `show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = type; }, 3800);
}

/* ═══════════════════════════════════════════
   KEYBOARD SHORTCUTS
═══════════════════════════════════════════ */
let currentStarIndex = -1;

window.addEventListener("keydown", e => {
  if (document.activeElement === nameInput || document.activeElement === msgInput) return;
  if (e.key === "Escape")    { closeModal(); closeStarCard(); }
  if (e.key.toLowerCase() === "n") openModal();
  if (e.key.toLowerCase() === "h") {
      currentStarIndex = -1; // Reset when flying home
      flyHome();
  }
  if (e.key.toLowerCase() === "j") {
      if (userStarMeshes.length === 0) {
          showToast("No stars placed yet. Press N to add one!", "error");
          return;
      }
      currentStarIndex = (currentStarIndex + 1) % userStarMeshes.length;
      const targetStar = userStarMeshes[currentStarIndex];
      flyToStar(targetStar.data.position);
      showToast(`Navigating to ${targetStar.data.name}'s star...`, "success");
  }
});

/* ═══════════════════════════════════════════
   RESIZE
═══════════════════════════════════════════ */
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});
