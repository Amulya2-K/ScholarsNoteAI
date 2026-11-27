import fs from "fs";
import JSZip from "jszip";
// Import the library file directly. The package's index.js has a
// "debug mode" that tries to read a bundled test PDF when it is loaded
// from an ES module, which throws ENOENT.
import pdfParse from "pdf-parse/lib/pdf-parse.js";

/**
 * Extract text page-by-page from an uploaded PDF.
 * Throws if the file cannot be read or has no extractable text
 * (e.g. a scanned PDF) instead of inventing placeholder content.
 */
export async function extractPdfPages(filePath) {
  const dataBuffer = fs.readFileSync(filePath);

  const pageTexts = [];
  const options = {
    pagerender: async function (pageData) {
      const textContent = await pageData.getTextContent();
      let lastY;
      let text = "";
      for (const item of textContent.items) {
        if (lastY === undefined || lastY === item.transform[5]) {
          text += item.str + " ";
        } else {
          text += "\n" + item.str + " ";
        }
        lastY = item.transform[5];
      }
      pageTexts.push(text.trim());
      return text;
    },
  };

  let pdfData;
  try {
    pdfData = await pdfParse(dataBuffer, options);
  } catch (error) {
    throw new Error(`Could not read this PDF (${error.message}).`);
  }

  const pages = pageTexts.length
    ? pageTexts
    : (pdfData.text || "").split(/\f/).map((t) => t.trim());

  const result = pages.map((text, idx) => ({
    pageNumber: idx + 1,
    text: text || "",
  }));

  if (!result.some((p) => p.text.length > 0)) {
    throw new Error(
      "No selectable text found in this PDF. It may be a scanned document; please upload a text-based PDF."
    );
  }

  return result;
}

function decodeXml(s) {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&amp;/g, "&");
}

/**
 * Extract text from a .pptx (a zip of XML files) and group slides in
 * pairs, so each "page" is two slides as the UI promises.
 */
export async function extractPptxPages(filePath, slidesPerPage = 2) {
  let zip;
  try {
    zip = await JSZip.loadAsync(fs.readFileSync(filePath));
  } catch {
    throw new Error(
      "Could not open this presentation. Please upload a .pptx file (legacy .ppt is not supported)."
    );
  }

  const slideFiles = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort(
      (a, b) =>
        Number(a.match(/slide(\d+)\.xml/)[1]) -
        Number(b.match(/slide(\d+)\.xml/)[1])
    );

  if (slideFiles.length === 0) {
    throw new Error("No slides found in this presentation.");
  }

  const slideTexts = [];
  for (const name of slideFiles) {
    const xml = await zip.files[name].async("string");
    // one text paragraph per <a:p>, text runs are <a:t>
    const paragraphs = [...xml.matchAll(/<a:p[ >][\s\S]*?<\/a:p>/g)].map((m) =>
      [...m[0].matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)]
        .map((t) => decodeXml(t[1]))
        .join("")
        .trim()
    );
    slideTexts.push(paragraphs.filter(Boolean).join("\n"));
  }

  const pages = [];
  for (let i = 0; i < slideTexts.length; i += slidesPerPage) {
    const text = slideTexts
      .slice(i, i + slidesPerPage)
      .map((t, k) => `--- Slide ${i + k + 1} ---\n${t}`)
      .join("\n\n")
      .trim();
    pages.push({ pageNumber: Math.floor(i / slidesPerPage) + 1, text });
  }

  if (!pages.some((p) => p.text.replace(/--- Slide \d+ ---/g, "").trim())) {
    throw new Error("These slides contain no extractable text.");
  }

  return pages;
}
