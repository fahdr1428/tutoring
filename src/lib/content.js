/**
 * Marketing copy and catalogue data.
 *
 * Deliberately kept out of the components so Fahd can change prices, subjects
 * or FAQ wording without touching JSX. Anything that must stay in sync with
 * money or availability lives in the database instead (see supabase/migrations).
 */

export const COMPANY = {
  name: "Elevate",
  tagline: "Tutoring, mentoring and a classroom that lives in one place.",
  email: "hello@elevatetutoring.co.uk",
  phone: "+44 7000 000000",
  city: "London, United Kingdom",
  foundedYear: 2023,
  responseTime: "under 2 hours",
};

export const SUBJECTS = [
  {
    id: "maths",
    name: "Mathematics",
    icon: "📐",
    blurb:
      "From foundation GCSE to Further Maths. We build the fundamentals until they're automatic, then drill exam technique for the top grades.",
    levels: ["GCSE", "A-Level", "IB", "Further Maths"],
    boards: ["AQA", "Edexcel", "OCR", "IB HL/SL"],
    topics: [
      "Algebra & functions",
      "Calculus",
      "Statistics & probability",
      "Trigonometry",
      "Mechanics",
      "Pure maths",
      "Proof",
      "Complex numbers",
    ],
  },
  {
    id: "physics",
    name: "Physics",
    icon: "⚛️",
    blurb:
      "Conceptual understanding meets problem-solving precision. We teach the 'why' so that answers become logical rather than memorised.",
    levels: ["GCSE", "A-Level", "IB"],
    boards: ["AQA", "Edexcel", "OCR", "IB HL/SL"],
    topics: [
      "Mechanics",
      "Electricity",
      "Waves & optics",
      "Quantum physics",
      "Nuclear physics",
      "Fields",
      "Thermal physics",
      "Particle physics",
    ],
  },
  {
    id: "economics",
    name: "Economics",
    icon: "📊",
    blurb:
      "Real-world economics made exam-ready. Analysis, evaluation and essay structure — the three things examiners actually reward.",
    levels: ["A-Level", "IB"],
    boards: ["AQA", "Edexcel", "OCR", "IB HL/SL"],
    topics: [
      "Microeconomics",
      "Macroeconomics",
      "Market failure",
      "Development economics",
      "Essay technique",
      "Evaluation frameworks",
      "International trade",
      "Monetary policy",
    ],
  },
  {
    id: "biology",
    name: "Biology",
    icon: "🧬",
    blurb:
      "Complex biology made clear. We turn a syllabus full of detail into a structure you can actually recall under exam pressure.",
    levels: ["GCSE", "A-Level", "IB"],
    boards: ["AQA", "Edexcel", "OCR", "IB HL/SL"],
    topics: [
      "Cell biology",
      "Genetics",
      "Ecology",
      "Human physiology",
      "Evolution",
      "Biochemistry",
      "The immune system",
      "Reproduction",
    ],
  },
];

export const SERVICES = [
  {
    id: "tutoring",
    icon: "📐",
    title: "Academic tutoring",
    description: "GCSE, A-Level and IB in Maths, Physics, Economics and Biology.",
    href: "/subjects",
    tint: "bg-brand-50",
  },
  {
    id: "university",
    icon: "🎓",
    title: "University applications",
    description: "Personal statements, UCAS strategy and interview preparation.",
    href: "/university",
    tint: "bg-warning-soft",
  },
  {
    id: "career",
    icon: "📄",
    title: "CV & career coaching",
    description: "CV rewrites, LinkedIn optimisation and internship applications.",
    href: "/career",
    tint: "bg-success-soft",
  },
  {
    id: "classroom",
    icon: "🎥",
    title: "Live video classroom",
    description: "HD video, screen share and a shared whiteboard — built in, no Zoom.",
    href: "/how-it-works",
    tint: "bg-brand-50",
  },
  {
    id: "messaging",
    icon: "💬",
    title: "Message your tutor",
    description: "Ask a question between sessions and get a real answer, fast.",
    href: "/how-it-works",
    tint: "bg-info-soft",
  },
  {
    id: "tracking",
    icon: "📈",
    title: "Progress tracking",
    description: "Session notes, homework and a record of every topic covered.",
    href: "/how-it-works",
    tint: "bg-danger-soft",
  },
];

export const UNIVERSITY_SERVICES = [
  {
    icon: "✍️",
    title: "Personal statement",
    price: "£30–75",
    description: "From a blank page to a statement that sounds like you, with multiple revision rounds.",
    points: ["Brainstorming & structure", "Full draft review", "Unlimited revisions", "Final line-by-line polish"],
  },
  {
    icon: "🎓",
    title: "UCAS application",
    price: "£40–80",
    description: "End-to-end guidance from course shortlisting through to submission.",
    points: ["Course & university choice", "Offer strategy", "Deadline planning", "Reference guidance"],
  },
  {
    icon: "🎤",
    title: "Interview preparation",
    price: "£40–80",
    description: "Specialist practice for Oxbridge, medicine and other competitive courses.",
    points: ["Recorded mock interviews", "Oxbridge technique", "Subject-specific drilling", "Confidence coaching"],
  },
  {
    icon: "🗺️",
    title: "Application strategy",
    price: "£50–100",
    description: "An honest read on where you'll get in, and how to maximise the odds.",
    points: ["Shortlisting", "Course comparison", "Contextual admissions", "Offer negotiation"],
  },
];

export const CAREER_SERVICES = [
  {
    icon: "📄",
    title: "CV review & rewrite",
    price: "£15–40",
    description: "A CV that survives the six seconds a recruiter actually gives it.",
    points: ["Professional formatting", "ATS optimisation", "Impact-led wording", "Internship focus"],
  },
  {
    icon: "💼",
    title: "LinkedIn optimisation",
    price: "£25–50",
    description: "Turn a dormant profile into something recruiters find and message.",
    points: ["Headline & summary", "Keyword strategy", "Skills audit", "Networking playbook"],
  },
  {
    icon: "🎤",
    title: "Interview coaching",
    price: "£40–80",
    description: "Structured practice for internships, placements and assessment centres.",
    points: ["Competency questions", "STAR technique", "Assessment centres", "Live feedback"],
  },
  {
    icon: "🧭",
    title: "Career mentorship",
    price: "£30–60",
    description: "Ongoing guidance from people who navigated the same route recently.",
    points: ["Career path clarity", "Industry insight", "Application strategy", "Long-term planning"],
  },
];

export const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Tell us where you are",
    description:
      "Create an account and tell us your subject, exam board and target grade. It takes about ninety seconds.",
  },
  {
    step: "02",
    title: "Pick a tutor and a time",
    description:
      "See real availability from your tutor's calendar and book the slot that suits you. No back-and-forth emails.",
  },
  {
    step: "03",
    title: "Join the classroom",
    description:
      "At session time, click Join. Video, screen share and a shared whiteboard open right here — nothing to install.",
  },
  {
    step: "04",
    title: "Keep the momentum",
    description:
      "Session notes and homework land in your dashboard, and you can message your tutor any time between lessons.",
  },
];

export const FAQS = [
  {
    q: "How do the lesson credits work?",
    a: "Every plan gives you a number of lesson credits each month. One credit books one 60-minute session with any of our tutors. Cancel more than 24 hours ahead and the credit goes straight back into your balance.",
  },
  {
    q: "What happens if I need to cancel?",
    a: "Cancel or reschedule free of charge up to 24 hours before your session and you keep the credit. Inside 24 hours the credit is used, because your tutor has already held the slot and prepared for it. If a tutor ever cancels on you, you always get the credit back.",
  },
  {
    q: "Do I need Zoom or any other software?",
    a: "No. The classroom runs in your browser — Chrome, Safari, Edge or Firefox on a laptop, tablet or phone. Click Join on your session and you're in. Nothing to download, no meeting links to chase.",
  },
  {
    q: "Can I message my tutor between sessions?",
    a: "Yes, and it's one of the things students use most. Every plan includes direct messaging with your tutor. Typical reply time is under two hours during the day.",
  },
  {
    q: "Which exam boards do you cover?",
    a: "AQA, Edexcel, OCR, WJEC and IB (both HL and SL). Tell us your board when you book and your tutor will prepare against that specification, not a generic one.",
  },
  {
    q: "Can parents see what's happening?",
    a: "Yes. Add a guardian email in your settings and they'll receive session summaries, so they can see what was covered and what homework was set without having to ask.",
  },
  {
    q: "Is there a minimum commitment?",
    a: "None. Monthly plans can be cancelled any time from your billing page and stay active until the end of the period you've already paid for. If you'd rather not commit at all, Pay as you go buys a single credit.",
  },
  {
    q: "What if the first tutor isn't the right fit?",
    a: "Tell us and we'll move you to the other tutor and refund that session's credit. Fit matters more than almost anything else in tutoring, and it isn't always right first time.",
  },
];

/** Fallback tutor cards used before the database responds (or if it's empty). */
export const FALLBACK_TUTORS = [
  {
    id: "fahd",
    slug: "fahd",
    full_name: "Fahd",
    avatar_url: "/tutors/fahd.jpg",
    tagline: "Founder & Lead Tutor",
    hourly_rate_pence: 2750,
    rating: 4.9,
    review_count: 48,
    sessions_taught: 200,
    students_taught: 120,
    years_experience: 3,
    badge: "Founder",
    subjects: ["A-Level Maths", "GCSE Maths", "A-Level Physics", "A-Level Economics", "IB Maths", "IB Economics"],
    levels: ["GCSE", "A-Level", "IB"],
    bio: "Fahd founded Elevate after seeing first-hand how much difference the right mentor makes. He pairs structured, methodical teaching with genuine mentorship — helping students not just pass exams but build lasting confidence and direction.",
    approach:
      "Patient and concept-first. Fahd builds strong foundations before touching exam technique, which is what produces real understanding instead of short-term memorisation.",
  },
  {
    id: "madusan",
    slug: "madusan",
    full_name: "Madusan",
    avatar_url: "/tutors/madusan.jpg",
    tagline: "Specialist Tutor",
    hourly_rate_pence: 2750,
    rating: 4.8,
    review_count: 31,
    sessions_taught: 150,
    students_taught: 80,
    years_experience: 2,
    badge: "Top rated",
    subjects: ["A-Level Maths", "GCSE Maths", "A-Level Physics", "GCSE Physics", "A-Level Biology", "GCSE Biology"],
    levels: ["GCSE", "A-Level"],
    bio: "Madusan brings exceptional depth of subject knowledge and a talent for breaking difficult concepts into clear, achievable steps. Students regularly describe his explanations as the first time a topic has genuinely clicked.",
    approach:
      "Methodical and concept-driven. Madusan focuses on deep understanding first — once the concepts are solid, exam technique follows almost by itself.",
  },
];

/**
 * Mirror of the plans seeded in supabase/migrations/0006_seed.sql.
 *
 * The public pricing page renders from the database so prices can be changed
 * without a deploy — but a pricing page that goes blank when the database is
 * slow or unreachable is worse than a slightly stale one. These are used only
 * as a fallback for the marketing page; checkout always reads the real row.
 *
 * KEEP IN SYNC with 0006_seed.sql if you change prices.
 */
export const FALLBACK_PLANS = [
  {
    id: "payg",
    name: "Pay as you go",
    tagline: "One session at a time",
    description:
      "No commitment. Buy a single lesson credit whenever you need one — ideal before a mock or a one-off topic.",
    price_pence: 3200,
    interval: "one_time",
    credits_granted: 1,
    effective_rate_text: "£32.00 per hour",
    badge: null,
    sort_order: 10,
    features: [
      "1 lesson credit (60 minutes)",
      "Live video classroom",
      "Message your tutor for 7 days",
      "Session notes and homework",
      "Credit never expires",
    ],
  },
  {
    id: "starter",
    name: "Starter",
    tagline: "Weekly momentum",
    description:
      "One lesson a week — the rhythm that actually moves a grade. Best for keeping on top of a single subject.",
    price_pence: 10800,
    interval: "month",
    credits_granted: 4,
    effective_rate_text: "£27.00 per hour",
    badge: null,
    sort_order: 20,
    features: [
      "4 lesson credits every month",
      "Live video classroom",
      "Unlimited tutor messaging",
      "Session notes and homework",
      "Progress tracking",
      "Cancel or reschedule free up to 24h",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    tagline: "Two lessons a week",
    description:
      "Our most popular plan. Enough contact time to cover a full syllabus and still drill exam technique before papers.",
    price_pence: 20800,
    interval: "month",
    credits_granted: 8,
    effective_rate_text: "£26.00 per hour",
    badge: "Most popular",
    sort_order: 30,
    features: [
      "8 lesson credits every month",
      "Everything in Starter",
      "Priority booking on peak slots",
      "Shared resource library",
      "Half-term catch-up planning",
      "Rollover of up to 2 unused credits",
    ],
  },
  {
    id: "elite",
    name: "Elite",
    tagline: "Exam-season intensity",
    description:
      "Three lessons a week plus application support. Built for Year 11 and Year 13 in the run-up to finals.",
    price_pence: 29400,
    interval: "month",
    credits_granted: 12,
    effective_rate_text: "£24.50 per hour",
    badge: null,
    sort_order: 40,
    features: [
      "12 lesson credits every month",
      "Everything in Growth",
      "University application support",
      "CV and interview coaching session",
      "Direct WhatsApp line to your tutor",
      "Guaranteed same-week rescheduling",
    ],
  },
];

/** Shown on the results page until real reviews accumulate in the database. */
export const TESTIMONIALS = [
  { quote: "Went from a D to an A* in A-Level Maths. It completely changed how I approach the subject.", name: "Aisha K.", outcome: "Maths D → A*", kind: "tutoring" },
  { quote: "My personal statement got me into Imperial for Computer Science. Meticulous, honest feedback.", name: "James L.", outcome: "Imperial CS offer", kind: "university" },
  { quote: "The CV and interview prep landed me a Goldman Sachs internship. Genuinely life-changing.", name: "Priya M.", outcome: "Goldman Sachs intern", kind: "career" },
  { quote: "Physics went from a U to a B in two terms. Explained in a way my school never managed.", name: "Marcus T.", outcome: "Physics U → B", kind: "tutoring" },
  { quote: "Career coaching gave me real clarity. First internship secured within six weeks.", name: "Fatima O.", outcome: "First internship", kind: "career" },
  { quote: "The Oxbridge interview coaching was exceptional. I got my Oxford PPE offer.", name: "Sophie A.", outcome: "Oxford PPE offer", kind: "university" },
  { quote: "Economics essays went from a B to an A* in three months. The framework changed everything.", name: "Daniel R.", outcome: "Economics B → A*", kind: "tutoring" },
  { quote: "A LinkedIn overhaul tripled my recruiter messages and I secured a consulting internship.", name: "Natalie J.", outcome: "Consulting intern", kind: "career" },
  { quote: "Supported through the whole UCAS process — I got into four out of five choices.", name: "Rahul S.", outcome: "4/5 UCAS offers", kind: "university" },
];

export const STATS = [
  { value: "500+", label: "Students taught" },
  { value: "92%", label: "Improved their grade" },
  { value: "85%", label: "Got their first choice" },
  { value: "4.9★", label: "Average rating" },
];

export const MARQUEE_SUBJECTS = [
  "A-Level Maths",
  "GCSE Maths",
  "A-Level Physics",
  "A-Level Economics",
  "A-Level Biology",
  "IB Maths HL",
  "IB Physics",
  "IB Economics",
  "Further Maths",
  "GCSE Biology",
  "GCSE Physics",
  "Personal statements",
  "Oxbridge interviews",
  "CV & internships",
];
