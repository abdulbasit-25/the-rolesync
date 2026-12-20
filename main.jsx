import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ScanLine,
  FileText,
  BriefcaseBusiness,
  ShieldCheck,
  Clipboard,
  Trash2,
  X,
  RotateCcw,
  Printer,
  LoaderCircle,
  FileInput,
  CircleHelp,
  Bookmark,
  LayoutDashboard,
  UploadCloud,
  TextCursorInput,
  Copy,
  GraduationCap,
} from "lucide-react";
import { Folder } from "./art";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import "./home.css";
import { Home, Dashboard } from "./pages";
import { DiscoverJobs } from "./discover";
import { Account, CareerProfileWorkspace, JobSeekerTools } from "./platform";
import { CareerIntelligence } from "./intelligence";
import { AuthenticatedShell } from "./authenticated-shell";
import { PublicSite } from "./public-site";
import { createAuthLifecycle } from "./auth-lifecycle";
import { calculateCompatibilityScore } from "./analysis-score";
import {
  dashboardForRole,
  isKnownRoute,
  roleMismatch,
  routeForPath,
} from "./route-guard";
import { extractCareerProfile } from "./career";
import { createSavedJobsStore, loadSavedJobs } from "./saved-jobs";
import { extractResumeFile } from "./resume";
import { api } from "./api";
const example = [
  "I am a Python developer with 5 years of experience in Python, FastAPI, Docker, Kubernetes, AWS, REST APIs and CI/CD.",
  "Looking for a Python developer with experience in FastAPI, Docker, Kubernetes, AWS, REST APIs and CI/CD.",
];
const terms =
  "Python|Java|C++|C#|SQL|NoSQL|AWS|Azure|GCP|Docker|Kubernetes|React|Node.js|Django|Flask|FastAPI|TensorFlow|PyTorch|Keras|Spark|Hadoop|Kafka|Redis|MongoDB|PostgreSQL|MySQL|Oracle|Git|Linux|REST|GraphQL|Microservices|Agile|Scrum|Machine Learning|Deep Learning|NLP|LLM|CI/CD|Terraform|Jenkins|JavaScript|TypeScript|HTML|CSS|Figma|UX|UI|Excel|Power BI|Tableau|Salesforce|Marketing|SEO|Communication|Leadership|Project management|Data analysis|Accounting|Sales|Customer service|Adobe Illustrator|Photoshop|Product design|User research|Prototyping|Wireframing".split(
    "|",
  );
const skills = (text) =>
  terms.filter((term) =>
    new RegExp(
      "(^|[^a-z0-9])" +
        term
          .toLowerCase()
          .replaceAll("+", "\\+")
          .replace("node.js", "node(\\.js|js)?")
          .replace("postgresql", "postgres(ql)?")
          .replace("react", "react(\\.js|js)?") +
        "(?![a-z0-9])",
      "i",
    ).test(text),
  );
const count = (s) => (s.trim() ? s.trim().split(/\s+/).length : 0);
const worker = new Worker(new URL("./worker.js", import.meta.url), {
  type: "module",
});
export function App({
  initialTab = "Home",
  embedded = false,
  onNavigate,
  onOpenJob,
}) {
  const [cv, setCV] = useState(""),
    [jd, setJD] = useState(""),
    [name, fileName] = useState(""),
    [paste, mode] = useState(false),
    [tab, go] = useState(initialTab),
    [busy, wait] = useState(""),
    [error, err] = useState(""),
    [result, report] = useState(null),
    [drag, hover] = useState(false);
  const [jobResults, setJobResults] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [storageError, setStorageError] = useState("");
  const [toast, setToast] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [account, setAccount] = useState(null);
  const [accountLoading, setAccountLoading] = useState(true);
  const [activeProfileId, setActiveProfileId] = useState("");
  const [accountMode, setAccountMode] = useState("login");
  const toastTimer = useRef();
  const detected = useMemo(() => skills(cv), [cv]);
  function notify(message) {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  }
  useEffect(() => {
    go(initialTab);
  }, [initialTab]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!activeProfileId) return;
    api
      .savedJobsForProfile(activeProfileId)
      .then((result) => {
        setSavedJobs(
          (result.jobs || []).map((record) => ({
            job: record.jobSnapshot || record,
            status: record.status || "Saved",
            savedAt: record.savedAt,
          })),
        );
        setStorageError("");
      })
      .catch((caught) => {
        setStorageError(caught.message || "Could not load saved jobs.");
      });
  }, [activeProfileId]);
  useEffect(() => {
    api
      .me()
      .then((payload) => {
        setAccount(payload.user);
        if (payload.user?.role === "job_seeker") {
          api
            .careerProfiles()
            .then((result) => {
              setActiveProfileId(result.profiles?.[0]?.id || "");
            })
            .catch(() => setActiveProfileId(""));
        }
      })
      .catch(() => setAccount(null))
      .finally(() => setAccountLoading(false));
  }, []);
  useEffect(() => {
    document.title =
      (tab === "Result" ? "Match report" : tab) + " · The RoleSync";
  }, [tab]);
  useEffect(() => {
    const onKey = (event) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key === "Enter" &&
        tab === "Analyzer"
      ) {
        event.preventDefault();
        if (!busy) analyze();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const profile = useMemo(() => extractCareerProfile(cv), [cv]);
  const savedStore = useMemo(
    () => createSavedJobsStore(window.localStorage),
    [],
  );
  useEffect(() => {
    try {
      setSavedJobs(loadSavedJobs(window.localStorage));
    } catch (caught) {
      setStorageError(caught.message || "Could not load saved jobs.");
    }
  }, []);
  const [log, save] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("cmHistory")) || [];
    } catch {
      return [];
    }
  });
  const input = useRef(),
    job = useRef(),
    dialog = useRef();
  function store(list) {
    save(list);
    try {
      localStorage.setItem("cmHistory", JSON.stringify(list));
    } catch {}
  }
  function saveJob(job) {
    try {
      const record = {
        job,
        status: "Saved",
        savedAt: new Date().toISOString(),
      };
      setSavedJobs((current) => [
        record,
        ...current.filter((item) => item.job.id !== job.id),
      ]);
      setStorageError("");
      if (activeProfileId) {
        api
          .saveJobForProfile(activeProfileId, {
            job_id: job.id,
            source: "jooble",
            job_snapshot: job,
            status: "Saved",
          })
          .catch((caught) => {
            setStorageError(caught.message || "Could not save this job.");
          });
      } else {
        savedStore.save(job);
      }
    } catch (caught) {
      setStorageError(caught.message || "Could not save this job.");
    }
  }
  function unsaveJob(jobId) {
    try {
      setSavedJobs((current) =>
        current.filter((item) => item.job.id !== jobId),
      );
      setStorageError("");
      if (activeProfileId) {
        api.unsaveJobForProfile(activeProfileId, jobId).catch((caught) => {
          setStorageError(caught.message || "Could not remove this job.");
        });
      } else {
        savedStore.unsave(jobId);
      }
    } catch (caught) {
      setStorageError(caught.message || "Could not remove this job.");
    }
  }
  function updateJobStatus(jobId, status) {
    try {
      const updated = {
        ...savedJobs.find((item) => item.job.id === jobId),
        status,
      };
      setSavedJobs((current) =>
        current.map((item) => (item.job.id === jobId ? updated : item)),
      );
      setStorageError("");
      if (activeProfileId) {
        api
          .updateSavedJobStatus(activeProfileId, jobId, status)
          .catch((caught) => {
            setStorageError(caught.message || "Could not update job status.");
          });
      } else {
        savedStore.setStatus(jobId, status);
      }
    } catch (caught) {
      setStorageError(caught.message || "Could not update job status.");
    }
  }
  function change(t) {
    if (busy) return;
    if (onNavigate) {
      onNavigate(t);
      return;
    }
    if (accountLoading) return;
    if (["Analyzer", "Discover Jobs", "Dashboard"].includes(t) && !account) {
      go("Account");
      err("");
      window.scrollTo(0, 0);
      return;
    }
    go(t);
    err("");
    window.scrollTo(0, 0);
  }
  function reset() {
    setCV("");
    setJD("");
    fileName("");
    mode(false);
    change("Analyzer");
  }
  async function upload(f) {
    if (!f || busy) return;
    wait("Reading résumé");
    err("");
    try {
      const s = (await extractResumeFile(f)).trim();
      if (!s)
        throw Error(
          "No readable text. Paste your résumé or use a text-based PDF.",
        );
      setCV(s);
      fileName(f.name);
    } catch (e) {
      err(e.message || "Could not open this file. Try pasting text.");
    } finally {
      wait("");
    }
  }
  function analyze() {
    if (!cv.trim() || !jd.trim()) {
      err(
        !cv.trim()
          ? "Add your résumé to continue."
          : "Enter a job description to continue.",
      );
      if (!jd.trim()) job.current.focus();
      return;
    }
    wait("Analyzing");
    err("");
    worker.onerror = () => {
      wait("");
      err("Could not load the model. Refresh and retry.");
    };
    worker.onmessage = ({ data }) => {
      wait("");
      if (data.error) {
        err(data.error);
        return;
      }
      const title = jd.trim().split("\n")[0].slice(0, 150);
      let compatibilityScore;
      try {
        compatibilityScore = calculateCompatibilityScore(cv, title, jd.trim());
      } catch (caught) {
        err(caught.message || "Could not calculate compatibility score.");
        return;
      }
      const a = skills(cv),
        b = skills(jd);
      const item = {
        ...data,
        id: Date.now(),
        compatibilityScore,
        matched: b.filter((t) => a.includes(t)),
        missing: b.filter((t) => !a.includes(t)),
        title,
      };
      report(item);
      store([
        item,
        ...log.filter((x) => x.saved),
        ...log.filter((x) => !x.saved).slice(0, 19),
      ]);
      if (activeProfileId) {
        api
          .createAnalysis(activeProfileId, {
            job_title: item.title,
            job_description: jd.trim(),
            compatibility_score: item.compatibilityScore,
            model_confidence: item.confidence,
            detected_skills: a,
            matched_skills: item.matched,
            missing_skills: item.missing,
            result: data,
            model_metadata: {
              model: "Siamese BiLSTM",
              model_version: item.modelVersion,
              truncated: item.truncated,
            },
          })
          .catch(() => {
            err(
              "The report was shown locally, but could not be saved to your account.",
            );
          });
      }
      go("Result");
      window.scrollTo(0, 0);
    };
    worker.postMessage([cv, jd]);
  }
  async function copySummary() {
    const text =
      result.title +
      "\n" +
      "Compatibility score: " +
      result.compatibilityScore +
      "%\n" +
      (result.strong ? "Strong" : "Weak") +
      " model signal (" +
      result.confidence +
      "% model confidence)\nMatched: " +
      (result.matched.join(", ") || "none") +
      "\nMissing: " +
      (result.missing.join(", ") || "none");
    try {
      await navigator.clipboard.writeText(text);
      notify("Summary copied to clipboard");
    } catch {
      notify("Could not copy. Select the text manually.");
    }
  }
  function preview() {
    if (busy) return;
    if (
      (cv || jd) &&
      !window.confirm("Replace your current inputs with a sample?")
    )
      return;
    sample();
    change("Analyzer");
  }
  function sample() {
    mode(true);
    fileName("");
    setCV(example[0]);
    setJD(example[1]);
    err("");
    notify("Sample loaded");
  }
  return (
    <>
      {!embedded && (
        <header className={scrolled ? "scrolled" : ""}>
          <div className="bar">
            <button className="brand" onClick={() => change("Home")}>
              <span className="brand-mark">RS</span>
              The RoleSync
            </button>
            <nav>
              {[
                "Home",
                "Analyzer",
                "Discover Jobs",
                "Dashboard",
                "Account",
              ].map((t) => (
                <button
                  key={t}
                  aria-current={
                    (tab === "Result" ? "Analyzer" : tab) === t
                      ? "page"
                      : undefined
                  }
                  className={
                    (tab === "Result" ? "Analyzer" : tab) === t ? "active" : ""
                  }
                  onClick={() => change(t)}
                >
                  {t}
                </button>
              ))}
            </nav>
            <div className="help">
              <button
                aria-label="How it works"
                onClick={() => dialog.current.showModal()}
              >
                <CircleHelp />
                <span>How it works</span>
              </button>
            </div>
          </div>
        </header>
      )}
      <main
        key={tab}
        className={"page-enter " + (tab === "Home" ? "landing" : "")}
      >
        {tab === "Home" ? (
          <Home
            start={() => change("Analyzer")}
            demo={preview}
            account={(mode) => {
              setAccountMode(mode);
              go("Account");
              window.scrollTo(0, 0);
            }}
          />
        ) : tab === "Analyzer" ? (
          <>
            <section className="hero">
              <div>
                <h1>Check your job match</h1>
                <p>
                  Compare your résumé with a job description to see how well you
                  fit.
                </p>
              </div>
              <div className="hero-sign">
                <ScanLine />
                <span>Local résumé analysis</span>
              </div>
            </section>
            <div className="cards">
              <section className="card">
                <div className="heading">
                  <FileText />
                  <h2>Your résumé</h2>
                  <button
                    disabled={!!busy}
                    onClick={() => {
                      mode(!paste);
                      err("");
                    }}
                  >
                    {paste ? <UploadCloud /> : <TextCursorInput />}
                    {paste
                      ? "Upload file"
                      : name
                        ? "Review text"
                        : "Paste text"}
                  </button>
                </div>
                <input
                  ref={input}
                  type="file"
                  hidden
                  accept=".pdf,.txt"
                  onChange={(e) => {
                    upload(e.target.files[0]);
                    e.target.value = "";
                  }}
                />
                {paste ? (
                  <div className="field">
                    <textarea
                      aria-label="Résumé text"
                      disabled={!!busy}
                      placeholder="Paste your résumé here…"
                      value={cv}
                      onChange={(e) => {
                        setCV(e.target.value);
                        fileName("");
                        err("");
                      }}
                    />
                    <small>{count(cv)} words</small>
                  </div>
                ) : cv ? (
                  <div className="drop">
                    <FileText size={48} />
                    <b>{name || "Pasted résumé"}</b>
                    <small>{count(cv)} words extracted</small>
                    <button
                      className="outline"
                      disabled={!!busy}
                      onClick={() => {
                        fileName("");
                        setCV("");
                      }}
                    >
                      <Trash2 />
                      Remove
                    </button>
                  </div>
                ) : (
                  <button
                    className={"drop " + (drag ? "drag" : "")}
                    disabled={!!busy}
                    onClick={() => input.current.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      hover(true);
                    }}
                    onDragLeave={() => hover(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      hover(false);
                      upload(e.dataTransfer.files[0]);
                    }}
                  >
                    <Folder />
                    <b>Drag & drop your résumé here</b>
                    <span>
                      or <em>browse files</em> to upload
                    </span>
                    <small>PDF or TXT, maximum 5 MB</small>
                  </button>
                )}
                {cv && (
                  <div className="skills-detected" aria-live="polite">
                    <small>
                      {detected.length
                        ? detected.length + " skills detected in your résumé"
                        : "No known skills detected yet"}
                    </small>
                    <div>
                      {detected.slice(0, 14).map((x) => (
                        <span className="chip matched" key={x}>
                          {x}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
              <section className="card">
                <div className="heading">
                  <BriefcaseBusiness />
                  <h2>Job description</h2>
                  <button
                    disabled={!!busy}
                    onClick={async () => {
                      try {
                        const text = await navigator.clipboard.readText();
                        if (!text) throw Error();
                        setJD(text);
                        err("");
                      } catch {
                        job.current.focus();
                        err(
                          "Paste directly into the job description field with Ctrl+V or ⌘V.",
                        );
                      }
                    }}
                  >
                    <Clipboard />
                    Paste
                  </button>
                </div>
                <div className="field">
                  <textarea
                    aria-label="Job description"
                    disabled={!!busy}
                    ref={job}
                    value={jd}
                    onChange={(e) => {
                      setJD(e.target.value);
                      err("");
                    }}
                    placeholder="Paste the job description here, including responsibilities, required skills and qualifications…"
                  />
                  <div className="counter">
                    {jd && (
                      <button disabled={!!busy} onClick={() => setJD("")}>
                        Clear
                      </button>
                    )}
                    <small>{count(jd)} words</small>
                  </div>
                </div>
              </section>
            </div>
            {error && <p role="alert">{error}</p>}
            <div className="action">
              <span>
                <ShieldCheck />
                Your files stay on this device
              </span>
              <button
                className="sample"
                disabled={!!busy}
                onClick={cv || jd ? reset : sample}
              >
                {cv || jd ? <RotateCcw /> : <FileInput />}
                {cv || jd ? "Start over" : "Try a sample"}
              </button>
              <button
                className={"primary " + (busy ? "is-busy" : "")}
                onClick={analyze}
                disabled={!!busy}
                aria-busy={!!busy}
                title="Shortcut: Ctrl/⌘ + Enter"
              >
                {busy ? <LoaderCircle className="spin" /> : <ScanLine />}
                {busy || "Analyze match"}
              </button>
            </div>
          </>
        ) : tab === "Discover Jobs" ? (
          <DiscoverJobs
            profile={profile}
            jobs={jobResults}
            setJobs={setJobResults}
            savedJobs={savedJobs}
            onSave={saveJob}
            onUnsave={unsaveJob}
            onStatus={updateJobStatus}
            onRecordExternal={(job) => {
              if (!activeProfileId || !job.originalUrl) return;
              api
                .recordExternalApplication(activeProfileId, {
                  job_id: job.id,
                  external_url: job.originalUrl,
                  job_snapshot: job,
                  compatibility_score: job.compatibility,
                })
                .catch((caught) => {
                  setStorageError(
                    caught.message ||
                      "Could not record the external application.",
                  );
                });
            }}
            onOpenJob={onOpenJob}
            storageError={storageError}
          />
        ) : tab === "Dashboard" ? (
          <Dashboard
            log={log}
            store={store}
            jobs={jobResults}
            savedJobs={savedJobs}
            onStatus={updateJobStatus}
            start={() => {
              if (
                !(cv || jd) ||
                window.confirm("Clear current inputs and start a new analysis?")
              )
                reset();
            }}
            demo={preview}
            view={(x) => {
              report(x);
              change("Result");
            }}
          />
        ) : tab === "Career Profiles" ? (
          <CareerProfileWorkspace onProfileChange={setActiveProfileId} />
        ) : tab === "Applications" ? (
          <JobSeekerTools onProfileChange={setActiveProfileId} />
        ) : tab === "Job Intelligence" ? (
          <CareerIntelligence
            profileId={activeProfileId}
            initialTab="Job Intelligence"
          />
        ) : tab === "Career Roadmap" ? (
          <CareerIntelligence
            profileId={activeProfileId}
            initialTab="Roadmap"
          />
        ) : tab === "Resume Evolution" ? (
          <CareerIntelligence
            profileId={activeProfileId}
            initialTab="Resume Evolution"
          />
        ) : tab === "Interview Preparation" ? (
          <CareerIntelligence
            profileId={activeProfileId}
            initialTab="Interview"
          />
        ) : tab === "Account" ? (
          <Account
            onUser={(user) => setAccount(user)}
            onAuthenticated={(user) => {
              setAccount(user);
              go("Analyzer");
              err("");
              window.scrollTo(0, 0);
            }}
            onProfileChange={setActiveProfileId}
            initialMode={accountMode}
          />
        ) : (
          <>
            <section className="hero">
              <div>
                <h1>Match report</h1>
                <p>{result.title}</p>
              </div>
              <div className="hero-sign">
                <FileText />
                <span>Résumé comparison report</span>
              </div>
            </section>
            <section className="card report">
              <div className="rating">
                <div
                  className="circle"
                  style={{ "--v": result.compatibilityScore + "%" }}
                >
                  <b>{result.compatibilityScore}%</b>
                </div>
                <div>
                  <small>COMPATIBILITY SCORE</small>
                  <h2>{result.strong ? "Strong" : "Weak"} model signal</h2>
                  <p>
                    The weighted score combines skill overlap, experience,
                    text overlap, education, and skills demonstrated in
                    projects and experience. Model confidence:{" "}
                    {result.confidence}% for its strong/weak prediction; it is
                    not an employment probability.
                  </p>
                </div>
              </div>
              {result.matched.length + result.missing.length > 0 &&
                (() => {
                  const total = result.matched.length + result.missing.length;
                  const pct = Math.round((result.matched.length / total) * 100);
                  return (
                    <div className="coverage">
                      <div>
                        <b>Keyword coverage</b>
                        <span>{pct}% of required keywords found</span>
                      </div>
                      <div className="coverage-track">
                        <i style={{ width: pct + "%" }} />
                      </div>
                    </div>
                  );
                })()}
              <div className="breakdown">
                {["matched", "missing"].map((k, i) => (
                  <div key={k}>
                    <h3>
                      {i ? "Missing keywords" : "Matched keywords"} (
                      {result[k].length})
                    </h3>
                    {result[k].length ? (
                      result[k].map((x) => (
                        <span className={"chip " + k} key={x}>
                          {x}
                        </span>
                      ))
                    ) : (
                      <p>None detected</p>
                    )}
                  </div>
                ))}
              </div>
              <h3>Next step</h3>
              <p>
                {result.missing.length
                  ? "If you have experience with " +
                    result.missing.slice(0, 3).join(", ") +
                    ", describe where you used it and the result you achieved."
                  : "Add a concrete example of how you used a required skill and quantify the outcome."}
              </p>
              <small>
                Based on a synthetic training dataset. Keywords are checked
                separately using a limited dictionary.{" "}
                {result.truncated &&
                  "The model used only the first 220 tokens of each input."}
              </small>
            </section>
            <div className="action">
              <button className="sample" onClick={() => change("Dashboard")}>
                <LayoutDashboard />
                Dashboard
              </button>
              <button
                className="sample"
                onClick={() => {
                  const edited = { ...result, saved: !result.saved };
                  store(log.map((x) => (x.id === result.id ? edited : x)));
                  report(edited);
                  notify(
                    edited.saved
                      ? "Report saved"
                      : "Removed from saved reports",
                  );
                }}
              >
                <Bookmark fill={result.saved ? "#ff6933" : "none"} />
                {result.saved ? "Saved" : "Save report"}
              </button>
              <button className="sample" onClick={copySummary}>
                <Copy />
                Copy summary
              </button>
              <button className="sample" onClick={() => window.print()}>
                <Printer />
                Print / PDF
              </button>
              <button className="primary" onClick={() => change("Analyzer")}>
                Back to analyzer
              </button>
            </div>
          </>
        )}
      </main>
      {!embedded && tab !== "Home" && (
        <footer className="app-footer">
          <b>The RoleSync</b>
          <span>
            Web Engineering &amp; AI · 5th Semester Final Project · Zubair Khan,
            Faiq Shah, Abdul Basit
          </span>
        </footer>
      )}
      {toast && (
        <div className="app-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
      <dialog
        ref={dialog}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        <button
          className="close"
          aria-label="Close"
          onClick={() => dialog.current.close()}
        >
          <X />
        </button>
        <h2>How it works</h2>
        <h3>1. Add your résumé</h3>
        <p>
          Use an English PDF with selectable text, upload a TXT file or paste
          the text.
        </p>
        <h3>2. Add the job description</h3>
        <p>
          Put key requirements first. The BiLSTM model reads up to 220 tokens
          from each input.
        </p>
        <h3>3. Review the match</h3>
        <p>
          The model runs in your browser using a model trained on RJDB. It
          predicts a strong or weak match. A separate keyword check highlights
          skills to review.
        </p>
        <p>
          History saves the first line of the job description, keywords and
          results locally. Manage these reports in Dashboard. Saved reports stay
          there until you remove them or clear browser data.
        </p>
        <h3>
          <GraduationCap size={18} /> About this Project
        </h3>
        <p>
          The RoleSync is the final project for Web Engineering &amp; AI (5th
          semester), built with React, Vite, FastAPI and MongoDB Atlas by Zubair
          Khan, Faiq Shah and Abdul Basit.
        </p>
      </dialog>
    </>
  );
}
const PUBLIC_ROUTES = new Set(["/", "/login", "/register"]);
const JOB_SEEKER_ROUTES = new Set([
  "/dashboard",
  "/career-profiles",
  "/analyzer",
  "/discover",
  "/job-intelligence",
  "/roadmap",
  "/resume-evolution",
  "/applications",
  "/interviews",
]);
function NotFound({ onNavigate }) {
  return (
    <div className="platform-page">
      <section className="platform-panel">
        <h1>Page not found</h1>
        <p>The requested RoleSync page does not exist.</p>
        <button className="primary" onClick={() => onNavigate("/")}>
          Return home
        </button>
      </section>
    </div>
  );
}

function AppRouter() {
  const [path, setPath] = useState(window.location.pathname);
  const [user, setUser] = useState(null);
  const [authStatus, setAuthStatus] = useState("loading");
  const [authError, setAuthError] = useState("");
  const authLifecycleRef = useRef(createAuthLifecycle());
  const hasCheckedSessionRef = useRef(false);

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const checkSession = useCallback(async () => {
    const check = authLifecycleRef.current.beginSessionCheck();
    if (!check) return;
    setAuthStatus("loading");
    setAuthError("");
    try {
      const payload = await api.me();
      if (
        !authLifecycleRef.current.completeSessionCheck(
          check.generation,
          payload.user,
        )
      )
        return;
    } catch (error) {
      if (
        !authLifecycleRef.current.completeSessionCheck(
          check.generation,
          null,
          error,
        )
      )
        return;
    }
    const state = authLifecycleRef.current.getState();
    setUser(state.user);
    setAuthStatus(state.status);
    setAuthError(state.error);
  }, []);

  useEffect(() => {
    if (hasCheckedSessionRef.current) return;
    hasCheckedSessionRef.current = true;
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    if (user && (path === "/login" || path === "/register")) {
      const dashboard = dashboardForRole(user.role);
      window.history.replaceState({}, "", dashboard);
      setPath(dashboard);
      window.scrollTo(0, 0);
    }
  }, [user, path]);

  useEffect(() => {
    if (
      authStatus === "unauthenticated" &&
      isKnownRoute(path) &&
      !PUBLIC_ROUTES.has(path)
    ) {
      window.history.replaceState({}, "", "/login");
      setPath("/login");
      window.scrollTo(0, 0);
    }
  }, [authStatus, path]);

  useEffect(() => {
    const mismatch = user && roleMismatch(path, user.role);
    if (mismatch) {
      const dashboard = dashboardForRole(user.role);
      window.history.replaceState({}, "", dashboard);
      setPath(dashboard);
      window.scrollTo(0, 0);
    }
  }, [user, path]);

  function navigate(next, replace = false) {
    if (replace) {
      window.history.replaceState({}, "", next);
    } else {
      window.history.pushState({}, "", next);
    }
    setPath(next);
    window.scrollTo(0, 0);
  }

  async function logout() {
    authLifecycleRef.current.logout();
    try {
      await api.logout();
    } finally {
      setUser(null);
      setAuthStatus("unauthenticated");
      setAuthError("");
      navigate("/", true);
    }
  }

  if (authStatus === "loading") {
    return (
      <div className="platform-page">
        <p>Checking your session…</p>
      </div>
    );
  }

  if (PUBLIC_ROUTES.has(path)) {
    if (user && (path === "/login" || path === "/register")) {
      return (
        <div className="platform-page">
          <p>Opening your dashboard…</p>
        </div>
      );
    }
    return (
      <PublicSite
        user={user}
        mode={
          path === "/register"
            ? "register"
            : path === "/login"
              ? "login"
              : "home"
        }
        onNavigate={navigate}
        onAuthenticated={(authenticatedUser) => {
          authLifecycleRef.current.loginSuccess(authenticatedUser);
          setUser(authenticatedUser);
          setAuthStatus("authenticated");
          setAuthError("");
          navigate(dashboardForRole(authenticatedUser.role), true);
        }}
        authError={authError}
        onRetrySession={checkSession}
      />
    );
  }

  if (!isKnownRoute(path)) {
    return <NotFound onNavigate={navigate} />;
  }

  if (authStatus !== "authenticated" || !user) {
    return (
      <div className="platform-page">
        <p>Redirecting to login…</p>
      </div>
    );
  }

  if (roleMismatch(path, user.role)) {
    return (
      <div className="platform-page">
        <p>Opening your dashboard…</p>
      </div>
    );
  }

  const page = routeForPath(path);

  return (
    <AuthenticatedShell
      user={user}
      page={page}
      onNavigate={(route, path) => {
        if (path) {
          navigate(path);
          return;
        }
        const routes = {
          dashboard: "/dashboard",
          "career-profiles": "/career-profiles",
          analyzer: "/analyzer",
          discover: "/discover",
          "job-intelligence": "/job-intelligence",
          roadmap: "/roadmap",
          "resume-evolution": "/resume-evolution",
          applications: "/applications",
          interviews: "/interviews",
          recruiter: "/recruiter",
          admin: "/admin",
          "recruiter-dashboard": "/recruiter/dashboard",
          "recruiter-jobs": "/recruiter/jobs",
          "recruiter-jobs-new": "/recruiter/jobs/new",
          "recruiter-applicants": "/recruiter/applicants",
          "recruiter-interviews": "/recruiter/interviews",
          "recruiter-company": "/recruiter/company",
          "recruiter-analytics": "/recruiter/analytics",
          "recruiter-notifications": "/recruiter/notifications",
          "recruiter-settings": "/recruiter/settings",
          "candidate-dashboard": "/candidate/dashboard",
          "candidate-profile": "/candidate/profile",
          "candidate-resumes": "/candidate/resumes",
          "candidate-jobs": "/candidate/jobs",
          "candidate-job-analysis": "/candidate/job-analysis",
          "candidate-saved-jobs": "/candidate/saved-jobs",
          "candidate-applications": "/candidate/applications",
          "candidate-career-gap": "/candidate/career-gap",
          "candidate-roadmap": "/candidate/roadmap",
          "candidate-resume-evolution": "/candidate/resume-evolution",
          "candidate-interview-prep": "/candidate/interview-prep",
          "candidate-notifications": "/candidate/notifications",
          "candidate-settings": "/candidate/settings",
        };
        navigate(routes[route] || dashboardForRole(user.role));
      }}
      onLogout={logout}
      AppComponent={App}
    />
  );
}

createRoot(document.getElementById("root")).render(<AppRouter />);
