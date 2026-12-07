# LIBRAX – Smart Library Management System

**Tagline:** *SMARTER LIBRARY. INTELLIGENT LEARNING.*  
**Academic Context:** College Problem-Based Learning (PBL) Prototype — *Discrete Structures for Computing (Course Code: UE25CS2301)*

---

## 1. Project Introduction

**LIBRAX** is a modern, interactive, locally runnable Smart Library Management System built for college PBL evaluation and live classroom demonstration. It combines practical library circulation workflows (books, students, issue/return, reservations, fines, analytics, and printable receipts) with an interactive **Six-Unit Mathematics Lab** that applies Discrete Structures and Mathematical Optimization directly to stored library records.

---

## 2. Key Features

- **Landing Page:** Refined Obsidian & Champagne Gold editorial interface featuring an interactive Three.js 3D architectural library sculpture (studio-lit brass astrolabe rings, central knowledge crystal, and 8 orbiting 3D hardcover books), GSAP entrance animations, live catalog snapshot, and direct entry into the Admin Page, Student Page, or Mathematics Lab.
- **Dedicated Admin Page (`#/admin`) & Dashboard (`#/dashboard`):** Centralized administrator workspace with live KPIs, reservation hold approvals, overdue escalations, audit log trail, and Chart.js visualizations computed dynamically from stored data.
- **Dedicated Student Page (`#/student`):** Self-service student portal with an active student switcher, membership & quota cards, current borrowed books & due dates, searchable catalog with 3D hardcover book volumes, direct FCFS reservation placement, personal fine ledger, and tailored recommendations.
- **Book Management:** Full Add, Edit, View Details, and Delete workflows with Cards & Table views, search by Title/Author/ISBN, category/availability filtering, sorting, pagination, and strict validation (unique Book ID, unique 10/13-digit ISBN, non-negative copies, `availableCopies <= totalCopies`, preventing deletion of currently issued books).
- **Student Management:** Complete member directory with Add, Edit, Activate/Deactivate (preserving transaction history), Delete, search, department/status filters, and a detailed Student Profile modal showing current loans, overdue status, borrowing history, and fine history.
- **14-Step Book Issue & Return:**
  - Live 7-rule eligibility evaluation (active/unexpired membership, borrowing limit, overdue restriction, copy availability, duplicate active loan prevention, reservation hold priority).
  - Configurable default borrowing period (14 days) and late fine rate (`₹5/day`).
  - Automatic fine calculation (`Overdue Days × Fine Per Day`), reservation queue promotion on return, and printable browser Issue/Return receipts.
- **Reservation Queue (FCFS):** First-come, first-served waitlist for out-of-stock titles with duplicate reservation prevention, approval holds, collection deadlines, and automatic expiry processing.
- **Fine Management:** Separate tracking of Outstanding vs. Collected fines in Indian Rupees (`₹`), double-payment prevention, payment method tracking, and printable payment receipts.
- **Mathematics Lab (Units 1–6):** Interactive calculators, visual diagrams, and real-data integrations for all six syllabus units.
- **Smart Recommendations:** Explainable, deterministic rule-based book recommendation engine (with relevance score breakdown, popular books, recently added books, and category explorer).
- **Analytics & Printable Reports:** Date-filtered Chart.js line, bar, and doughnut charts with browser-printable summary reports.
- **Settings & Persistence:** Configurable library policies, dark/light theme switcher, JSON backup export/import, audit logs, and one-click Reset Demo Data.

---

## 3. Technology Stack

- **HTML5 & CSS3** (Custom responsive glassmorphic design system + print stylesheet)
- **JavaScript (ES6+ Modules)**
- **Vite** (Local development server & production bundler)
- **Three.js** (3D interactive WebGL library sculpture on Landing Page & 3D convex loss surface in Math Lab)
- **GSAP** (Smooth UI entrance animations)
- **Chart.js** (Live analytics, recurrence, and optimization charts)
- **Lucide Icons** (Crisp vector iconography)
- **Browser LocalStorage** (Persistent client-side storage for academic demonstration)

---

## 4. Installation & Running Locally

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**

### Steps
```bash
# 1. Navigate to the project folder
cd LibraryDSC

# 2. Install dependencies
npm install

# 3. Start the local development server
npm run dev
```

Open the local URL displayed in the terminal (typically `http://localhost:5173`).

To create a production build and preview it:
```bash
npm run build
npm run preview
```

---

## 5. Project Structure

```text
LibraryDSC/
├── index.html
├── package.json
├── README.md
└── src/
    ├── main.js                       # App bootstrap, router & shell
    ├── pages/
    │   ├── landing.js                # Hero, Three.js 3D sculpture & intro
    │   ├── admin-portal.js           # Dedicated Admin Operations Portal
    │   ├── student-portal.js         # Dedicated Student Self-Service Portal
    │   ├── dashboard.js              # KPIs, live Chart.js & alerts
    │   ├── books.js                  # Catalog cards/table, search & CRUD
    │   ├── students.js               # Member CRUD, status toggle & profile
    │   ├── issue-return.js           # Issue workflow, return & ledger
    │   ├── reservations.js           # FCFS reservation queue & expiry
    │   ├── fines.js                  # Fine tracking & payment receipts
    │   ├── analytics.js              # Date-filtered charts & print report
    │   ├── recommendations.js        # Rule-based recommendation page
    │   ├── mathematics.js            # 6-unit interactive Mathematics Lab
    │   └── settings.js               # Config, JSON backup & demo reset
    ├── components/
    │   ├── sidebar.js                # Responsive navigation drawer
    │   ├── navbar.js                 # Top bar & quick actions
    │   ├── modal.js                  # Accessible dialog component
    │   ├── toast.js                  # Toast notifications
    │   └── confirmation.js           # Delete/action confirmation modal
    ├── services/
    │   ├── storage.js                # LocalStorage engine & seed data
    │   ├── book-service.js           # Book validation & queries
    │   ├── student-service.js        # Student validation & summaries
    │   ├── transaction-service.js    # Issue, return, queue, fines, KPIs
    │   └── mathematics-service.js    # Units 1–6 math & recommendation logic
    ├── utils/
    │   ├── validators.js             # Form & rule validators
    │   ├── error-handler.js          # Centralized error handling
    │   ├── date-utils.js             # Local date & overdue math
    │   ├── formatters.js             # Escaping, currency & SVG covers
    │   ├── chart-utils.js            # Chart.js wrapper & cleanup
    │   ├── print-utils.js            # Printable receipts & reports
    │   └── icons.js                  # Lucide icon renderer
    └── styles/
        ├── main.css                  # Tokens, typography & print CSS
        ├── components.css            # Cards, forms, tables, modals
        ├── dashboard.css             # Landing, shell, workflows & lab
        └── responsive.css            # Laptop, tablet & mobile layouts
```

---

## 6. Sample Demonstration Workflow (For PBL Viva)

1. **Landing Page:** Open the app, demonstrate the Three.js 3D knowledge model and live stats strip, then click **Get Started**.
2. **Dashboard:** Highlight the live KPIs (22 books, 12 students, active & overdue loans) and Chart.js charts.
3. **Book & Student Validation:** Try adding a book with a duplicate ISBN or a student with an invalid email to show field-level validation and toast feedback; then add a valid book.
4. **Issue & Return:**
   - Select an inactive student (`STU-2609`) or an out-of-stock book (`BK-103`) to demonstrate rule-based blocking without altering inventory.
   - Issue an available book to an active student (`STU-2604`) and inspect the printable Issue Receipt.
   - Return an overdue loan (`TXN-1001`) to demonstrate automatic fine calculation (`overdueDays × ₹5`), fine creation, and automatic promotion of `RES-301` from `Pending` to `Ready for Collection`.
5. **Fine Management:** Settle the newly generated fine and print the payment receipt.
6. **Mathematics Lab:** Walk through Units 1–6 using live toggles, BigInt combinatorics, Student–Book 0–1 matrices, recurrence forecasts, BFS graph paths, and gradient descent convergence.

---

## 7. Mathematics Lab Explanations (Units 1–6)

1. **Logic & Propositional Reasoning:** Evaluates `Eligible = P ∧ Q ∧ R` (and `∧ S` overdue check), verifies De Morgan's equivalence `¬(¬P ∨ ¬Q ∨ ¬R)`, illustrates Modus Ponens, and highlights the active row in a full 8-state truth table.
2. **Combinatorics & Counting:** Computes exact `C(n, r)`, `P(n, r)`, and combinations with repetition `C(n+r−1, r)` using `BigInt` (`n ≤ 170` overflow guard), displays Binomial Theorem expansion, and connects Mathematical Induction and the Well-Ordering Principle to queue prioritization.
3. **Relations & Functions:** Builds the Student × Book relation `R` and Zero-One adjacency matrix from live transactions, checks Domain/Range and Function criteria, explains the `Book ID ↔ ISBN` bijection, demonstrates the Pigeonhole Principle on live categories, renders a Hasse partial order diagram, and partitions students by department.
4. **Recurrence Relations:** Models 1st-order inventory dynamics `B(n) = B(n−1) + NewIssues − Returns` and 2nd-order linear homogeneous recurrences `B(n) = c₁B(n−1) + c₂B(n−2)` with characteristic root classification and Chart.js sequence plots.
5. **Graph Theory:** Constructs a bipartite/tripartite Student–Book–Category graph `G(V, E)`, computes the degree sequence (verifying Handshaking Lemma `Σdeg = 2|E|`), detects bridges and cut-vertices via Tarjan's algorithm, runs interactive BFS shortest-path queries, and generates Huffman binary prefix codes for library shelf sections.
6. **AI & Optimization:** Minimizes a convex quadratic demand-mismatch loss `L(x, y)` via Gradient Descent (comparing two learning rates `α₁, α₂` and checking Hessian positive-definiteness), solves a Lagrange multiplier constrained budget problem `U(x, y) = xy` subject to `c₁x + c₂y = B`, and runs a transparent rule-based book recommendation scorer.

---

## 8. Known Limitations

- **Single-Browser Storage:** Data is stored in `window.localStorage`, meaning records persist across refreshes on the same browser/machine but are not synchronized across multiple devices or users.
- **No Backend Authentication:** Designed as a single-operator academic PBL demonstration prototype without server-side authentication or multi-tenant access control.
- **Rule-Based Recommendations:** Recommendations use deterministic scoring rules (borrow frequency, category history, department alignment, and availability) rather than an external machine-learning API.
