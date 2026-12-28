// What the first screen says about a syllabus line. A line is named "subject: line", as in tools/syllabus.py.

// Short names, so that they fit on a question of the paper.
const SHORT: Record<string, string> = {
  'Databases: Transactions and concurrency control': 'Transactions',
  'Databases: Normal forms': 'Normal forms',
  'Databases: SQL': 'SQL',
  'Databases: Relational algebra': 'Relational algebra',
  'Databases: File organization and indexing, B and B+ trees': 'B and B+ trees',
  'Databases: ER model': 'ER model',
  'Databases: Relational model and integrity constraints': 'Relational model',
  'Databases: Tuple calculus': 'Tuple calculus',
  'Digital Logic: Number representation and arithmetic, fixed and floating point': 'Number representation',
  'Digital Logic: Boolean algebra': 'Boolean algebra',
  'Digital Logic: Combinational circuits': 'Combinational circuits',
  'Digital Logic: Sequential circuits': 'Sequential circuits',
  'Digital Logic: Minimization: algebraic, Karnaugh map, tabular': 'K‑maps',
  'Programming in C: Programming in C': 'C programming',
  'Programming in C: Recursion': 'Recursion',
  'Data Structures: Binary heaps': 'Heaps',
  'Data Structures: Binary search trees': 'Search trees',
  'Data Structures: Trees': 'Binary trees',
  'Data Structures: Queues': 'Queues',
  'Data Structures: Stacks': 'Stacks',
  'Data Structures: Linked lists': 'Linked lists',
  'Data Structures: Mixed: choosing a structure, cost, hashing': 'Choosing a structure',
  'Data Structures: Arrays': 'Arrays',
  'Operating Systems: CPU and I/O scheduling': 'Scheduling',
  'Operating Systems: Memory management and virtual memory': 'Virtual memory',
  'Operating Systems: Inter-process communication, concurrency and synchronization': 'Synchronization',
  'Operating Systems: System calls, processes, threads': 'Processes and threads',
  'Operating Systems: Deadlock': 'Deadlock',
  'Operating Systems: File systems': 'File systems',
  'Computer Networks: Data link layer: error detection, medium access, Ethernet': 'Data link layer',
  'Computer Networks: IPv4 fragmentation, CIDR, NAT': 'IP addressing',
  'Computer Networks: TCP flow and congestion control, sockets': 'TCP',
  'Computer Networks: Routing: distance vector and link state': 'Routing',
  'Computer Networks: Layering and switching': 'Layers and switching',
  'Computer Networks: DNS and HTTP': 'DNS and HTTP',
  'Computer Networks: Performance metrics': 'Performance',
  'Algorithms: Asymptotic time and space complexity': 'Time complexity',
  'Algorithms: Graph traversals': 'Graph traversals',
  'Algorithms: Minimum spanning trees': 'Spanning trees',
  'Algorithms: Sorting': 'Sorting',
  'Algorithms: Greedy algorithms': 'Greedy',
  'Algorithms: Dynamic programming': 'Dynamic programming',
  'Algorithms: Hashing': 'Hashing',
  'Algorithms: Searching': 'Searching',
  'Algorithms: Shortest paths': 'Shortest paths',
  'Algorithms: Divide and conquer': 'Divide and conquer',
  'Computer Organization: Cache memory mapping': 'Cache',
  'Computer Organization: Instruction pipelining and hazards': 'Pipelining',
  'Computer Organization: Instruction set and addressing modes': 'Instructions',
  'Computer Organization: I/O interface: interrupt and DMA': 'Interrupts and DMA',
  'Computer Organization: Memory interfacing and hierarchy, performance': 'Memory hierarchy',
  'Computer Organization: ALU and control unit, hardwired and microprogrammed': 'Control unit',
  'Theory of Computation: Regular and context-free languages, pumping lemma': 'Language classes',
  'Theory of Computation: Regular expressions and finite automata': 'Finite automata',
  'Theory of Computation: Turing machines and undecidability': 'Turing machines',
  'Theory of Computation: Context-free grammars and push-down automata': 'Grammars and PDAs',
  'Compiler Design: Parsing': 'Parsing',
  'Compiler Design: Syntax-directed translation': 'Syntax-directed translation',
  'Compiler Design: Lexical analysis': 'Lexical analysis',
  'Compiler Design: Intermediate code generation': 'Intermediate code',
  'Compiler Design: Data flow analyses: liveness, constant propagation': 'Data flow',
  'Compiler Design: Runtime environments': 'Runtime',
  'Compiler Design: Local optimisation and common subexpressions': 'Optimisation',
  'Engineering Mathematics: Probability and statistics': 'Probability',
  'Engineering Mathematics: Linear algebra': 'Linear algebra',
  'Discrete Mathematics: Graphs: connectivity, matching, colouring': 'Graph theory',
  'Discrete Mathematics: Combinatorics: counting, recurrences, generating functions': 'Combinatorics',
  'Discrete Mathematics: Sets, relations, functions, partial orders, lattices': 'Sets and relations',
  'Discrete Mathematics: Propositional and first order logic': 'Logic',
  'Engineering Mathematics: Calculus': 'Calculus',
  'Discrete Mathematics: Monoids and groups': 'Groups',
};
export const shortName = (line: string): string => SHORT[line] ?? line.slice(line.indexOf(': ') + 2);
export const shortNames = (): string[] => Object.keys(SHORT);

// Studied once before this app, as Sandeep said on 26 December 2026. Not revised, so they need recovery.
const STUDIED_ONCE = new Set([
  'Databases: Transactions and concurrency control', // about 70% of the lecture
  'Databases: Relational algebra', 'Databases: SQL', 'Databases: Normal forms',
  'Digital Logic: Boolean algebra',
  'Programming in C: Programming in C', 'Data Structures: Arrays', 'Data Structures: Linked lists',
  'Operating Systems: System calls, processes, threads',
  'Computer Networks: Layering and switching', 'Computer Networks: Data link layer: error detection, medium access, Ethernet',
  'Computer Networks: Routing: distance vector and link state', 'Computer Networks: TCP flow and congestion control, sockets', 'Computer Networks: DNS and HTTP',
  'Algorithms: Asymptotic time and space complexity',
  'Theory of Computation: Regular expressions and finite automata',
  'Discrete Mathematics: Propositional and first order logic',
  'Discrete Mathematics: Combinatorics: counting, recurrences, generating functions',
]);
export const studiedOnce = (line: string): boolean => STUDIED_ONCE.has(line);
export const studiedOnceNames = (): string[] => [...STUDIED_ONCE];

export const EXAM_DAY = '2027-02-06';

export function daysUntil(day: string, now: Date): number {
  const [y, m, d] = day.split('-').map(Number);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - today) / 86_400_000);
}
