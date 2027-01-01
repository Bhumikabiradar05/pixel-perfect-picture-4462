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

type Style = { font: PDFFont; size: number; color: ReturnType<typeof rgb>; leading: number };

async function loadFont(name: string) {
  const response = await fetch(`/fonts/${name}.ttf`);
  if (!response.ok) throw new Error(`Font ${name} could not be loaded`);
  return response.arrayBuffer();
}

/**
 * Builds the brief as an A4 PDF, or returns null when it is written in a script
 * the PDF fonts can't draw. Scripts such as Hindi also need letter shaping that
 * pdf-lib lacks, so those briefs go through `printBrief` instead.
 */
export async function briefPdf(
  project: Pick<Project, "title" | "brief" | "deliverables" | "questions">,
  fetchFont: (name: string) => Promise<ArrayBuffer | Uint8Array> = loadFont,
): Promise<Uint8Array<ArrayBuffer> | null> {
  const sections = briefDocument(project);
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(project.title);
  pdf.setCreator("BriefReady");

  // Embedded whole: fontkit's subsetting drops most letters from these fonts.
  const embed = async (name: string) => pdf.embedFont(await fetchFont(name));
  const [regular, bold] = await Promise.all([embed("NotoSans-Regular"), embed("NotoSans-Bold")]);

  const covered = new Set(regular.getCharacterSet());
  const draws = (char: string) => covered.has(char.codePointAt(0) ?? 0);
  const written = JSON.stringify([project.title, sections]).normalize("NFC");
  if ([...written].some((char) => /[\p{L}\p{M}\p{N}]/u.test(char) && !draws(char))) return null;
  /** Leaves out symbols the font lacks, such as emoji. */
  const drawable = (text: string) => [...text.normalize("NFC")].filter(draws).join("");

  const widthOf = (text: string, style: Style) => style.font.widthOfTextAtSize(text, style.size);

  const wrap = (text: string, style: Style, width: number) => {
    const lines: string[] = [];
    for (const paragraph of text.split(/\n+/)) {
      let current = "";
      for (let word of drawable(paragraph.replace(/\s+/g, " ")).split(" ").filter(Boolean)) {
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

  const title: Style = { font: bold, size: 22, color: INK, leading: 29 };
  const heading: Style = { font: bold, size: 12.5, color: PURPLE, leading: 18 };
  const body: Style = { font: regular, size: 10.5, color: INK, leading: 16 };
  const small: Style = { font: regular, size: 9, color: SOFT, leading: 13.5 };

  let page: PDFPage = pdf.addPage([PAGE.width, PAGE.height]);
  let y = PAGE.height - PAGE.margin;
  const ensure = (height: number) => {
    if (y - height >= PAGE.margin + 16) return;
    page = pdf.addPage([PAGE.width, PAGE.height]);
    y = PAGE.height - PAGE.margin;
  };
  const write = (text: string, style: Style, indent = 0, onFirstLine?: () => void) => {
    wrap(text, style, CONTENT_WIDTH - indent).forEach((line, i) => {
      ensure(style.leading);
      y -= style.leading;
      if (i === 0) onFirstLine?.();
      page.drawText(line, {
        x: PAGE.margin + indent,
        y,
        size: style.size,
        font: style.font,
        color: style.color,
      });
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
  pages.forEach((p, i) => {
    const label = `${i + 1} / ${pages.length}`;
    p.drawText("BriefReady", { x: PAGE.margin, y: 32, size: 8, font: bold, color: PURPLE });
    p.drawText(label, {
      x: PAGE.width - PAGE.margin - bold.widthOfTextAtSize(label, 8),
      y: 32,
      size: 8,
      font: bold,
      color: SOFT,
    });
  });

  return new Uint8Array(await pdf.save());
}
