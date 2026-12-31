export type Subject = {
  name: string
  icon: string
  color: string
  topics: string[]
  lab?: string
  custom?: boolean
  term?: string
}
export type Topic = [string, string, string, string?]
export const bank: Record<string, Topic[]> = {
  maths: [
    [
      "Sets & Venn diagrams",
      "Of 60 students, 25 know C, 40 know Python and 10 know both. Draw two overlapping sets. Find the number who know only C, only Python, at least one, and neither.",
      "Put 10 in the overlap. Only C = 25 − 10 = 15. Only Python = 40 − 10 = 30. At least one = 15 + 10 + 30 = 55. Neither = 60 − 55 = 5. All four regions add to 60.",
      "Change the overlap to 15. How many know neither now? Check for 10.",
    ],
    [
      "Conditional probability",
      "Of 50 students, 20 know C and 12 know both C and Python. Pick a student who knows C. What is the probability they know Python?",
      "The condition reduces the sample to 20. Divide 12 by 20 to get 0.6. Reversing the question requires knowing how many know Python.",
    ],
    [
      "Bayes’ theorem",
      "Choose one of two bags with equal probability. Bag A has 3 red and 1 blue ball. Bag B has 1 red and 3 blue. You draw a red ball. Find P(A given red).",
      "P(A and red) = 1/2 × 3/4 = 3/8. Total red probability = 3/8 + 1/8 = 1/2. The answer is (3/8) ÷ (1/2) = 3/4.",
    ],
    [
      "Counting & combinations",
      "How many committees of 3 can you form with 6 people? How many ways can a chair, secretary and treasurer be selected instead?",
      "Committees have no order. C(6,3) = 20. Different roles make the order matter. 6 × 5 × 4 = 120.",
    ],
    [
      "Relations & Hasse diagrams",
      "Draw the Hasse diagram for divisibility on {1, 2, 3, 6}. Find the least and greatest elements.",
      "Draw 1 below 2 and 3, and 6 above them. Omit the transitive edge from 1 to 6. The least is 1, greatest 6.",
    ],
    [
      "Functions & inverses",
      "For f(x) = 3x − 5 on real numbers, find the inverse and verify it.",
      "Set y = 3x − 5, so x = (y + 5)/3. Then f((y + 5)/3) = y.",
    ],
    [
      "Recurrence relations",
      "Starting at a₀ = 2, let aₙ = 3aₙ₋₁ + 1. Find the next three terms and check a closed form.",
      "The next terms are 7, 22 and 67. Add 1/2 to both sides to get a geometric sequence. Then aₙ = (5 × 3ⁿ − 1)/2.",
    ],
  ],
  web: [
    [
      "Flexbox sizing & alignment",
      "Make a 640px flex row with three equal items, each set to flex: 1 1 0 and min-width: 0. Set gap to 1rem and the root font size to 16px. Predict the width of each item without padding or borders, then test it.",
      "Two gaps occupy 32px, leaving 608px. Each item gets 608/3 ≈ 202.67px. Set flex-direction to column and observe how the main axis changes.",
      "Test again with the root size set to 20px. Predict 200px per item in the row.",
    ],
    [
      "JavaScript objects & this",
      "Create a student object with a name and a greet method. Copy the method to another object with a different name. What does this.name return for each method call?",
      "A regular method called as a.greet() uses a as this. The same function called as b.greet() uses b. An arrow function takes this from the enclosing scope.",
    ],
    [
      "DOM & events",
      "Build a button that adds one list item per click. Prevent empty input.",
      "Read input.value.trim(). Return if empty. Create an li, set its textContent, append it to the list, then clear the input. Test spaces, two clicks and an empty field.",
    ],
    [
      "React state",
      "Write a component with a counter. Predict the result of two calls to setCount(c => c + 1) starting at zero.",
      "The two updater functions run in sequence. The value is 2. Two calls using setCount(count + 1) from the same render would both request 1.",
    ],
    [
      "Forms & validation",
      "Create a form that requires a name. Explain what a submit handler and preventDefault do.",
      "The submit handler receives the event. Calling preventDefault stops the normal navigation so the page can display validation feedback. Test tabs, Enter and blank text.",
    ],
    [
      "jQuery effects",
      "Explain the difference between hiding a panel immediately and fading it out over 1000 milliseconds.",
      "hide() with no duration removes it from layout immediately. fadeOut(1000) animates opacity for about a second, then hides it.",
    ],
  ],
  ddco: [
    [
      "K-map simplification",
      "Use a 3-variable Karnaugh map to simplify F(A,B,C) = Σm(1,3,5,7). Sketch the equivalent circuit.",
      "With A as the high bit, all four odd minterms have C = 1. Group all four. A and B vary, leaving F = C. Check the truth table.",
    ],
    [
      "Full adder truth table",
      "Derive the expressions for sum and carry for A, B and Cin. Test 1, 0, 1.",
      "Sum = A XOR B XOR Cin. Carry = AB + ACin + BCin. For 1, 0, 1 the sum is 0 and carry is 1.",
    ],
    [
      "Flip-flop timing diagram",
      "Draw Q for a JK flip-flop starting at 0. Use JK inputs 10, 11, 00, 01 at consecutive active edges.",
      "At each edge the operations are set, toggle, hold and reset. Q becomes 1, 0, 0, 0.",
    ],
    [
      "Instruction fetch cycle",
      "Draw an instruction fetch using PC, MAR, MDR and IR. Where does the memory read happen?",
      "Copy PC into MAR, request a memory read, and advance PC by the instruction length. Wait for memory, then copy MDR into IR. Exact clock grouping depends on the datapath.",
    ],
    [
      "Cache address bits",
      "A 16-bit byte address accesses a direct-mapped cache with 64 lines of 16 bytes. Split the address.",
      "16 bytes need 4 offset bits. 64 lines need 6 index bits. The remaining 6 are the tag.",
    ],
    [
      "Verilog multiplexer",
      "Write a 2-to-1 multiplexer in Verilog and create a testbench for both select values.",
      "Use assign y = sel ? b : a; in a module with suitable ports. With a = 1, b = 0, verify y = 1 then 0 as sel changes from 0 to 1. Reverse the inputs and retest.",
    ],
  ],
  os: [
    [
      "Page replacement algorithms",
      "With 3 empty frames, trace LRU on 1, 2, 3, 1, 4, 2. Count faults.",
      "The first three references fault. The next 1 hits. Loading 4 evicts 2, then loading 2 evicts 3. Five faults. Final pages are 1, 4 and 2.",
    ],
    [
      "Round Robin scheduling",
      "P1 and P2 arrive at 0 with bursts 5 and 3. Quantum is 2. Start with P1. Draw a Gantt chart and find waiting times.",
      "P1 from 0–2, P2 2–4, P1 4–6, P2 6–7, P1 7–8. Waiting = completion − arrival − burst. P1 waits 3, P2 waits 4.",
    ],
    [
      "Banker’s algorithm",
      "A process holds (1,0,2) and declares a maximum of (3,2,2). Find its need. Can it finish with work (2,1,1)?",
      "Need = maximum − allocation = (2,2,0). It cannot finish yet because the second resource has only one available.",
    ],
    [
      "Paging & addresses",
      "Pages are 1,024 bytes. Find the page and offset for logical address 2,500. Page 2 maps to frame 6. Find the physical address.",
      "Page 2, offset 452. Physical address = 6 × 1,024 + 452 = 6,596.",
    ],
    [
      "Deadlock conditions",
      "List the four conditions for deadlock and a way to break one of them.",
      "Mutual exclusion, hold and wait, no preemption and circular wait. A total ordering on resource acquisition prevents circular wait.",
    ],
    [
      "FIFO page faults",
      "Use FIFO with 3 frames for 1, 2, 3, 1, 4, 2. Compare the result with LRU.",
      "FIFO faults four times. The hit on 1 does not change the queue, so 4 replaces 1 and the final 2 hits.",
    ],
  ],
  ds: [
    [
      "Binary tree traversals",
      "Build a binary search tree by inserting 8, 3, 10, 1, 6. Write all three depth-first traversals.",
      "Preorder 8,3,1,6,10. Inorder 1,3,6,8,10. Postorder 1,6,3,10,8. The inorder output is sorted.",
    ],
    [
      "AVL rotations",
      "Insert 10, 30, 20 into an empty AVL tree. Draw the rotations.",
      "This is right-left at 10. Rotate 30 right, then 10 left. The new root is 20 with left child 10 and right child 30.",
    ],
    [
      "Queues in C",
      "Implement enqueue and dequeue for a circular queue of capacity three. Test empty, full and wraparound.",
      "Track the current count. Use index = (index + 1) % capacity. Enqueue A,B,C, remove A, insert D. Removal order is B,C,D.",
    ],
    [
      "Singly linked lists",
      "Trace deleting the first node of a list. What happens with an empty list?",
      "Check head first. Save the former head, advance head to its next pointer, then free the saved node. Return the new head.",
    ],
    [
      "Hashing & probing",
      "Insert 10, 17 and 24 into a size 7 table with h(k) = k mod 7 and linear probing.",
      "All hash to 3. They occupy 3, 4 and 5 in insertion order.",
    ],
    [
      "Stack operations",
      "Trace the postfix expression 2 3 4 * + on a stack. What checks should pop perform?",
      "Push 2, 3 and 4. Replace 3 and 4 by 12, then add 2 to get 14. Check underflow before popping.",
    ],
  ],
  git: [
    [
      "Branches & merges",
      "In a fresh practice folder, initialise a local repository. Commit a text file, create a branch, change a line, commit and merge it into the original branch.",
      "Check git status and git log --oneline --graph --all. Explain the difference between the working tree, staging area and a commit. Use the local VS Code terminal.",
    ],
  ],
}
const info: Record<string, [string, string, string, number?]> = {
  maths: ["Mathematics", "Sigma", "#b49aff"],
  web: ["Web Development", "CodeXml", "#6fcbff", 2],
  ddco: ["DDCO", "Cpu", "#ffb276", 5],
  os: ["Operating Systems", "Monitor", "#58d8bb", 1],
  ds: ["Data Structures", "Network", "#f18eba", 2],
  git: ["Git Lab", "GitBranch", "#f7c981", 0],
}
export const college = Object.fromEntries(
  Object.entries(info).map(([id, [name, icon, color, l]]) => [
    id,
    {
      name,
      icon,
      color,
      topics: bank[id].map((v) => v[0]),
      lab: l === undefined ? undefined : bank[id][l][0],
    },
  ]),
) as Record<string, Subject>
export const paths: Record<
  string,
  { title: string; sub: string; icon: string; color: string; tasks: string[]; links: string[][] }
> = {
  ssc: {
    title: "SSC CHSL & CGL",
    sub: "CHSL 2027 · CGL Pay Level 7",
    icon: "Landmark",
    color: "#f3b976",
    tasks: [
      "Check the current CHSL age, Class 12 and post requirements",
      "Compare Level 7 ASO, Income Tax Inspector and CBI SI duties and eligibility",
      "Practise percentages, averages, ratio, profit and discounts",
      "Solve mixtures, interest, time and work, pipes, distance and boats",
      "Cover number systems, algebra, geometry, trigonometry and data interpretation",
      "Practise series, analogies, coding, directions, seating and relations",
      "Draw Venn diagrams and solve syllogisms and visual reasoning",
      "Practise agreement, voice, vocabulary, cloze tests and comprehension",
      "Review polity, science, history, geography and current events",
      "Complete one timed previous paper and correct every error",
      "Check computer knowledge and post-specific typing or DEST standards",
      "Verify the degree cut-off for CGL before applying",
    ],
    links: [
      ["SSC notices", "https://ssc.gov.in/"],
      [
        "CGL 2026 reference",
        "https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf",
      ],
      ["Calendar", "https://ssc.gov.in/for-candidates/examination-calendar"],
    ],
  },
  gate: {
    title: "GATE CS & DA",
    sub: "2028 target · Check third-year eligibility",
    icon: "GraduationCap",
    color: "#89b9ff",
    tasks: [
      "Compare accepted papers for three postgraduate programmes",
      "Practise aptitude, discrete maths, probability and linear algebra",
      "Implement arrays, stacks, trees, graphs and sorting in C and Python",
      "CS · Trace digital logic, architecture and OS problems",
      "CS · Cover networks, databases, automata and compilers",
      "DA · Practise statistics, optimisation and matrix decompositions",
      "DA · Query a database and model a data warehouse",
      "DA · Explain classification, clustering, PCA and cross-validation",
      "DA · Solve search, logic and uncertainty problems",
      "Compare two timed CS and DA sets and decide on a primary paper",
      "Check the 2028 brochure, GOAPS dates and allowed paper pairs",
    ],
    links: [
      ["Past papers", "https://gate2027.iitm.ac.in/download"],
      ["2027 eligibility reference", "https://gate2027.iitm.ac.in/eligibility_criteria"],
      ["IISc AI", "https://kiac.iisc.ac.in/academics/mtech-ai/"],
    ],
  },
  ai: {
    title: "AI & research",
    sub: "Python, small models and a paper you can explain",
    icon: "BrainCircuit",
    color: "#c5a0ff",
    tasks: [
      "Write a quiz scorer in Python from a blank file",
      "Load the digits dataset and inspect 64 brightness values",
      "Hold out a test split before choosing a model",
      "Compare 1, 3 and 5 neighbours using validation on training data",
      "Evaluate once and investigate two incorrect predictions",
      "Implement linear regression and check a gradient by hand",
      "Train a small neural network and compare it with a baseline",
      "Predict the next character with counts, then study attention",
      "Build a local notes search with sources and a missing-answer test",
      "Add speech input with a confirmation step",
      "Reproduce one figure from a paper and write a one-page report",
    ],
    links: [
      ["Python tutorial", "https://docs.python.org/3/tutorial/"],
      [
        "Digits example",
        "https://scikit-learn.org/stable/auto_examples/classification/plot_digits_classification.html",
      ],
      ["ML course", "https://developers.google.com/machine-learning/crash-course"],
    ],
  },
  upsc: {
    title: "UPSC Civil Services",
    sub: "GS, CSAT, Kannada and an optional subject",
    icon: "LibraryBig",
    color: "#64d7ba",
    tasks: [
      "Check eligibility and attempt rules in the latest official notice",
      "Take a GS I sample on history, geography, economy and polity",
      "Practise CSAT comprehension, numeracy and reasoning",
      "Write 100 words on a public issue with supporting evidence",
      "Try Kannada Paper A and English Paper B qualifying questions",
      "Draft one essay and outline GS I–IV topics",
      "Compare two past questions each in Mathematics, Statistics and one other optional",
      "Explain one policy choice aloud for two minutes",
    ],
    links: [
      ["UPSC", "https://upsc.gov.in/"],
      ["Civil Services papers", "https://www.upsc.gov.in/previous-exam-details/?q=Civil+Services"],
    ],
  },
  risk: {
    title: "Risk & AI",
    sub: "GARP RAI · FRM is a separate decision",
    icon: "ShieldCheck",
    color: "#fa9ca8",
    tasks: [
      "Compare the current RAI fees, syllabus and exam windows",
      "Identify two costly failures in a small model",
      "Check bias, data quality, drift and human review",
      "Document model limits and monitoring responsibilities",
      "Budget study time around college and CHSL before registering",
      "Take a timed mock and review weak areas",
      "Consider FRM only if financial risk work interests you",
    ],
    links: [
      ["RAI materials", "https://www.garp.org/rai/study-materials"],
      ["Exam dates", "https://www.garp.org/rai/exam-logistics"],
      ["FRM", "https://www.garp.org/frm"],
    ],
  },
  english: {
    title: "English & typing",
    sub: "Clear speaking and a personal 100 WPM goal",
    icon: "Keyboard",
    color: "#8ccfff",
    tasks: [
      "Read for ten minutes and record a one-minute spoken summary",
      "Answer four out of five questions before raising reading speed",
      "Use five new words in sentences",
      "Test 35 WPM with 97% accuracy",
      "Reach 50 WPM consistently",
      "Reach 70 WPM consistently",
      "Reach 85 WPM consistently",
      "Test 100 WPM on fresh text, separately from exam requirements",
    ],
    links: [],
  },
  robot: {
    title: "Chips & robotics",
    sub: "From Verilog to a safe working simulation",
    icon: "Bot",
    color: "#cfa5ff",
    tasks: [
      "Calculate a matrix product on paper and in Python",
      "Compare what moves through CPU, GPU and NPU memory",
      "Simulate and verify a multiply-accumulate unit in Verilog",
      "Test reduced precision against a reference calculation",
      "Simulate a line-following robot",
      "Test sensor faults, obstacle detection and a manual stop",
    ],
    links: [],
  },
}
export const weeks = [
  ["Fractions & number series", "Write a Python quiz scorer and test two cases."],
  ["Averages, ratios & analogy", "Inspect vectors and matrices in a tiny dataset."],
  ["Discounts & coding patterns", "Split the digits data and practise stack operations."],
  ["Interest, mixtures & directions", "Trace a sort and calculate one neighbour distance."],
  ["Work rates & relations", "Apply Bayes’ rule and train a nearest-neighbour model."],
  ["Speed, distance & seating", "Query average practice scores with SQL."],
  ["Number systems & patterns", "Trace a binary addition and a logic circuit."],
  ["Linear graphs & syllogisms", "Solve an OS scheduling and page replacement problem."],
  ["Geometry & figure counting", "Fit a line and calculate the prediction error."],
  ["Trigonometry & reflections", "Compare three neighbour counts using cross-validation."],
  ["Charts & probability", "Use the test set once and inspect errors."],
  ["Repeat weak topics", "Write up your findings and compare CS and DA results."],
]
export const phases = ["SEE study leave", "Written SEE", "Final labs", "Semester 4"]
export const baseCourses = ["maths", "web", "ddco", "os", "ds"]
export const palette = ["#ac9aff", "#7cc7ff", "#ffac80", "#62d5ae", "#ff98c5"]
export const subjects: Record<string, Subject> = {
  ...college,
  ...Object.fromEntries(
    Object.entries(paths).map(([k, v]) => [
      k,
      { name: v.title, icon: v.icon, color: v.color, topics: v.tasks },
    ]),
  ),
  sem4: { name: "Semester 4", icon: "NotebookTabs", color: "#92bbff", topics: [] },
  other: { name: "Personal", icon: "Bookmark", color: "#b99dff", topics: [] },
}
