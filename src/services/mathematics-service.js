/**
 * LIBRAX Mathematics Service – Six Discrete Structures & Optimization Modules
 *
 * Unit 1: Logic and Propositional Reasoning (Truth tables, laws, rules of inference)
 * Unit 2: Combinatorics and Counting (nCr, nPr, repetition, Binomial, Induction, Well-Ordering)
 * Unit 3: Relations and Functions (Cartesian product, 0-1 matrix, properties, Hasse, Equivalence, Pigeonhole)
 * Unit 4: Recurrence Relations (1st & 2nd order linear recurrences + characteristic roots)
 * Unit 5: Graph Theory (Library network graph, degrees, BFS shortest path, cut-points, bridges, prefix codes)
 * Unit 6: AI & Optimization (Multivariable loss/score, gradient, Hessian, Lagrange, gradient descent, recommendations)
 */
import { getState } from './storage.js';

// ============================================================================
// UNIT 1: LOGIC AND PROPOSITIONAL REASONING
// ============================================================================
export function evaluateBorrowingLogic({ pActive, qAvailable, rLimitOk, sNoOverdue = true }) {
  const P = Boolean(pActive);
  const Q = Boolean(qAvailable);
  const R = Boolean(rLimitOk);
  const S = Boolean(sNoOverdue);

  const coreEligible = P && Q && R;
  const strictEligible = P && Q && R && S;

  // Logical equivalence check: (P ∧ Q ∧ R) ≡ ¬(¬P ∨ ¬Q ∨ ¬R)  (De Morgan's Law)
  const deMorganEquivalent = !(!P || !Q || !R);

  // Implication: Eligible -> CanIssue (Contrapositive: ¬CanIssue -> ¬Eligible)
  const rulesOfInference = [
    {
      rule: 'Conjunction Introduction',
      expression: `(P ∧ Q ∧ R) = (${P ? 'T' : 'F'} ∧ ${Q ? 'T' : 'F'} ∧ ${R ? 'T' : 'F'}) → ${coreEligible ? 'T' : 'F'}`
    },
    {
      rule: "De Morgan's Equivalence",
      expression: `¬(¬P ∨ ¬Q ∨ ¬R) = ${deMorganEquivalent ? 'T' : 'F'} (Matches core formula)`
    },
    {
      rule: 'Modus Ponens (Policy Rule)',
      expression: strictEligible
        ? 'Premise (P∧Q∧R∧S) is TRUE and ((P∧Q∧R∧S) → IssueApproved) is TRUE ∴ IssueApproved = TRUE'
        : 'Premise (P∧Q∧R∧S) is FALSE ∴ IssueApproved cannot be inferred (Blocked)'
    }
  ];

  // Full 8-row truth table for P, Q, R
  const truthTable = [];
  for (let i = 7; i >= 0; i--) {
    const p = Boolean((i >> 2) & 1);
    const q = Boolean((i >> 1) & 1);
    const r = Boolean(i & 1);
    const eligible = p && q && r;
    const isCurrent = p === P && q === Q && r === R;
    truthTable.push({ p, q, r, notPOrNotQ: !p || !q, eligible, isCurrent });
  }

  return {
    inputs: { P, Q, R, S },
    coreEligible,
    strictEligible,
    deMorganEquivalent,
    truthTable,
    rulesOfInference
  };
}

// ============================================================================
// UNIT 2: COMBINATORICS AND COUNTING
// ============================================================================
export function factorialBigInt(n) {
  let res = 1n;
  for (let i = 2n; i <= BigInt(n); i++) {
    res *= i;
  }
  return res;
}

export function formatBigIntCompact(bigVal) {
  const str = bigVal.toString();
  if (str.length <= 18) {
    return Number(bigVal).toLocaleString('en-IN');
  }
  return `${str.slice(0, 6)}...${str.slice(-4)} (${str.length} digits)`;
}

export function computeCombinatorics({ n, r, maxN = 170 }) {
  const N = Number(n);
  const R = Number(r);

  if (!Number.isInteger(N) || !Number.isInteger(R)) {
    return { error: 'Both n and r must be integers.' };
  }
  if (N < 0 || R < 0) {
    return { error: 'n and r cannot be negative.' };
  }
  if (N > maxN) {
    return { error: `To prevent factorial overflow, n must be ≤ ${maxN}.` };
  }
  if (R > N) {
    return { error: 'Selection size r cannot be greater than total items n (r ≤ n).' };
  }

  // Exact BigInt computation for nCr and nPr
  const nFact = factorialBigInt(N);
  const rFact = factorialBigInt(R);
  const nMinusRFact = factorialBigInt(N - R);

  const nCr = nFact / (rFact * nMinusRFact);
  const nPr = nFact / nMinusRFact;

  // Combinations with repetition: C(n + r - 1, r)
  let repComb = 1n;
  if (N + R - 1 >= R && N > 0) {
    const top = factorialBigInt(N + R - 1);
    const bot = rFact * factorialBigInt(N - 1);
    repComb = top / bot;
  } else if (N === 0 && R > 0) {
    repComb = 0n;
  }

  // Binomial Theorem expansion for (1 + x)^k where k = min(N, 6)
  const k = Math.min(N, 6);
  const binomialTerms = [];
  for (let j = 0; j <= k; j++) {
    const coeff = factorialBigInt(k) / (factorialBigInt(j) * factorialBigInt(k - j));
    binomialTerms.push(`${coeff.toString()}${j > 0 ? `x^${j}` : ''}`);
  }

  return {
    n: N,
    r: R,
    nCr: formatBigIntCompact(nCr),
    nPr: formatBigIntCompact(nPr),
    nCrRaw: nCr.toString(),
    repComb: formatBigIntCompact(repComb),
    binomialK: k,
    binomialExpansion: `(1 + x)^${k} = ${binomialTerms.join(' + ')}`,
    inductionNote: `By mathematical induction on n, Σ_{k=0}^{n} C(n,k) = 2^n. For n=${N}, total subsets = ${formatBigIntCompact(2n ** BigInt(N))}.`,
    wellOrderingNote: `By the Well-Ordering Principle, any non-empty set of valid queue wait times or book allocation counts has a unique minimum element (used to assign priority #1).`
  };
}

// ============================================================================
// UNIT 3: RELATIONS AND FUNCTIONS
// ============================================================================
export function analyzeLibraryRelations(categoryFilter = 'all') {
  const state = getState();
  const sampleStudents = state.students.slice(0, 6);
  const poolBooks = categoryFilter === 'all'
    ? state.books
    : state.books.filter((b) => b.category === categoryFilter);
  const sampleBooks = poolBooks.slice(0, 6);

  const studentSet = sampleStudents.map((s) => ({ id: s.studentId, label: s.fullName.split(' ')[0] }));
  const bookSet = sampleBooks.map((b) => ({ id: b.bookId, label: b.title.slice(0, 18) }));

  const pairs = [];
  const matrix = studentSet.map((stu) =>
    bookSet.map((bk) => {
      const hasRel = state.transactions.some(
        (t) => t.studentId === stu.id && t.bookId === bk.id
      );
      if (hasRel) {
        pairs.push({ studentId: stu.id, studentName: stu.label, bookId: bk.id, bookTitle: bk.label });
      }
      return hasRel ? 1 : 0;
    })
  );

  // Domain & Range of active relation
  const domain = Array.from(new Set(pairs.map((p) => p.studentId)));
  const range = Array.from(new Set(pairs.map((p) => p.bookId)));

  // Is it a mathematical function from Domain -> Range? (Each student maps to at most 1 book)
  const countsPerStudent = {};
  pairs.forEach((p) => {
    countsPerStudent[p.studentId] = (countsPerStudent[p.studentId] || 0) + 1;
  });
  const maxBooksPerStudent = Math.max(0, ...Object.values(countsPerStudent));
  const isFunction = maxBooksPerStudent <= 1;

  // Pigeonhole principle demonstration using real active copies vs students
  const totalStudents = state.students.filter((s) => s.status === 'Active').length;
  const totalCategories = new Set(state.books.map((b) => b.category)).size;
  const minPerCategory = totalCategories > 0 ? Math.ceil(totalStudents / totalCategories) : 0;

  // Equivalence relation partition: Partition students by Department
  const partitions = {};
  state.students.forEach((s) => {
    if (!partitions[s.department]) partitions[s.department] = [];
    partitions[s.department].push(`${s.studentId} (${s.fullName})`);
  });

  // Relation properties on same-department relation (Equivalence) vs Prerequisite partial order (Hasse)
  const hasseHierarchy = {
    nodes: [
      { id: 'CS-CORE', label: 'Discrete Structures', level: 0 },
      { id: 'DSA', label: 'Data Structures', level: 1 },
      { id: 'GRAPH', label: 'Graph Theory', level: 1 },
      { id: 'AI', label: 'AI & ML', level: 2 },
      { id: 'OPT', label: 'Convex Optimization', level: 2 }
    ],
    edges: [
      ['CS-CORE', 'DSA'],
      ['CS-CORE', 'GRAPH'],
      ['DSA', 'AI'],
      ['GRAPH', 'AI'],
      ['GRAPH', 'OPT']
    ]
  };

  return {
    studentSet,
    bookSet,
    matrix,
    pairs,
    domain,
    range,
    cartesianSize: studentSet.length * bookSet.length,
    isFunction,
    relationshipType: isFunction ? 'Function (≤ 1 book per student in sample)' : 'One-to-Many Relation (Students borrow multiple books)',
    bijectionExample: 'Book ID ↔ ISBN-13 is a Bijective (One-to-One & Onto) mapping with a unique inverse f⁻¹(ISBN) = Book ID.',
    pigeonhole: {
      pigeons: totalStudents,
      holes: totalCategories,
      guarantee: `With ${totalStudents} active students across ${totalCategories} subject categories, by the Pigeonhole Principle at least one category holds ≥ ⌈${totalStudents}/${totalCategories}⌉ = ${minPerCategory} students.`
    },
    partitions,
    hasseHierarchy
  };
}

// ============================================================================
// UNIT 4: RECURRENCE RELATIONS
// ============================================================================
export function solveRecurrenceModel({
  initialBorrowed = 26,
  avgNewIssues = 5,
  avgReturns = 4,
  periods = 10,
  mode = 'first-order',
  c1 = 1.1,
  c2 = -0.24,
  b0 = 20,
  b1 = 24
}) {
  const N = Math.min(Math.max(2, Number(periods) || 10), 24);
  const series = [];

  if (mode === 'first-order') {
    let prev = Number(initialBorrowed) || 0;
    const issues = Number(avgNewIssues) || 0;
    const returns = Number(avgReturns) || 0;

    series.push({ period: 0, value: prev, formulaNote: `B(0) = ${prev}` });
    for (let t = 1; t <= N; t++) {
      // Introduce mild periodic academic demand wave or constant step
      const net = issues - returns;
      const next = Math.max(0, prev + net);
      series.push({
        period: t,
        value: Number(next.toFixed(2)),
        formulaNote: `B(${t}) = ${prev} + ${issues} - ${returns} = ${next}`
      });
      prev = next;
    }

    const netDelta = issues - returns;
    return {
      mode,
      series,
      closedForm: `B(n) = B(0) + n·(I - R) = ${initialBorrowed} + ${netDelta}n`,
      stabilityNote:
        netDelta > 0
          ? 'Inventory outflow exceeds returns; available shelf stock decreases monotonically.'
          : netDelta < 0
            ? 'Returns exceed new issues; shelf stock recovers over time.'
            : 'Steady-state equilibrium (Issues = Returns).'
    };
  }

  // Second-order linear homogeneous recurrence: B(n) = c1*B(n-1) + c2*B(n-2)
  const a1 = Number(c1);
  const a2 = Number(c2);
  let y0 = Number(b0);
  let y1 = Number(b1);

  series.push({ period: 0, value: y0, formulaNote: `B(0) = ${y0}` });
  series.push({ period: 1, value: y1, formulaNote: `B(1) = ${y1}` });

  for (let t = 2; t <= N; t++) {
    const next = a1 * y1 + a2 * y0;
    series.push({
      period: t,
      value: Number(next.toFixed(2)),
      formulaNote: `B(${t}) = ${a1}·(${y1.toFixed(2)}) + ${a2}·(${y0.toFixed(2)}) = ${next.toFixed(2)}`
    });
    y0 = y1;
    y1 = next;
  }

  // Characteristic equation: r^2 - c1*r - c2 = 0
  const disc = a1 * a1 + 4 * a2;
  let rootDescription = '';
  if (disc > 1e-9) {
    const r1 = (a1 + Math.sqrt(disc)) / 2;
    const r2 = (a1 - Math.sqrt(disc)) / 2;
    rootDescription = `Distinct real roots: r₁ = ${r1.toFixed(3)}, r₂ = ${r2.toFixed(3)} → B(n) = α(${r1.toFixed(2)})ⁿ + β(${r2.toFixed(2)})ⁿ`;
  } else if (Math.abs(disc) <= 1e-9) {
    const r = a1 / 2;
    rootDescription = `Repeated root: r = ${r.toFixed(3)} → B(n) = (α + βn)(${r.toFixed(2)})ⁿ`;
  } else {
    const realPart = a1 / 2;
    const imagPart = Math.sqrt(-disc) / 2;
    rootDescription = `Complex roots: r = ${realPart.toFixed(2)} ± ${imagPart.toFixed(2)}i (oscillatory demand)`;
  }

  return {
    mode,
    series,
    closedForm: rootDescription,
    stabilityNote: `Characteristic equation: r² - (${a1})r - (${a2}) = 0 (Discriminant Δ = ${disc.toFixed(3)})`
  };
}

// ============================================================================
// UNIT 5: GRAPH THEORY (LIBRARY NETWORK + HUFFMAN PREFIX CODES)
// ============================================================================
export function buildLibraryGraph() {
  const state = getState();
  // Build a representative subgraph of top active students, borrowed books, and categories
  const topStudents = state.students.slice(0, 4);
  const topBooks = state.books.slice(0, 5);
  const categories = Array.from(new Set(topBooks.map((b) => b.category)));

  const nodes = [];
  const edges = [];

  topStudents.forEach((s, idx) => {
    nodes.push({
      id: s.studentId,
      label: s.fullName.split(' ')[0],
      type: 'student',
      x: 110,
      y: 65 + idx * 72
    });
  });

  topBooks.forEach((b, idx) => {
    nodes.push({
      id: b.bookId,
      label: `${b.bookId}`,
      fullTitle: b.title,
      type: 'book',
      x: 340,
      y: 50 + idx * 58
    });
  });

  categories.forEach((c, idx) => {
    nodes.push({
      id: `CAT-${c}`,
      label: c.split(' ')[0],
      fullTitle: c,
      type: 'category',
      x: 570,
      y: 75 + idx * 80
    });
  });

  const edgeSet = new Set();
  const addEdge = (u, v, relation) => {
    const key = [u, v].sort().join('--');
    if (!edgeSet.has(key)) {
      edgeSet.add(key);
      edges.push({ from: u, to: v, relation });
    }
  };

  topBooks.forEach((b) => {
    addEdge(b.bookId, `CAT-${b.category}`, 'belongs-to');
  });

  state.transactions.forEach((t) => {
    const hasStu = topStudents.some((s) => s.studentId === t.studentId);
    const hasBk = topBooks.some((b) => b.bookId === t.bookId);
    if (hasStu && hasBk) {
      addEdge(t.studentId, t.bookId, 'borrowed');
    }
  });

  // Ensure connected demo links if user deleted transactions
  if (edges.filter((e) => e.relation === 'borrowed').length === 0 && topStudents[0] && topBooks[0]) {
    addEdge(topStudents[0].studentId, topBooks[0].bookId, 'sample-link');
  }

  // Compute adjacency list & degrees
  const adj = new Map();
  nodes.forEach((n) => adj.set(n.id, []));
  edges.forEach((e) => {
    adj.get(e.from)?.push(e.to);
    adj.get(e.to)?.push(e.from);
  });

  const degrees = nodes.map((n) => ({
    id: n.id,
    label: n.label,
    type: n.type,
    degree: adj.get(n.id)?.length || 0
  }));

  // Find bridges & articulation points (cut-vertices) via Tarjan's algorithm
  const bridges = [];
  const cutVertices = new Set();
  const disc = new Map();
  const low = new Map();
  let timer = 0;

  function dfs(u, parent) {
    disc.set(u, ++timer);
    low.set(u, timer);
    let children = 0;

    for (const v of adj.get(u) || []) {
      if (!disc.has(v)) {
        children += 1;
        dfs(v, u);
        low.set(u, Math.min(low.get(u), low.get(v)));
        if (low.get(v) > disc.get(u)) {
          bridges.push(`${u} — ${v}`);
        }
        if (parent !== null && low.get(v) >= disc.get(u)) {
          cutVertices.add(u);
        }
      } else if (v !== parent) {
        low.set(u, Math.min(low.get(u), disc.get(v)));
      }
    }
    if (parent === null && children > 1) {
      cutVertices.add(u);
    }
  }

  let components = 0;
  nodes.forEach((n) => {
    if (!disc.has(n.id)) {
      components += 1;
      dfs(n.id, null);
    }
  });

  return {
    nodes,
    edges,
    adj,
    degrees,
    degreeSequence: degrees.map((d) => d.degree).sort((a, b) => b - a),
    handshakingSum: degrees.reduce((s, d) => s + d.degree, 0),
    components,
    isConnected: components === 1,
    bridges,
    cutVertices: Array.from(cutVertices)
  };
}

export function findShortestPathBFS(startId, targetId) {
  const graph = buildLibraryGraph();
  if (!graph.adj.has(startId) || !graph.adj.has(targetId)) {
    return { reachable: false, path: [], distance: -1, visitedOrder: [] };
  }

  const queue = [startId];
  const visited = new Set([startId]);
  const parent = new Map([[startId, null]]);
  const visitedOrder = [];

  while (queue.length > 0) {
    const curr = queue.shift();
    visitedOrder.push(curr);
    if (curr === targetId) {
      const path = [];
      let node = curr;
      while (node !== null) {
        path.unshift(node);
        node = parent.get(node);
      }
      return { reachable: true, path, distance: path.length - 1, visitedOrder };
    }
    for (const nxt of graph.adj.get(curr) || []) {
      if (!visited.has(nxt)) {
        visited.add(nxt);
        parent.set(nxt, curr);
        queue.push(nxt);
      }
    }
  }

  return { reachable: false, path: [], distance: -1, visitedOrder };
}

export function generatePrefixCodes(items = [
  { symbol: 'CSE', freq: 42 },
  { symbol: 'MTH', freq: 28 },
  { symbol: 'AI', freq: 18 },
  { symbol: 'DSA', freq: 22 },
  { symbol: 'ECE', freq: 10 }
]) {
  const nodes = items
    .filter((i) => Number(i.freq) > 0)
    .map((i) => ({ symbol: i.symbol, freq: Number(i.freq), left: null, right: null }));

  if (nodes.length === 0) return [];
  if (nodes.length === 1) return [{ symbol: nodes[0].symbol, freq: nodes[0].freq, code: '0' }];

  while (nodes.length > 1) {
    nodes.sort((a, b) => a.freq - b.freq);
    const left = nodes.shift();
    const right = nodes.shift();
    nodes.push({
      symbol: `${left.symbol}+${right.symbol}`,
      freq: left.freq + right.freq,
      left,
      right
    });
  }

  const codes = [];
  function traverse(node, prefix) {
    if (!node.left && !node.right) {
      codes.push({ symbol: node.symbol, freq: node.freq, code: prefix || '0' });
      return;
    }
    if (node.left) traverse(node.left, `${prefix}0`);
    if (node.right) traverse(node.right, `${prefix}1`);
  }
  traverse(nodes[0], '');
  return codes.sort((a, b) => a.code.length - b.code.length || b.freq - a.freq);
}

// ============================================================================
// UNIT 6: AI & OPTIMIZATION (GRADIENT DESCENT, HESSIAN, LAGRANGE & RECOMMENDATIONS)
// ============================================================================
/**
 * Convex quadratic loss function for library resource demand matching:
 * L(x, y) = a*(x - tx)^2 + b*(y - ty)^2 + c*(x - tx)*(y - ty)
 * Represents mismatch loss between (x = Digital Copies, y = Print Copies) and target demand (tx, ty).
 */
export function runGradientDescent({
  x0 = 12,
  y0 = 10,
  targetX = 4,
  targetY = 3,
  learningRate = 0.25,
  iterations = 18
}) {
  const rawLr = Number(learningRate);
  const rawSteps = Number(iterations);
  const lr = Number.isFinite(rawLr) ? Math.min(Math.max(0.01, rawLr), 1.2) : 0.25;
  const steps = Number.isFinite(rawSteps) ? Math.min(Math.max(3, Math.round(rawSteps)), 40) : 18;
  const tx = Number.isFinite(Number(targetX)) ? Number(targetX) : 4;
  const ty = Number.isFinite(Number(targetY)) ? Number(targetY) : 3;
  const a = 1.5;
  const b = 2.0;
  const c = 0.4;

  const loss = (x, y) => {
    const dx = x - tx;
    const dy = y - ty;
    return a * dx * dx + b * dy * dy + c * dx * dy;
  };

  const grad = (x, y) => {
    const dx = x - tx;
    const dy = y - ty;
    return [2 * a * dx + c * dy, 2 * b * dy + c * dx];
  };

  // Hessian matrix H = [[2a, c], [c, 2b]]
  const h11 = 2 * a;
  const h12 = c;
  const h22 = 2 * b;
  const detH = h11 * h22 - h12 * h12;
  const isConvex = h11 > 0 && detH > 0;

  let x = Number.isFinite(Number(x0)) ? Number(x0) : 12;
  let y = Number.isFinite(Number(y0)) ? Number(y0) : 10;
  const trace = [];

  for (let i = 0; i <= steps; i++) {
    const lVal = loss(x, y);
    const [gx, gy] = grad(x, y);
    trace.push({
      iter: i,
      x: Number(x.toFixed(4)),
      y: Number(y.toFixed(4)),
      loss: Number(lVal.toFixed(4)),
      gradNorm: Number(Math.hypot(gx, gy).toFixed(4))
    });
    x = x - lr * gx;
    y = y - lr * gy;
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 1e6) {
      break;
    }
  }

  return {
    trace,
    hessian: [[h11, h12], [h12, h22]],
    determinant: detH,
    isConvex,
    converged: trace[trace.length - 1].loss < trace[0].loss
  };
}

/**
 * Lagrange Multiplier Constrained Optimization:
 * Maximize Utility U(x, y) = w1*ln(x+1) + w2*ln(y+1) or simple quadratic
 * Wait: closed-form easy-to-verify student problem:
 * Maximize U(x,y) = x*y subject to budget constraint c1*x + c2*y = B
 * Solution: λ = y/c1 = x/c2 => x* = B / (2*c1), y* = B / (2*c2)
 */
export function solveLagrangeAllocation({ budget = 10000, costPrint = 500, costDigital = 250 }) {
  const rawB = Number(budget);
  const rawC1 = Number(costPrint);
  const rawC2 = Number(costDigital);
  const B = Number.isFinite(rawB) ? Math.max(100, rawB) : 10000;
  const c1 = Number.isFinite(rawC1) ? Math.max(1, rawC1) : 500;
  const c2 = Number.isFinite(rawC2) ? Math.max(1, rawC2) : 250;

  const xStar = B / (2 * c1);
  const yStar = B / (2 * c2);
  const maxUtility = xStar * yStar;
  const lambda = yStar / c1;

  return {
    budget: B,
    costPrint: c1,
    costDigital: c2,
    optimalPrint: Number(xStar.toFixed(2)),
    optimalDigital: Number(yStar.toFixed(2)),
    maxUtility: Number(maxUtility.toFixed(2)),
    lambda: Number(lambda.toFixed(4)),
    derivation: `∇U = λ∇g ⇒ (y, x) = λ(${c1}, ${c2}) ⇒ ${c1}x = ${c2}y = B/2 = ${B / 2}`
  };
}

/**
 * Transparent Rule-Based Smart Book Recommendation & Optimization Engine
 * (Explicitly deterministic & rule-based; no external ML claim)
 */
export function getSmartRecommendations(studentId = null, maxBooks = 5) {
  const state = getState();
  const student = studentId ? state.students.find((s) => s.studentId === studentId) : null;

  // Compute global borrow frequency
  const borrowCounts = new Map();
  state.transactions.forEach((t) => {
    borrowCounts.set(t.bookId, (borrowCounts.get(t.bookId) || 0) + 1);
  });

  // Student's borrowed categories & already-held books
  const studentTxns = student ? state.transactions.filter((t) => t.studentId === student.studentId) : [];
  const heldBookIds = new Set(studentTxns.filter((t) => t.status === 'Issued').map((t) => t.bookId));
  const historyBookIds = new Set(studentTxns.map((t) => t.bookId));

  const preferredCategories = new Map();
  studentTxns.forEach((t) => {
    const bk = state.books.find((b) => b.bookId === t.bookId);
    if (bk) {
      preferredCategories.set(bk.category, (preferredCategories.get(bk.category) || 0) + 1);
    }
  });

  // Map student department to likely categories
  const deptCatMap = {
    'Computer Science': ['Computer Science', 'Data Structures', 'Mathematics'],
    'AI & Data Science': ['Artificial Intelligence', 'Mathematics', 'Data Structures'],
    'Mathematics': ['Mathematics', 'Data Structures'],
    'Electronics': ['Electronics', 'Physics', 'Mathematics']
  };
  const deptCats = student ? deptCatMap[student.department] || [] : [];

  const scored = state.books
    .filter((b) => !heldBookIds.has(b.bookId))
    .map((book) => {
      let score = 0;
      const reasons = [];

      const pop = borrowCounts.get(book.bookId) || 0;
      if (pop > 0) {
        score += pop * 12;
        reasons.push(`Popular in catalog (${pop} borrows)`);
      }

      if (book.availableCopies > 0) {
        score += 20;
        reasons.push(`${book.availableCopies} copies available now`);
      } else {
        score -= 10;
        reasons.push('Currently out of stock (reservable)');
      }

      if (preferredCategories.has(book.category)) {
        const catHits = preferredCategories.get(book.category);
        score += 30 + catHits * 8;
        reasons.push(`Matches past borrowing interest in ${book.category}`);
      } else if (deptCats.includes(book.category)) {
        score += 22;
        reasons.push(`Aligned with ${student.department} curriculum`);
      }

      if (historyBookIds.has(book.bookId)) {
        score -= 15;
      }

      if (book.publicationYear >= 2020) {
        score += 8;
        reasons.push(`Recent edition (${book.publicationYear})`);
      }

      return {
        book,
        score,
        reasons
      };
    })
    .sort((a, b) => b.score - a.score);

  return {
    student,
    recommendations: scored.slice(0, maxBooks),
    popularBooks: [...state.books]
      .map((b) => ({ book: b, borrows: borrowCounts.get(b.bookId) || 0 }))
      .sort((a, b) => b.borrows - a.borrows)
      .slice(0, 6),
    recentBooks: [...state.books]
      .sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt)))
      .slice(0, 6)
  };
}
