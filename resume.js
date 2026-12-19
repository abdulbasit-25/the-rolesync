export async function extractResumeFile(file) {
  if (file.size > 5242880) throw Error("Choose a file under 5 MB.");
  if (/\.txt$/i.test(file.name)) return file.text();
  if (!/\.pdf$/i.test(file.name))
    throw Error("Please choose a PDF or TXT file.");
  const pdf = await import("pdfjs-dist");
  pdf.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const document = await pdf.getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
  }).promise;
  const lines = [];
  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      lines.push(content.items.map((item) => item.str).join(" "));
    }
  } finally {
    await document.destroy();
  }
  return lines.join("\n");
}
