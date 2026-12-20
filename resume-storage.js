export const RESUME_STORAGE_DISCLOSURE =
  "Save this resume to your RoleSync account?\n\n" +
  "Text is extracted in your browser. If you continue, the extracted text " +
  "and file name will be sent to the RoleSync server and stored in this " +
  "career profile's resume history. The original file is not sent. You can " +
  "still use the local analyzer without saving.";

export async function saveResumeWithConsent(confirmConsent, saveToAccount) {
  if (!confirmConsent(RESUME_STORAGE_DISCLOSURE)) return false;
  await saveToAccount();
  return true;
}
