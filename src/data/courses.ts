import { Course } from '../types';

export const coursesData: Course[] = [
  // --- ENGLISH LANGUAGE COURSES ---
  {
    id: 'eng-beg',
    category: 'English',
    name: 'English Language: Beginner',
    duration: '2 Months',
    level: 'Beginner',
    description: 'Perfect introductory course for non-native speakers to build a strong base in speaking, reading, and listening.',
    syllabus: [
      'Basic vocabulary and introductions',
      'Simple present and past tenses',
      'Alphabet phonics and pronunciation basics',
      'Daily conversation and essential nouns/verbs'
    ],
    fee: 2500
  },
  {
    id: 'eng-lvl1',
    category: 'English',
    name: 'English Language: Level 1',
    duration: '2 Months',
    level: 'Elementary',
    description: 'Learn the foundational structure of the English language. Focuses on simple everyday usage and conversational basics.',
    syllabus: [
      'Essential verbs & word order',
      'Expanding situational vocabulary',
      'Reading comprehension for short paragraphs',
      'Simple letter and email writing'
    ],
    fee: 3000
  },
  {
    id: 'eng-lvl2',
    category: 'English',
    name: 'English Language: Level 2',
    duration: '2 Months',
    level: 'Pre-Intermediate',
    description: 'Develop fluency in conversational situations and understanding of general written contexts.',
    syllabus: [
      'Modal verbs & past continuous',
      'Enhancing listening comprehension',
      'Interactive role-plays and dialogues',
      'Descriptive writing skills'
    ],
    fee: 3500
  },
  {
    id: 'eng-lvl3',
    category: 'English',
    name: 'English Language: Level 3',
    duration: '3 Months',
    level: 'Intermediate',
    description: 'Step into advanced conversation and advanced listening. Focuses on building sentence structure and academic writing.',
    syllabus: [
      'Future perfect and passive voice',
      'Debating skills and presentations',
      'Business idioms and advanced phrases',
      'Reviewing short articles and reports'
    ],
    fee: 2500
  },
  {
    id: 'eng-lvl4',
    category: 'English',
    name: 'English Language: Level 4',
    duration: '3 Months',
    level: 'Upper Intermediate',
    description: 'Master English fluency for academic, corporate, or business contexts.',
    syllabus: [
      'Advanced conditional structures',
      'Complex essay and report writing',
      'Nuanced communication and idioms',
      'Listening to complex speeches & podcasts'
    ],
    fee: 3000
  },
  {
    id: 'eng-prospective',
    category: 'English',
    name: 'Prospective English',
    duration: '1 Month',
    level: 'Advanced',
    description: 'A dedicated crash course tailored for students preparing to move abroad for higher education.',
    syllabus: [
      'Cultural adjustment communication',
      'University interview preparation',
      'Listening to global accents',
      'Effective academic communication'
    ],
    fee: 2200
  },
  {
    id: 'eng-spec-gram',
    category: 'English',
    name: 'Special Grammar',
    duration: '1 Month',
    level: 'All Levels',
    description: 'Deep dive into English grammar rules, tense structures, parts of speech, and mechanics for flawless writing.',
    syllabus: [
      'Mastery of tenses and clause types',
      'Punctuation and direct/indirect speech',
      'Subject-verb agreement and voice changes',
      'Sentence synthesis and transformation'
    ],
    fee: 1600
  },
  {
    id: 'eng-pte',
    category: 'English',
    name: 'PTE (Pearson Test of English)',
    duration: '2 Months',
    level: 'Test Prep',
    description: 'Comprehensive preparation for the computer-based PTE academic test for migration and studies.',
    syllabus: [
      'Read Aloud, Repeat Sentence & Retell Lecture',
      'Describe Image and Answer Short Question',
      'Summarize Written Text and Write Essay',
      'Mock tests with computerized scoring'
    ],
    fee: 3500,
    featured: true
  },
  {
    id: 'eng-ielts',
    category: 'English',
    name: 'IELTS Preparation',
    duration: '2 Months',
    level: 'Test Prep',
    description: 'Thorough training for the Academic and General IELTS exams. Intensive focus on all four modules.',
    syllabus: [
      'Listening: Understanding main ideas and details',
      'Reading: Scanning, skimming, and answering',
      'Writing: Task 1 and Task 2 strategies',
      'Speaking: Real interview environment practice'
    ],
    fee: 3500,
    featured: true
  },
  {
    id: 'eng-spec-conv',
    category: 'English',
    name: 'Special Conversation & Fluency',
    duration: '1 Month',
    level: 'Intermediate to Advanced',
    description: 'A dynamic course aimed at removing hesitation and polishing spoken confidence.',
    syllabus: [
      'Public speaking and crowd addressing',
      'Debates, extempores, and group discussions',
      'Pronunciation and accent neutralization',
      'Social and formal networking talks'
    ],
    fee: 1800
  },

  // --- IT COURSES ---
  {
    id: 'it-cit',
    category: 'IT',
    name: 'CIT (Certificate in IT)',
    duration: '3 Months',
    level: 'Beginner',
    description: 'Great for beginners. Introduces office tools, basic computer functions, and general internet usage.',
    syllabus: [
      'Computer fundamentals & OS management',
      'Microsoft Word, Excel, PowerPoint',
      'Internet basics, email, & cloud security',
      'Typing skills and hardware awareness'
    ],
    fee: 2500
  },
  {
    id: 'it-dit',
    category: 'IT',
    name: 'DIT (Diploma in IT)',
    duration: '6 Months',
    level: 'Intermediate',
    description: 'An expansive program covering advanced computing, databases, and general software troubleshooting.',
    syllabus: [
      'Advanced MS Office and Google Workspace',
      'Database concepts & Microsoft Access',
      'Operating systems installation & networking',
      'Basic web design introduction'
    ],
    fee: 4500,
    featured: true
  },
  {
    id: 'it-web-des',
    category: 'IT',
    name: 'Web Design',
    duration: '3 Months',
    level: 'Beginner to Intermediate',
    description: 'Learn to design aesthetic, responsive, and cross-browser compatible websites from scratch.',
    syllabus: [
      'HTML5 markup & structural semantics',
      'CSS3 styles, Flexbox, & Grid layouts',
      'Figma & UI design fundamentals',
      'Introductory JavaScript for interactivity'
    ],
    fee: 300
  },
  {
    id: 'it-web-dev',
    category: 'IT',
    name: 'Web Development',
    duration: '4 Months',
    level: 'Intermediate to Advanced',
    description: 'Master full-stack modern web development using dynamic languages, frameworks, and tools.',
    syllabus: [
      'Advanced JavaScript & ES6+ syntax',
      'React.js framework for dynamic UIs',
      'Backend development concepts (Node.js/APIs)',
      'Git, GitHub, & live project deployment'
    ],
    fee: 550,
    featured: true
  },
  {
    id: 'it-wp',
    category: 'IT',
    name: 'WordPress Development',
    duration: '2 Months',
    level: 'Beginner to Intermediate',
    description: 'Build complete e-commerce, blogging, and business websites without coding using WordPress.',
    syllabus: [
      'Domain registration, hosting, and installation',
      'Theme customization & Elementor Page Builder',
      'WooCommerce setup & payment gateways',
      'SEO & performance optimization'
    ],
    fee: 280
  },
  {
    id: 'it-cpp',
    category: 'IT',
    name: 'C++ Programming',
    duration: '2 Months',
    level: 'Beginner to Intermediate',
    description: 'Master object-oriented programming concepts using the robust C++ language.',
    syllabus: [
      'Variables, loops, and conditional statements',
      'Functions, arrays, and pointer structures',
      'Classes, objects, inheritance & polymorphism',
      'Data structures and basic algorithms'
    ],
    fee: 320
  },
  {
    id: 'it-java',
    category: 'IT',
    name: 'Java Programming',
    duration: '3 Months',
    level: 'Beginner to Advanced',
    description: 'Develop enterprise-grade application logic and grasp Object Oriented concepts using Java.',
    syllabus: [
      'Core Java foundations & Syntax',
      'Object-Oriented Programming principles',
      'Exception handling & multi-threading',
      'Introduction to GUI and Web Servlets'
    ],
    fee: 380
  },
  {
    id: 'it-python',
    category: 'IT',
    name: 'Python Programming',
    duration: '2 Months',
    level: 'Beginner to Intermediate',
    description: 'Learn the most versatile programming language for web, scripting, and data manipulation.',
    syllabus: [
      'Python data types & function closures',
      'File handling & system scripting',
      'Object Oriented Python & libraries usage',
      'Introduction to Web scraping & Data science'
    ],
    fee: 320
  },
  {
    id: 'it-graphic',
    category: 'IT',
    name: 'Graphic Design',
    duration: '3 Months',
    level: 'Beginner to Intermediate',
    description: 'Visual communication course using Photoshop, Illustrator, and Canva for media marketing and print.',
    syllabus: [
      'Color theory, typography & compositions',
      'Adobe Photoshop photo editing',
      'Adobe Illustrator vector illustrations',
      'Brand identity & logo creation'
    ],
    fee: 320,
    featured: true
  }
];
