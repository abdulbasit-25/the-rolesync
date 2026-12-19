export const SKILL_TERMS = [
  "Python",
  "Java",
  "C++",
  "C#",
  "SQL",
  "NoSQL",
  "AWS",
  "Azure",
  "GCP",
  "Docker",
  "Kubernetes",
  "React",
  "Node.js",
  "Django",
  "Flask",
  "FastAPI",
  "TensorFlow",
  "PyTorch",
  "Keras",
  "Spark",
  "Hadoop",
  "Kafka",
  "Redis",
  "MongoDB",
  "PostgreSQL",
  "MySQL",
  "Oracle",
  "Git",
  "Linux",
  "REST",
  "GraphQL",
  "Microservices",
  "Agile",
  "Scrum",
  "Machine Learning",
  "Deep Learning",
  "NLP",
  "LLM",
  "CI/CD",
  "Terraform",
  "Jenkins",
  "JavaScript",
  "TypeScript",
  "HTML",
  "CSS",
  "Figma",
  "UX",
  "UI",
  "Excel",
  "Power BI",
  "Tableau",
  "Salesforce",
  "Marketing",
  "SEO",
  "Communication",
  "Leadership",
  "Project management",
  "Data analysis",
  "Accounting",
  "Sales",
  "Customer service",
  "Adobe Illustrator",
  "Photoshop",
  "Product design",
  "User research",
  "Prototyping",
  "Wireframing",
];

const LANGUAGE_TERMS = new Set([
  "Python",
  "Java",
  "C++",
  "C#",
  "SQL",
  "JavaScript",
  "TypeScript",
  "HTML",
  "CSS",
]);

const FRAMEWORK_TERMS = new Set([
  "React",
  "Node.js",
  "Django",
  "Flask",
  "FastAPI",
  "TensorFlow",
  "PyTorch",
  "Keras",
  "Spark",
  "Hadoop",
  "Kafka",
  "Redis",
  "MongoDB",
  "PostgreSQL",
  "MySQL",
  "Oracle",
]);

const SECTION_HEADINGS = [
  "experience",
  "work experience",
  "employment",
  "professional experience",
  "education",
  "academic background",
  "projects",
  "project experience",
  "certifications",
  "certificates",
  "skills",
  "technical skills",
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function termPattern(term) {
  const escaped = escapeRegExp(term.toLowerCase());
  if (term === "Node.js") return "node(?:\\.js|js)?";
  if (term === "PostgreSQL") return "postgres(?:ql)?";
  if (term === "React") return "react(?:\\.js|js)?";
  return escaped;
}

export function extractSkills(text = "") {
  return SKILL_TERMS.filter((term) =>
    new RegExp(
      "(^|[^a-z0-9])" + termPattern(term) + "(?![a-z0-9])",
      "i",
    ).test(text),
  );
}

function normalizeLines(text) {
  return text
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function sectionLines(lines, headings) {
  const headingPattern = new RegExp(
    "^(" + headings.map(escapeRegExp).join("|") + ")\\s*:?[\\s-]*$",
    "i",
  );
  const inlineHeading = new RegExp(
    "^(" + headings.map(escapeRegExp).join("|") + ")\\s*:\\s*(.+)$",
    "i",
  );
  const start = lines.findIndex(
    (line) => headingPattern.test(line) || inlineHeading.test(line),
  );
  if (start < 0) return [];
  const result = [];
  const inline = lines[start].match(inlineHeading);
  if (inline) result.push(inline[2]);
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (
      SECTION_HEADINGS.some((heading) =>
        new RegExp(
          "^" + escapeRegExp(heading) + "\\s*:?[\\s-]*$",
          "i",
        ).test(line),
      )
    )
      break;
    result.push(line);
  }
  return result;
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function extractTitles(text) {
  const pattern =
    /\b((?:junior|senior|lead|staff|principal|associate|entry[- ]level)?\s*(?:software|frontend|front-end|backend|back-end|full[- ]stack|data|machine learning|devops|cloud|product|web|mobile|python|java|javascript|react|node\.js)?\s*(?:developer|engineer|analyst|architect|manager|scientist|designer|consultant))\b/gi;
  return unique(
    [...text.matchAll(pattern)].map((match) =>
      match[1].replace(/\s+/g, " ").trim().replace(/\b\w/g, (c) => c.toUpperCase()),
    ),
  );
}

function extractExperienceYears(text) {
  const matches = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(?:\+)?\s*(?:years?|yrs?)\b/gi)];
  return matches.length
    ? Math.max(...matches.map((match) => Number(match[1])))
    : null;
}

function inferExperienceLevel(text, years) {
  const lower = text.toLowerCase();
  if (/intern(ship)?|student/.test(lower)) return "Internship / student";
  if (/senior|lead|staff|principal/.test(lower)) return "Senior";
  if (/junior|entry[- ]level/.test(lower)) return "Entry level";
  if (years !== null) {
    if (years >= 7) return "Senior";
    if (years >= 3) return "Mid level";
    return "Entry level";
  }
  return "Not specified";
}

export function extractCareerProfile(text = "") {
  const lines = normalizeLines(text);
  const skills = extractSkills(text);
  const experienceLines = sectionLines(lines, [
    "experience",
    "work experience",
    "employment",
    "professional experience",
  ]);
  const educationLines = sectionLines(lines, [
    "education",
    "academic background",
  ]);
  const projectLines = sectionLines(lines, [
    "projects",
    "project experience",
  ]);
  const certificationLines = sectionLines(lines, [
    "certifications",
    "certificates",
  ]);
  const skillLines = sectionLines(lines, ["skills", "technical skills"]);
  const skillText = skillLines.join("\n");
  const projectText = projectLines.join("\n");
  const demonstratedText = [...experienceLines, ...projectLines].join("\n");
  const demonstratedSkills = extractSkills(demonstratedText);
  const explicitSkills = extractSkills(skillText);
  const experienceYears = extractExperienceYears(text);

  return {
    rawText: text,
    technicalSkills: skills,
    programmingLanguages: skills.filter((skill) => LANGUAGE_TERMS.has(skill)),
    frameworks: skills.filter((skill) => FRAMEWORK_TERMS.has(skill)),
    explicitSkills: unique([...explicitSkills, ...skills.filter((skill) => skillText.includes(skill))]),
    demonstratedSkills,
    education: educationLines,
    workExperience: experienceLines,
    internships: lines.filter((line) => /\bintern(ship)?\b/i.test(line)),
    projects: projectLines,
    certifications: certificationLines,
    experienceLevel: inferExperienceLevel(text, experienceYears),
    experienceYears,
    potentialTitles: extractTitles(text),
    projectText,
  };
}

export function buildSearchQueries(profile) {
  const titles = profile.potentialTitles || [];
  const skills = profile.technicalSkills || [];
  const queries = titles.slice(0, 3);
  for (const skill of skills.slice(0, 4)) {
    if (queries.length >= 5) break;
    queries.push(skill + " Developer");
  }
  return unique(queries);
}
