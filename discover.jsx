import React, { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Bookmark,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle,
  DollarSign,
  ExternalLink,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { buildSearchQueries } from "./career.js";
import {
  filterJobs,
  rankJobs,
  sortJobs,
} from "./ranking.js";
import { SAVED_JOB_STATUSES } from "./saved-jobs.js";
import { api } from "./api";
import "./discover.css";

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

function JobCard({
  job,
  saved,
  onSave,
  onUnsave,
  onStatus,
  onRecordExternal,
  onOpenJob,
}) {
  const record = saved.find((item) => item.job.id === job.id);
  return (
    <article className="job-card">
      <div className="job-card-top">
        <div>
          <h3>{job.title}</h3>
          {job.company && <p className="company">{job.company}</p>}
        </div>
        <span className="compatibility">{job.compatibility}% match</span>
      </div>
      <div className="job-meta">
        {job.location && (
          <span>
            <MapPin />
            {job.location}
          </span>
        )}
        {job.postingDate && (
          <span>
            <CalendarDays />
            {formatDate(job.postingDate)}
          </span>
        )}
        {job.salary && (
          <span>
            <DollarSign />
            {job.salary}
          </span>
        )}
        {job.employmentType && <span>{job.employmentType}</span>}
      </div>
      <div className="job-skills">
        {job.matchedSkills.length > 0 && (
          <div>
            <b>Matched</b>
            {job.matchedSkills.slice(0, 8).map((skill) => (
              <span className="matched" key={skill}>
                {skill}
              </span>
            ))}
          </div>
        )}
        {job.missingSkills.length > 0 && (
          <div>
            <b>Missing</b>
            {job.missingSkills.slice(0, 8).map((skill) => (
              <span className="missing" key={skill}>
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="job-explanation">
        <h4>Why you're a match</h4>
        <p>{job.whyRecommended}</p>
        <h4>How to improve</h4>
        <p>{job.improvement}</p>
        {job.eligibilityConcerns.length > 0 && (
          <p className="concern">{job.eligibilityConcerns.join(" ")}</p>
        )}
      </div>
      <div className="job-actions">
        <span>
          Source:{" "}
          {job.source === "recruiter"
            ? "RoleSync"
            : job.source === "jooble"
              ? "Jooble"
              : job.source || "Jooble"}
        </span>
        <div>
          {job.source === "recruiter" && onOpenJob && (
            <button className="outline" onClick={() => onOpenJob(job)}>
              View details
            </button>
          )}
          {job.originalUrl && (
            <>
              <a
                className="outline"
                href={job.originalUrl}
                target="_blank"
                rel="noreferrer"
              >
                Apply Now <ExternalLink />
              </a>
              <button
                className="outline"
                onClick={() => onRecordExternal(job)}
              >
                Record external application
              </button>
            </>
          )}
          <button
            className={record ? "saved" : "outline"}
            onClick={() => (record ? onUnsave(job.id) : onSave(job))}
          >
            <Bookmark fill={record ? "#fc602e" : "none"} />
            {record ? "Saved" : "Save Job"}
          </button>
          {record && (
            <label className="status">
              Status
              <select
                value={record.status}
                onChange={(event) => onStatus(job.id, event.target.value)}
              >
                {SAVED_JOB_STATUSES.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>
    </article>
  );
}

export function DiscoverJobs({
  profile,
  jobs,
  setJobs,
  savedJobs,
  onSave,
  onUnsave,
  onStatus,
  onRecordExternal,
  onOpenJob,
  storageError,
}) {
  const profileQueries = useMemo(() => buildSearchQueries(profile), [profile]);
  const [query, setQuery] = useState(profileQueries[0] || "");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [workMode, setWorkMode] = useState("Any");
  const [category, setCategory] = useState("All");
  const [experience, setExperience] = useState("Any");
  const [employment, setEmployment] = useState("Any");
  const [sourceFilter, setSourceFilter] = useState("All sources");
  const [filter, setFilter] = useState("All Jobs");
  const [sort, setSort] = useState("Best Match");
  const [view, setView] = useState("discover");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastSearch, setLastSearch] = useState(null);

  async function request(searchQuery, location) {
    const responses = await Promise.allSettled([
      api.discoverJobs(searchQuery, location),
      api.searchJobs(searchQuery, location),
    ]);
    const successful = responses
      .filter((response) => response.status === "fulfilled")
      .flatMap((response) => response.value.jobs || []);
    if (!successful.length) {
      const rejection = responses.find(
        (response) => response.status === "rejected",
      );
      throw rejection?.reason || Error("No job results were returned.");
    }
    return successful;
  }

  async function runSearch(searchQuery = query) {
    const keywords = searchQuery.trim();
    if (!keywords) {
      setError("Enter a job title or keyword.");
      return;
    }
    setLoading(true);
    setError("");
    const location = [city.trim(), country.trim()].filter(Boolean).join(", ");
    const searchLocation =
      workMode === "Remote" ? "remote" : location;
    try {
      const results = await request(keywords, searchLocation);
      const ranked = rankJobs(results, profile);
      setJobs(ranked);
      setLastSearch({ keywords, location: searchLocation });
    } catch (caught) {
      setError(caught.message || "Could not search for jobs.");
    } finally {
      setLoading(false);
    }
  }

  async function runProfileSearch() {
    const searches = profileQueries.slice(0, 3);
    if (!searches.length) {
      setError("Add a résumé with recognizable skills or job titles.");
      return;
    }
    setLoading(true);
    setError("");
    const location = [city.trim(), country.trim()].filter(Boolean).join(", ");
    try {
      const responses = await Promise.allSettled(
        searches.map((keywords) =>
          request(
            keywords,
            workMode === "Remote" ? "remote" : location,
          ),
        ),
      );
      const successful = responses
        .filter((response) => response.status === "fulfilled")
        .flatMap((response) => response.value);
      if (!successful.length) {
        const rejection = responses.find(
          (response) => response.status === "rejected",
        );
        throw rejection?.reason || Error("No job results were returned.");
      }
      setJobs(rankJobs(successful, profile));
      setLastSearch({ keywords: searches.join(" / "), location });
    } catch (caught) {
      setError(caught.message || "Could not search for jobs.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (profileQueries.length && jobs.length === 0) runProfileSearch();
    // Run once for the current résumé profile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile.rawText]);

  const visible = useMemo(() => {
    let list = filterJobs(jobs, filter);
    const text = (job) =>
      [job.title, job.description, job.location, job.category]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
    if (workMode !== "Any")
      list = list.filter((job) =>
        workMode === "Remote"
          ? job.remote
          : workMode === "Hybrid"
            ? /hybrid/i.test(text(job))
            : !job.remote && !/hybrid/i.test(text(job)),
      );
    if (category !== "All")
      list = list.filter((job) => job.category === category);
    if (experience !== "Any")
      list = list.filter((job) =>
        text(job).includes(experience.toLowerCase()),
      );
    if (employment !== "Any")
      list = list.filter(
        (job) =>
          (job.employmentType || "").toLowerCase() ===
          employment.toLowerCase(),
      );
    if (sourceFilter === "Jooble")
      list = list.filter((job) => job.source === "jooble");
    if (sourceFilter === "RoleSync")
      list = list.filter((job) => job.source === "recruiter");
    if (city.trim())
      list = list.filter((job) =>
        (job.location || "").toLowerCase().includes(city.trim().toLowerCase()),
      );
    if (country.trim())
      list = list.filter((job) =>
        (job.location || "").toLowerCase().includes(country.trim().toLowerCase()),
      );
    return sortJobs(list, sort);
  }, [
    jobs,
    filter,
    workMode,
    category,
    experience,
    employment,
    sourceFilter,
    city,
    country,
    sort,
  ]);

  const savedView = savedJobs.map((record) => record.job);

  return (
    <div className="discover">
      <section className="discover-head">
        <div>
          <h1>
            Discover jobs<span>.</span>
          </h1>
          <p>
            Find Jooble listings and compare them with your résumé.
          </p>
        </div>
        <div className="discover-tabs">
          <button
            className={view === "discover" ? "active" : ""}
            onClick={() => setView("discover")}
          >
            <Search /> Discover
          </button>
          <button
            className={view === "saved" ? "active" : ""}
            onClick={() => setView("saved")}
          >
            <Bookmark /> Saved ({savedJobs.length})
          </button>
        </div>
      </section>

      {view === "discover" && (
        <>
          <section className="card search-panel">
            <div className="search-row">
              <label>
                <span>Job title or keywords</span>
                <div>
                  <Search />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="e.g. React developer"
                  />
                </div>
              </label>
              <label>
                <span>Country</span>
                <input
                  value={country}
                  onChange={(event) => setCountry(event.target.value)}
                  placeholder="Country"
                />
              </label>
              <label>
                <span>City</span>
                <input
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  placeholder="City"
                />
              </label>
              <button
                className="primary"
                disabled={loading}
                onClick={() => runSearch()}
              >
                {loading ? <LoaderCircle className="spin" /> : <Search />}
                Search
              </button>
            </div>
            <div className="filter-row">
              <label>
                Work mode
                <select
                  value={workMode}
                  onChange={(event) => setWorkMode(event.target.value)}
                >
                  {["Any", "Remote", "Hybrid", "On-site"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label>
                Job category
                <select
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  {[
                    "All",
                    "Frontend",
                    "Backend",
                    "Full Stack",
                    "AI / Data",
                    "DevOps / Cloud",
                    "Mobile",
                    "QA / Testing",
                    "Product / Project",
                    "General",
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label>
                Experience
                <select
                  value={experience}
                  onChange={(event) => setExperience(event.target.value)}
                >
                  {["Any", "Junior", "Entry level", "Senior"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label>
                Employment type
                <select
                  value={employment}
                  onChange={(event) => setEmployment(event.target.value)}
                >
                  {["Any", "Full-time", "Part-time", "Contract", "Temporary"].map(
                    (value) => <option key={value}>{value}</option>,
                  )}
                </select>
              </label>
              <label>
                Source
                <select
                  value={sourceFilter}
                  onChange={(event) => setSourceFilter(event.target.value)}
                >
                  {["All sources", "RoleSync", "Jooble"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
            {profileQueries.length > 0 && (
              <div className="profile-searches">
                <span>Suggested from your résumé:</span>
                {profileQueries.slice(0, 5).map((item) => (
                  <button
                    key={item}
                    onClick={() => {
                      setQuery(item);
                      runSearch(item);
                    }}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </section>

          <div className="result-toolbar">
            <div>
              <b>{visible.length}</b> opportunities
              {lastSearch && (
                <small>
                  {" "}
                  {" "}
                  {lastSearch.keywords}
                  {lastSearch.location ? " in " + lastSearch.location : ""}
                </small>
              )}
            </div>
            <div>
              <label>
                <SlidersHorizontal />
                <select value={filter} onChange={(event) => setFilter(event.target.value)}>
                  {[
                    "All Jobs",
                    "Strong Matches",
                    "Good Matches",
                    "Entry Level",
                    "Internships",
                    "Remote",
                  ].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
              <label>
                Sort
                <select value={sort} onChange={(event) => setSort(event.target.value)}>
                  {["Best Match", "Most Recent", "Job Title"].map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {(error || storageError) && (
            <div className="api-error" role="alert">
              <AlertCircle />
              <div>
                <b>Job search unavailable</b>
                <p>{error || storageError}</p>
              </div>
              <button onClick={() => runSearch()}>
                <RefreshCw /> Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="job-grid">
              {[1, 2, 3].map((item) => (
                <div className="job-skeleton" key={item} />
              ))}
            </div>
          ) : visible.length ? (
            <div className="job-grid">
              {visible.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  saved={savedJobs}
                  onSave={onSave}
                  onUnsave={onUnsave}
                  onStatus={onStatus}
                  onRecordExternal={onRecordExternal}
                  onOpenJob={onOpenJob}
                />
              ))}
            </div>
          ) : (
            <div className="card discover-empty">
              <BriefcaseBusiness />
              <h2>No matching opportunities</h2>
              <p>
                Try a broader query, remove a filter, or add a résumé to generate
                better search terms.
              </p>
              <button className="outline" onClick={() => runProfileSearch()}>
                <RefreshCw /> Search profile
              </button>
            </div>
          )}
        </>
      )}

      {view === "saved" && (
        <section>
          {savedView.length ? (
            <div className="job-grid">
              {savedView.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  saved={savedJobs}
                  onSave={onSave}
                  onUnsave={onUnsave}
                  onStatus={onStatus}
                  onRecordExternal={onRecordExternal}
                  onOpenJob={onOpenJob}
                />
              ))}
            </div>
          ) : (
            <div className="card discover-empty">
              <CheckCircle />
              <h2>No saved jobs yet</h2>
              <p>Save opportunities from Discover to track them here.</p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
