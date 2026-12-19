import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowRight,
  Bookmark,
  BriefcaseBusiness,
  ChartNoAxesColumn,
  CircleCheck,
  Database,
  Download,
  FileInput,
  FileText,
  GraduationCap,
  History,
  Layers,
  Plus,
  ScanLine,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Users,
  X,
  Zap,
} from "lucide-react";
import "./RoleSyncEffects.css";

/* ------------------------------------------------------------------ */
/*  Project details (edit here — used by the Home page)                */
/* ------------------------------------------------------------------ */

const PROJECT = {
  name: "The RoleSync",
  course: "Web Engineering & AI",
  level: "5th Semester · Final Project",
  team: ["Zubair Khan", "Faiq Shah", "Abdul Basit"],
  stack: [
    {
      name: "React",
      icon: Sparkles,
      label: "Frontend",
      text: "Component-based UI for the analyzer, job discovery and the career dashboard.",
    },
    {
      name: "Vite",
      icon: Zap,
      label: "Build tool",
      text: "Instant dev server, hot module replacement and optimized production bundles.",
    },
    {
      name: "FastAPI",
      icon: Server,
      label: "Backend",
      text: "Async Python API that serves the job-search endpoint and keeps API keys server-side.",
    },
    {
      name: "MongoDB Atlas",
      icon: Database,
      label: "Database",
      text: "Cloud-hosted document database for user data, saved jobs and application states.",
    },
  ],
  flow: [
    ["Browser", "React + Vite UI, résumé parsing and the local model worker"],
    ["FastAPI", "REST endpoints, validation and the Jooble proxy"],
    ["MongoDB Atlas", "Persistent saved jobs, reports and statuses"],
  ],
};

const TECH_MARQUEE = [
  "React",
  "Vite",
  "FastAPI",
  "MongoDB Atlas",
  "Python",
  "Jooble API",
  "Web Workers",
  "REST",
  "localStorage",
  "Lucide Icons",
];

const SAMPLES = [
  {
    title: "Python Developer",
    text: "5 years of Python, FastAPI, Docker and cloud experience",
    score: 88,
    skills: ["Python", "FastAPI", "Docker"],
    missing: ["Kubernetes"],
  },
  {
    title: "Frontend Developer",
    text: "3 years building React interfaces with Vite and TypeScript",
    score: 81,
    skills: ["React", "Vite", "TypeScript"],
    missing: ["Testing"],
  },
  {
    title: "Data Analyst",
    text: "2 years of SQL reporting, Pandas analysis and dashboards",
    score: 69,
    skills: ["SQL", "Pandas", "Excel"],
    missing: ["Tableau", "Power BI"],
  },
];

const STEPS = [
  ["01", "Add your résumé", "Upload a PDF or TXT file, or paste your text."],
  [
    "02",
    "Compare with a role",
    "Paste a job description or pick a discovered opening.",
  ],
  [
    "03",
    "Review the match",
    "See matched skills, gaps and the model's prediction.",
  ],
  [
    "04",
    "Track and improve",
    "Save jobs, update statuses and close skill gaps.",
  ],
];

const FAQ = [
  [
    "Is my résumé uploaded to a server?",
    "No. Text extraction and the compatibility model run in a local browser worker, so your résumé content stays on your device.",
  ],
  [
    "Which résumé formats are supported?",
    "PDF files with selectable text and plain TXT files. You can also paste the text directly.",
  ],
  [
    "Where do the job listings come from?",
    "Listings come from the Jooble API through a FastAPI endpoint, which keeps the API key on the server and out of the browser.",
  ],
  [
    "What is stored in MongoDB Atlas?",
    "Saved jobs and application statuses are persisted through the FastAPI backend into MongoDB Atlas, with the browser keeping a local copy for speed.",
  ],
];

const STATUSES = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
const PAGE_SIZE = 6;

/* ------------------------------------------------------------------ */
/*  Small hooks and effect helpers                                     */
/* ------------------------------------------------------------------ */

const prefersReduced = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useCountUp(target, duration = 900) {
  const [value, setValue] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (prefersReduced()) {
      setValue(target);
      from.current = target;
      return undefined;
    }
    let raf;
    let start;
    const origin = from.current;
    const tick = (time) => {
      if (start === undefined) start = time;
      const progress = Math.min((time - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(origin + (target - origin) * eased);
      setValue(next);
      from.current = next;
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

function Reveal({
  as: Tag = "div",
  delay = 0,
  className = "",
  children,
  ...rest
}) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (typeof IntersectionObserver === "undefined" || prefersReduced()) {
      setShown(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <Tag
      ref={ref}
      className={"reveal " + (shown ? "in-view " : "") + className}
      style={{ transitionDelay: delay + "ms" }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

function Typewriter({ words, speed = 70, pause = 1400 }) {
  const reduced = prefersReduced();
  const [text, setText] = useState(reduced ? words[0] : "");
  const [index, setIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (reduced) return undefined;
    const word = words[index];
    let timer;
    if (!deleting && text === word) {
      timer = setTimeout(() => setDeleting(true), pause);
    } else if (deleting && text === "") {
      setDeleting(false);
      setIndex((n) => (n + 1) % words.length);
    } else {
      timer = setTimeout(
        () => setText(word.slice(0, text.length + (deleting ? -1 : 1))),
        deleting ? speed / 2 : speed,
      );
    }
    return () => clearTimeout(timer);
  }, [text, deleting, index, words, speed, pause, reduced]);

  return (
    <span className="typewriter">
      {text}
      <i className="caret" aria-hidden="true" />
    </span>
  );
}

function Tilt({ children, className = "" }) {
  const ref = useRef(null);
  const move = (event) => {
    if (prefersReduced() || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    ref.current.style.setProperty("--rx", (-y * 8).toFixed(2) + "deg");
    ref.current.style.setProperty("--ry", (x * 10).toFixed(2) + "deg");
  };
  const leave = () => {
    if (!ref.current) return;
    ref.current.style.setProperty("--rx", "0deg");
    ref.current.style.setProperty("--ry", "0deg");
  };
  return (
    <div
      ref={ref}
      className={"tilt " + className}
      onMouseMove={move}
      onMouseLeave={leave}
    >
      {children}
    </div>
  );
}

function ScrollProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(window.scrollY / max, 1) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return (
    <div className="scroll-progress" aria-hidden="true">
      <span style={{ transform: "scaleX(" + progress + ")" }} />
    </div>
  );
}

function ScoreRing({ value, size = 88, stroke = 8 }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <svg
      className="score-ring"
      width={size}
      height={size}
      viewBox={"0 0 " + size + " " + size}
      role="img"
      aria-label={value + " percent"}
    >
      <circle
        className="ring-track"
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth={stroke}
        fill="none"
      />
      <circle
        className="ring-fill"
        cx={size / 2}
        cy={size / 2}
        r={radius}
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - value / 100)}
        transform={"rotate(-90 " + size / 2 + " " + size / 2 + ")"}
      />
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central">
        {value}%
      </text>
    </svg>
  );
}

const verdict = (score) =>
  score >= 75 ? "Strong" : score >= 55 ? "Moderate" : "Weak";

/* ------------------------------------------------------------------ */
/*  Product preview                                                    */
/* ------------------------------------------------------------------ */

function ProductPreview({ compact = false }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (prefersReduced()) return undefined;
    const timer = setInterval(
      () => setIndex((n) => (n + 1) % SAMPLES.length),
      4200,
    );
    return () => clearInterval(timer);
  }, []);
  const sample = SAMPLES[index];
  const score = useCountUp(sample.score, 800);

  return (
    <div className={"product-preview " + (compact ? "compact" : "")}>
      <div className="preview-bar">
        <span className="preview-mark">RS</span>
        <b>Career analysis</b>
        <span className="preview-status">
          <i className="pulse-dot" />
          Ready
        </span>
      </div>
      <div className="preview-layout">
        <div className="preview-source swap-in" key={"src" + index}>
          <span>Résumé</span>
          <b>{sample.title}</b>
          <p>{sample.text}</p>
          <div className="preview-lines">
            <i />
            <i />
            <i />
          </div>
        </div>
        <div className="preview-result swap-in" key={"res" + index}>
          <span>Compatibility</span>
          <div className="preview-score">
            <ScoreRing value={score} size={compact ? 64 : 80} />
            <div>
              <b>{verdict(sample.score)}</b>
              <span>match</span>
            </div>
          </div>
          <div className="preview-skills">
            {sample.skills.map((skill, i) => (
              <span key={skill} style={{ animationDelay: i * 90 + "ms" }}>
                {skill}
              </span>
            ))}
            {sample.missing.map((skill, i) => (
              <span
                className="skill-missing"
                key={skill}
                style={{
                  animationDelay: (sample.skills.length + i) * 90 + "ms",
                }}
              >
                {skill}
              </span>
            ))}
          </div>
          <p>
            Matched skills appear here with the requirements you still need.
          </p>
        </div>
      </div>
      <div className="preview-dots" aria-hidden="true">
        {SAMPLES.map((item, i) => (
          <i key={item.title} className={i === index ? "active" : ""} />
        ))}
      </div>
    </div>
  );
}

function Faq({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="faq-list">
      {items.map(([question, answer], i) => (
        <div
          className={"faq-item " + (open === i ? "open" : "")}
          key={question}
        >
          <button
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? -1 : i)}
          >
            <span>{question}</span>
            <Plus />
          </button>
          <div className="faq-body">
            <div>
              <p>{answer}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Home                                                               */
/* ------------------------------------------------------------------ */

export function Home({ start, demo, account }) {
  const spotlight = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
      "--mx",
      event.clientX - rect.left + "px",
    );
    event.currentTarget.style.setProperty(
      "--my",
      event.clientY - rect.top + "px",
    );
  };

  const goToProject = () =>
    document.getElementById("project-details")?.scrollIntoView({
      behavior: prefersReduced() ? "auto" : "smooth",
      block: "start",
    });

  const marquee = useMemo(() => [...TECH_MARQUEE, ...TECH_MARQUEE], []);

  return (
    <div className="home">
      <ScrollProgress />

      <section className="home-hero" onMouseMove={spotlight}>
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-grid">
          <div className="hero-copy">
            <span className="brand-kicker">
              <Sparkles /> Career technology platform
            </span>
            <h1>Your Career. Your Next Move.</h1>
            <p className="hero-tagline">RoleSync career intelligence</p>
            <p className="hero-rotator">
              Built for{" "}
              <Typewriter
                words={[
                  "résumé analysis",
                  "job matching",
                  "skill-gap insights",
                  "application tracking",
                ]}
              />
            </p>
            <p>
              Discover opportunities, understand your skill gaps, build
              personalized career roadmaps, and prepare for the roles you want.
            </p>
            <div className="hero-actions">
              <button className="primary" onClick={start}>
                <ScanLine />
                Get Started
              </button>
              <button className="secondary" onClick={demo}>
                <FileInput />
                Explore RoleSync
              </button>
              <button className="ghost" onClick={goToProject}>
                Project details
                <ArrowRight />
              </button>
              <button className="secondary" onClick={() => account?.("login")}>
                Login
              </button>
              <button className="secondary" onClick={() => account?.("register")}>
                Create account
              </button>
            </div>
            <span className="privacy-note">
              <ShieldCheck />
              Your résumé processing stays in this browser
            </span>
          </div>
          <div className="hero-product">
            <Tilt>
              <ProductPreview />
            </Tilt>
          </div>
        </div>
      </section>

      <div className="tech-marquee" aria-label="Technologies used">
        <div className="marquee-track">
          {marquee.map((item, i) => (
            <span key={item + i}>{item}</span>
          ))}
        </div>
      </div>

      <Reveal as="section" className="thesis">
        <p>
          The RoleSync turns the details of your résumé into a clearer view of
          where you fit and what to improve next.
        </p>
      </Reveal>

      <section className="dissection">
        <Reveal className="dissection-preview">
          <ProductPreview compact />
        </Reveal>
        <div className="dissection-copy">
          <Reveal as="article">
            <span>Résumé</span>
            <h2>Understand your résumé</h2>
            <p>
              Upload a PDF or TXT file, or paste the text. The analyzer reads
              the document and highlights the skills that appear in your
              experience.
            </p>
          </Reveal>
          <Reveal as="article" delay={100}>
            <span>Opportunities</span>
            <h2>Discover relevant opportunities</h2>
            <p>
              Build searches from your career profile, filter Jooble listings,
              and compare compatibility without losing the source job link.
            </p>
          </Reveal>
          <Reveal as="article" delay={200}>
            <span>Progress</span>
            <h2>Track your career progress</h2>
            <p>
              Save opportunities, update application statuses and see the skills
              that appear most often across your current search.
            </p>
          </Reveal>
        </div>
      </section>

      <Reveal as="section" className="how-it-works">
        <h2>How it works</h2>
        <div className="steps">
          {STEPS.map(([number, title, text], i) => (
            <Reveal className="step" key={number} delay={i * 90}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </Reveal>
          ))}
        </div>
      </Reveal>

      <section className="detail-showcase">
        <Reveal className="detail-copy">
          <h2>See the match, not just a score</h2>
          <p>
            The compatibility view separates matched skills, missing skills and
            the experience factors behind the result.
          </p>
        </Reveal>
        <Reveal delay={120}>
          <ProductPreview />
        </Reveal>
      </section>

      <section className="feature-splits">
        <Reveal as="article">
          <div>
            <span className="feature-index">Resume analysis</span>
            <h2>Bring your experience into focus</h2>
            <p>
              Review extracted text, compare it with a job description and keep
              the model's prediction separate from your keyword review.
            </p>
          </div>
          <div className="feature-interface analyzer-interface">
            <div className="interface-title">
              <FileText />
              <b>Résumé text</b>
            </div>
            <div className="interface-lines">
              <i />
              <i />
              <i />
              <i />
            </div>
            <span>PDF or TXT</span>
          </div>
        </Reveal>
        <Reveal as="article">
          <div className="feature-interface jobs-interface">
            <div className="interface-title">
              <BriefcaseBusiness />
              <b>Job discovery</b>
            </div>
            <div className="interface-job">
              <b>Frontend Developer</b>
              <span>Location available from the source</span>
            </div>
            <div className="interface-job">
              <b>React Developer</b>
              <span>Compatibility based on your résumé</span>
            </div>
          </div>
          <div>
            <span className="feature-index">Job recommendations</span>
            <h2>Compare the opportunities you find</h2>
            <p>
              Search by title and location, then filter by work mode, category,
              experience and employment type.
            </p>
          </div>
        </Reveal>
      </section>

      {/* ---------------- Project details ---------------- */}
      <section className="project-details" id="project-details">
        <Reveal className="project-head">
          <span className="brand-kicker">
            <GraduationCap /> Academic project
          </span>
          <h2>About the project</h2>
          <p>
            {PROJECT.name} is the final project for <b>{PROJECT.course}</b> (
            {PROJECT.level}), built as a full-stack web application with a
            Python API and a cloud database.
          </p>
        </Reveal>

        <div className="stack-grid">
          {PROJECT.stack.map(({ name, icon: Icon, label, text }, i) => (
            <Reveal className="stack-card" key={name} delay={i * 80}>
              <div className="stack-icon">
                <Icon />
              </div>
              <span>{label}</span>
              <h3>{name}</h3>
              <p>{text}</p>
            </Reveal>
          ))}
        </div>

        <Reveal className="architecture">
          <h3>System architecture</h3>
          <div className="flow">
            {PROJECT.flow.map(([title, text], i) => (
              <React.Fragment key={title}>
                <div className="flow-node">
                  <b>{title}</b>
                  <span>{text}</span>
                </div>
                {i < PROJECT.flow.length - 1 && (
                  <ArrowRight className="flow-arrow" aria-hidden="true" />
                )}
              </React.Fragment>
            ))}
          </div>
        </Reveal>

        <Reveal className="team">
          <h3>
            <Users /> Project team
          </h3>
          <div className="team-grid">
            {PROJECT.team.map((member) => (
              <div className="team-card" key={member}>
                <span className="avatar">
                  {member
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </span>
                <b>{member}</b>
              </div>
            ))}
          </div>
          <p className="team-meta">
            {PROJECT.course} · {PROJECT.level}
          </p>
        </Reveal>
      </section>

      <Reveal as="section" className="spec-table">
        <h2>Product specifications</h2>
        {[
          ["Résumé formats", "PDF with selectable text and TXT"],
          ["Frontend", "React with Vite"],
          ["Backend", "FastAPI (Python)"],
          ["Database", "MongoDB Atlas"],
          ["Job source", "Jooble API through a server-side endpoint"],
          ["Saved data", "MongoDB Atlas, with a browser localStorage copy"],
          ["Model execution", "Local browser worker"],
        ].map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <b>{value}</b>
          </div>
        ))}
      </Reveal>

      <Reveal as="section" className="faq">
        <h2>Frequently asked questions</h2>
        <Faq items={FAQ} />
      </Reveal>

      <Reveal as="section" className="home-conversion">
        <div>
          <h2>Start with your résumé</h2>
          <p>
            Analyze a job description or discover openings that match your
            profile.
          </p>
        </div>
        <button className="primary" onClick={start}>
          <ScanLine />
          Get Started
        </button>
      </Reveal>

      <footer className="home-footer">
        <b>{PROJECT.name}</b>
        <span>
          {PROJECT.course} · {PROJECT.level}
        </span>
        <span>{PROJECT.team.join(" · ")}</span>
        <span>React · Vite · FastAPI · MongoDB Atlas</span>
      </footer>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Dashboard                                                          */
/* ------------------------------------------------------------------ */

function StatCard({ label, value, suffix = "" }) {
  const shown = useCountUp(value);
  return (
    <div className="stat-card">
      <span>{label}</span>
      <b>
        {shown}
        {suffix}
      </b>
    </div>
  );
}

function BarRow({ label, count, max, unit }) {
  return (
    <div className="insight-row bar-row">
      <div>
        <b>{label}</b>
        <span>
          {count} {unit}
        </span>
      </div>
      <div className="bar-track">
        <i style={{ width: (max ? (count / max) * 100 : 0) + "%" }} />
      </div>
    </div>
  );
}

const csvCell = (value) => '"' + String(value ?? "").replace(/"/g, '""') + '"';

export function Dashboard({
  log,
  store,
  view,
  start,
  demo,
  jobs = [],
  savedJobs = [],
  onStatus, // optional: (jobId, nextStatus) => void — enables status editing
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [sort, setSort] = useState("newest");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [toast, setToast] = useState(null);
  const searchRef = useRef(null);
  const toastTimer = useRef(null);
  const logRef = useRef(log);
  logRef.current = log;

  /* "/" focuses the search box */
  useEffect(() => {
    const onKey = (event) => {
      const tag = (event.target.tagName || "").toLowerCase();
      if (event.key === "/" && tag !== "input" && tag !== "textarea") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const notify = useCallback((message, undo) => {
    clearTimeout(toastTimer.current);
    setToast({ message, undo });
    toastTimer.current = setTimeout(() => setToast(null), 5500);
  }, []);

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = log.filter(
      (item) =>
        (filter === "All" ||
          (filter === "Saved"
            ? item.saved
            : item.strong === (filter === "Strong"))) &&
        [item.title, ...item.matched, ...item.missing]
          .join(" ")
          .toLowerCase()
          .includes(needle),
    );
    const sorters = {
      newest: (a, b) => b.id - a.id,
      oldest: (a, b) => a.id - b.id,
      matches: (a, b) => b.matched.length - a.matched.length,
      title: (a, b) => String(a.title).localeCompare(String(b.title)),
    };
    return [...list].sort(sorters[sort]);
  }, [log, query, filter, sort]);

  useEffect(() => setVisible(PAGE_SIZE), [query, filter, sort]);

  const frequency = {};
  for (const item of log)
    for (const skill of item.missing)
      frequency[skill] = (frequency[skill] || 0) + 1;
  const top = Object.entries(frequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const categoryFrequency = {};
  for (const job of jobs)
    categoryFrequency[job.category] =
      (categoryFrequency[job.category] || 0) + 1;
  const topCategories = Object.entries(categoryFrequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const missingFrequency = {};
  for (const job of jobs)
    for (const skill of job.missingSkills || [])
      missingFrequency[skill] = (missingFrequency[skill] || 0) + 1;
  const topMissing = Object.entries(missingFrequency)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const scored = jobs.filter((job) => typeof job.compatibility === "number");
  const avgCompatibility = scored.length
    ? Math.round(
        scored.reduce((sum, job) => sum + job.compatibility, 0) / scored.length,
      )
    : 0;

  const pipeline = STATUSES.map((status) => ({
    status,
    count: savedJobs.filter((job) => (job.status || "Saved") === status).length,
  }));

  const exportCsv = () => {
    const header = [
      "Date",
      "Title",
      "Result",
      "Matched skills",
      "Missing skills",
      "Saved",
    ];
    const lines = log.map((item) =>
      [
        new Date(item.id).toISOString().slice(0, 10),
        item.title,
        item.strong ? "Strong" : "Weak",
        item.matched.join("; "),
        item.missing.join("; "),
        item.saved ? "Yes" : "No",
      ]
        .map(csvCell)
        .join(","),
    );
    const blob = new Blob(
      [[header.map(csvCell).join(","), ...lines].join("\n")],
      {
        type: "text/csv;charset=utf-8",
      },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "rolesync-reports.csv";
    link.click();
    URL.revokeObjectURL(url);
    notify(
      "Exported " +
        log.length +
        " report" +
        (log.length === 1 ? "" : "s") +
        " to CSV",
    );
  };

  const removeReport = (item) => {
    const index = logRef.current.findIndex((record) => record.id === item.id);
    store(logRef.current.filter((record) => record.id !== item.id));
    notify("Deleted “" + item.title + "”", () => {
      const next = [...logRef.current];
      next.splice(Math.min(index, next.length), 0, item);
      store(next);
      setToast(null);
    });
  };

  const toggleSaved = (item) => {
    store(
      log.map((record) =>
        record.id === item.id ? { ...record, saved: !record.saved } : record,
      ),
    );
    notify(item.saved ? "Removed from saved reports" : "Report saved");
  };

  return (
    <div className="dashboard">
      <div className="dashboard-head">
        <div>
          <span className="page-label">Career dashboard</span>
          <h1>Track your progress</h1>
          <p>Reports, opportunities and application states on this device.</p>
        </div>
        <div className="head-actions">
          <button
            className="secondary"
            onClick={exportCsv}
            disabled={!log.length}
          >
            <Download />
            Export CSV
          </button>
          <button className="primary" onClick={start}>
            <Plus />
            New analysis
          </button>
        </div>
      </div>

      <section className="metric-row">
        <StatCard label="Reports" value={log.length} />
        <StatCard
          label="Strong reports"
          value={log.filter((item) => item.strong).length}
        />
        <StatCard label="Jobs discovered" value={jobs.length} />
        <StatCard
          label="Strong job matches"
          value={jobs.filter((job) => job.compatibility >= 75).length}
        />
        <StatCard label="Saved jobs" value={savedJobs.length} />
        <StatCard
          label="Applications tracked"
          value={
            savedJobs.filter((item) => item.status && item.status !== "Saved")
              .length
          }
        />
      </section>

      {(scored.length > 0 || savedJobs.length > 0) && (
        <section className="dashboard-overview">
          {scored.length > 0 && (
            <div className="overview-card">
              <div className="panel-heading">
                <div>
                  <h2>Average compatibility</h2>
                  <p>Across {scored.length} discovered jobs</p>
                </div>
                <TrendingUp />
              </div>
              <div className="overview-ring">
                <ScoreRing value={avgCompatibility} size={112} stroke={10} />
                <span
                  className={
                    "verdict verdict-" + verdict(avgCompatibility).toLowerCase()
                  }
                >
                  {verdict(avgCompatibility)} overall fit
                </span>
              </div>
            </div>
          )}
          {savedJobs.length > 0 && (
            <div className="overview-card pipeline">
              <div className="panel-heading">
                <div>
                  <h2>Application pipeline</h2>
                  <p>Where your saved jobs stand</p>
                </div>
                <Target />
              </div>
              <div
                className="pipeline-bar"
                role="img"
                aria-label="Pipeline distribution"
              >
                {pipeline.map(
                  ({ status, count }) =>
                    count > 0 && (
                      <i
                        key={status}
                        className={"stage stage-" + status.toLowerCase()}
                        style={{ flexGrow: count }}
                        title={status + ": " + count}
                      />
                    ),
                )}
              </div>
              <div className="pipeline-legend">
                {pipeline.map(({ status, count }) => (
                  <span key={status}>
                    <i className={"stage stage-" + status.toLowerCase()} />
                    {status} <b>{count}</b>
                  </span>
                ))}
              </div>
              <div className="saved-list">
                {savedJobs.slice(0, 5).map((record, i) => {
                  const job = record.job || record;
                  return (
                    <div className="saved-row" key={job.id ?? i}>
                      <div>
                        <b>{job.title || "Untitled role"}</b>
                        <span>{job.company || job.location || ""}</span>
                      </div>
                      {onStatus ? (
                        <select
                          aria-label={"Status for " + (job.title || "job")}
                          value={record.status || "Saved"}
                          onChange={(event) => {
                            onStatus(job.id, event.target.value);
                            notify("Status updated to " + event.target.value);
                          }}
                        >
                          {STATUSES.map((status) => (
                            <option key={status}>{status}</option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className={
                            "badge stage-" +
                            (record.status || "Saved").toLowerCase()
                          }
                        >
                          {record.status || "Saved"}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {(topCategories.length > 0 || topMissing.length > 0) && (
        <section className="dashboard-insights">
          <div>
            <h2>Top matching career categories</h2>
            {topCategories.length ? (
              topCategories.map(([category, count]) => (
                <BarRow
                  key={category}
                  label={category}
                  count={count}
                  max={topCategories[0][1]}
                  unit="discovered"
                />
              ))
            ) : (
              <p>No category data yet.</p>
            )}
          </div>
          <div>
            <h2>Frequently missing skills</h2>
            {topMissing.length ? (
              topMissing.map(([skill, count]) => (
                <BarRow
                  key={skill}
                  label={skill}
                  count={count}
                  max={topMissing[0][1]}
                  unit="opportunities"
                />
              ))
            ) : (
              <p>No missing skill data yet.</p>
            )}
          </div>
        </section>
      )}

      <div className="dashboard-grid">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Match history</h2>
              <p>Recent résumé and job-description reports.</p>
            </div>
            <Layers />
          </div>
          <label className="dashboard-search">
            <Search />
            <input
              ref={searchRef}
              placeholder="Search jobs or skills  ( / )"
              aria-label="Search jobs or skills"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button
                type="button"
                className="clear-search"
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X />
              </button>
            )}
          </label>
          <div className="dashboard-toolbar">
            <div className="dashboard-filters">
              {["All", "Strong", "Weak", "Saved"].map((item) => (
                <button
                  key={item}
                  aria-pressed={filter === item}
                  onClick={() => setFilter(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <select
              className="sort-select"
              aria-label="Sort reports"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="matches">Most keywords matched</option>
              <option value="title">Title A–Z</option>
            </select>
          </div>

          {rows.slice(0, visible).map((item, i) => (
            <div
              className="history-row row-in"
              key={item.id}
              style={{ animationDelay: Math.min(i, 8) * 40 + "ms" }}
            >
              <button onClick={() => view(item)}>
                <b>{item.title}</b>
                <span>
                  {new Date(item.id).toLocaleDateString()} {item.matched.length}{" "}
                  keywords matched
                </span>
              </button>
              <span
                className={item.strong ? "match-positive" : "match-negative"}
              >
                {item.strong ? "Strong" : "Weak"}
              </span>
              <button
                aria-label={item.saved ? "Unsave report" : "Save report"}
                onClick={() => toggleSaved(item)}
              >
                <Bookmark fill={item.saved ? "#1f6b52" : "none"} />
              </button>
              <button
                aria-label="Delete report"
                onClick={() => removeReport(item)}
              >
                <Trash2 />
              </button>
            </div>
          ))}

          {rows.length > visible && (
            <button
              className="show-more"
              onClick={() => setVisible((n) => n + PAGE_SIZE)}
            >
              Show {Math.min(PAGE_SIZE, rows.length - visible)} more
              <span>
                {visible} of {rows.length}
              </span>
            </button>
          )}

          {!rows.length && (
            <div className="dashboard-empty">
              <History />
              <h3>
                {log.length
                  ? "No matching reports"
                  : "Your first report starts here"}
              </h3>
              {log.length ? (
                <button
                  onClick={() => {
                    setQuery("");
                    setFilter("All");
                  }}
                >
                  Clear filters
                </button>
              ) : (
                <button className="secondary" onClick={demo}>
                  Try a sample
                </button>
              )}
            </div>
          )}
        </section>

        <aside className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Skills to review</h2>
              <p>Missing keywords across your reports. Click one to filter.</p>
            </div>
            <ChartNoAxesColumn />
          </div>
          {top.length ? (
            top.map(([skill, count]) => (
              <button
                className="skill-row skill-button"
                key={skill}
                onClick={() => {
                  setQuery(skill);
                  setFilter("All");
                }}
              >
                <div>
                  <b>{skill}</b>
                  <span>
                    {count} of {log.length}
                  </span>
                </div>
                <progress value={count} max={log.length} />
              </button>
            ))
          ) : (
            <div className="dashboard-empty">
              <CircleCheck />
              <p>
                {log.length
                  ? "No missing keywords detected."
                  : "Analyze a job to see patterns here."}
              </p>
            </div>
          )}
        </aside>
      </div>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.undo && <button onClick={toast.undo}>Undo</button>}
          <button aria-label="Dismiss" onClick={() => setToast(null)}>
            <X />
          </button>
        </div>
      )}
    </div>
  );
}
