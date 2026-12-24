import { addRecord, clearAllStudyData, getAll, saveQuestionScreenshots } from './db';
import { addDays, todayKey } from '../domain/study';

function makeSampleSvgFile(title: string, body: string, filename: string): File {
  const safeTitle = title.replace(/[<>&]/g, '');
  const safeBody = body.replace(/[<>&]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="240" viewBox="0 0 640 240">
    <rect width="640" height="240" fill="#F6F8F4" stroke="#1D1F3B" stroke-width="4" rx="14"/>
    <rect x="20" y="20" width="600" height="44" fill="#FFC31F" stroke="#1D1F3B" stroke-width="2" rx="8"/>
    <text x="36" y="49" font-family="Segoe UI, Arial, sans-serif" font-size="20" font-weight="700" fill="#1D1F3B">${safeTitle}</text>
    <text x="36" y="110" font-family="Consolas, monospace" font-size="16" fill="#1D1F3B">${safeBody}</text>
    <text x="36" y="198" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="#51566B">Sample GATE CSE PYQ screenshot · replace with real pasted screenshots anytime</text>
  </svg>`;
  return new File([svg], filename, { type: 'image/svg+xml' });
}

/**
 * Replaces study records with a realistic GATE CSE sample dataset
 * covering all 4 topic statuses, note revision states, MCQ/MSQ/NAT questions,
 * mistakes, recall cards, and sample screenshot attachments.
 */
export async function loadSampleStudyData(): Promise<void> {
  await clearAllStudyData();
  const subjects = await getAll('subjects');
  const findSub = (name: string) =>
    subjects.find((s) => s.name.toLowerCase().includes(name.toLowerCase()))?.id || subjects[0]?.id;

  const coaId = findSub('Computer Organization');
  const osId = findSub('Operating Systems');
  const dbmsId = findSub('DBMS');
  const cnId = findSub('Computer Networks');
  const algoId = findSub('Algorithms');
  const tocId = findSub('Theory of Computation');

  const today = todayKey();
  const day = (offset: number) => addDays(today, offset);
  const iso = (offset: number) => new Date(`${day(offset)}T10:30:00`).toISOString();

  // Topics spanning all 4 statuses: Retained, Practised, Studied, Not started
  const tCache = await addRecord('topics', {
    subjectId: coaId,
    name: 'Cache mapping',
    order: 0,
  });
  const tPaging = await addRecord('topics', {
    subjectId: osId,
    name: 'Virtual memory & paging',
    order: 1,
  });
  const tNorm = await addRecord('topics', {
    subjectId: dbmsId,
    name: 'Normalization & BCNF',
    order: 2,
  });
  const tTcp = await addRecord('topics', {
    subjectId: cnId,
    name: 'TCP congestion control',
    order: 3,
  });
  const tDp = await addRecord('topics', {
    subjectId: algoId,
    name: 'Dynamic programming',
    order: 4,
  });
  await addRecord('topics', {
    subjectId: tocId,
    name: 'Decidability & closure',
    order: 5,
  });

  // Concepts & Concept notes (covering Unseen, Incomplete, Fuzzy, Partial, Teach-ready)
  const cCache = await addRecord('concepts', {
    subjectId: coaId,
    topicId: tCache.id,
    name: 'Cache mapping',
  });
  const nCache = await addRecord('notes', {
    conceptId: cCache.id,
    topicId: tCache.id,
    title: 'Direct vs Set-associative mapping',
    url: 'https://sites.google.com/view/gate-os-sample-cache',
    keyTrap: 'Tag bits increase when associativity increases (fewer sets → fewer index bits).',
    recallSkeleton: '• Address = Tag | Index | Block Offset\n• Index bits = log2(num sets)\n• Total tag array = num blocks × (tag + valid + dirty)',
    recallQuestions: [
      {
        id: 'rq-cache-1',
        prompt: 'What happens to index bits and tag bits if cache associativity doubles?',
        hint: 'Number of sets halves, block offset stays constant.',
      },
      {
        id: 'rq-cache-2',
        prompt: 'Which bits are included in each tag-array entry alongside the tag itself?',
        hint: 'Think validity and write-back state.',
      },
    ],
    sourceTool: 'Google Sites',
  });
  await addRecord('noteRevisions', {
    noteId: nCache.id,
    conceptId: cCache.id,
    topicId: tCache.id,
    outcome: 'complete',
    retention: 'teach',
    stage: 2,
    nextReviewAt: day(7),
    reviewedAt: iso(-1),
  });

  const cPaging = await addRecord('concepts', {
    subjectId: osId,
    topicId: tPaging.id,
    name: 'Virtual memory & paging',
  });
  const nPaging = await addRecord('notes', {
    conceptId: cPaging.id,
    topicId: tPaging.id,
    title: 'Multi-level page tables & TLB EMAT',
    url: 'https://sites.google.com/view/gate-os-sample-paging',
    keyTrap: 'Check whether TLB hit time is added on a miss or overlaps with memory access.',
    recallSkeleton: '• EMAT = h(t + m) + (1-h)(t + (k+1)m)\n• Page table entry count = VAS / page size',
    recallQuestions: [
      {
        id: 'rq-paging-1',
        prompt: 'Why do we use multi-level page tables even though they add extra memory lookups?',
        hint: 'Think about keeping the page table contiguous in memory for sparse address spaces.',
      },
      {
        id: 'rq-paging-2',
        prompt: 'Write the EMAT formula for a k-level page table with TLB hit ratio h.',
        hint: 'Miss path pays TLB + k page-table reads + actual data read.',
      },
    ],
    sourceTool: 'Google Sites',
  });
  await addRecord('noteRevisions', {
    noteId: nPaging.id,
    conceptId: cPaging.id,
    topicId: tPaging.id,
    outcome: 'complete',
    retention: 'fuzzy',
    stage: 0,
    nextReviewAt: day(0),
    reviewedAt: iso(-1),
  });

  const cTcp = await addRecord('concepts', {
    subjectId: cnId,
    topicId: tTcp.id,
    name: 'TCP congestion control',
  });
  const nTcp = await addRecord('notes', {
    conceptId: cTcp.id,
    topicId: tTcp.id,
    title: 'AIMD, ssthresh & Fast Recovery',
    url: 'https://sites.google.com/view/gate-os-sample-tcp',
    keyTrap: 'Timeout resets cwnd to 1 MSS; 3 duplicate ACKs halve cwnd to ssthresh.',
    sourceTool: 'Google Sites',
  });
  await addRecord('noteRevisions', {
    noteId: nTcp.id,
    conceptId: cTcp.id,
    topicId: tTcp.id,
    outcome: 'incomplete',
    stage: 0,
    nextReviewAt: day(0),
    reviewedAt: iso(-1),
  });

  const cNorm = await addRecord('concepts', {
    subjectId: dbmsId,
    topicId: tNorm.id,
    name: 'Normalization & BCNF',
  });
  await addRecord('notes', {
    conceptId: cNorm.id,
    topicId: tNorm.id,
    title: '3NF vs BCNF decomposition',
    url: 'https://sites.google.com/view/gate-os-sample-dbms',
    keyTrap: 'BCNF is always lossless, NOT always dependency-preserving.',
    sourceTool: 'Google Sites',
  });

  // 1) RETAINED topic question (Cache mapping: correct on 2 different days, 0 open mistakes)
  const qCache = await addRecord('questions', {
    subjectId: coaId,
    topicId: tCache.id,
    type: 'NAT',
    year: '2024',
    title: 'Tag bits in 4-way set associative cache',
    correctAnswer: '18',
    stage: 2,
    lastAttemptAt: iso(-1),
    nextReviewAt: iso(6),
    revisitCount: 2,
  });
  await saveQuestionScreenshots(qCache.id, [
    makeSampleSvgFile('GATE CSE 2024 · COA (NAT)', '64 KB cache, 4-way, 64B block, 32-bit addr -> Tag bits?', 'cache-2024.svg'),
  ]);
  await addRecord('attempts', {
    questionId: qCache.id,
    answer: '18',
    correct: true,
    confidence: 'Shaky',
    seconds: 90,
    createdAt: iso(-4),
    updatedAt: iso(-4),
  });
  await addRecord('attempts', {
    questionId: qCache.id,
    answer: '18',
    correct: true,
    confidence: 'Solid',
    seconds: 55,
    createdAt: iso(-1),
    updatedAt: iso(-1),
  });

  // 2) PRACTISED topic question (Virtual memory: 1 correct, due today)
  const qPaging = await addRecord('questions', {
    subjectId: osId,
    topicId: tPaging.id,
    type: 'MCQ',
    year: '2025',
    title: 'Effective memory access time with TLB',
    correctAnswer: 'B',
    options: ['120 ns', '132 ns', '145 ns', '160 ns'],
    stage: 1,
    lastAttemptAt: iso(-3),
    nextReviewAt: iso(0),
    revisitCount: 1,
  });
  await saveQuestionScreenshots(qPaging.id, [
    makeSampleSvgFile('GATE CSE 2025 · OS (MCQ)', 'TLB hit=80%, TLB=20ns, Mem=100ns -> EMAT?', 'paging-2025.svg'),
  ]);
  await addRecord('attempts', {
    questionId: qPaging.id,
    answer: 'B',
    correct: true,
    confidence: 'Shaky',
    seconds: 75,
    createdAt: iso(-3),
    updatedAt: iso(-3),
  });

  // 3) STUDIED topic with open MISTAKE (TCP congestion control: wrong attempt)
  const qTcp = await addRecord('questions', {
    subjectId: cnId,
    topicId: tTcp.id,
    type: 'MCQ',
    year: '2023',
    title: 'TCP cwnd after 3 duplicate ACKs',
    correctAnswer: 'C',
    options: ['1 MSS', '8 MSS', '16 MSS', '32 MSS'],
    stage: 0,
    lastAttemptAt: iso(-1),
    nextReviewAt: iso(0),
    revisitCount: 1,
  });
  await saveQuestionScreenshots(qTcp.id, [
    makeSampleSvgFile('GATE CSE 2023 · CN (MCQ)', 'cwnd = 32 MSS, 3 dup ACKs arrive -> new cwnd?', 'tcp-2023.svg'),
  ]);
  await addRecord('attempts', {
    questionId: qTcp.id,
    answer: 'A',
    correct: false,
    confidence: 'Guess',
    seconds: 40,
    mistakeCategory: 'Concept gap',
    createdAt: iso(-1),
    updatedAt: iso(-1),
  });
  const mTcp = await addRecord('mistakes', {
    questionId: qTcp.id,
    category: 'Concept gap',
    nextTime: '3 dup ACKs halve cwnd; only timeout resets to 1 MSS',
    missedAt: day(-1),
    dueAt: day(0),
    correctRetryDays: [],
    clearedAt: null,
  });
  await addRecord('cards', {
    front: 'Next time I will… distinguish 3 dup ACKs vs timeout in TCP',
    back: '3 dup ACKs → cwnd/2 (Fast Recovery). Timeout → 1 MSS (Slow Start).',
    questionId: qTcp.id,
    topicId: tTcp.id,
    mistakeId: mTcp.id,
    stage: 0,
    dueAt: day(0),
  });

  // 4) NEW MSQ question (Normalization)
  const qNorm = await addRecord('questions', {
    subjectId: dbmsId,
    topicId: tNorm.id,
    type: 'MSQ',
    year: '2026',
    title: 'Properties of BCNF decomposition',
    correctAnswer: 'A C',
    options: ['Lossless join', 'Always dependency preserving', 'Eliminates FD redundancy', 'Strictly weaker than 3NF'],
    stage: 0,
    lastAttemptAt: null,
    nextReviewAt: null,
    revisitCount: 0,
  });
  await saveQuestionScreenshots(qNorm.id, [
    makeSampleSvgFile('GATE CSE 2026 · DBMS (MSQ)', 'Which properties ALWAYS hold for BCNF decomposition?', 'dbms-2026.svg'),
  ]);

  // 5) NEW NAT question (Dynamic Programming)
  const qDp = await addRecord('questions', {
    subjectId: algoId,
    topicId: tDp.id,
    type: 'NAT',
    year: '2022',
    title: 'LCS length for two short strings',
    correctAnswer: '4',
    stage: 0,
    lastAttemptAt: null,
    nextReviewAt: null,
    revisitCount: 0,
  });
  await saveQuestionScreenshots(qDp.id, [
    makeSampleSvgFile('GATE CSE 2022 · Algo (NAT)', 'LCS("ABCBDA", "BDCABA") -> length?', 'dp-2022.svg'),
  ]);

  // 6) Second open mistake (for grouping check)
  await addRecord('attempts', {
    questionId: qPaging.id,
    answer: 'C',
    correct: false,
    confidence: 'Guess',
    seconds: 65,
    mistakeCategory: 'Calculation',
    createdAt: iso(-2),
    updatedAt: iso(-2),
  });
  await addRecord('mistakes', {
    questionId: qPaging.id,
    category: 'Calculation',
    missedAt: day(-2),
    dueAt: day(0),
    correctRetryDays: [day(-1)],
    clearedAt: null,
  });

  // One completed event today for dashboard log
  await addRecord('events', {
    type: 'question',
    questionId: qCache.id,
    completedAt: new Date().toISOString(),
    correct: true,
    confidence: 'Solid',
    seconds: 55,
    sessionId: 'sample-session-1',
  });
}
