"""The GATE CS 2027 syllabus as a checklist. Each line lists the GATE Overflow labels that belong to it.
Compared on 26 Dec 2026 with https://gate2027.iitm.ac.in/static/doc/GATE2027_Syllabus/CS_GATE2027_Syllabus.pdf (topic by topic, through a web reader)
and with GO Classes: https://www.goclasses.in/blog/gate-2027-cse-da-syllabus-analysis-what-has-changed-and-what-hasn-t
Changed for 2027: magnetic disk left Computer Organization; ARP, ICMP, DHCP, SMTP, FTP, UDP and e-mail left Computer Networks. Nothing new to learn: Digital Logic only names its methods.
Disk scheduling stays, because the OS section still names I/O scheduling.
A label sits under its main line only. OUT holds labels that no 2027 line names: old questions, kept but low priority.
The mapping is Claude's. Check a line again when its topic is made."""
VOLUME = {'1': 'Algorithms', '2': 'Compiler Design', '3': 'Data Structures', '4': 'Data Structures', '5': 'Programming in C', '6': 'Theory of Computation',
          '2-1': 'Computer Organization', '2-2': 'Computer Networks', '2-3': 'Databases', '2-4': 'Digital Logic', '2-5': 'Operating Systems',
          **{f'3-{i}': 'Discrete Mathematics' for i in range(1, 5)}, **{f'3-{i}': 'Engineering Mathematics' for i in range(5, 8)}, **{f'3-{i}': 'General Aptitude' for i in range(8, 12)}}
S = {
'Digital Logic': {
 'Boolean algebra': 'Boolean Algebra|Dual Function|Functional Completeness|Canonical Normal Form|Conjunctive Normal Form',
 'Minimization: algebraic, Karnaugh map, tabular': 'K Map|Min No Gates|Min Products of Sum Form|Min Sum of Products Form|Prime Implicants|Reduction|Static Hazard',
 'Combinational circuits': 'Adder|Array Multiplier|Carry Generator|Circuit Output|Combinational Circuit|Decoder|Multiplexer|ROM|Digital Circuits|Memory Interfacing',
 'Sequential circuits': 'Digital Counter|Finite State Machines|Flip Flop|Ripple Counter Operation|Shift Registers|Synchronous Asynchronous Circuits',
 'Number representation and arithmetic, fixed and floating point': 'Binary Codes|Booths Algorithm|Fixed Point Representation|Floating Point Representation|IEEE Representation|Little Endian Big Endian|Number Representation|Number System'},
'Computer Organization': {
 'Instruction set and addressing modes': 'Addressing Modes|CISC RISC Architecture|Instruction Execution|Instruction Format|Instruction Set Architecture|Machine Instruction|Runtime Environment|Bit Vector',
 'ALU and control unit, hardwired and microprogrammed': 'Control Unit|Data Path|Microprogramming',
 'Memory interfacing and hierarchy, performance': 'Average Memory Access Time|DRAM|Memory Interfacing|Virtual Memory',
 'Cache memory mapping': 'Cache Memory|Conflict Misses|Direct Mapping',
 'I/O interface: interrupt and DMA': 'DMA|IO Handling|Interrupts',
 'Instruction pipelining and hazards': 'Data Dependency|Data Hazards|Hazards|Pipelining|Speedup|Stall'},
'Programming in C': {
 'Programming in C': 'Aliasing|Array|Functions|Goto|Identify Function|Loop Invariants|Output|Parameter Passing|Pointers|Programming Constructs|Programming In C|Programming Paradigms|Runtime Environment|Strings|Structure|Switch Case|Type Checking|Union|Variable Binding',
 'Recursion': 'Recursion'},
'Data Structures': {
 'Arrays': 'Array', 'Stacks': 'Stack|Infix Prefix', 'Queues': 'Queue', 'Linked lists': 'Linked List',
 'Trees': 'Binary Tree|Tree|Tree Traversal', 'Binary search trees': 'Binary Search Tree|AVL Tree', 'Binary heaps': 'Binary Heap|Priority Queue',
 'Graphs': '', 'Mixed: choosing a structure, cost, hashing': 'Abstract Data Type|Data Structures|Hashing|Uniform Hashing|Time Complexity|Output'},
'Algorithms': {
 'Searching': 'Binary Search|Searching|Maximum Minimum|Binary Search Tree', 'Sorting': 'Bubble Sort|Heap Sort|Binary Heap|Insertion Sort|Inversion|Merge Sort|Merging|Number of Swap|Quick Sort|Selection Sort|Sorting',
 'Hashing': 'Double Hashing|Hashing|Linear Probing|Uniform Hashing',
 'Asymptotic time and space complexity': 'Asymptotic Notations|Identify Function|Recurrence Relation|Recursion|Space Complexity|Time Complexity|Algorithm Design',
 'Greedy algorithms': 'Greedy Algorithms|Huffman Code', 'Dynamic programming': 'Dynamic Programming|Matrix Chain Ordering', 'Divide and conquer': 'Algorithm Design Techniques',
 'Graph traversals': 'Breadth First Search|Depth First Search|Directed Acyclic Graph|Graph Algorithms|Graph Search|Strongly Connected Components|Topological Sort|Tree Traversal|Binary Tree|Computer Science',
 'Minimum spanning trees': 'Minimum Spanning Tree|Prims Algorithm', 'Shortest paths': 'Bellman Ford|Dijkstras Algorithm|Shortest Path'},
'Theory of Computation': {
 'Regular expressions and finite automata': 'Finite Automata|Finite State Machines|Minimal State Automata|Non Determinism|Number of States|Regular Expression|Regular Grammar|Medium',
 'Context-free grammars and push-down automata': 'Context Free Grammar|Dpda|Pushdown Automata',
 'Regular and context-free languages, pumping lemma': 'Closure Property|Context Free Language|Identify Class Language|Pumping Lemma|Regular Language',
 'Turing machines and undecidability': 'Countable Uncountable Set|Decidability|Recursive and Recursively Enumerable Languages|Reduction|Turing Machine'},
'Compiler Design': {
 'Lexical analysis': 'Lexical Analysis|Compiler tokenization|Compilation Phases|Symbol Table',
 'Parsing': 'Abstract Syntax Tree|Ambiguous Grammar|First and Follow|Grammar|LR Parser|Ll Parser|Operator Precedence|Parsing|Viable Prefix',
 'Syntax-directed translation': 'Syntax Directed Translation|Backpatching',
 'Runtime environments': 'Parameter Passing|Runtime Environment|Variable Scope',
 'Intermediate code generation': 'Basic Blocks|Directed Acyclic Graph|Intermediate Code|Static Single Assignment|Expression Evaluation',
 'Local optimisation and common subexpressions': 'Code Optimization',
 'Data flow analyses: liveness, constant propagation': 'Live Variable Analysis|Register Allocation'},
'Operating Systems': {
 'System calls, processes, threads': 'Context Switch|Fork System Call|Process|System Calls|Threads|OS Protection|Interrupts',
 'Inter-process communication, concurrency and synchronization': 'Inter Process Communication|Precedence Graph|Process Synchronization|Semaphore',
 'Deadlock': 'Bankers Algorithm|Deadlock Prevention Avoidance Detection|Resource Allocation|Resource Allocation Graph',
 'CPU and I/O scheduling': 'Disk Scheduling|Process Scheduling|Round Robin Scheduling|Srtf|Disk|DMA|IO Handling|Input Output',
 'Memory management and virtual memory': 'Best Fit|Demand Paging|Least Recently Used|Memory Management|Multilevel Paging|Page Replacement|Translation Lookaside Buffer|Virtual Memory',
 'File systems': 'File System|Linked Allocation'},
'Databases': {
 'ER model': 'ER Diagram', 'Relational model and integrity constraints': 'Database Schema|Referential Integrity|Relational Model',
 'Relational algebra': 'Joins|Natural Join|Relational Algebra|Query', 'Tuple calculus': 'Relational Calculus|Safe Query|Tuple Relational Calculus', 'SQL': 'SQL',
 'Normal forms': 'Armstrong Axioms|Candidate Key|Database Design|Database Normalization|Decomposition|Functional Dependency|Multivalued Dependency 4nf|Normal Forms|Super Key',
 'File organization and indexing, B and B+ trees': 'B Tree|Indexing', 'Transactions and concurrency control': 'Conflict Serializable|Timestamp Ordering|Transaction and Concurrency|Two Phase Locking Protocol'},
'Computer Networks': {
 'Layering and switching': 'Network Layer|Network Protocols|Network Switching|Osi Model|Communication|Data Communication|LAN Technologies|Bridges',
 'Performance metrics': 'Channel Utilization|Probability|Token Bucket',
 'Data link layer: error detection, medium access, Ethernet': 'Bit Stuffing|CRC Polynomial|CSMA CD|Error Detection|Ethernet|Hamming Code|MAC Protocol|Pure Aloha|Slotted Aloha|Sliding Window|Stop and Wait',
 'Routing: distance vector and link state': 'Distance Vector Routing|Routing|Routing Protocols|Network Flow',
 'IPv4 fragmentation, CIDR, NAT': 'Fragmentation|IP Addressing|IP Packet|Subnetting',
 'TCP flow and congestion control, sockets': 'Congestion Control|Sockets|TCP|Wrap Around Time',
 'DNS and HTTP': 'Application Layer Protocols'},
# Mathematics and aptitude are mapped by chapter of the PDF, see CHAPTER below. A label written here overrides its chapter.
'Discrete Mathematics': {'Propositional and first order logic': '', 'Sets, relations, functions, partial orders, lattices': '',
 'Monoids and groups': 'Binary Operation|Group Theory', 'Graphs: connectivity, matching, colouring': '',
 'Combinatorics: counting, recurrences, generating functions': ''},
'Engineering Mathematics': {'Linear algebra': '', 'Calculus': '', 'Probability and statistics': ''},
'General Aptitude': {'Verbal aptitude': '', 'Quantitative aptitude': '', 'Analytical aptitude': '', 'Spatial aptitude': ''},
}
OUT = {'Compiler Design': 'Assembler|Linker|Macros', 'Computer Networks': 'Arp|Icmp|UDP', 'Computer Organization': 'Disk'}
CHAPTER = {'3-1': 'Combinatorics: counting, recurrences, generating functions', '3-2': 'Graphs: connectivity, matching, colouring',
 '3-3': 'Propositional and first order logic', '3-4': 'Sets, relations, functions, partial orders, lattices', '3-5': 'Calculus', '3-6': 'Linear algebra',
 '3-7': 'Probability and statistics', '3-8': 'Analytical aptitude', '3-9': 'Quantitative aptitude', '3-10': 'Spatial aptitude', '3-11': 'Verbal aptitude'}
# Sandeep, 26 Dec 2026: aptitude is a separate section with the last 12 years only (2015 to 2026). It never counts in the 12 subjects.
SEPARATE = {'General Aptitude'}
APTITUDE_FROM = 2015
# GATE CSE questions since 2016 that the 2027 syllabus no longer names. They stay in the list, marked, and are never shown as a gap.
# Read one by one from the PDF. Token bucket is Claude's judgement: 2027 names congestion control for TCP only.
DROPPED = {'2-1.14.1': 'magnetic disk', '2-2.1.4': 'FTP and mail protocols', '2-2.1.5': 'e-mail protocols', '2-2.1.9': 'DHCP', '2-2.23.5': 'ARP and DHCP',
           '2-2.23.6': 'ARP', '2-2.23.8': 'ARP', '2-2.36.2': 'token bucket'}
# Partly outside, still worth solving for the part that is named
PARTLY = {'2-2.2.1': 'one statement on ARP, one on TCP', '2-2.16.7': 'IP header, with ICMP among the options', '2-2.22.5': 'header fields, with UDP and IPv6', '2-2.37.3': 'socket API, with UDP'}
# Questions that GATE Overflow files under another subject or label
MOVE = {'2-1.3.1': ('Operating Systems', 'File systems'), '2-2.2.1': ('Computer Networks', 'TCP flow and congestion control, sockets'), '2-2.37.3': ('Computer Networks', 'TCP flow and congestion control, sockets')}
