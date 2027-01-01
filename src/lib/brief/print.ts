import { briefDocument } from "./document";
import type { Project } from "./schema";

const STYLES = `
  @page { size: A4; margin: 18mm; }
  body { font: 11pt/1.6 system-ui, sans-serif; color: #21172f; }
  h1 { font-size: 22pt; line-height: 1.25; margin: 0 0 6mm; padding-bottom: 4mm; border-bottom: 1px solid #ddd8e6; }
  h2 { font-size: 12.5pt; color: #6d28d9; margin: 6mm 0 1mm; break-after: avoid; }
  p { margin: 0; white-space: pre-wrap; }
  blockquote { margin: 1mm 0 0; font-size: 9.5pt; color: #6b6379; }
  ul { margin: 0; padding-left: 5mm; }
  li { break-inside: avoid; }
`;

/** Opens the print window, where the browser draws any script and can save a PDF. */
export function printBrief(
  project: Pick<Project, "title" | "brief" | "deliverables" | "questions">,
) {
  const frame = document.createElement("iframe");
  frame.title = project.title;
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;right:0;bottom:0";
  document.body.appendChild(frame);
  const page = frame.contentDocument;
  const view = frame.contentWindow;
  if (!page || !view) throw new Error("The print window could not be prepared");

  // Built as text nodes, so nothing a client wrote can run as code.
  const add = (parent: HTMLElement, tag: string, text = "") => {
    const element = page.createElement(tag);
    element.dir = "auto";
    element.textContent = text;
    parent.appendChild(element);
    return element;
  };
  page.title = project.title;
  add(page.head, "style", STYLES);
  add(page.body, "h1", project.title);
  for (const { heading, paragraph, quote, bullets } of briefDocument(project)) {
    add(page.body, "h2", heading);
    if (paragraph) add(page.body, "p", paragraph);
    if (quote) add(page.body, "blockquote", `Client: “${quote}”`);
    if (bullets) {
      const list = add(page.body, "ul");
      for (const { text, done } of bullets) {
        add(list, "li", done === undefined ? text : `${done ? "☑" : "☐"} ${text}`);
      }
    }
  }
  view.addEventListener("afterprint", () => setTimeout(() => frame.remove(), 0));
  view.focus();
  view.print();
}
