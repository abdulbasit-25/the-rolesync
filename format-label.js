export function formatLabel(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/[_-]+/g, " ")
    .replace(/\b([a-z])/g, (letter) => letter.toUpperCase());
}
