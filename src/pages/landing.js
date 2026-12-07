/**
 * LIBRAX Landing Page
 * Features Three.js subtle 3D digital library polyhedron + GSAP entrance animations.
 */
import * as THREE from 'three';
import gsap from 'gsap';
import { getDashboardMetrics } from '../services/transaction-service.js';
import { escapeHTML } from '../utils/formatters.js';

export function renderLandingPage(container, navigate) {
  const metrics = getDashboardMetrics();

  container.innerHTML = `
    <div class="landing-shell">
      <header class="landing-nav">
        <div class="landing-nav-inner">
          <div class="brand-mark">
            <div class="brand-icon" aria-hidden="true">
              <i data-lucide="library" style="width:20px;height:20px;"></i>
            </div>
            <div>
              <span>LIBRAX</span>
              <span style="font-size:0.72rem;color:var(--accent-cyan);display:block;font-weight:500;">SMARTER LIBRARY. INTELLIGENT LEARNING.</span>
            </div>
          </div>

          <nav class="landing-links" aria-label="Landing Navigation">
            <a href="#features">Features</a>
            <a href="#math-lab">Mathematics Lab</a>
            <a href="#about">About PBL</a>
          </nav>

          <div class="toolbar-group">
            <button type="button" class="btn btn-secondary btn-sm" id="nav-student-portal">
              <i data-lucide="graduation-cap" style="width:15px;height:15px;"></i>
              <span>Student Page</span>
            </button>
            <button type="button" class="btn btn-primary" id="nav-get-started">
              <i data-lucide="shield" style="width:15px;height:15px;"></i>
              <span>Admin Page</span>
            </button>
          </div>
        </div>
      </header>

      <main class="landing-container">
        <section class="hero-section">
          <div class="hero-copy">
            <div class="hero-pill">
              <i data-lucide="cpu" style="width:14px;height:14px;"></i>
              <span>Discrete Structures & Mathematical Modelling PBL</span>
            </div>
            <h1 class="hero-title">THE FUTURE OF <span class="text-gradient">SMART LIBRARY MANAGEMENT</span></h1>
            <p class="hero-subtitle">
              One intelligent platform to manage books, students, borrowing, reservations, analytics, and mathematical intelligence.
            </p>
            <div class="hero-actions">
              <button type="button" class="btn btn-primary btn-lg" id="hero-get-started">
                <i data-lucide="shield" style="width:18px;height:18px;"></i>
                <span>Get Started (Admin)</span>
              </button>
              <button type="button" class="btn btn-secondary btn-lg" id="hero-student-portal">
                <i data-lucide="graduation-cap" style="width:18px;height:18px;"></i>
                <span>Student Page</span>
              </button>
              <button type="button" class="btn btn-violet btn-lg" id="hero-math-lab">
                <i data-lucide="sigma" style="width:18px;height:18px;"></i>
                <span>Math Lab</span>
              </button>
              <a href="#features" class="btn btn-ghost btn-lg">
                <span>Explore Features</span>
              </a>
            </div>
          </div>

          <div class="hero-visual" aria-label="Interactive 3D Digital Library Model">
            <canvas id="librax-hero-canvas"></canvas>
            <div class="hero-visual-badge">
              <span><strong>LIBRAX Core</strong> · Interactive 3D Library</span>
              <span class="badge badge-info">Drag or Move Pointer</span>
            </div>
          </div>
        </section>

        <section class="landing-section" aria-label="Live Library Snapshot">
          <div class="stats-strip">
            <div class="glass-card interactive">
              <div class="kpi-value text-gradient">${metrics.kpis.totalBooks}</div>
              <div class="kpi-label">Total Book Copies (${metrics.kpis.totalTitles} Titles)</div>
            </div>
            <div class="glass-card interactive">
              <div class="kpi-value" style="color:var(--accent-gold);">${metrics.kpis.registeredStudents}</div>
              <div class="kpi-label">Registered Students</div>
            </div>
            <div class="glass-card interactive">
              <div class="kpi-value" style="color:var(--info);">6 Units</div>
              <div class="kpi-label">Interactive Discrete Math Lab</div>
            </div>
            <div class="glass-card interactive">
              <div class="kpi-value" style="color:var(--success);">100%</div>
              <div class="kpi-label">Local Persistent Prototype</div>
            </div>
          </div>
        </section>

        <section id="features" class="landing-section">
          <div class="section-heading">
            <h2>Core Platform Capabilities</h2>
            <p class="text-muted">Every circulation workflow, validation rule, chart, and math calculator is live and backed by synchronized storage.</p>
          </div>
          <div class="feature-grid">
            <article class="glass-card interactive">
              <div class="kpi-icon" style="background:rgba(212,168,83,0.14);color:var(--accent-gold);"><i data-lucide="book-open"></i></div>
              <h3>Catalog & Inventory</h3>
              <p class="text-muted">Full CRUD book management with ISBN uniqueness checks, availability tracking, sorting, and pagination.</p>
            </article>
            <article class="glass-card interactive">
              <div class="kpi-icon" style="background:rgba(82,163,136,0.15);color:var(--success);"><i data-lucide="arrow-left-right"></i></div>
              <h3>14-Step Issue & Return</h3>
              <p class="text-muted">Automated eligibility checks, overdue fine calculation (₹5/day default), and printable circulation receipts.</p>
            </article>
            <article class="glass-card interactive">
              <div class="kpi-icon" style="background:rgba(122,158,194,0.15);color:var(--info);"><i data-lucide="bookmark-check"></i></div>
              <h3>FCFS Reservations & Fines</h3>
              <p class="text-muted">First-come, first-served hold queue with automatic promotion on return, expiry handling, and fine ledger.</p>
            </article>
          </div>
        </section>

        <section id="math-lab" class="landing-section">
          <div class="glass-card" style="background:var(--gradient-surface);border-color:var(--border-glow);">
            <div class="card-header">
              <div>
                <span class="badge badge-violet" style="margin-bottom:0.5rem;">Academic Core · Course UE25CS2301</span>
                <h2 style="margin:0;">Six-Unit Mathematics Intelligence Lab</h2>
              </div>
              <button type="button" class="btn btn-primary" id="open-math-from-landing">Open Math Lab</button>
            </div>
            <div class="feature-grid" style="margin-top:0.75rem;">
              <div><strong>1. Propositional Logic</strong><p class="text-muted" style="font-size:0.86rem;">Eligibility rules, De Morgan equivalence & live truth tables.</p></div>
              <div><strong>2. Combinatorics & Counting</strong><p class="text-muted" style="font-size:0.86rem;">nCr, nPr, repetition, Binomial Theorem & induction proofs.</p></div>
              <div><strong>3. Relations & Functions</strong><p class="text-muted" style="font-size:0.86rem;">0-1 matrices, Pigeonhole Principle, Hasse diagrams & partitions.</p></div>
              <div><strong>4. Recurrence Relations</strong><p class="text-muted" style="font-size:0.86rem;">1st & 2nd-order inventory modeling with Chart.js projections.</p></div>
              <div><strong>5. Graph Theory</strong><p class="text-muted" style="font-size:0.86rem;">Student-book-category network, BFS paths, bridges & Huffman codes.</p></div>
              <div><strong>6. AI & Optimization</strong><p class="text-muted" style="font-size:0.86rem;">Gradient descent, Hessian convexity, Lagrange & smart recommendations.</p></div>
            </div>
          </div>
        </section>

        <section id="about" class="landing-section">
          <div class="glass-card">
            <h3>About This Project</h3>
            <p class="text-muted" style="margin-bottom:0;">
              Built for college Problem-Based Learning (PBL) evaluation, <strong>LIBRAX</strong> unifies practical library circulation
              with Discrete Structures for Computing. All data is persisted locally in your browser's LocalStorage with JSON backup/restore
              and a one-click reset for live classroom demonstrations.
            </p>
          </div>
        </section>
      </main>

      <footer class="landing-footer">
        <div class="landing-container" style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:1rem;">
          <span><strong>LIBRAX</strong> · Smarter Library. Intelligent Learning.</span>
          <span>${escapeHTML('Academic PBL Prototype · Runs Locally via Vite + ES6+')}</span>
        </div>
      </footer>
    </div>
  `;

  document.getElementById('nav-get-started')?.addEventListener('click', () => navigate('admin'));
  document.getElementById('nav-student-portal')?.addEventListener('click', () => navigate('student'));
  document.getElementById('hero-get-started')?.addEventListener('click', () => navigate('dashboard'));
  document.getElementById('hero-student-portal')?.addEventListener('click', () => navigate('student'));
  document.getElementById('hero-math-lab')?.addEventListener('click', () => navigate('mathematics'));
  document.getElementById('open-math-from-landing')?.addEventListener('click', () => navigate('mathematics'));

  // Subtle GSAP entrance
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!prefersReduced) {
    gsap.from('.hero-copy > *', {
      y: 18,
      opacity: 0,
      duration: 0.55,
      stagger: 0.08,
      ease: 'power2.out',
      clearProps: 'transform,opacity'
    });
  }

  // Three.js subtle animated 3D geometric knowledge crystal + orbiting nodes
  const cleanupThree = initHeroThreeScene(document.getElementById('librax-hero-canvas'), prefersReduced);
  return () => {
    cleanupThree();
  };
}

function initHeroThreeScene(canvas, prefersReduced) {
  if (!canvas) return () => {};

  let renderer;
  let animId = null;
  const disposables = [];

  try {
    const parent = canvas.parentElement;
    const width = parent?.clientWidth || 480;
    const height = parent?.clientHeight || 390;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.45, 6.2);

    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    // Studio Lighting (Warm Champagne Gold + Soft Ivory Key + Sage Rim)
    const ambient = new THREE.AmbientLight(0xf3f1ec, 0.65);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffe4b5, 2.2);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x52a388, 1.35);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    const coreGlow = new THREE.PointLight(0xd4a853, 2.4, 12);
    coreGlow.position.set(0, 0, 0);
    scene.add(coreGlow);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    // 1. Central Faceted Obsidian & Gold Knowledge Crystal
    const crystalGeo = new THREE.OctahedronGeometry(0.92, 0);
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xd4a853,
      metalness: 0.72,
      roughness: 0.2,
      emissive: 0x3b2a0b,
      emissiveIntensity: 0.45
    });
    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    rootGroup.add(crystal);
    disposables.push(crystalGeo, crystalMat);

    const cageGeo = new THREE.IcosahedronGeometry(1.18, 1);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0xe7cb8f,
      wireframe: true,
      transparent: true,
      opacity: 0.22
    });
    const cage = new THREE.Mesh(cageGeo, cageMat);
    rootGroup.add(cage);
    disposables.push(cageGeo, cageMat);

    // 2. Sculpted Brass Astrolabe Rings
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xd4a853,
      metalness: 0.85,
      roughness: 0.24
    });
    const ringSageMat = new THREE.MeshStandardMaterial({
      color: 0x52a388,
      metalness: 0.65,
      roughness: 0.3
    });
    disposables.push(ringMat, ringSageMat);

    const ring1Geo = new THREE.TorusGeometry(1.65, 0.028, 16, 80);
    const ring1 = new THREE.Mesh(ring1Geo, ringMat);
    ring1.rotation.x = Math.PI * 0.36;
    rootGroup.add(ring1);
    disposables.push(ring1Geo);

    const ring2Geo = new THREE.TorusGeometry(2.05, 0.022, 16, 80);
    const ring2 = new THREE.Mesh(ring2Geo, ringSageMat);
    ring2.rotation.y = Math.PI * 0.28;
    ring2.rotation.x = -Math.PI * 0.22;
    rootGroup.add(ring2);
    disposables.push(ring2Geo);

    // 3. Orbiting 3D Hardcover Books (cover + gold spine + ivory pages)
    const bookColors = [0x2a394a, 0x472d2d, 0x243b36, 0x3b3022, 0x2d2e3c, 0x423326, 0x1f363d, 0x3a2a38];
    const coverGeo = new THREE.BoxGeometry(0.42, 0.58, 0.11);
    const pagesGeo = new THREE.BoxGeometry(0.39, 0.54, 0.082);
    const spineGeo = new THREE.BoxGeometry(0.055, 0.585, 0.116);
    const pagesMat = new THREE.MeshStandardMaterial({ color: 0xf3efe4, roughness: 0.85, metalness: 0.05 });
    const spineMat = new THREE.MeshStandardMaterial({ color: 0xd4a853, roughness: 0.25, metalness: 0.82 });
    disposables.push(coverGeo, pagesGeo, spineGeo, pagesMat, spineMat);

    const bookOrbiters = [];
    const totalBooks = 8;
    for (let i = 0; i < totalBooks; i++) {
      const bookGroup = new THREE.Group();
      const coverMat = new THREE.MeshStandardMaterial({
        color: bookColors[i % bookColors.length],
        roughness: 0.42,
        metalness: 0.22
      });
      disposables.push(coverMat);

      const coverMesh = new THREE.Mesh(coverGeo, coverMat);
      const pagesMesh = new THREE.Mesh(pagesGeo, pagesMat);
      pagesMesh.position.x = 0.02;
      const spineMesh = new THREE.Mesh(spineGeo, spineMat);
      spineMesh.position.x = -0.19;

      bookGroup.add(coverMesh, pagesMesh, spineMesh);

      const angle = (i / totalBooks) * Math.PI * 2;
      const radius = 2.38;
      bookGroup.position.set(Math.cos(angle) * radius, Math.sin(angle * 2) * 0.42, Math.sin(angle) * radius);
      bookGroup.rotation.y = -angle + Math.PI / 2;
      bookGroup.rotation.z = 0.14;

      rootGroup.add(bookGroup);
      bookOrbiters.push({ group: bookGroup, baseAngle: angle, radius, phase: i * 0.8 });
    }

    // Pointer parallax & drag rotation
    let targetRotX = 0.12;
    let targetRotY = 0;
    let isDragging = false;
    let prevX = 0;
    let prevY = 0;

    const onPointerDown = (e) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    };
    const onPointerUp = () => { isDragging = false; };
    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (isDragging) {
        targetRotY += (e.clientX - prevX) * 0.01;
        targetRotX = Math.max(-0.6, Math.min(0.6, targetRotX + (e.clientY - prevY) * 0.008));
        prevX = e.clientX;
        prevY = e.clientY;
      } else {
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
        targetRotX = ny * 0.22;
        if (!prefersReduced) {
          rootGroup.rotation.z = -nx * 0.08;
        }
      }
    };

    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (!parent) return;
      const w = parent.clientWidth || 480;
      const h = parent.clientHeight || 390;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', onResize);

    const startTime = performance.now();
    const renderFrame = () => {
      const t = (performance.now() - startTime) * 0.001;
      if (!prefersReduced) {
        if (!isDragging) {
          targetRotY += 0.0038;
        }
        rootGroup.rotation.y += (targetRotY - rootGroup.rotation.y) * 0.08;
        rootGroup.rotation.x += (targetRotX - rootGroup.rotation.x) * 0.08;

        crystal.rotation.y = t * 0.55;
        crystal.rotation.x = Math.sin(t * 0.7) * 0.2;
        cage.rotation.y = -t * 0.28;
        ring1.rotation.z = t * 0.25;
        ring2.rotation.z = -t * 0.18;

        bookOrbiters.forEach((b) => {
          b.group.position.y = Math.sin(t * 1.4 + b.phase) * 0.36;
          b.group.rotation.x = Math.sin(t * 0.9 + b.phase) * 0.12;
        });
      }
      renderer.render(scene, camera);
      if (!prefersReduced) {
        animId = requestAnimationFrame(renderFrame);
      }
    };
    renderFrame();

    return () => {
      if (animId !== null) cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      disposables.forEach((item) => item?.dispose?.());
      renderer.dispose();
    };
  } catch (err) {
    console.warn('[LIBRAX WebGL Fallback]', err);
    return () => {
      if (animId !== null) cancelAnimationFrame(animId);
      disposables.forEach((item) => item?.dispose?.());
      renderer?.dispose();
    };
  }
}
