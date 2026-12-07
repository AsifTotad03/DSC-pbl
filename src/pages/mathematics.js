/**
 * LIBRAX Mathematics Lab (Six Required Academic Concepts – Units 1 to 6)
 */
import * as THREE from 'three';
import { getState } from '../services/storage.js';
import {
  evaluateBorrowingLogic,
  computeCombinatorics,
  analyzeLibraryRelations,
  solveRecurrenceModel,
  buildLibraryGraph,
  findShortestPathBFS,
  generatePrefixCodes,
  runGradientDescent,
  solveLagrangeAllocation,
  getSmartRecommendations
} from '../services/mathematics-service.js';
import { evaluateIssueEligibility } from '../services/transaction-service.js';
import { createChart, destroyCharts } from '../utils/chart-utils.js';
import { escapeHTML } from '../utils/formatters.js';
import { renderIcons } from '../utils/icons.js';

const UNITS = [
  { id: 'logic', label: '1. Propositional Logic', icon: 'binary' },
  { id: 'combinatorics', label: '2. Combinatorics', icon: 'sigma' },
  { id: 'relations', label: '3. Relations & Functions', icon: 'git-compare' },
  { id: 'recurrence', label: '4. Recurrence Relations', icon: 'trending-up' },
  { id: 'graph', label: '5. Graph Theory', icon: 'share-2' },
  { id: 'optimization', label: '6. AI & Optimization', icon: 'cpu' }
];

export function renderMathematicsPage(container) {
  let activeUnit = 'logic';
  const charts = [];
  let cleanupThreeSurface = null;

  // Unit states
  const logicState = { pActive: true, qAvailable: true, rLimitOk: true, sNoOverdue: true, sampleStudent: '', sampleBook: '' };
  const combState = { n: 10, r: 3 };
  const relState = { category: 'all' };
  const recState = {
    mode: 'first-order',
    initialBorrowed: 26,
    avgNewIssues: 5,
    avgReturns: 3,
    periods: 10,
    c1: 1.15,
    c2: -0.25,
    b0: 18,
    b1: 22
  };
  const graphState = { startNode: '', targetNode: '' };
  const optState = {
    x0: 12,
    y0: 10,
    targetX: 4,
    targetY: 3,
    lr1: 0.12,
    lr2: 0.32,
    iterations: 16,
    budget: 12000,
    costPrint: 500,
    costDigital: 250,
    studentId: ''
  };

  function draw() {
    destroyCharts(charts);
    if (typeof cleanupThreeSurface === 'function') {
      cleanupThreeSurface();
      cleanupThreeSurface = null;
    }

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Mathematics & Discrete Structures Lab</h1>
          <p class="text-muted" style="margin:0;">Interactive computational models for Course UE25CS2301 integrated directly with LIBRAX records.</p>
        </div>
        <span class="badge badge-violet">6 Academic Units · Live Calculators</span>
      </div>

      <div class="tab-bar" role="tablist" aria-label="Mathematics Lab Units">
        ${UNITS.map(
          (u) => `
          <button type="button" role="tab" aria-selected="${activeUnit === u.id}" class="tab-btn ${activeUnit === u.id ? 'active' : ''}" data-math-unit="${u.id}">
            <i data-lucide="${u.icon}" style="width:15px;height:15px;"></i>
            <span>${escapeHTML(u.label)}</span>
          </button>`
        ).join('')}
      </div>

      <div id="math-unit-stage"></div>
    `;

    const stage = document.getElementById('math-unit-stage');
    if (activeUnit === 'logic') renderUnit1Logic(stage);
    else if (activeUnit === 'combinatorics') renderUnit2Combinatorics(stage);
    else if (activeUnit === 'relations') renderUnit3Relations(stage);
    else if (activeUnit === 'recurrence') renderUnit4Recurrence(stage);
    else if (activeUnit === 'graph') renderUnit5Graph(stage);
    else renderUnit6Optimization(stage);

    container.querySelectorAll('[data-math-unit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeUnit = btn.dataset.mathUnit;
        draw();
      });
    });

    renderIcons(container);
  }

  // --------------------------------------------------------------------------
  // UNIT 1: PROPOSITIONAL LOGIC
  // --------------------------------------------------------------------------
  function renderUnit1Logic(stage) {
    const store = getState();
    const res = evaluateBorrowingLogic(logicState);

    stage.innerHTML = `
      <div class="math-layout">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Unit 1: Logic & Propositional Reasoning</h3>
            <span class="badge badge-info">Eligibility Engine</span>
          </div>
          <p class="text-muted">Library issue eligibility is governed by Boolean propositions, De Morgan's equivalence, and Modus Ponens inference rules.</p>
          <div class="formula-box" style="margin-bottom:1rem;">
            Eligible(P, Q, R) = P ∧ Q ∧ R ≡ ¬(¬P ∨ ¬Q ∨ ¬R)
          </div>

          <div class="form-grid" style="margin-bottom:1rem;">
            <div class="form-group">
              <label class="form-label">Load Real Student</label>
              <select class="form-control" id="logic-real-stu">
                <option value="">-- Custom Manual Toggles --</option>
                ${store.students.map((s) => `<option value="${escapeHTML(s.studentId)}" ${logicState.sampleStudent === s.studentId ? 'selected' : ''}>${escapeHTML(s.studentId)} (${escapeHTML(s.fullName)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Load Real Book</label>
              <select class="form-control" id="logic-real-book">
                <option value="">-- Custom Manual Toggles --</option>
                ${store.books.map((b) => `<option value="${escapeHTML(b.bookId)}" ${logicState.sampleBook === b.bookId ? 'selected' : ''}>${escapeHTML(b.bookId)} (${b.availableCopies} avail)</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="step-list" style="margin-bottom:1rem;">
            <label class="step-check"><span><strong>P:</strong> Student Account Active</span><input type="checkbox" id="chk-p" ${logicState.pActive ? 'checked' : ''} /></label>
            <label class="step-check"><span><strong>Q:</strong> Book Copy Available</span><input type="checkbox" id="chk-q" ${logicState.qAvailable ? 'checked' : ''} /></label>
            <label class="step-check"><span><strong>R:</strong> Borrowing Limit Not Reached</span><input type="checkbox" id="chk-r" ${logicState.rLimitOk ? 'checked' : ''} /></label>
            <label class="step-check"><span><strong>S:</strong> No Overdue Books (Extended Rule)</span><input type="checkbox" id="chk-s" ${logicState.sNoOverdue ? 'checked' : ''} /></label>
          </div>

          <div class="step-check ${res.strictEligible ? 'pass' : 'fail'}" style="margin-bottom:1rem;">
            <div>
              <strong>Core Formula (P ∧ Q ∧ R): ${res.coreEligible ? 'TRUE' : 'FALSE'}</strong>
              <div class="text-muted" style="font-size:0.8rem;">With Overdue Guard (∧ S): ${res.strictEligible ? 'ELIGIBLE TO BORROW' : 'NOT ELIGIBLE'}</div>
            </div>
            <span class="badge ${res.strictEligible ? 'badge-success' : 'badge-danger'}">${res.strictEligible ? 'APPROVED' : 'DENIED'}</span>
          </div>

          <div class="step-list">
            ${res.rulesOfInference.map((r) => `<div class="step-check"><div><strong>${escapeHTML(r.rule)}</strong><div class="mono text-muted" style="font-size:0.78rem;">${escapeHTML(r.expression)}</div></div></div>`).join('')}
          </div>
        </div>

        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Complete Truth Table (2³ = 8 States)</h3>
            <span class="badge badge-violet">Current Row Highlighted</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>P (Active)</th>
                  <th>Q (Avail)</th>
                  <th>R (Limit OK)</th>
                  <th>¬P ∨ ¬Q</th>
                  <th>Eligible (P ∧ Q ∧ R)</th>
                </tr>
              </thead>
              <tbody>
                ${res.truthTable
                  .map(
                    (row) => `
                  <tr class="${row.isCurrent ? 'truth-table-highlight' : ''}">
                    <td class="mono">${row.p ? 'T' : 'F'}</td>
                    <td class="mono">${row.q ? 'T' : 'F'}</td>
                    <td class="mono">${row.r ? 'T' : 'F'}</td>
                    <td class="mono">${row.notPOrNotQ ? 'T' : 'F'}</td>
                    <td><span class="badge ${row.eligible ? 'badge-success' : 'badge-danger'}">${row.eligible ? 'TRUE' : 'FALSE'}</span></td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    ['p', 'q', 'r', 's'].forEach((k) => {
      document.getElementById(`chk-${k}`)?.addEventListener('change', (e) => {
        const keyMap = { p: 'pActive', q: 'qAvailable', r: 'rLimitOk', s: 'sNoOverdue' };
        logicState[keyMap[k]] = e.target.checked;
        draw();
      });
    });

    const syncReal = () => {
      logicState.sampleStudent = document.getElementById('logic-real-stu')?.value || '';
      logicState.sampleBook = document.getElementById('logic-real-book')?.value || '';
      if (logicState.sampleStudent && logicState.sampleBook) {
        const ev = evaluateIssueEligibility(logicState.sampleStudent, logicState.sampleBook);
        logicState.pActive = ev.checks[1].passed;
        logicState.qAvailable = ev.checks[4].passed;
        logicState.rLimitOk = ev.checks[2].passed;
        logicState.sNoOverdue = ev.checks[3].passed;
      }
      draw();
    };
    document.getElementById('logic-real-stu')?.addEventListener('change', syncReal);
    document.getElementById('logic-real-book')?.addEventListener('change', syncReal);
  }

  // --------------------------------------------------------------------------
  // UNIT 2: COMBINATORICS & COUNTING
  // --------------------------------------------------------------------------
  function renderUnit2Combinatorics(stage) {
    const out = computeCombinatorics(combState);

    stage.innerHTML = `
      <div class="math-layout">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Unit 2: Combinatorics & Counting Techniques</h3>
            <span class="badge badge-info">BigInt Safe (n ≤ 170)</span>
          </div>
          <p class="text-muted">Analyze how many distinct ways students can select <strong>r</strong> books from <strong>n</strong> available titles, arrange shelf orders, or allocate duplicate copies.</p>
          <div class="formula-box" style="margin-bottom:1rem;">
            C(n, r) = n! / (r! × (n − r)!) &nbsp;|&nbsp; P(n, r) = n! / (n − r)!
          </div>

          <div class="form-grid" style="margin-bottom:1rem;">
            <div class="form-group">
              <label class="form-label" for="comb-n">Total Books (n, 0–170)</label>
              <input type="number" class="form-control" id="comb-n" min="0" max="170" value="${combState.n}" />
            </div>
            <div class="form-group">
              <label class="form-label" for="comb-r">Books Selected (r, 0–n)</label>
              <input type="number" class="form-control" id="comb-r" min="0" max="170" value="${combState.r}" />
            </div>
          </div>
          <button type="button" class="btn btn-primary" id="comb-calc-btn">Calculate Combinations</button>

          ${
            out.error
              ? `<div class="step-check fail" style="margin-top:1rem;"><strong class="text-danger">${escapeHTML(out.error)}</strong></div>`
              : `<div class="step-list" style="margin-top:1rem;">
                  <div class="step-check pass"><span>Combinations C(${out.n}, ${out.r})</span><strong class="mono">${escapeHTML(out.nCr)}</strong></div>
                  <div class="step-check"><span>Permutations P(${out.n}, ${out.r})</span><strong class="mono">${escapeHTML(out.nPr)}</strong></div>
                  <div class="step-check"><span>With Repetition C(n+r-1, r)</span><strong class="mono">${escapeHTML(out.repComb)}</strong></div>
                </div>`
          }
        </div>

        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Binomial Theorem, Induction & Well-Ordering</h3>
          </div>
          ${
            out.error
              ? `<p class="text-muted">Provide valid inputs (0 ≤ r ≤ n ≤ 170) to view theoretical verification.</p>`
              : `<div class="step-list">
                  <div class="step-check">
                    <div>
                      <strong>Binomial Expansion (k = ${out.binomialK})</strong>
                      <div class="mono text-info" style="font-size:0.82rem;margin-top:4px;">${escapeHTML(out.binomialExpansion)}</div>
                    </div>
                  </div>
                  <div class="step-check">
                    <div>
                      <strong>Mathematical Induction Verification</strong>
                      <div class="text-muted" style="font-size:0.84rem;margin-top:4px;">${escapeHTML(out.inductionNote)}</div>
                    </div>
                  </div>
                  <div class="step-check">
                    <div>
                      <strong>Well-Ordering Principle in Queue Scheduling</strong>
                      <div class="text-muted" style="font-size:0.84rem;margin-top:4px;">${escapeHTML(out.wellOrderingNote)}</div>
                    </div>
                  </div>
                  <div class="step-check">
                    <div>
                      <strong>Example Library Application</strong>
                      <div class="text-muted" style="font-size:0.84rem;margin-top:4px;">Selecting ${out.r} reference books from ${out.n} recommended titles yields ${escapeHTML(out.nCr)} unique reading packs.</div>
                    </div>
                  </div>
                </div>`
          }
        </div>
      </div>
    `;

    document.getElementById('comb-calc-btn')?.addEventListener('click', () => {
      combState.n = Number(document.getElementById('comb-n')?.value);
      combState.r = Number(document.getElementById('comb-r')?.value);
      draw();
    });
  }

  // --------------------------------------------------------------------------
  // UNIT 3: RELATIONS & FUNCTIONS
  // --------------------------------------------------------------------------
  function renderUnit3Relations(stage) {
    const store = getState();
    const cats = Array.from(new Set(store.books.map((b) => b.category))).sort();
    const rel = analyzeLibraryRelations(relState.category);

    // SVG bipartite diagram
    const svgW = 540;
    const svgH = 260;
    const stuCoords = new Map();
    const bkCoords = new Map();
    rel.studentSet.forEach((s, i) => stuCoords.set(s.id, { x: 100, y: 36 + i * 38, label: `${s.id} (${s.label})` }));
    rel.bookSet.forEach((b, i) => bkCoords.set(b.id, { x: 410, y: 36 + i * 38, label: `${b.id}: ${b.label}` }));

    const svgLines = rel.pairs
      .map((p) => {
        const a = stuCoords.get(p.studentId);
        const b = bkCoords.get(p.bookId);
        if (!a || !b) return '';
        return `<line x1="${a.x + 12}" y1="${a.y}" x2="${b.x - 12}" y2="${b.y}" stroke="#d4a853" stroke-width="2" opacity="0.82" />`;
      })
      .join('');

    const svgStudents = Array.from(stuCoords.entries())
      .map(
        ([, pt]) => `
        <circle cx="${pt.x}" cy="${pt.y}" r="8" fill="#7a9ec2" />
        <text x="${pt.x - 14}" y="${pt.y + 4}" text-anchor="end" fill="#e5e0d6" font-size="11">${escapeHTML(pt.label)}</text>`
      )
      .join('');

    const svgBooks = Array.from(bkCoords.entries())
      .map(
        ([, pt]) => `
        <circle cx="${pt.x}" cy="${pt.y}" r="8" fill="#52a388" />
        <text x="${pt.x + 14}" y="${pt.y + 4}" text-anchor="start" fill="#e5e0d6" font-size="11">${escapeHTML(pt.label)}</text>`
      )
      .join('');

    stage.innerHTML = `
      <div class="math-layout">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Unit 3: Student–Book Relations & 0–1 Matrix</h3>
            <select class="form-control" id="rel-cat-select" style="width:auto;">
              <option value="all">All Categories</option>
              ${cats.map((c) => `<option value="${escapeHTML(c)}" ${relState.category === c ? 'selected' : ''}>${escapeHTML(c)}</option>`).join('')}
            </select>
          </div>
          <p class="text-muted">Relation <strong>R ⊆ Students × Books</strong> (|S×B| = ${rel.cartesianSize} ordered pairs) derived from live borrowing transactions.</p>

          <svg class="svg-stage" viewBox="0 0 ${svgW} ${svgH}" aria-label="Student-Book Bipartite Relationship Diagram">
            <text x="100" y="18" text-anchor="middle" fill="#d4a853" font-size="11" font-weight="700">DOMAIN (STUDENTS)</text>
            <text x="410" y="18" text-anchor="middle" fill="#52a388" font-size="11" font-weight="700">CODOMAIN (BOOKS)</text>
            ${svgLines}
            ${svgStudents}
            ${svgBooks}
          </svg>

          <div class="step-list" style="margin-top:1rem;">
            <div class="step-check"><span>Relationship Classification</span><strong>${escapeHTML(rel.relationshipType)}</strong></div>
            <div class="step-check"><span>Domain ({Students with borrows})</span><span class="mono">${escapeHTML(rel.domain.join(', ') || '∅')}</span></div>
            <div class="step-check"><span>Range ({Borrowed Books})</span><span class="mono">${escapeHTML(rel.range.join(', ') || '∅')}</span></div>
            <div class="step-check"><span>Bijection & Inverse</span><span style="font-size:0.82rem;">${escapeHTML(rel.bijectionExample)}</span></div>
          </div>
        </div>

        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Zero-One Matrix, Hasse Partial Order & Partitions</h3>
          </div>
          <div style="margin-bottom:1rem;overflow-x:auto;">
            <div class="form-label" style="margin-bottom:0.4rem;">Zero-One Adjacency Matrix M<sub>R</sub></div>
            <div class="matrix-grid" style="grid-template-columns: 78px repeat(${rel.bookSet.length}, 46px);">
              <div></div>
              ${rel.bookSet.map((b) => `<div class="mono text-muted" style="font-size:0.7rem;text-align:center;">${escapeHTML(b.id)}</div>`).join('')}
              ${rel.studentSet
                .map(
                  (s, rIdx) => `
                <div class="mono text-muted" style="font-size:0.72rem;display:flex;align-items:center;">${escapeHTML(s.id)}</div>
                ${rel.matrix[rIdx].map((bit) => `<div class="matrix-cell ${bit ? 'one' : 'zero'}">${bit}</div>`).join('')}
              `
                )
                .join('')}
            </div>
          </div>

          <div class="step-check pass" style="margin-bottom:0.9rem;">
            <div>
              <strong>Pigeonhole Principle (Live Catalog Check)</strong>
              <div class="text-muted" style="font-size:0.83rem;">${escapeHTML(rel.pigeonhole.guarantee)}</div>
            </div>
          </div>

          <div style="margin-bottom:0.9rem;">
            <div class="form-label" style="margin-bottom:0.4rem;">Hasse Diagram (Course Prerequisite Partial Order ≤)</div>
            <svg viewBox="0 0 400 175" style="width:100%;background:var(--bg-base);border:1px solid var(--border-subtle);border-radius:10px;">
              <line x1="200" y1="145" x2="120" y2="90" stroke="#64748b" stroke-width="2" />
              <line x1="200" y1="145" x2="280" y2="90" stroke="#64748b" stroke-width="2" />
              <line x1="120" y1="90" x2="140" y2="35" stroke="#64748b" stroke-width="2" />
              <line x1="280" y1="90" x2="140" y2="35" stroke="#64748b" stroke-width="2" />
              <line x1="280" y1="90" x2="280" y2="35" stroke="#64748b" stroke-width="2" />
              <circle cx="200" cy="145" r="7" fill="#d4a853" /><text x="200" y="166" text-anchor="middle" fill="#e5e0d6" font-size="11">Discrete Structures</text>
              <circle cx="120" cy="90" r="7" fill="#7a9ec2" /><text x="72" y="94" text-anchor="middle" fill="#e5e0d6" font-size="11">DSA</text>
              <circle cx="280" cy="90" r="7" fill="#7a9ec2" /><text x="335" y="94" text-anchor="middle" fill="#e5e0d6" font-size="11">Graph Theory</text>
              <circle cx="140" cy="35" r="7" fill="#52a388" /><text x="140" y="19" text-anchor="middle" fill="#e5e0d6" font-size="11">AI & ML</text>
              <circle cx="280" cy="35" r="7" fill="#52a388" /><text x="280" y="19" text-anchor="middle" fill="#e5e0d6" font-size="11">Optimization</text>
            </svg>
          </div>

          <div>
            <div class="form-label" style="margin-bottom:0.35rem;">Equivalence Class Partitions (Same Department)</div>
            <div class="step-list">
              ${Object.entries(rel.partitions)
                .map(([dept, members]) => `<div class="step-check"><strong>${escapeHTML(dept)}</strong><span class="badge badge-neutral">${members.length} students</span></div>`)
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('rel-cat-select')?.addEventListener('change', (e) => {
      relState.category = e.target.value;
      draw();
    });
  }

  // --------------------------------------------------------------------------
  // UNIT 4: RECURRENCE RELATIONS
  // --------------------------------------------------------------------------
  function renderUnit4Recurrence(stage) {
    const res = solveRecurrenceModel(recState);

    stage.innerHTML = `
      <div class="math-layout">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Unit 4: Recurrence Relations & Inventory Trends</h3>
            <select class="form-control" id="rec-mode" style="width:auto;">
              <option value="first-order" ${recState.mode === 'first-order' ? 'selected' : ''}>1st-Order Inventory Model</option>
              <option value="second-order" ${recState.mode === 'second-order' ? 'selected' : ''}>2nd-Order Homogeneous</option>
            </select>
          </div>
          <div class="formula-box" style="margin-bottom:1rem;">
            ${
              recState.mode === 'first-order'
                ? 'B(n) = B(n−1) + NewIssues(n) − Returns(n)'
                : 'B(n) = c₁·B(n−1) + c₂·B(n−2)'
            }
          </div>

          <div class="form-grid" style="margin-bottom:1rem;">
            ${
              recState.mode === 'first-order'
                ? `
              <div class="form-group"><label class="form-label">Initial Issued B(0)</label><input type="number" class="form-control" id="rec-b0-1" value="${recState.initialBorrowed}" /></div>
              <div class="form-group"><label class="form-label">New Issues / Period</label><input type="number" class="form-control" id="rec-issues" value="${recState.avgNewIssues}" /></div>
              <div class="form-group"><label class="form-label">Returns / Period</label><input type="number" class="form-control" id="rec-returns" value="${recState.avgReturns}" /></div>
              <div class="form-group"><label class="form-label">Periods (n)</label><input type="number" min="2" max="24" class="form-control" id="rec-periods" value="${recState.periods}" /></div>
            `
                : `
              <div class="form-group"><label class="form-label">Coeff c₁</label><input type="number" step="0.05" class="form-control" id="rec-c1" value="${recState.c1}" /></div>
              <div class="form-group"><label class="form-label">Coeff c₂</label><input type="number" step="0.05" class="form-control" id="rec-c2" value="${recState.c2}" /></div>
              <div class="form-group"><label class="form-label">B(0)</label><input type="number" class="form-control" id="rec-y0" value="${recState.b0}" /></div>
              <div class="form-group"><label class="form-label">B(1)</label><input type="number" class="form-control" id="rec-y1" value="${recState.b1}" /></div>
              <div class="form-group full-span"><label class="form-label">Periods (n)</label><input type="number" min="2" max="24" class="form-control" id="rec-periods" value="${recState.periods}" /></div>
            `
            }
          </div>

          <button type="button" class="btn btn-primary" id="rec-solve-btn">Solve & Plot Sequence</button>

          <div class="step-list" style="margin-top:1rem;">
            <div class="step-check pass"><div><strong>Closed-Form / Characteristic Solution</strong><div class="mono text-info" style="font-size:0.8rem;margin-top:4px;">${escapeHTML(res.closedForm)}</div></div></div>
            <div class="step-check"><span>${escapeHTML(res.stabilityNote)}</span></div>
          </div>
        </div>

        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Predicted Borrowing Trend Graph</h3>
          </div>
          <div class="chart-box" style="margin-bottom:1rem;"><canvas id="rec-chart"></canvas></div>
          <div class="table-wrap" style="max-height:200px;overflow-y:auto;">
            <table class="data-table">
              <thead><tr><th>Period n</th><th>B(n)</th><th>Step Computation</th></tr></thead>
              <tbody>
                ${res.series.map((pt) => `<tr><td class="mono">${pt.period}</td><td><strong>${pt.value}</strong></td><td class="mono" style="font-size:0.78rem;">${escapeHTML(pt.formulaNote)}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    createChart(
      document.getElementById('rec-chart'),
      {
        type: 'line',
        data: {
          labels: res.series.map((s) => `t=${s.period}`),
          datasets: [
            {
              label: 'Predicted Active Borrows B(n)',
              data: res.series.map((s) => s.value),
              borderColor: '#d4a853',
              backgroundColor: 'rgba(212, 168, 83, 0.16)',
              fill: true,
              tension: 0.25
            }
          ]
        }
      },
      charts
    );

    document.getElementById('rec-mode')?.addEventListener('change', (e) => {
      recState.mode = e.target.value;
      draw();
    });

    document.getElementById('rec-solve-btn')?.addEventListener('click', () => {
      const readNum = (id, fallback) => {
        const val = Number(document.getElementById(id)?.value);
        return Number.isFinite(val) ? val : fallback;
      };
      recState.periods = readNum('rec-periods', 10);
      if (recState.mode === 'first-order') {
        recState.initialBorrowed = readNum('rec-b0-1', 0);
        recState.avgNewIssues = readNum('rec-issues', 0);
        recState.avgReturns = readNum('rec-returns', 0);
      } else {
        recState.c1 = readNum('rec-c1', 1);
        recState.c2 = readNum('rec-c2', 0);
        recState.b0 = readNum('rec-y0', 0);
        recState.b1 = readNum('rec-y1', 0);
      }
      draw();
    });
  }

  // --------------------------------------------------------------------------
  // UNIT 5: GRAPH THEORY
  // --------------------------------------------------------------------------
  function renderUnit5Graph(stage) {
    const graph = buildLibraryGraph();
    if (!graphState.startNode && graph.nodes.length >= 2) {
      graphState.startNode = graph.nodes[0].id;
      graphState.targetNode = graph.nodes[graph.nodes.length - 1].id;
    }
    const bfs = findShortestPathBFS(graphState.startNode, graphState.targetNode);
    const prefixCodes = generatePrefixCodes();

    const pathEdges = new Set();
    for (let i = 0; i < bfs.path.length - 1; i++) {
      pathEdges.add([bfs.path[i], bfs.path[i + 1]].sort().join('--'));
    }

    const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));

    stage.innerHTML = `
      <div class="math-layout">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Unit 5: Library Relationship Graph G(V, E)</h3>
            <span class="badge ${graph.isConnected ? 'badge-success' : 'badge-warning'}">
              ${graph.isConnected ? 'Connected' : `${graph.components} Components`}
            </span>
          </div>
          <p class="text-muted">Vertices represent Students (Blue), Books (Cyan), and Categories (Violet) from stored records.</p>

          <svg class="svg-stage" viewBox="0 0 680 340" aria-label="Library Network Graph Visualization">
            ${graph.edges
              .map((e) => {
                const u = nodeMap.get(e.from);
                const v = nodeMap.get(e.to);
                if (!u || !v) return '';
                const onPath = pathEdges.has([e.from, e.to].sort().join('--'));
                return `<line x1="${u.x}" y1="${u.y}" x2="${v.x}" y2="${v.y}" stroke="${onPath ? '#52a388' : '#4b505c'}" stroke-width="${onPath ? 3.5 : 1.6}" opacity="${onPath ? 1 : 0.72}" />`;
              })
              .join('')}
            ${graph.nodes
              .map((n) => {
                const fill = n.type === 'student' ? '#7a9ec2' : n.type === 'book' ? '#d4a853' : '#52a388';
                const inPath = bfs.path.includes(n.id);
                return `
                  <g>
                    <circle cx="${n.x}" cy="${n.y}" r="${inPath ? 14 : 11}" fill="${fill}" stroke="${inPath ? '#52a388' : '#f3f1ec'}" stroke-width="${inPath ? 3 : 1}" />
                    <text x="${n.x}" y="${n.y + 24}" text-anchor="middle" fill="#e5e0d6" font-size="10.5">${escapeHTML(n.label)}</text>
                  </g>`;
              })
              .join('')}
          </svg>

          <div class="form-grid" style="margin-top:1rem;">
            <div class="form-group">
              <label class="form-label">Start Vertex (BFS)</label>
              <select class="form-control" id="graph-start">
                ${graph.nodes.map((n) => `<option value="${escapeHTML(n.id)}" ${graphState.startNode === n.id ? 'selected' : ''}>${escapeHTML(n.id)} (${escapeHTML(n.type)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Target Vertex</label>
              <select class="form-control" id="graph-target">
                ${graph.nodes.map((n) => `<option value="${escapeHTML(n.id)}" ${graphState.targetNode === n.id ? 'selected' : ''}>${escapeHTML(n.id)} (${escapeHTML(n.type)})</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="step-check ${bfs.reachable ? 'pass' : 'fail'}" style="margin-top:0.85rem;">
            <div>
              <strong>Shortest Walk / Path (Distance = ${bfs.reachable ? bfs.distance : '∞'})</strong>
              <div class="mono text-info" style="font-size:0.8rem;">${bfs.reachable ? escapeHTML(bfs.path.join(' → ')) : 'Vertices are in disconnected components.'}</div>
            </div>
          </div>
        </div>

        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Structural Analysis & Prefix Codes</h3>
          </div>
          <div class="step-list" style="margin-bottom:1rem;">
            <div class="step-check"><span>|V| Vertices, |E| Edges</span><strong class="mono">${graph.nodes.length} nodes, ${graph.edges.length} edges</strong></div>
            <div class="step-check"><span>Degree Sequence (Handshaking Σdeg = ${graph.handshakingSum} = 2|E|)</span><span class="mono">[${graph.degreeSequence.join(', ')}]</span></div>
            <div class="step-check"><span>Cut-Vertices (Articulation Points)</span><span class="mono">${escapeHTML(graph.cutVertices.join(', ') || 'None')}</span></div>
            <div class="step-check"><span>Bridges (Critical Links)</span><span class="mono" style="font-size:0.78rem;">${escapeHTML(graph.bridges.slice(0, 3).join(' | ') || 'None')}</span></div>
          </div>

          <h4 style="margin-bottom:0.5rem;">Huffman Prefix Codes for Shelf Section IDs</h4>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Section</th><th>Borrow Weight</th><th>Binary Prefix Code</th></tr></thead>
              <tbody>
                ${prefixCodes.map((c) => `<tr><td><strong>${escapeHTML(c.symbol)}</strong></td><td>${c.freq}</td><td class="mono text-info">${escapeHTML(c.code)}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const updateBfs = () => {
      graphState.startNode = document.getElementById('graph-start')?.value || '';
      graphState.targetNode = document.getElementById('graph-target')?.value || '';
      draw();
    };
    document.getElementById('graph-start')?.addEventListener('change', updateBfs);
    document.getElementById('graph-target')?.addEventListener('change', updateBfs);
  }

  // --------------------------------------------------------------------------
  // UNIT 6: AI & MATHEMATICAL OPTIMIZATION
  // --------------------------------------------------------------------------
  function renderUnit6Optimization(stage) {
    const store = getState();
    const gd1 = runGradientDescent({ ...optState, learningRate: optState.lr1 });
    const gd2 = runGradientDescent({ ...optState, learningRate: optState.lr2 });
    const lagrange = solveLagrangeAllocation(optState);
    const rec = getSmartRecommendations(optState.studentId || store.students[0]?.studentId, 4);

    stage.innerHTML = `
      <div class="math-layout">
        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Unit 6A: Gradient Descent & Hessian Convexity</h3>
            <span class="badge ${gd1.isConvex ? 'badge-success' : 'badge-warning'}">${gd1.isConvex ? 'Strictly Convex' : 'Non-Convex'}</span>
          </div>
          <div class="formula-box" style="margin-bottom:0.85rem;">
            L(x,y) = 1.5(x−${optState.targetX})² + 2(y−${optState.targetY})² + 0.4(x−${optState.targetX})(y−${optState.targetY})
          </div>
          <div class="form-grid" style="margin-bottom:0.85rem;">
            <div class="form-group"><label class="form-label">Learning Rate α₁</label><input type="number" step="0.02" min="0.01" max="0.9" class="form-control" id="opt-lr1" value="${optState.lr1}" /></div>
            <div class="form-group"><label class="form-label">Learning Rate α₂</label><input type="number" step="0.02" min="0.01" max="0.9" class="form-control" id="opt-lr2" value="${optState.lr2}" /></div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="opt-run-gd" style="margin-bottom:1rem;">Compare Gradient Descent Rates</button>

          <div class="chart-box" style="height:210px;margin-bottom:0.85rem;"><canvas id="opt-gd-chart"></canvas></div>

          <div style="margin-bottom:0.85rem;">
            <div class="form-label" style="margin-bottom:0.35rem;">3D Convex Loss Surface L(x, y) & Descent Path</div>
            <div style="height:210px;border-radius:10px;overflow:hidden;border:1px solid var(--border-subtle);background:#0e1015;position:relative;">
              <canvas id="opt-3d-surface" style="width:100%;height:100%;display:block;"></canvas>
            </div>
          </div>

          <div class="step-list">
            <div class="step-check"><span>Hessian Matrix H</span><span class="mono">[[${gd1.hessian[0].join(', ')}], [${gd1.hessian[1].join(', ')}]] (det = ${gd1.determinant})</span></div>
            <div class="step-check"><span>Final Loss (α₁=${optState.lr1} vs α₂=${optState.lr2})</span><strong class="mono">${gd1.trace[gd1.trace.length - 1].loss} vs ${gd2.trace[gd2.trace.length - 1].loss}</strong></div>
          </div>
        </div>

        <div class="glass-card">
          <div class="card-header">
            <h3 class="card-title">Unit 6B: Lagrange Budget & Rule-Based Ranking</h3>
          </div>
          <div class="formula-box" style="margin-bottom:0.85rem;">
            Maximize U(x,y) = x·y &nbsp;subject to&nbsp; c₁x + c₂y = B
          </div>
          <div class="form-grid" style="margin-bottom:0.85rem;">
            <div class="form-group"><label class="form-label">Budget B (₹)</label><input type="number" class="form-control" id="opt-budget" value="${optState.budget}" /></div>
            <div class="form-group"><label class="form-label">Print Cost c₁ (₹)</label><input type="number" class="form-control" id="opt-c1" value="${optState.costPrint}" /></div>
            <div class="form-group"><label class="form-label">Digital Cost c₂ (₹)</label><input type="number" class="form-control" id="opt-c2" value="${optState.costDigital}" /></div>
            <div class="form-group" style="justify-content:flex-end;"><button type="button" class="btn btn-secondary" id="opt-run-lag">Solve Lagrange</button></div>
          </div>
          <div class="step-list" style="margin-bottom:1.1rem;">
            <div class="step-check pass"><span>Optimal Allocation (x*, y*)</span><strong class="mono">${lagrange.optimalPrint} Print, ${lagrange.optimalDigital} Digital</strong></div>
            <div class="step-check"><span>Multiplier λ & Max Utility</span><span class="mono">λ = ${lagrange.lambda} · U* = ${lagrange.maxUtility}</span></div>
          </div>

          <div class="card-header" style="margin-bottom:0.5rem;">
            <h4 style="margin:0;">Rule-Based Recommendation Scoring</h4>
            <select class="form-control" id="opt-rec-stu" style="width:auto;">
              ${store.students.map((s) => `<option value="${escapeHTML(s.studentId)}" ${(rec.student?.studentId === s.studentId) ? 'selected' : ''}>${escapeHTML(s.fullName)}</option>`).join('')}
            </select>
          </div>
          <p class="text-muted" style="font-size:0.8rem;">Deterministic multi-factor heuristic (category match + availability + popularity; no external ML API).</p>
          <div class="step-list">
            ${rec.recommendations
              .map(
                (item) => `
              <div class="step-check">
                <div>
                  <strong>${escapeHTML(item.book.title)}</strong>
                  <div class="text-muted" style="font-size:0.76rem;">${escapeHTML(item.reasons.join(' · '))}</div>
                </div>
                <span class="badge badge-violet">Score ${item.score}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    createChart(
      document.getElementById('opt-gd-chart'),
      {
        type: 'line',
        data: {
          labels: gd1.trace.map((p) => `k=${p.iter}`),
          datasets: [
            {
              label: `α₁ = ${optState.lr1}`,
              data: gd1.trace.map((p) => p.loss),
              borderColor: '#d4a853',
              tension: 0.25
            },
            {
              label: `α₂ = ${optState.lr2}`,
              data: gd2.trace.map((p) => p.loss),
              borderColor: '#52a388',
              tension: 0.25
            }
          ]
        }
      },
      charts
    );

    document.getElementById('opt-run-gd')?.addEventListener('click', () => {
      optState.lr1 = Number(document.getElementById('opt-lr1')?.value || 0.12);
      optState.lr2 = Number(document.getElementById('opt-lr2')?.value || 0.32);
      draw();
    });

    document.getElementById('opt-run-lag')?.addEventListener('click', () => {
      optState.budget = Number(document.getElementById('opt-budget')?.value || 10000);
      optState.costPrint = Number(document.getElementById('opt-c1')?.value || 500);
      optState.costDigital = Number(document.getElementById('opt-c2')?.value || 250);
      draw();
    });

    document.getElementById('opt-rec-stu')?.addEventListener('change', (e) => {
      optState.studentId = e.target.value;
      draw();
    });

    cleanupThreeSurface = initOptimizationSurface3D(
      document.getElementById('opt-3d-surface'),
      gd1.trace,
      optState.targetX,
      optState.targetY
    );
  }

  draw();
  return () => {
    destroyCharts(charts);
    if (typeof cleanupThreeSurface === 'function') {
      cleanupThreeSurface();
      cleanupThreeSurface = null;
    }
  };
}

function initOptimizationSurface3D(canvas, trace, targetX, targetY) {
  if (!canvas) return () => {};
  let renderer;
  let animId = null;
  const disposables = [];
  try {
    const parent = canvas.parentElement;
    const width = parent?.clientWidth || 420;
    const height = parent?.clientHeight || 210;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(5.5, 4.8, 6.2);
    camera.lookAt(0, 0.7, 0);

    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);

    scene.add(new THREE.AmbientLight(0xf3f1ec, 0.75));
    const dir = new THREE.DirectionalLight(0xffe4b5, 1.6);
    dir.position.set(4, 8, 5);
    scene.add(dir);

    const surfaceGroup = new THREE.Group();
    scene.add(surfaceGroup);

    // Build 3D paraboloid mesh matching L(x,y) around (targetX, targetY)
    const segs = 28;
    const size = 5.4;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const lz = pos.getZ(i);
      const y = (1.5 * lx * lx + 2.0 * lz * lz + 0.4 * lx * lz) * 0.14;
      pos.setY(i, y);
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0x243440,
      wireframe: true,
      transparent: true,
      opacity: 0.55
    });
    surfaceGroup.add(new THREE.Mesh(geo, mat));
    disposables.push(geo, mat);

    // Plot gradient descent trajectory points on the surface
    const ptGeo = new THREE.SphereGeometry(0.11, 12, 12);
    const ptMat = new THREE.MeshStandardMaterial({ color: 0xd4a853, emissive: 0x3b2a0b });
    const minMat = new THREE.MeshStandardMaterial({ color: 0x52a388, emissive: 0x12382b });
    disposables.push(ptGeo, ptMat, minMat);

    const linePts = [];
    trace.forEach((step, idx) => {
      const dx = (step.x - targetX) * 0.28;
      const dz = (step.y - targetY) * 0.28;
      const dy = (1.5 * dx * dx + 2.0 * dz * dz + 0.4 * dx * dz) * 0.14 + 0.08;
      linePts.push(new THREE.Vector3(dx, dy, dz));

      const dot = new THREE.Mesh(ptGeo, idx === trace.length - 1 ? minMat : ptMat);
      dot.position.set(dx, dy, dz);
      dot.scale.setScalar(idx === 0 || idx === trace.length - 1 ? 1.25 : 0.78);
      surfaceGroup.add(dot);
    });

    const pathGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    const pathMat = new THREE.LineBasicMaterial({ color: 0xe7cb8f });
    surfaceGroup.add(new THREE.Line(pathGeo, pathMat));
    disposables.push(pathGeo, pathMat);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const renderLoop = () => {
      if (!prefersReduced) {
        surfaceGroup.rotation.y += 0.0045;
      }
      renderer.render(scene, camera);
      if (!prefersReduced) {
        animId = requestAnimationFrame(renderLoop);
      }
    };
    renderLoop();

    return () => {
      if (animId !== null) cancelAnimationFrame(animId);
      disposables.forEach((d) => d?.dispose?.());
      renderer.dispose();
    };
  } catch {
    return () => {
      if (animId !== null) cancelAnimationFrame(animId);
      disposables.forEach((d) => d?.dispose?.());
      renderer?.dispose();
    };
  }
}
