// fontkit shapes Devanagari with generators that expect this global.
import "regenerator-runtime/runtime";

import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";

import { briefDocument } from "./document";
import type { Project } from "./schema";

const PAGE = { width: 595.28, height: 841.89, margin: 56 };
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;
const INK = rgb(0.13, 0.09, 0.2);
const SOFT = rgb(0.42, 0.39, 0.48);
const PURPLE = rgb(0.43, 0.16, 0.82);
const LINE = rgb(0.88, 0.86, 0.91);

type Face = { font: PDFFont; has: (char: string) => boolean };
type Style = { faces: Face[]; size: number; color: ReturnType<typeof rgb>; leading: number };

async function loadFont(name: string) {
  const response = await fetch(`/fonts/${name}.ttf`);
  if (!response.ok) throw new Error(`Font ${name} could not be loaded`);
  return response.arrayBuffer();
}

const DEVANAGARI = /[\u0900-\u097F]/;

/** Builds the brief as an A4 PDF. `skipped` is true when some letters have no font here. */
export async function briefPdf(
  project: Pick<Project, "title" | "brief" | "deliverables" | "questions">,
  fetchFont: (name: string) => Promise<ArrayBuffer | Uint8Array> = loadFont,
): Promise<{ bytes: Uint8Array<ArrayBuffer>; skipped: boolean }> {
  const sections = briefDocument(project);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(project.title);
  pdf.setCreator("BriefReady");

  const needsDevanagari = DEVANAGARI.test(JSON.stringify([project.title, sections]));
  const load = async (weight: "Regular" | "Bold"): Promise<Face[]> => {
    const names = [`NotoSans-${weight}`];
    if (needsDevanagari) names.push(`NotoSansDevanagari-${weight}`);
    return Promise.all(
      names.map(async (name) => {
        const font = await pdf.embedFont(await fetchFont(name), { subset: true });
        const covered = new Set(font.getCharacterSet());
        return { font, has: (char: string) => covered.has(char.codePointAt(0) ?? 0) };
      }),
    );
  };
  const [regular, bold] = await Promise.all([load("Regular"), load("Bold")]);

  let skipped = false;

  /** Splits text into runs that one font can draw, leaving out what none can. */
  const runs = (text: string, faces: Face[]) => {
    const result: { font: PDFFont; text: string }[] = [];
    for (const char of text) {
      const last = result.at(-1);
      // Keep spaces and joiners inside the current run so words shape correctly.
      const face =
        faces.find((f) => f.font === last?.font && f.has(char)) ?? faces.find((f) => f.has(char));
      if (!face) {
        if (/\p{L}/u.test(char)) skipped = true;
        continue;
      }
      if (last && last.font === face.font) last.text += char;
      else result.push({ font: face.font, text: char });
    }
    return result;
  };
  const widthOf = (text: string, style: Style) =>
    runs(text, style.faces).reduce((w, r) => w + r.font.widthOfTextAtSize(r.text, style.size), 0);

  const wrap = (text: string, style: Style, width: number) => {
    const lines: string[] = [];
    for (const paragraph of text.split(/\n+/)) {
      let current = "";
      for (let word of paragraph.split(/\s+/).filter(Boolean)) {
        const candidate = current ? `${current} ${word}` : word;
        if (widthOf(candidate, style) <= width) {
          current = candidate;
          continue;
        }
        if (current) lines.push(current);
        // A single word wider than the column, such as a long link, breaks anywhere.
        while (widthOf(word, style) > width) {
          const chars = [...word];
          let fits = chars.length - 1;
          while (fits > 1 && widthOf(chars.slice(0, fits).join(""), style) > width) fits--;
          lines.push(chars.slice(0, fits).join(""));
          word = chars.slice(fits).join("");
        }
        current = word;
      }
      if (current) lines.push(current);
    }
    return lines;
  };

  const title: Style = { faces: bold, size: 22, color: INK, leading: 29 };
  const heading: Style = { faces: bold, size: 12.5, color: PURPLE, leading: 18 };
  const body: Style = { faces: regular, size: 10.5, color: INK, leading: 16 };
  const small: Style = { faces: regular, size: 9, color: SOFT, leading: 13.5 };

  let page: PDFPage = pdf.addPage([PAGE.width, PAGE.height]);
  let y = PAGE.height - PAGE.margin;
  const ensure = (height: number) => {
    if (y - height >= PAGE.margin + 16) return;
    page = pdf.addPage([PAGE.width, PAGE.height]);
    y = PAGE.height - PAGE.margin;
  };
  const drawLine = (text: string, style: Style, x: number) => {
    let cursor = x;
    for (const run of runs(text, style.faces)) {
      page.drawText(run.text, {
        x: cursor,
        y,
        size: style.size,
        font: run.font,
        color: style.color,
      });
      cursor += run.font.widthOfTextAtSize(run.text, style.size);
    }
  };
  const write = (text: string, style: Style, indent = 0, onFirstLine?: () => void) => {
    wrap(text, style, CONTENT_WIDTH - indent).forEach((line, i) => {
      ensure(style.leading);
      y -= style.leading;
      if (i === 0) onFirstLine?.();
      drawLine(line, style, PAGE.margin + indent);
    });
  };

  page.drawRectangle({ x: 0, y: PAGE.height - 8, width: PAGE.width, height: 8, color: PURPLE });
  write("Project brief", small);
  y -= 2;
  write(project.title, title);
  y -= 12;
  page.drawLine({
    start: { x: PAGE.margin, y },
    end: { x: PAGE.width - PAGE.margin, y },
    thickness: 0.8,
    color: LINE,
  });

  for (const section of sections) {
    y -= 16;
    // Keep a heading together with the first lines under it.
    ensure(heading.leading + body.leading * 2);
    write(section.heading, heading);
    y -= 2;
    if (section.paragraph) write(section.paragraph, body);
    if (section.quote) {
      y -= 2;
      write(`Client: “${section.quote.replace(/\s+/g, " ")}”`, small);
    }
    for (const { text, done } of section.bullets ?? []) {
      write(text, body, 16, () => {
        const x = PAGE.margin + 2;
        if (done === undefined) {
          page.drawCircle({ x: x + 2, y: y + 3.6, size: 1.7, color: PURPLE });
          return;
        }
        page.drawRectangle({
          x,
          y: y - 0.5,
          width: 8,
          height: 8,
          borderColor: PURPLE,
          borderWidth: 0.9,
          ...(done ? { color: PURPLE } : {}),
        });
        if (done) {
          const tick = { thickness: 1.1, color: rgb(1, 1, 1) };
          page.drawLine({
            start: { x: x + 1.8, y: y + 3.4 },
            end: { x: x + 3.4, y: y + 1.7 },
            ...tick,
          });
          page.drawLine({
            start: { x: x + 3.4, y: y + 1.7 },
            end: { x: x + 6.4, y: y + 5.6 },
            ...tick,
          });
        }
      });
      y -= 2.5;
    }
  }

  const pages = pdf.getPages();
  const footer = bold[0]?.font;
  pages.forEach((p, i) => {
    if (!footer) return;
    const label = `${i + 1} / ${pages.length}`;
    p.drawText("BriefReady", { x: PAGE.margin, y: 32, size: 8, font: footer, color: PURPLE });
    p.drawText(label, {
      x: PAGE.width - PAGE.margin - footer.widthOfTextAtSize(label, 8),
      y: 32,
      size: 8,
      font: footer,
      color: SOFT,
    });
  });

  return { bytes: new Uint8Array(await pdf.save()), skipped };
}
