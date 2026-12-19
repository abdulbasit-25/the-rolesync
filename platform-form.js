export const EMPTY_JOB_FORM = Object.freeze({
  title: "",
  location: "",
  description: "",
  required_skills: "",
  employment_type: "full_time",
  experience_level: "any",
  salary: "",
  application_url: "",
  status: "published",
});

export function resetJobForm() {
  return { ...EMPTY_JOB_FORM };
}

export function buildJobPayload(form) {
  return {
    title: form.title.trim(),
    location: form.location.trim(),
    description: form.description.trim(),
    required_skills: form.required_skills
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean),
    employment_type: form.employment_type,
    experience_level: form.experience_level,
    salary: form.salary.trim() || null,
    application_url: form.application_url.trim() || null,
    status: form.status,
  };
}

export function safeResetForm(form) {
  if (form && typeof form.reset === "function") form.reset();
}
