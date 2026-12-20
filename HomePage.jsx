import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  ChartNoAxesColumn,
  CircleCheck,
  FileInput,
  FileText,
  Lock,
  Plus,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Target,
} from "lucide-react";
import "./home.css";

/* ------------------------------------------------------------------ */
/*  Content                                                            */
/* ------------------------------------------------------------------ */

const TEAM = ["Zubair Khan", "Faiq Shah", "Abdul Basit"];
const COURSE_LINE = "Web Engineering & AI · Final Project";

const ROLES = [
  "Software Engineer",
  "Data Analyst",
  "Product Designer",
  "Marketing Manager",
  "Project Manager",
  "Frontend Developer",
  "Business Analyst",
  "Customer Success",
  "Content Strategist",
  "Operations Lead",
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
  ["Add your résumé", "Upload a PDF or TXT file, or paste your text."],
  [
    "Compare with a role",
    "Paste a job description or pick a discovered opening.",
  ],
  [
    "Review the match",
    "See matched skills, gaps and the compatibility prediction.",
  ],
  [
    "Track and improve",
    "Save jobs, update statuses and close skill gaps over time.",
  ],
];

const FAQ = [
  [
    "Is my résumé uploaded to a server?",
    "No. Your résumé is read and analyzed on your own device, so its contents stay with you.",
  ],
  [
    "Which résumé formats are supported?",
    "PDF files with selectable text and plain TXT files. You can also paste the text directly.",
  ],
  [
    "Where do the job listings come from?",
    "Openings are gathered from established job boards. Every listing links back to its original posting, so you always apply at the source.",
  ],
  [
    "Are my saved jobs kept?",
    "Yes. Saved jobs and application statuses are stored so you can come back and pick up exactly where you left off.",
  ],
];

const verdict = (score) =>
  score >= 75 ? "Strong" : score >= 55 ? "Moderate" : "Weak";

/* ------------------------------------------------------------------ */
/*  Helpers & effects                                                  */
/* ------------------------------------------------------------------ */

const prefersReduced = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useCount(target, duration = 900) {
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
      const p = Math.min((time - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = Math.round(origin + (target - origin) * eased);
      setValue(next);
      from.current = next;
      if (p < 1) raf = requestAnimationFrame(tick);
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
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);
  return (
    <Tag
      ref={ref}
      className={"rs-reveal " + (shown ? "in " : "") + className}
      style={{ transitionDelay: delay + "ms" }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

function Typewriter({ words, speed = 65, pause = 1400 }) {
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
    <span className="rs-type">
      {text}
      <i aria-hidden="true" />
    </span>
  );
}

function Tilt({ children }) {
  const ref = useRef(null);
  const move = (e) => {
    if (prefersReduced() || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty("--rx", (-y * 7).toFixed(2) + "deg");
    ref.current.style.setProperty("--ry", (x * 9).toFixed(2) + "deg");
  };
  const leave = () => {
    if (!ref.current) return;
    ref.current.style.setProperty("--rx", "0deg");
    ref.current.style.setProperty("--ry", "0deg");
  };
  return (
    <div ref={ref} className="rs-tilt" onMouseMove={move} onMouseLeave={leave}>
      {children}
    </div>
  );
}

function Magnetic({ className, onClick, children }) {
  const ref = useRef(null);
  const move = (e) => {
    if (prefersReduced() || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) * 0.16;
    const y = (e.clientY - r.top - r.height / 2) * 0.26;
    ref.current.style.transform = "translate(" + x + "px," + y + "px)";
  };
  const leave = () => {
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <button
      ref={ref}
      type="button"
      className={className}
      onClick={onClick}
      onMouseMove={move}
      onMouseLeave={leave}
    >
      {children}
    </button>
  );
}

function ScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const on = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setP(max > 0 ? Math.min(window.scrollY / max, 1) : 0);
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);
  return (
    <div className="rs-progress" aria-hidden="true">
      <span style={{ transform: "scaleX(" + p + ")" }} />
    </div>
  );
}

/* Drifting skill-network canvas behind the hero */
function Network() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;
    const reduced = prefersReduced();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const mouse = { x: -9999, y: -9999 };
    let w = 0;
    let h = 0;
    let nodes = [];
    let raf = 0;
    let visible = true;

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(72, Math.max(24, (w * h) / 15000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.6 + 0.9,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      if (!reduced) {
        for (const n of nodes) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;
        }
      }
      const max = 130;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < max) {
            ctx.strokeStyle = "rgba(36,87,245," + (1 - d / max) * 0.28 + ")";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        const dm = Math.hypot(a.x - mouse.x, a.y - mouse.y);
        if (dm < 170) {
          ctx.strokeStyle = "rgba(36,87,245," + (1 - dm / 170) * 0.55 + ")";
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(36,87,245,0.5)";
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const loop = () => {
      draw();
      raf = visible && !reduced ? requestAnimationFrame(loop) : 0;
    };

    const onMove = (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    resize();
    loop();
    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove);
    document.addEventListener("mouseleave", onLeave);
    const io =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible && !raf && !reduced) loop();
          })
        : null;
    io?.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      io?.disconnect();
    };
  }, []);
  return <canvas ref={ref} className="rs-network" aria-hidden="true" />;
}

/* Statement that fills in word by word as you scroll */
function ScrollWords({ text }) {
  const ref = useRef(null);
  const words = useMemo(() => text.split(" "), [text]);
  const [on, setOn] = useState(prefersReduced() ? words.length : 0);
  useEffect(() => {
    if (prefersReduced()) {
      setOn(words.length);
      return undefined;
    }
    let ticking = false;
    const update = () => {
      ticking = false;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(
        1,
        Math.max(0, (vh * 0.82 - r.top) / (vh * 0.4 + r.height * 0.7)),
      );
      setOn(Math.round(p * words.length));
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [words.length]);
  return (
    <p ref={ref} className="rs-words">
      {words.map((word, i) => (
        <span key={i} className={i < on ? "on" : ""}>
          {word}{" "}
        </span>
      ))}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/*  Visual building blocks                                             */
/* ------------------------------------------------------------------ */

function Ring({ value, size = 96, stroke = 9 }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg
      className="rs-ring"
      width={size}
      height={size}
      viewBox={"0 0 " + size + " " + size}
      role="img"
      aria-label={value + " percent compatibility"}
    >
      <circle
        className="rs-ring-track"
        cx={size / 2}
        cy={size / 2}
        r={r}
        strokeWidth={stroke}
        fill="none"
      />
      <circle
        className="rs-ring-fill"
        cx={size / 2}
        cy={size / 2}
        r={r}
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - value / 100)}
        transform={"rotate(-90 " + size / 2 + " " + size / 2 + ")"}
      />
      <text
        x="50%"
        y="50%"
        textAnchor="middle"
        dominantBaseline="central"
        style={{ fontSize: size * 0.26 + "px" }}
      >
        {value}%
      </text>
    </svg>
  );
}

function MiniResume() {
  const lines = [
    [92, false],
    [74, true],
    [62, false],
    [86, true],
    [48, false],
    [70, false],
  ];
  return (
    <div className="rs-mini rs-mini-resume">
      {lines.map(([w, hl], i) => (
        <i key={i} className={hl ? "hl" : ""} style={{ width: w + "%" }} />
      ))}
    </div>
  );
}

function MiniJobs() {
  const jobs = [
    ["Frontend Developer", "Remote", 86],
    ["React Engineer", "Hybrid", 79],
    ["UI Developer", "On-site", 64],
  ];
  return (
    <div className="rs-mini rs-mini-jobs">
      {jobs.map(([title, mode, score]) => (
        <div key={title}>
          <span>
            <b>{title}</b>
            <small>{mode}</small>
          </span>
          <em className={score >= 75 ? "strong" : "mid"}>{score}%</em>
        </div>
      ))}
    </div>
  );
}

function MiniGaps() {
  const gaps = [
    ["Testing", 6],
    ["Docker", 4],
    ["SQL", 3],
  ];
  return (
    <div className="rs-mini rs-mini-gaps">
      {gaps.map(([label, n]) => (
        <div key={label}>
          <span>{label}</span>
          <i>
            <u style={{ width: (n / 6) * 100 + "%" }} />
          </i>
        </div>
      ))}
    </div>
  );
}

function MiniPipeline() {
  const stages = [
    ["Saved", 4],
    ["Applied", 3],
    ["Interview", 2],
    ["Offer", 1],
  ];
  return (
    <div className="rs-mini rs-mini-pipe">
      <div className="rs-pipe-bar">
        {stages.map(([name, n]) => (
          <i
            key={name}
            className={"s-" + name.toLowerCase()}
            style={{ flexGrow: n }}
          />
        ))}
      </div>
      <div className="rs-pipe-legend">
        {stages.map(([name, n]) => (
          <span key={name}>
            <i className={"s-" + name.toLowerCase()} />
            {name} <b>{n}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

function StepVisual({ step }) {
  if (step === 0)
    return (
      <div className="rs-panel">
        <div className="rs-panel-head">
          <FileText /> <b>Your résumé</b>
          <span className="rs-pill">PDF or TXT</span>
        </div>
        <div className="rs-drop">
          <FileText />
          <span>resume.pdf</span>
        </div>
        <MiniResume />
      </div>
    );
  if (step === 1)
    return (
      <div className="rs-panel">
        <div className="rs-panel-head">
          <Target /> <b>Résumé vs. role</b>
        </div>
        <div className="rs-versus">
          <div>
            <small>Your experience</small>
            <span className="rs-chip ok">React</span>
            <span className="rs-chip ok">TypeScript</span>
            <span className="rs-chip ok">Vite</span>
          </div>
          <ArrowRight />
          <div>
            <small>Role requires</small>
            <span className="rs-chip ok">React</span>
            <span className="rs-chip ok">TypeScript</span>
            <span className="rs-chip gap">Testing</span>
          </div>
        </div>
      </div>
    );
  if (step === 2)
    return (
      <div className="rs-panel">
        <div className="rs-panel-head">
          <ChartNoAxesColumn /> <b>Compatibility</b>
        </div>
        <div className="rs-result">
          <Ring value={81} size={104} />
          <div>
            <b>Strong match</b>
            <span>3 skills matched · 1 to strengthen</span>
          </div>
        </div>
        <MiniGaps />
      </div>
    );
  return (
    <div className="rs-panel">
      <div className="rs-panel-head">
        <BriefcaseBusiness /> <b>Application pipeline</b>
      </div>
      <MiniPipeline />
      <MiniJobs />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sections                                                           */
/* ------------------------------------------------------------------ */

function AnalysisCard() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (prefersReduced()) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % SAMPLES.length), 4600);
    return () => clearInterval(t);
  }, []);
  const s = SAMPLES[i];
  const score = useCount(s.score, 900);
  return (
    <div className="rs-hero-visual">
      <Tilt>
        <div className="rs-card rs-analysis">
          <div className="rs-card-bar">
            <span className="rs-dots">
              <i />
              <i />
              <i />
            </span>
            <b>Career analysis</b>
            <span className="rs-sample">Sample</span>
          </div>
          <div className="rs-analysis-body" key={i}>
            <div className="rs-analysis-src">
              <small>Résumé</small>
              <b>{s.title}</b>
              <p>{s.text}</p>
              <MiniResume />
            </div>
            <div className="rs-analysis-res">
              <small>Compatibility</small>
              <div className="rs-score">
                <Ring value={score} size={84} stroke={8} />
                <div>
                  <b>{verdict(s.score)}</b>
                  <span>match</span>
                </div>
              </div>
              <div className="rs-chips">
                {s.skills.map((skill, n) => (
                  <span
                    className="rs-chip ok"
                    key={skill}
                    style={{ animationDelay: n * 90 + "ms" }}
                  >
                    {skill}
                  </span>
                ))}
                {s.missing.map((skill, n) => (
                  <span
                    className="rs-chip gap"
                    key={skill}
                    style={{
                      animationDelay: (s.skills.length + n) * 90 + "ms",
                    }}
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Tilt>
      <div className="rs-float rs-float-a">
        <CircleCheck />
        {s.skills.length} skills matched
      </div>
      <div className="rs-float rs-float-b">
        <Target />
        {s.missing.length} {s.missing.length === 1 ? "gap" : "gaps"} to close
      </div>
    </div>
  );
}

function MatchExplorer() {
  const [active, setActive] = useState(0);
  const s = SAMPLES[active];
  const score = useCount(s.score, 800);
  return (
    <div className="rs-explorer">
      <div className="rs-tabs" role="tablist" aria-label="Sample roles">
        {SAMPLES.map((item, i) => (
          <button
            key={item.title}
            role="tab"
            aria-selected={active === i}
            className={active === i ? "on" : ""}
            onClick={() => setActive(i)}
          >
            {item.title}
          </button>
        ))}
      </div>
      <div className="rs-explorer-body" key={active}>
        <div className="rs-explorer-score">
          <Ring value={score} size={156} stroke={12} />
          <b>{verdict(s.score)} match</b>
          <p>{s.text}</p>
        </div>
        <div className="rs-explorer-lists">
          <div>
            <h3>Matched skills</h3>
            <div className="rs-chips">
              {s.skills.map((skill) => (
                <span className="rs-chip ok" key={skill}>
                  <CircleCheck />
                  {skill}
                </span>
              ))}
            </div>
          </div>
          <div>
            <h3>Worth strengthening</h3>
            <div className="rs-chips">
              {s.missing.map((skill) => (
                <span className="rs-chip gap" key={skill}>
                  <Plus />
                  {skill}
                </span>
              ))}
            </div>
          </div>
          <p className="rs-explorer-note">
            Each result separates what you already have from what the role asks
            for, so you know exactly what to improve next.
          </p>
        </div>
      </div>
    </div>
  );
}

function HowItWorks() {
  const [active, setActive] = useState(0);
  const refs = useRef([]);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting)
            setActive(Number(entry.target.dataset.step));
        }
      },
      { rootMargin: "-40% 0px -50% 0px" },
    );
    refs.current.forEach((node) => node && io.observe(node));
    return () => io.disconnect();
  }, []);
  return (
    <section className="rs-how" id="how">
      <div className="rs-wrap rs-how-grid">
        <div className="rs-how-steps">
          <Reveal as="h2">From résumé to next role in four steps</Reveal>
          {STEPS.map(([title, text], i) => (
            <article
              key={title}
              data-step={i}
              ref={(node) => (refs.current[i] = node)}
              className={"rs-step " + (active === i ? "on" : "")}
            >
              <span className="rs-step-n">{i + 1}</span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
        <div className="rs-how-visual">
          <div className="rs-sticky">
            <div className="rs-swap" key={active}>
              <StepVisual step={active} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <div className="rs-faq">
      {FAQ.map(([q, a], i) => (
        <div className={"rs-faq-item " + (open === i ? "open" : "")} key={q}>
          <button
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? -1 : i)}
          >
            <span>{q}</span>
            <Plus />
          </button>
          <div className="rs-faq-body">
            <div>
              <p>{a}</p>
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
  const spotlight = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", e.clientX - r.left + "px");
    e.currentTarget.style.setProperty("--my", e.clientY - r.top + "px");
  };
  const go = (id) =>
    document.getElementById(id)?.scrollIntoView({
      behavior: prefersReduced() ? "auto" : "smooth",
      block: "start",
    });
  const roles = useMemo(() => [...ROLES, ...ROLES], []);

  return (
    <div className="rs-home">
      <ScrollProgress />

      {/* Hero */}
      <header className="rs-hero" onMouseMove={spotlight}>
        <Network />
        <div className="rs-spot" aria-hidden="true" />
        <div className="rs-wrap rs-hero-grid">
          <div className="rs-hero-copy">
            <span className="rs-badge">
              <Sparkles /> Career intelligence
            </span>
            <h1>
              Your career.
              <br />
              Your next move.
            </h1>
            <p className="rs-rotator">
              RoleSync helps with{" "}
              <Typewriter
                words={[
                  "résumé analysis",
                  "job matching",
                  "skill-gap insights",
                  "application tracking",
                ]}
              />
            </p>
            <p className="rs-lead">
              Discover opportunities, understand your skill gaps, build
              personalized career roadmaps, and prepare for the roles you want.
            </p>
            <div className="rs-actions">
              <Magnetic className="rs-btn rs-btn-primary" onClick={start}>
                <ScanLine /> Get started
              </Magnetic>
              <Magnetic className="rs-btn rs-btn-secondary" onClick={demo}>
                <FileInput /> Explore RoleSync
              </Magnetic>
              <button className="rs-btn rs-btn-link" onClick={() => go("how")}>
                See how it works <ArrowRight />
              </button>
            </div>
            <p className="rs-account">
              Already have an account?{" "}
              <button onClick={() => account?.("login")}>Log in</button>
              <span aria-hidden="true">or</span>
              <button onClick={() => account?.("register")}>
                Create account
              </button>
            </p>
            <span className="rs-privacy">
              <ShieldCheck /> Your résumé is analyzed privately on your device
            </span>
          </div>
          <AnalysisCard />
        </div>
      </header>

      {/* Role ticker */}
      <div className="rs-ticker" aria-label="Roles you can explore">
        <div className="rs-ticker-track">
          {roles.map((role, i) => (
            <span key={role + i} aria-hidden={i >= ROLES.length}>
              {role}
            </span>
          ))}
        </div>
      </div>

      {/* Statement */}
      <section className="rs-statement">
        <div className="rs-wrap">
          <ScrollWords text="RoleSync turns the details of your résumé into a clear view of where you fit, what to improve next, and which opportunities are worth your time." />
        </div>
      </section>

      {/* Features */}
      <section className="rs-features" id="features">
        <div className="rs-wrap">
          <Reveal className="rs-section-head">
            <h2>Everything between your résumé and your next role</h2>
            <p>
              One place to understand your experience, find the right openings
              and keep your search moving.
            </p>
          </Reveal>
          <div className="rs-bento">
            <Reveal as="article" className="rs-tile s7">
              <div>
                <h3>Understand your résumé</h3>
                <p>
                  Upload a PDF or TXT file, or paste the text. RoleSync reads
                  the document and highlights the skills that appear in your
                  experience.
                </p>
              </div>
              <div className="rs-tile-visual">
                <MiniResume />
              </div>
            </Reveal>
            <Reveal as="article" className="rs-tile s5" delay={80}>
              <div>
                <h3>Discover relevant roles</h3>
                <p>
                  Search by title and location, filter by work mode and
                  experience, and keep the link to every source posting.
                </p>
              </div>
              <div className="rs-tile-visual">
                <MiniJobs />
              </div>
            </Reveal>
            <Reveal as="article" className="rs-tile s5" delay={80}>
              <div>
                <h3>Close your skill gaps</h3>
                <p>
                  See the skills that appear most often across the roles you
                  care about, and what is still missing from your profile.
                </p>
              </div>
              <div className="rs-tile-visual">
                <MiniGaps />
              </div>
            </Reveal>
            <Reveal as="article" className="rs-tile s7" delay={160}>
              <div>
                <h3>Track every application</h3>
                <p>
                  Save opportunities, update their status from saved to offer,
                  and see your whole search at a glance.
                </p>
              </div>
              <div className="rs-tile-visual">
                <MiniPipeline />
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Match explorer */}
      <section className="rs-match">
        <div className="rs-wrap">
          <Reveal className="rs-section-head">
            <h2>See the match, not just a score</h2>
            <p>
              Pick a sample role to see how matched skills, gaps and the overall
              result are separated.
            </p>
          </Reveal>
          <Reveal>
            <MatchExplorer />
          </Reveal>
        </div>
      </section>

      <HowItWorks />

      {/* Privacy */}
      <section className="rs-privacy-section" id="privacy">
        <div className="rs-wrap">
          <Reveal className="rs-privacy-card">
            <div className="rs-privacy-copy">
              <span className="rs-lock">
                <Lock />
              </span>
              <h2>Your résumé stays yours</h2>
              <p>
                RoleSync is built around your control. Your documents are not
                sent away to be analyzed, and nothing is saved unless you choose
                to save it.
              </p>
            </div>
            <ul>
              <li>
                <CircleCheck />
                <span>
                  <b>Analyzed on your device</b>
                  Résumé text is read and compared locally.
                </span>
              </li>
              <li>
                <CircleCheck />
                <span>
                  <b>Every job links to its source</b>
                  Apply on the original posting, always.
                </span>
              </li>
              <li>
                <CircleCheck />
                <span>
                  <b>You decide what to keep</b>
                  Save, update or delete reports whenever you like.
                </span>
              </li>
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Team */}
      <section className="rs-team" id="team">
        <div className="rs-wrap">
          <Reveal className="rs-section-head">
            <h2>Built by</h2>
            <p>The team behind RoleSync.</p>
          </Reveal>
          <div className="rs-team-grid">
            {TEAM.map((member, i) => (
              <Reveal className="rs-member" key={member} delay={i * 80}>
                <span className="rs-avatar">
                  {member
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </span>
                <b>{member}</b>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="rs-faq-section" id="faq">
        <div className="rs-wrap rs-faq-grid">
          <Reveal className="rs-section-head left">
            <h2>Frequently asked questions</h2>
            <p>Quick answers before you get started.</p>
          </Reveal>
          <Reveal>
            <Faq />
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="rs-cta">
        <div className="rs-wrap">
          <Reveal className="rs-cta-card">
            <div>
              <h2>Start with your résumé</h2>
              <p>
                Analyze a job description or discover openings that match your
                profile.
              </p>
            </div>
            <Magnetic
              className="rs-btn rs-btn-primary rs-btn-lg"
              onClick={start}
            >
              <ScanLine /> Get started
            </Magnetic>
          </Reveal>
        </div>
      </section>

      <footer className="rs-footer">
        <div className="rs-wrap">
          <b>RoleSync</b>
          <span>{TEAM.join(" · ")}</span>
          <span>{COURSE_LINE}</span>
        </div>
      </footer>
    </div>
  );
}
