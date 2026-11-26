// Composes promo images from the captured screens. Output: ./final/*.png
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire("/Users/stacy/Stacys Digital Playground/Social and Video/sdp-video/package.json");
const { chromium } = require("playwright");

const DIR = path.dirname(new URL(import.meta.url).pathname);
const SHOTS = path.join(DIR, "shots");
const FINAL = path.join(DIR, "final");
fs.mkdirSync(FINAL, { recursive: true });

const img = (f) => "data:image/png;base64," + fs.readFileSync(f).toString("base64");
const S = (n) => img(path.join(SHOTS, n + ".png"));
const ICON = img("/Users/stacy/Stacys Digital Playground/Social and Video/sdp-brand-assets/launchkit/launchkit-logo-final/PNG/icon-fullcolor-transparent.png");
const LOCKUP = img("/Users/stacy/Stacys Digital Playground/Social and Video/sdp-brand-assets/launchkit/launchkit-logo-final/PNG/primary-dark-transparent.png");

const BASE_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Nunito:wght@600;700;800;900&display=swap');
*{box-sizing:border-box;margin:0;padding:0}
body{background:#08080F;font-family:Nunito,sans-serif;color:#EDE8F0;overflow:hidden}
.canvas{position:relative;overflow:hidden;background:
  radial-gradient(60% 40% at 85% 8%, rgba(212,160,255,.28), transparent 70%),
  radial-gradient(70% 45% at 5% 95%, rgba(137,51,92,.55), transparent 70%),
  radial-gradient(50% 30% at 50% 60%, rgba(247,181,214,.10), transparent 70%),
  #08080F}
.grain{position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.035) 1px,transparent 1px);background-size:6px 6px;pointer-events:none}
h1{font-family:'Playfair Display',serif;font-weight:900;letter-spacing:-.01em;line-height:1.02;color:#fff}
h1 em{font-style:normal;background:linear-gradient(90deg,#F7B5D6,#D4A0FF);-webkit-background-clip:text;background-clip:text;color:transparent}
.sub{color:#C8BFD0;font-weight:700;line-height:1.35}
.kicker{font-weight:900;letter-spacing:.22em;text-transform:uppercase;color:#F7B5D6}
.phone{position:absolute;background:#0b0b12;border-radius:var(--r);padding:var(--b);
  box-shadow:0 0 0 2px rgba(247,181,214,.28), 0 40px 120px rgba(0,0,0,.65), 0 0 140px rgba(212,160,255,.18)}
.screen{border-radius:calc(var(--r) - var(--b));overflow:hidden;background:#0d0b14}
.phone img{display:block;width:100%}
.status{height:calc(var(--w)*.115);display:flex;align-items:center;justify-content:space-between;padding:calc(var(--w)*.02) calc(var(--w)*.085) 0;
  color:#fff;font-weight:800;font-size:calc(var(--w)*.04);font-family:-apple-system,'SF Pro Text',Nunito,sans-serif}
.status i{display:inline-block;background:#fff;border-radius:2px;margin-left:calc(var(--w)*.012)}
.phone::after{content:"";position:absolute;top:calc(var(--b) + var(--w)*.025);left:50%;transform:translateX(-50%);
  width:calc(var(--w)*.28);height:calc(var(--w)*.075);background:#000;border-radius:999px}
.pill{display:inline-flex;align-items:center;gap:.5em;border-radius:999px;font-weight:900;
  background:linear-gradient(135deg,#89335C,#D4A0FF);color:#fff;box-shadow:0 10px 40px rgba(247,181,214,.3)}
`;

function phone({ shot, w, x, y, rot = 0, z = 1 }) {
  const b = Math.round(w * 0.035), r = Math.round(w * 0.16);
  return `<div class="phone" style="--w:${w}px;--b:${b}px;--r:${r}px;width:${w}px;left:${x}px;top:${y}px;transform:rotate(${rot}deg);z-index:${z}"><div class="screen"><div class="status"><span>9:41</span><span><i style="width:${w*.012}px;height:${w*.018}px"></i><i style="width:${w*.012}px;height:${w*.026}px"></i><i style="width:${w*.012}px;height:${w*.034}px"></i><i style="width:${w*.06}px;height:${w*.028}px;border-radius:${w*.008}px;margin-left:${w*.025}px"></i></span></div><img src="${S(shot)}"></div></div>`;
}

// ---------- App Store style posters 1290 x 2796 ----------
const POSTERS = [
  { file: "01-roadmap", shot: "hub", kicker: "20 guided chapters", h: "From idea to a <em>real business plan</em>", sub: "A step-by-step path that shows exactly where you are and what comes next." },
  { file: "02-coaching", shot: "feedback", kicker: "AI mentor feedback", h: "Honest coaching on <em>your</em> answers", sub: "Every answer is scored 1 to 5 with feedback specific to your business." },
  { file: "03-tasks", shot: "tasks", kicker: "Your running to-do list", h: "Know what to do <em>Monday morning</em>", sub: "Real-world tasks are spotted as you go and sorted by when they matter." },
  { file: "04-lessons", shot: "read", kicker: "Short, plain-language lessons", h: "No jargon. <em>No blank page.</em>", sub: "Skim the lesson, then apply it straight to your own business." },
];
function poster(p) {
  const W = 1290, H = 2796, pw = 1000;
  return `<div class="canvas" style="width:${W}px;height:${H}px">
    <div class="grain"></div>
    <div style="position:absolute;left:110px;right:110px;top:190px;text-align:center">
      <img src="${ICON}" style="width:120px;height:120px;margin-bottom:46px">
      <div class="kicker" style="font-size:34px;margin-bottom:34px">${p.kicker}</div>
      <h1 style="font-size:132px">${p.h}</h1>
      <p class="sub" style="font-size:50px;margin-top:44px;padding:0 20px">${p.sub}</p>
    </div>
    ${phone({ shot: p.shot, w: pw, x: (W - pw) / 2, y: 1230 })}
  </div>`;
}

// ---------- Square 1080 x 1080 ----------
const square = () => `<div class="canvas" style="width:1080px;height:1080px">
  <div class="grain"></div>
  <div style="position:absolute;left:72px;top:84px;width:520px">
    <img src="${LOCKUP}" style="width:330px;margin-bottom:56px">
    <h1 style="font-size:78px">Turn your idea into a <em>real business plan</em></h1>
    <p class="sub" style="font-size:30px;margin-top:30px">20 guided chapters. Honest AI coaching on your own answers.</p>
    <div class="pill" style="font-size:28px;padding:22px 34px;margin-top:44px">$29 one-time · Chapter 1 free</div>
  </div>
  ${phone({ shot: "feedback", w: 380, x: 600, y: 230, rot: 6, z: 1 })}
  ${phone({ shot: "hub", w: 380, x: 560, y: 140, rot: -4, z: 2 })}
</div>`;

// ---------- Story 1080 x 1920 ----------
const story = () => `<div class="canvas" style="width:1080px;height:1920px">
  <div class="grain"></div>
  <div style="position:absolute;left:80px;right:80px;top:150px;text-align:center">
    <img src="${LOCKUP}" style="width:420px;margin-bottom:60px">
    <h1 style="font-size:104px">Your idea deserves <em>a real plan</em></h1>
    <p class="sub" style="font-size:38px;margin-top:36px">Guided chapters, honest AI coaching, and a to-do list that builds itself.</p>
  </div>
  ${phone({ shot: "tasks", w: 400, x: 40, y: 900, rot: -9, z: 1 })}
  ${phone({ shot: "feedback", w: 400, x: 640, y: 900, rot: 9, z: 1 })}
  ${phone({ shot: "hub", w: 450, x: 315, y: 820, rot: 0, z: 2 })}
  <div style="position:absolute;left:0;right:0;bottom:120px;text-align:center;z-index:5">
    <div class="pill" style="font-size:40px;padding:28px 52px">Try Chapter 1 free</div>
  </div>
</div>`;

// ---------- Wide 1200 x 630 (link preview / Facebook / LinkedIn) ----------
const wide = () => `<div class="canvas" style="width:1200px;height:630px">
  <div class="grain"></div>
  <div style="position:absolute;left:70px;top:70px;width:600px">
    <img src="${LOCKUP}" style="width:270px;margin-bottom:38px">
    <h1 style="font-size:68px">From idea to a <em>real business plan</em></h1>
    <p class="sub" style="font-size:26px;margin-top:24px">20 guided chapters with honest AI coaching on every answer.</p>
    <div class="pill" style="font-size:24px;padding:16px 28px;margin-top:32px">$29 one-time · Chapter 1 free</div>
  </div>
  ${phone({ shot: "feedback", w: 300, x: 880, y: 120, rot: 7, z: 1 })}
  ${phone({ shot: "hub", w: 300, x: 700, y: 60, rot: -5, z: 2 })}
</div>`;

// Clean product shots (no copy) for Zeely to build ads around.
const PW = 900; // phone width in single-phone product shots
const PH = Math.round(PW * 0.07 + PW * 0.115 + (PW - PW * 0.07) * 2796 / 1290);
const single = (shot, bg) => `<div style="width:${PW + 160}px;height:${PH + 160}px;position:relative;background:${bg}">${phone({ shot, w: PW, x: 80, y: 80 })}</div>`;
const trio = (bg) => `<div style="width:2000px;height:1800px;position:relative;background:${bg}">
  ${phone({ shot: "tasks", w: 620, x: 150, y: 300, rot: -10, z: 1 })}
  ${phone({ shot: "feedback", w: 620, x: 1230, y: 300, rot: 10, z: 1 })}
  ${phone({ shot: "hub", w: 680, x: 660, y: 160, z: 2 })}
</div>`;
const cleanSquare = () => `<div class="canvas" style="width:1080px;height:1080px"><div class="grain"></div>
  <img src="${LOCKUP}" style="position:absolute;left:50%;transform:translateX(-50%);top:70px;width:340px">
  ${phone({ shot: "tasks", w: 330, x: 90, y: 330, rot: -9, z: 1 })}
  ${phone({ shot: "feedback", w: 330, x: 660, y: 330, rot: 9, z: 1 })}
  ${phone({ shot: "hub", w: 370, x: 355, y: 250, z: 2 })}
</div>`;
const cleanStory = () => `<div class="canvas" style="width:1080px;height:1920px"><div class="grain"></div>
  <img src="${LOCKUP}" style="position:absolute;left:50%;transform:translateX(-50%);top:140px;width:440px">
  ${phone({ shot: "hub", w: 720, x: 180, y: 420 })}
</div>`;
const T = "transparent";

const jobs = [
  ...["hub", "feedback", "tasks", "read"].map((n) => ["zeely/product-" + n + "-transparent", PW + 160, PH + 160, single(n, T), true]),
  ["zeely/product-trio-transparent", 2000, 1800, trio(T), true],
  ["zeely/product-trio-white", 2000, 1800, trio("#ffffff"), false],
  ["zeely/clean-square", 1080, 1080, cleanSquare(), false],
  ["zeely/clean-story", 1080, 1920, cleanStory(), false],
  ...POSTERS.map((p) => [p.file, 1290, 2796, poster(p)]),
  ["05-square", 1080, 1080, square()],
  ["06-story", 1080, 1920, story()],
  ["07-wide", 1200, 630, wide()],
];

const browser = await chromium.launch({ channel: "chrome" });
fs.mkdirSync(path.join(FINAL, "zeely"), { recursive: true });
for (const [name, w, h, body, transparent] of jobs) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html><head><style>${BASE_CSS}</style></head><body style="${transparent ? "background:transparent" : ""}">${body}</body></html>`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(FINAL, name + ".png"), omitBackground: !!transparent });
  await page.close();
  console.log("saved", name);
}
await browser.close();
