/**
 * LIBRAX Centralized Storage Service (LocalStorage)
 *
 * NOTE (Academic Demonstration Scope):
 * LocalStorage provides single-browser persistent storage suitable for a local
 * college PBL demonstration. It is not intended as a secure multi-user
 * production database.
 */
import { todayISO, addDays } from '../utils/date-utils.js';
import { generateCoverDataURI } from '../utils/formatters.js';
import { LibraxError } from '../utils/error-handler.js';

const STORAGE_KEY = 'librax_pbl_store_v1';

const subscribers = new Set();

export const DEFAULT_SETTINGS = {
  libraryName: 'LIBRAX Smart Central Library',
  borrowingPeriodDays: 14,
  finePerDay: 5,
  defaultBorrowingLimit: 3,
  reservationCollectionDays: 3,
  currency: '₹',
  theme: 'dark'
};

export function createInitialSeedData() {
  const today = todayISO();

  const rawBooks = [
    {
      bookId: 'BK-101',
      isbn: '9780073383095',
      title: 'Discrete Mathematics and Its Applications',
      author: 'Kenneth H. Rosen',
      publisher: 'McGraw-Hill Education',
      category: 'Mathematics',
      publicationYear: 2019,
      language: 'English',
      shelfNumber: 'MTH-A1',
      totalCopies: 6,
      availableCopies: 4,
      description: 'Foundational text covering propositional logic, combinatorics, relations, recurrence relations, and graph theory.',
      addedAt: addDays(today, -90)
    },
    {
      bookId: 'BK-102',
      isbn: '9780262046305',
      title: 'Introduction to Algorithms (CLRS)',
      author: 'Thomas H. Cormen',
      publisher: 'MIT Press',
      category: 'Data Structures',
      publicationYear: 2022,
      language: 'English',
      shelfNumber: 'DSA-B2',
      totalCopies: 5,
      availableCopies: 3,
      description: 'Comprehensive reference on algorithm design, recurrences, graph algorithms, greedy optimization, and dynamic programming.',
      addedAt: addDays(today, -85)
    },
    {
      bookId: 'BK-103',
      isbn: '9780134610993',
      title: 'Artificial Intelligence: A Modern Approach',
      author: 'Stuart Russell & Peter Norvig',
      publisher: 'Pearson',
      category: 'Artificial Intelligence',
      publicationYear: 2021,
      language: 'English',
      shelfNumber: 'AI-C1',
      totalCopies: 4,
      availableCopies: 0,
      description: 'Search, constraint satisfaction, probabilistic reasoning, optimization, and machine learning foundations.',
      addedAt: addDays(today, -80)
    },
    {
      bookId: 'BK-104',
      isbn: '9780521877114',
      title: 'Convex Optimization',
      author: 'Stephen Boyd & Lieven Vandenberghe',
      publisher: 'Cambridge University Press',
      category: 'Mathematics',
      publicationYear: 2018,
      language: 'English',
      shelfNumber: 'MTH-A4',
      totalCopies: 3,
      availableCopies: 2,
      description: 'Convex sets, convex functions, Lagrange duality, gradient descent, and interior-point methods.',
      addedAt: addDays(today, -75)
    },
    {
      bookId: 'BK-105',
      isbn: '9780131103627',
      title: 'The C Programming Language',
      author: 'Brian W. Kernighan & Dennis Ritchie',
      publisher: 'Prentice Hall',
      category: 'Computer Science',
      publicationYear: 2015,
      language: 'English',
      shelfNumber: 'CSE-A2',
      totalCopies: 5,
      availableCopies: 4,
      description: 'Classic systems programming text covering pointers, memory management, and structured programming.',
      addedAt: addDays(today, -70)
    },
    {
      bookId: 'BK-106',
      isbn: '9780132350884',
      title: 'Clean Code',
      author: 'Robert C. Martin',
      publisher: 'Pearson',
      category: 'Computer Science',
      publicationYear: 2017,
      language: 'English',
      shelfNumber: 'CSE-B1',
      totalCopies: 4,
      availableCopies: 2,
      description: 'Handbook of agile software craftsmanship, refactoring patterns, and maintainable architecture.',
      addedAt: addDays(today, -65)
    },
    {
      bookId: 'BK-107',
      isbn: '9781491950357',
      title: 'Designing Data-Intensive Applications',
      author: 'Martin Kleppmann',
      publisher: 'O\'Reilly Media',
      category: 'Computer Science',
      publicationYear: 2020,
      language: 'English',
      shelfNumber: 'CSE-D3',
      totalCopies: 3,
      availableCopies: 0,
      description: 'Reliable, scalable, and maintainable distributed storage, indexing, and stream processing systems.',
      addedAt: addDays(today, -60)
    },
    {
      bookId: 'BK-108',
      isbn: '9780387946719',
      title: 'Graph Theory with Applications',
      author: 'Reinhard Diestel',
      publisher: 'Springer',
      category: 'Mathematics',
      publicationYear: 2017,
      language: 'English',
      shelfNumber: 'MTH-B3',
      totalCopies: 4,
      availableCopies: 3,
      description: 'Connectivity, trees, cut-vertices, blocks, planar graphs, coloring, and network flows.',
      addedAt: addDays(today, -55)
    },
    {
      bookId: 'BK-109',
      isbn: '9780134093413',
      title: 'Computer Networks',
      author: 'Andrew S. Tanenbaum',
      publisher: 'Pearson',
      category: 'Computer Science',
      publicationYear: 2021,
      language: 'English',
      shelfNumber: 'CSE-C4',
      totalCopies: 5,
      availableCopies: 4,
      description: 'Protocol stacks, routing graphs, congestion control, and modern wireless architectures.',
      addedAt: addDays(today, -50)
    },
    {
      bookId: 'BK-110',
      isbn: '9781119456339',
      title: 'Operating System Concepts',
      author: 'Abraham Silberschatz',
      publisher: 'Wiley',
      category: 'Computer Science',
      publicationYear: 2019,
      language: 'English',
      shelfNumber: 'CSE-C1',
      totalCopies: 6,
      availableCopies: 5,
      description: 'Process scheduling, deadlocks, virtual memory, and file system engineering.',
      addedAt: addDays(today, -45)
    },
    {
      bookId: 'BK-111',
      isbn: '9780262035613',
      title: 'Deep Learning',
      author: 'Ian Goodfellow & Yoshua Bengio',
      publisher: 'MIT Press',
      category: 'Artificial Intelligence',
      publicationYear: 2018,
      language: 'English',
      shelfNumber: 'AI-C3',
      totalCopies: 4,
      availableCopies: 3,
      description: 'Linear algebra, numerical optimization, gradient descent variants, CNNs, and sequence models.',
      addedAt: addDays(today, -40)
    },
    {
      bookId: 'BK-112',
      isbn: '9780136042594',
      title: 'Pattern Recognition and Machine Learning',
      author: 'Christopher M. Bishop',
      publisher: 'Springer',
      category: 'Artificial Intelligence',
      publicationYear: 2016,
      language: 'English',
      shelfNumber: 'AI-C2',
      totalCopies: 3,
      availableCopies: 2,
      description: 'Bayesian methods, kernel models, graphical models, and optimization in ML.',
      addedAt: addDays(today, -36)
    },
    {
      bookId: 'BK-113',
      isbn: '9780133760064',
      title: 'Database System Concepts',
      author: 'Henry F. Korth',
      publisher: 'McGraw-Hill',
      category: 'Computer Science',
      publicationYear: 2020,
      language: 'English',
      shelfNumber: 'CSE-D1',
      totalCopies: 5,
      availableCopies: 4,
      description: 'Relational algebra, normalization, B+ trees, indexing, and transaction recovery.',
      addedAt: addDays(today, -32)
    },
    {
      bookId: 'BK-114',
      isbn: '9780321573513',
      title: 'Algorithms',
      author: 'Robert Sedgewick & Kevin Wayne',
      publisher: 'Addison-Wesley',
      category: 'Data Structures',
      publicationYear: 2016,
      language: 'English',
      shelfNumber: 'DSA-B4',
      totalCopies: 4,
      availableCopies: 4,
      description: 'Sorting, searching, prefix tries, shortest paths, and string matching algorithms.',
      addedAt: addDays(today, -28)
    },
    {
      bookId: 'BK-115',
      isbn: '9780984782857',
      title: 'Cracking the Coding Interview',
      author: 'Gayle Laakmann McDowell',
      publisher: 'CareerCup',
      category: 'Data Structures',
      publicationYear: 2019,
      language: 'English',
      shelfNumber: 'DSA-A1',
      totalCopies: 6,
      availableCopies: 5,
      description: '189 programming problems covering trees, graphs, bit manipulation, and combinatorics.',
      addedAt: addDays(today, -25)
    },
    {
      bookId: 'BK-116',
      isbn: '9780073401195',
      title: 'Digital Logic and Computer Design',
      author: 'M. Morris Mano',
      publisher: 'Pearson',
      category: 'Electronics',
      publicationYear: 2018,
      language: 'English',
      shelfNumber: 'ECE-A2',
      totalCopies: 5,
      availableCopies: 4,
      description: 'Boolean algebra, Karnaugh maps, combinational circuits, and sequential state machines.',
      addedAt: addDays(today, -20)
    },
    {
      bookId: 'BK-117',
      isbn: '9780070634213',
      title: 'Signals and Systems',
      author: 'Alan V. Oppenheim',
      publisher: 'Pearson',
      category: 'Electronics',
      publicationYear: 2017,
      language: 'English',
      shelfNumber: 'ECE-B1',
      totalCopies: 3,
      availableCopies: 3,
      description: 'Linear time-invariant systems, Fourier transforms, Laplace analysis, and discrete sampling.',
      addedAt: addDays(today, -16)
    },
    {
      bookId: 'BK-118',
      isbn: '9780471104445',
      title: 'Introduction to Linear Algebra',
      author: 'Gilbert Strang',
      publisher: 'Wellesley-Cambridge',
      category: 'Mathematics',
      publicationYear: 2023,
      language: 'English',
      shelfNumber: 'MTH-A2',
      totalCopies: 5,
      availableCopies: 4,
      description: 'Vector spaces, eigenvalues, SVD, positive definite matrices, and quadratic forms.',
      addedAt: addDays(today, -12)
    },
    {
      bookId: 'BK-119',
      isbn: '9780201633610',
      title: 'Design Patterns: Elements of Reusable OO Software',
      author: 'Erich Gamma',
      publisher: 'Addison-Wesley',
      category: 'Computer Science',
      publicationYear: 2015,
      language: 'English',
      shelfNumber: 'CSE-B3',
      totalCopies: 3,
      availableCopies: 2,
      description: 'Creational, structural, and behavioral patterns for modular object-oriented systems.',
      addedAt: addDays(today, -9)
    },
    {
      bookId: 'BK-120',
      isbn: '9780143424123',
      title: 'The Feynman Lectures on Physics Vol. 1',
      author: 'Richard P. Feynman',
      publisher: 'Basic Books',
      category: 'Physics',
      publicationYear: 2015,
      language: 'English',
      shelfNumber: 'PHY-A1',
      totalCopies: 4,
      availableCopies: 4,
      description: 'Mechanics, radiation, and heat explained through physical intuition and clear mathematical reasoning.',
      addedAt: addDays(today, -6)
    },
    {
      bookId: 'BK-121',
      isbn: '9780134494166',
      title: 'Clean Architecture',
      author: 'Robert C. Martin',
      publisher: 'Pearson',
      category: 'Computer Science',
      publicationYear: 2018,
      language: 'English',
      shelfNumber: 'CSE-B2',
      totalCopies: 4,
      availableCopies: 3,
      description: 'Component principles, dependency inversion, and maintainable system boundaries.',
      addedAt: addDays(today, -3)
    },
    {
      bookId: 'BK-122',
      isbn: '9781492041139',
      title: 'Data Science from Scratch',
      author: 'Joel Grus',
      publisher: 'O\'Reilly Media',
      category: 'Artificial Intelligence',
      publicationYear: 2019,
      language: 'English',
      shelfNumber: 'AI-D1',
      totalCopies: 3,
      availableCopies: 3,
      description: 'First-principles implementations of gradient descent, clustering, and recommender systems.',
      addedAt: addDays(today, -1)
    }
  ];

  const books = rawBooks.map((b) => ({
    ...b,
    coverImage: generateCoverDataURI(b.title, b.category)
  }));

  const students = [
    {
      studentId: 'STU-2601',
      fullName: 'Aarav Sharma',
      email: 'aarav.sharma@gmu.edu.in',
      phone: '9845011201',
      department: 'Computer Science',
      course: 'B.Tech CSE',
      semester: 3,
      membershipType: 'Standard',
      registrationDate: addDays(today, -240),
      membershipExpiry: addDays(today, 365),
      borrowingLimit: 3,
      status: 'Active'
    },
    {
      studentId: 'STU-2602',
      fullName: 'Ananya Deshmukh',
      email: 'ananya.d@gmu.edu.in',
      phone: '9845011202',
      department: 'Computer Science',
      course: 'B.Tech CSE',
      semester: 3,
      membershipType: 'Honors',
      registrationDate: addDays(today, -220),
      membershipExpiry: addDays(today, 400),
      borrowingLimit: 5,
      status: 'Active'
    },
    {
      studentId: 'STU-2603',
      fullName: 'Rohan Kulkarni',
      email: 'rohan.k@gmu.edu.in',
      phone: '9845011203',
      department: 'AI & Data Science',
      course: 'B.Tech AI&DS',
      semester: 5,
      membershipType: 'Standard',
      registrationDate: addDays(today, -300),
      membershipExpiry: addDays(today, 250),
      borrowingLimit: 3,
      status: 'Active'
    },
    {
      studentId: 'STU-2604',
      fullName: 'Sneha Patil',
      email: 'sneha.patil@gmu.edu.in',
      phone: '9845011204',
      department: 'Mathematics',
      course: 'B.Sc Computational Math',
      semester: 3,
      membershipType: 'Honors',
      registrationDate: addDays(today, -180),
      membershipExpiry: addDays(today, 380),
      borrowingLimit: 4,
      status: 'Active'
    },
    {
      studentId: 'STU-2605',
      fullName: 'Vikram Hegde',
      email: 'vikram.hegde@gmu.edu.in',
      phone: '9845011205',
      department: 'Electronics',
      course: 'B.Tech ECE',
      semester: 4,
      membershipType: 'Standard',
      registrationDate: addDays(today, -260),
      membershipExpiry: addDays(today, 200),
      borrowingLimit: 3,
      status: 'Active'
    },
    {
      studentId: 'STU-2606',
      fullName: 'Meera Nair',
      email: 'meera.nair@gmu.edu.in',
      phone: '9845011206',
      department: 'Computer Science',
      course: 'B.Tech CSE',
      semester: 3,
      membershipType: 'Standard',
      registrationDate: addDays(today, -150),
      membershipExpiry: addDays(today, 300),
      borrowingLimit: 3,
      status: 'Active'
    },
    {
      studentId: 'STU-2607',
      fullName: 'Karthik Rao',
      email: 'karthik.rao@gmu.edu.in',
      phone: '9845011207',
      department: 'AI & Data Science',
      course: 'B.Tech AI&DS',
      semester: 5,
      membershipType: 'Research',
      registrationDate: addDays(today, -320),
      membershipExpiry: addDays(today, 340),
      borrowingLimit: 5,
      status: 'Active'
    },
    {
      studentId: 'STU-2608',
      fullName: 'Diya Verma',
      email: 'diya.verma@gmu.edu.in',
      phone: '9845011208',
      department: 'Computer Science',
      course: 'B.Tech CSE',
      semester: 1,
      membershipType: 'Standard',
      registrationDate: addDays(today, -90),
      membershipExpiry: addDays(today, 320),
      borrowingLimit: 3,
      status: 'Active'
    },
    {
      studentId: 'STU-2609',
      fullName: 'Siddharth Joshi',
      email: 'siddharth.j@gmu.edu.in',
      phone: '9845011209',
      department: 'Electronics',
      course: 'B.Tech ECE',
      semester: 7,
      membershipType: 'Standard',
      registrationDate: addDays(today, -420),
      membershipExpiry: addDays(today, -10),
      borrowingLimit: 3,
      status: 'Inactive'
    },
    {
      studentId: 'STU-2610',
      fullName: 'Priya Menon',
      email: 'priya.menon@gmu.edu.in',
      phone: '9845011210',
      department: 'Mathematics',
      course: 'B.Sc Computational Math',
      semester: 5,
      membershipType: 'Honors',
      registrationDate: addDays(today, -210),
      membershipExpiry: addDays(today, 280),
      borrowingLimit: 4,
      status: 'Active'
    },
    {
      studentId: 'STU-2611',
      fullName: 'Arjun Shetty',
      email: 'arjun.shetty@gmu.edu.in',
      phone: '9845011211',
      department: 'Computer Science',
      course: 'MCA',
      semester: 2,
      membershipType: 'Research',
      registrationDate: addDays(today, -130),
      membershipExpiry: addDays(today, 360),
      borrowingLimit: 5,
      status: 'Active'
    },
    {
      studentId: 'STU-2612',
      fullName: 'Neha Gowda',
      email: 'neha.gowda@gmu.edu.in',
      phone: '9845011212',
      department: 'AI & Data Science',
      course: 'B.Tech AI&DS',
      semester: 3,
      membershipType: 'Standard',
      registrationDate: addDays(today, -110),
      membershipExpiry: addDays(today, 340),
      borrowingLimit: 3,
      status: 'Active'
    }
  ];

  // Transactions strictly match book totalCopies - availableCopies:
  // Active issues (status: 'Issued'):
  // BK-101: 2 active (6-4=2) -> STU-2601, STU-2604
  // BK-102: 2 active (5-3=2) -> STU-2601, STU-2602
  // BK-103: 4 active (4-0=4) -> STU-2602, STU-2603, STU-2607, STU-2611
  // BK-104: 1 active (3-2=1) -> STU-2610
  // BK-105: 1 active (5-4=1) -> STU-2605
  // BK-106: 2 active (4-2=2) -> STU-2606, STU-2608
  // BK-107: 3 active (3-0=3) -> STU-2603, STU-2607, STU-2611
  // BK-108: 1 active (4-3=1) -> STU-2604
  // BK-109: 1 active (5-4=1) -> STU-2605
  // BK-110: 1 active (6-5=1) -> STU-2608
  // BK-111: 1 active (4-3=1) -> STU-2612
  // BK-112: 1 active (3-2=1) -> STU-2607
  // BK-113: 1 active (5-4=1) -> STU-2602
  // BK-115: 1 active (6-5=1) -> STU-2606
  // BK-116: 1 active (5-4=1) -> STU-2605
  // BK-118: 1 active (5-4=1) -> STU-2610
  // BK-119: 1 active (3-2=1) -> STU-2601
  // BK-121: 1 active (4-3=1) -> STU-2611

  const transactions = [
    // Overdue active issues (dueDate < today)
    {
      transactionId: 'TXN-1001',
      studentId: 'STU-2603',
      bookId: 'BK-103',
      issueDate: addDays(today, -22),
      dueDate: addDays(today, -8),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1002',
      studentId: 'STU-2606',
      bookId: 'BK-106',
      issueDate: addDays(today, -19),
      dueDate: addDays(today, -5),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1003',
      studentId: 'STU-2605',
      bookId: 'BK-116',
      issueDate: addDays(today, -17),
      dueDate: addDays(today, -3),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    // Current non-overdue active issues
    {
      transactionId: 'TXN-1004',
      studentId: 'STU-2601',
      bookId: 'BK-101',
      issueDate: addDays(today, -6),
      dueDate: addDays(today, 8),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1005',
      studentId: 'STU-2601',
      bookId: 'BK-102',
      issueDate: addDays(today, -5),
      dueDate: addDays(today, 9),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1006',
      studentId: 'STU-2601',
      bookId: 'BK-119',
      issueDate: addDays(today, -3),
      dueDate: addDays(today, 11),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1007',
      studentId: 'STU-2602',
      bookId: 'BK-102',
      issueDate: addDays(today, -7),
      dueDate: addDays(today, 7),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1008',
      studentId: 'STU-2602',
      bookId: 'BK-103',
      issueDate: addDays(today, -4),
      dueDate: addDays(today, 10),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1009',
      studentId: 'STU-2602',
      bookId: 'BK-113',
      issueDate: addDays(today, -2),
      dueDate: addDays(today, 12),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1010',
      studentId: 'STU-2603',
      bookId: 'BK-107',
      issueDate: addDays(today, -6),
      dueDate: addDays(today, 8),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1011',
      studentId: 'STU-2604',
      bookId: 'BK-101',
      issueDate: addDays(today, -8),
      dueDate: addDays(today, 6),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1012',
      studentId: 'STU-2604',
      bookId: 'BK-108',
      issueDate: addDays(today, -3),
      dueDate: addDays(today, 11),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1013',
      studentId: 'STU-2605',
      bookId: 'BK-105',
      issueDate: addDays(today, -9),
      dueDate: addDays(today, 5),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1014',
      studentId: 'STU-2605',
      bookId: 'BK-109',
      issueDate: addDays(today, -2),
      dueDate: addDays(today, 12),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1015',
      studentId: 'STU-2606',
      bookId: 'BK-115',
      issueDate: addDays(today, -5),
      dueDate: addDays(today, 9),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1016',
      studentId: 'STU-2607',
      bookId: 'BK-103',
      issueDate: addDays(today, -7),
      dueDate: addDays(today, 7),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1017',
      studentId: 'STU-2607',
      bookId: 'BK-107',
      issueDate: addDays(today, -4),
      dueDate: addDays(today, 10),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1018',
      studentId: 'STU-2607',
      bookId: 'BK-112',
      issueDate: addDays(today, -1),
      dueDate: addDays(today, 13),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1019',
      studentId: 'STU-2608',
      bookId: 'BK-106',
      issueDate: addDays(today, -4),
      dueDate: addDays(today, 10),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1020',
      studentId: 'STU-2608',
      bookId: 'BK-110',
      issueDate: addDays(today, -3),
      dueDate: addDays(today, 11),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1021',
      studentId: 'STU-2610',
      bookId: 'BK-104',
      issueDate: addDays(today, -5),
      dueDate: addDays(today, 9),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1022',
      studentId: 'STU-2610',
      bookId: 'BK-118',
      issueDate: addDays(today, -2),
      dueDate: addDays(today, 12),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1023',
      studentId: 'STU-2611',
      bookId: 'BK-103',
      issueDate: addDays(today, -6),
      dueDate: addDays(today, 8),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1024',
      studentId: 'STU-2611',
      bookId: 'BK-107',
      issueDate: addDays(today, -3),
      dueDate: addDays(today, 11),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1025',
      studentId: 'STU-2611',
      bookId: 'BK-121',
      issueDate: addDays(today, -1),
      dueDate: addDays(today, 13),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-1026',
      studentId: 'STU-2612',
      bookId: 'BK-111',
      issueDate: addDays(today, -4),
      dueDate: addDays(today, 10),
      returnDate: null,
      status: 'Issued',
      overdueDays: 0,
      fineAmount: 0
    },

    // Historical Returned Transactions (spanning previous months for Analytics)
    {
      transactionId: 'TXN-0991',
      studentId: 'STU-2601',
      bookId: 'BK-108',
      issueDate: addDays(today, -78),
      dueDate: addDays(today, -64),
      returnDate: addDays(today, -65),
      status: 'Returned',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-0992',
      studentId: 'STU-2602',
      bookId: 'BK-101',
      issueDate: addDays(today, -70),
      dueDate: addDays(today, -56),
      returnDate: addDays(today, -52),
      status: 'Returned',
      overdueDays: 4,
      fineAmount: 20
    },
    {
      transactionId: 'TXN-0993',
      studentId: 'STU-2604',
      bookId: 'BK-104',
      issueDate: addDays(today, -52),
      dueDate: addDays(today, -38),
      returnDate: addDays(today, -39),
      status: 'Returned',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-0994',
      studentId: 'STU-2607',
      bookId: 'BK-111',
      issueDate: addDays(today, -44),
      dueDate: addDays(today, -30),
      returnDate: addDays(today, -24),
      status: 'Returned',
      overdueDays: 6,
      fineAmount: 30
    },
    {
      transactionId: 'TXN-0995',
      studentId: 'STU-2608',
      bookId: 'BK-105',
      issueDate: addDays(today, -35),
      dueDate: addDays(today, -21),
      returnDate: addDays(today, -22),
      status: 'Returned',
      overdueDays: 0,
      fineAmount: 0
    },
    {
      transactionId: 'TXN-0996',
      studentId: 'STU-2610',
      bookId: 'BK-101',
      issueDate: addDays(today, -28),
      dueDate: addDays(today, -14),
      returnDate: addDays(today, -11),
      status: 'Returned',
      overdueDays: 3,
      fineAmount: 15
    },
    {
      transactionId: 'TXN-0997',
      studentId: 'STU-2612',
      bookId: 'BK-102',
      issueDate: addDays(today, -24),
      dueDate: addDays(today, -10),
      returnDate: addDays(today, -10),
      status: 'Returned',
      overdueDays: 0,
      fineAmount: 0
    }
  ];

  const reservations = [
    {
      reservationId: 'RES-301',
      studentId: 'STU-2612',
      bookId: 'BK-103',
      requestedAt: addDays(today, -3),
      status: 'Pending',
      collectionDeadline: null,
      notified: false,
      notes: 'Queue #1 for Artificial Intelligence: A Modern Approach'
    },
    {
      reservationId: 'RES-302',
      studentId: 'STU-2608',
      bookId: 'BK-103',
      requestedAt: addDays(today, -2),
      status: 'Pending',
      collectionDeadline: null,
      notified: false,
      notes: 'Queue #2 for Artificial Intelligence: A Modern Approach'
    },
    {
      reservationId: 'RES-303',
      studentId: 'STU-2602',
      bookId: 'BK-107',
      requestedAt: addDays(today, -2),
      status: 'Pending',
      collectionDeadline: null,
      notified: false,
      notes: 'Queue #1 for Designing Data-Intensive Applications'
    },
    {
      reservationId: 'RES-304',
      studentId: 'STU-2604',
      bookId: 'BK-118',
      requestedAt: addDays(today, -5),
      status: 'Ready for Collection',
      collectionDeadline: addDays(today, 2),
      notified: true,
      notes: 'Ready at circulation desk'
    }
  ];

  const fines = [
    {
      fineId: 'FINE-401',
      transactionId: 'TXN-0992',
      studentId: 'STU-2602',
      bookId: 'BK-101',
      overdueDays: 4,
      amount: 20,
      status: 'Paid',
      createdAt: addDays(today, -52),
      paidAt: addDays(today, -50),
      paymentMethod: 'UPI'
    },
    {
      fineId: 'FINE-402',
      transactionId: 'TXN-0994',
      studentId: 'STU-2607',
      bookId: 'BK-111',
      overdueDays: 6,
      amount: 30,
      status: 'Outstanding',
      createdAt: addDays(today, -24),
      paidAt: null,
      paymentMethod: null
    },
    {
      fineId: 'FINE-403',
      transactionId: 'TXN-0996',
      studentId: 'STU-2610',
      bookId: 'BK-101',
      overdueDays: 3,
      amount: 15,
      status: 'Paid',
      createdAt: addDays(today, -11),
      paidAt: addDays(today, -10),
      paymentMethod: 'Cash'
    }
  ];

  const auditLogs = [
    {
      id: 'LOG-1',
      timestamp: new Date().toISOString(),
      action: 'SYSTEM_INIT',
      details: 'Initialized LIBRAX demonstration dataset (22 books, 12 students, 33 transactions).'
    }
  ];

  return {
    books,
    students,
    transactions,
    reservations,
    fines,
    settings: { ...DEFAULT_SETTINGS },
    auditLogs
  };
}

let cachedState = null;

function validateStateShape(data) {
  if (!data || typeof data !== 'object') return false;
  const arrays = ['books', 'students', 'transactions', 'reservations', 'fines', 'auditLogs'];
  return arrays.every((k) => Array.isArray(data[k])) && data.settings && typeof data.settings === 'object';
}

export function loadState() {
  if (cachedState) return cachedState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedState = createInitialSeedData();
      persistState(cachedState, false);
      return cachedState;
    }
    const parsed = JSON.parse(raw);
    if (!validateStateShape(parsed)) {
      throw new Error('Invalid state structure');
    }
    parsed.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
    cachedState = parsed;
    return cachedState;
  } catch (err) {
    console.warn('[LIBRAX Storage] Recovery triggered:', err);
    cachedState = createInitialSeedData();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedState));
    } catch {
      // Ignore if storage completely blocked; keep in-memory fallback
    }
    return cachedState;
  }
}

export function persistState(nextState, notify = true) {
  try {
    const serialized = JSON.stringify(nextState);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedState = nextState;
    if (notify) {
      subscribers.forEach((fn) => {
        try {
          fn(cachedState);
        } catch (cbErr) {
          console.error('[LIBRAX Store Subscriber]', cbErr);
        }
      });
    }
    return cachedState;
  } catch (err) {
    if (err?.name === 'QuotaExceededError') {
      throw new LibraxError('STORAGE_QUOTA_EXCEEDED', 'Browser storage quota exceeded.', 'Export a backup and reset old records.');
    }
    throw new LibraxError('STORAGE_WRITE_FAILED', 'Unable to persist data to LocalStorage.', 'Check browser privacy settings.');
  }
}

export function getState() {
  return loadState();
}

export function updateState(mutatorFn) {
  const current = loadState();
  const draft = structuredClone(current);
  const result = mutatorFn(draft);
  persistState(draft, true);
  return result !== undefined ? result : draft;
}

export function appendAuditLog(draft, action, details) {
  draft.auditLogs.unshift({
    id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString(),
    action,
    details
  });
  if (draft.auditLogs.length > 150) {
    draft.auditLogs.length = 150;
  }
}

export function subscribeStore(listener) {
  subscribers.add(listener);
  return () => subscribers.delete(listener);
}

export function resetDemoData() {
  const fresh = createInitialSeedData();
  persistState(fresh, true);
  return fresh;
}

export function exportBackupJSON() {
  const state = loadState();
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      application: 'LIBRAX',
      version: 1,
      data: state
    },
    null,
    2
  );
}

export function importBackupJSON(jsonString) {
  let parsed;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new LibraxError('VALIDATION_FAILED', 'The selected file is not valid JSON.');
  }
  const payload = parsed?.data && validateStateShape(parsed.data) ? parsed.data : parsed;
  if (!validateStateShape(payload)) {
    throw new LibraxError('VALIDATION_FAILED', 'JSON backup is missing required LIBRAX collections (books, students, transactions, etc.).');
  }
  payload.settings = { ...DEFAULT_SETTINGS, ...payload.settings };
  appendAuditLog(payload, 'BACKUP_IMPORT', 'Imported full JSON library backup.');
  persistState(payload, true);
  return payload;
}

export function generateUniqueId(prefix, existingItems, idField) {
  const existing = new Set(existingItems.map((item) => item[idField]));
  let num = existingItems.length + 101;
  while (existing.has(`${prefix}-${num}`)) {
    num += 1;
  }
  return `${prefix}-${num}`;
}
