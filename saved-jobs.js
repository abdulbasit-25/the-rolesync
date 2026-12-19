export const SAVED_JOB_STATUSES = [
  "Saved",
  "Planning to Apply",
  "Applied",
  "Interview",
  "Rejected",
  "Offer",
];

export function createSavedJobsStore(storage) {
  const key = "cmSavedJobs";
  function load() {
    const raw = storage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw Error("Saved jobs data is invalid.");
    return parsed;
  }
  function write(records) {
    storage.setItem(key, JSON.stringify(records));
  }
  function save(job) {
    const records = load();
    const existing = records.find((record) => record.job.id === job.id);
    const record = {
      job,
      status: existing?.status || "Saved",
      savedAt: existing?.savedAt || new Date().toISOString(),
    };
    write([
      record,
      ...records.filter((item) => item.job.id !== job.id),
    ]);
    return record;
  }
  function unsave(jobId) {
    write(load().filter((record) => record.job.id !== jobId));
  }
  function setStatus(jobId, status) {
    if (!SAVED_JOB_STATUSES.includes(status))
      throw Error("Unsupported application status.");
    const records = load();
    const record = records.find((item) => item.job.id === jobId);
    if (!record) throw Error("Saved job was not found.");
    record.status = status;
    write(records);
    return record;
  }
  return { load, save, unsave, setStatus };
}

export function loadSavedJobs(storage) {
  return createSavedJobsStore(storage).load();
}
