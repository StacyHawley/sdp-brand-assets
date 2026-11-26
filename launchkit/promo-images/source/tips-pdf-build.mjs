// Rebuilds the last page of the 100 Business Tips PDF with current LaunchKit
// pricing, then swaps it into a copy of the original (pages 1-7 untouched).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire("/Users/stacy/Stacys Digital Playground/Social and Video/sdp-video/package.json");
const { chromium } = require("playwright");
const { PDFDocument } = await import("pdf-lib");

const DIR = path.dirname(new URL(import.meta.url).pathname);
const SRC = "/Volumes/D/Chrome Downloads/100_Business_Tips_LaunchKit--3--2026-03-06-02-23-29.pdf";
const OUT = "/Users/stacy/Stacys Digital Playground/Social and Video/sdp-brand-assets/launchkit/100_Business_Tips_LaunchKit.pdf";

// Letter size, matched to the original: near-black body, pink rule, dark footer band.
const html = `<!doctype html><html><head><style>
@page { size: 8.5in 11in; margin: 0; }
* { margin:0; padding:0; box-sizing:border-box; }
html, body { width:8.5in; height:11in; }
body { background:#08080d; font-family: Helvetica, Arial, sans-serif; color:#fff; position:relative; }
.wrap { position:absolute; top:2.05in; left:0.9in; right:0.9in; text-align:center; }
h1 { color:#D4A0FF; font-size:22pt; white-space:nowrap; font-weight:700; margin-bottom:0.27in; }
p { font-size:13pt; line-height:1.6; margin-bottom:0.2in; }
.url { color:#D4A0FF; font-size:14.5pt; font-weight:700; margin-top:0.38in; }
.site { font-size:13pt; margin-top:0.08in; }
.rule { position:absolute; left:0; right:0; top:10.1in; height:0.11in; background:#F7B5D6; }
.band { position:absolute; left:0; right:0; top:10.21in; bottom:0; background:#17131f; }
</style></head><body>
<div class="wrap">
  <h1>You've got the tips. Now build the plan.</h1>
  <p>These hundred tips are the what. LaunchKit is the how: a 20-chapter interactive course that walks you through starting a business, one step at a time, with honest AI feedback on your answers as you go.</p>
  <p>Chapter 1 is free, so you can feel the coaching on your own idea first. When you're ready for the rest, one $29 payment unlocks all 20 chapters, feedback on every answer, and your finished business plan. Lifetime access, no subscription.</p>
  <div class="url">launchkit.stacysdigitalplayground.com</div>
  <div class="site">Stacy's Digital Playground &middot; stacysdigitalplayground.com</div>
</div>
<div class="rule"></div><div class="band"></div>
</body></html>`;

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
await page.setContent(html);
const newLast = await page.pdf({ width: "8.5in", height: "11in", printBackground: true });
await page.close();

// Preview PNG so the page can be checked visually.
const shot = await browser.newPage({ viewport: { width: 816, height: 1056 } });
await shot.setContent(html);
await shot.screenshot({ path: path.join(DIR, "last-page-preview.png") });
await browser.close();

const orig = await PDFDocument.load(fs.readFileSync(SRC));
const repl = await PDFDocument.load(newLast);
const out = await PDFDocument.create();
const keep = await out.copyPages(orig, orig.getPageIndices().slice(0, -1));
keep.forEach((p) => out.addPage(p));
const [last] = await out.copyPages(repl, [0]);
out.addPage(last);
out.setTitle("100 Business Tips for First-Time Entrepreneurs");
out.setAuthor("Stacy's Digital Playground");
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, await out.save());
console.log("pages", out.getPageCount(), "->", OUT);
