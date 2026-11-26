// Captures real LaunchKit screens from the static build (out/) with a fake
// signed-in demo user. All Supabase traffic is stubbed; nothing hits prod.
import { createRequire } from "node:module";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const require = createRequire("/Users/stacy/Stacys Digital Playground/Social and Video/sdp-video/package.json");
const { chromium } = require("playwright");

const OUT_DIR = "/Users/stacy/Stacys Digital Playground/LaunchKit/launchkit-app/out";
const SHOTS = path.join(path.dirname(new URL(import.meta.url).pathname), "shots");
fs.mkdirSync(SHOTS, { recursive: true });

// --- static server with clean URLs ---
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json", ".txt": "text/plain", ".ico": "image/x-icon", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]);
  let f = path.join(OUT_DIR, p);
  if (p === "/") f = path.join(OUT_DIR, "index.html");
  else if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(OUT_DIR, p + ".html");
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
}).listen(4321);
const BASE = "http://localhost:4321";

// --- demo fixtures ---
const UID = "00000000-0000-4000-8000-000000000001";
const now = new Date().toISOString();
const DONE = [1, 2, 3, 4, 5, 6, 7];

const profile = {
  id: UID, email: "maya@example.com", full_name: "Maya Reyes", first_name: "Maya",
  credits_remaining: 214, credits_total: 262, lifetime_credits_used: 48,
  subscription_tier: "pro", purchase_type: "full_access", mailerlite_initialized: true,
  onboarding_completed: true, has_seen_tour: true, tour_completed: true, welcome_seen: true,
  created_at: now, updated_at: now,
};

const ch8Answers = {};
const chapterRows = Array.from({ length: 20 }, (_, i) => {
  const n = i + 1;
  return { id: "cp" + n, user_id: UID, chapter_number: n, completed: DONE.includes(n), skipped: false, phase: DONE.includes(n) ? "complete" : n === 8 ? "questions" : "lesson", answers: {}, analyses: {}, scores: {}, completed_at: DONE.includes(n) ? now : null, updated_at: now };
}).filter((r) => r.chapter_number <= 8);

// Chapter 1 in the questions phase with coached answers (for the feedback shot).
const ch1 = {
  id: "cp1", user_id: UID, chapter_number: 1, completed: false, skipped: false, phase: "questions",
  active_question: 2, sections_read: [0, 1, 2, 3, 4], completed_at: null, updated_at: now,
  answers: {
    business_idea: "Rise & Crumb is a weekly sourdough subscription for busy families in Sacramento. Members pick a loaf plan online and we deliver fresh bread every Saturday morning, baked the night before.",
    passions_skills: "I've baked sourdough for six years and sold out at two farmers markets. I spent 8 years in restaurant operations, so I know food costing, scheduling and food-safety rules.",
    problem_solved: "Families want real, preservative-free bread but can't get to a bakery before it sells out, and grocery 'artisan' loaves go stale in two days. We remove the trip and the guesswork with a fixed Saturday delivery.",
  },
  scores: { business_idea: 5, passions_skills: 5, problem_solved: 4 },
  analyses: {
    business_idea: "This is a strong, clear concept: a specific product, a specific customer, a specific city and a delivery rhythm anyone can picture. You can explain it in one sentence, which is exactly what you want. Ready to move on.",
    passions_skills: "Excellent founder fit. Six years of baking plus proven farmers-market demand shows you can make the product, and restaurant operations experience covers the costing and compliance side most first-time bakers miss. Strong and ready.",
    problem_solved: "Solid answer with a real pain point: bread that sells out early and grocery loaves that go stale. To make it sharper, put a number on it, such as how many market customers asked about delivery or a regular schedule. That turns a good answer into a proven one.",
  },
};

const tasks = [
  ["Get 10 families to pre-pay for a 4-week trial", 1, "this_week", "high", "ai", false],
  ["Call the county about cottage food permit for delivery", 3, "this_week", "high", "ai", false],
  ["Validate demand: get 3 people to pre-pay or join a paid waitlist", 1, "this_week", "high", "template", true],
  ["Apply for your EIN", 3, "this_month", "high", "template", true],
  ["Open a business bank account", 4, "this_month", "high", "template", true],
  ["Price out bulk flour from two local mills", 4, "this_month", "medium", "ai", false],
  ["Reserve your domain name", 7, "this_month", "medium", "template", true],
  ["Order branded bread bags and labels", 6, "before_launch", "medium", "ai", false],
  ["Build your landing page or website", 7, "before_launch", "medium", "template", false],
  ["Set your prices", 13, "before_launch", "high", "template", false],
  ["Set up your bookkeeping or accounting tool", 4, "before_launch", "medium", "template", false],
].map(([title, chapter, bucket, priority, source, completed], i) => ({
  id: "t" + i, user_id: UID, title, chapter, bucket, priority, source, completed,
  completed_at: completed ? now : null, due_date: null, sort_order: i, created_at: now, updated_at: now,
}));

const entrepreneur = { id: "ep1", user_id: UID, business_name: "Rise & Crumb", industry: "Food & Beverage", created_at: now, updated_at: now };

// --- fake session (native build stores it in localStorage) ---
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const exp = Math.floor(Date.now() / 1000) + 3600 * 24 * 30;
const jwt = b64({ alg: "HS256", typ: "JWT" }) + "." + b64({ sub: UID, exp, role: "authenticated", email: profile.email }) + ".sig";
const user = { id: UID, aud: "authenticated", role: "authenticated", email: profile.email, user_metadata: { full_name: "Maya Reyes" }, app_metadata: { provider: "email" }, created_at: now };
const session = { access_token: jwt, refresh_token: "r", token_type: "bearer", expires_in: 3600 * 24 * 30, expires_at: exp, user };
const STORAGE_KEY = "sb-amwaomggyfwejxbaofvi-auth-token";

function rowsFor(table, url) {
  const u = new URL(url);
  const chap = u.searchParams.get("chapter_number");
  switch (table) {
    case "profiles": return [profile];
    case "entrepreneur_profiles": return [entrepreneur];
    case "tasks": return tasks;
    case "business_plans": return [];
    case "chapter_progress": {
      const rows = globalThis.__ch1Mode ? chapterRows.map((r) => (r.chapter_number === 1 ? ch1 : r)) : chapterRows;
      if (chap) return rows.filter((r) => "eq." + r.chapter_number === chap);
      return rows;
    }
    default: return [];
  }
}

const browser = await chromium.launch({ channel: "chrome" });

async function shot(route, file, { ch1Mode = false, prep, fullPage = false } = {}) {
  globalThis.__ch1Mode = ch1Mode;
  const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await ctx.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch {} }, [STORAGE_KEY, JSON.stringify(session)]);
  await ctx.route(/supabase\.co/, async (r) => {
    const url = r.request().url();
    const method = r.request().method();
    if (url.includes("/auth/v1/user")) return r.fulfill({ json: user });
    if (url.includes("/auth/v1/")) return r.fulfill({ json: session });
    if (url.includes("/rest/v1/rpc/claim_daily_checkin")) return r.fulfill({ json: { ok: true, streak: 6, best: 6, awarded: 0 } });
    if (url.includes("/rest/v1/rpc/")) return r.fulfill({ json: null });
    const m = url.match(/\/rest\/v1\/([a-z_]+)/);
    if (m) {
      let rows = rowsFor(m[1], url);
      if (method !== "GET") rows = rows.slice(0, 1);
      const single = (r.request().headers()["accept"] || "").includes("vnd.pgrst.object");
      if (single) return rows.length ? r.fulfill({ json: rows[0] }) : r.fulfill({ status: 406, json: { code: "PGRST116", message: "no rows" } });
      return r.fulfill({ json: rows });
    }
    console.log("unhandled supabase", method, url);
    return r.fulfill({ json: {} });
  });
  await ctx.route(/posthog|sentry|ingest|mailerlite/, (r) => r.fulfill({ status: 204, body: "" }));
  await ctx.route(/stacysdigitalplayground\.com\/api/, (r) => r.fulfill({ json: {} }));
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", route, e.message));
  await page.goto(BASE + route, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "nextjs-portal{display:none!important} button.fixed.top-4.right-4, button.fixed.bottom-6.right-6{display:none!important}" });
  await page.waitForTimeout(1500);
  if (prep) await prep(page);
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(SHOTS, file), fullPage });
  console.log("saved", file, "at", page.url());
  await ctx.close();
}

const which = process.argv.slice(2);
const jobs = {
  hub: () => shot("/hub", "hub.png", { prep: (p) => p.evaluate(() => { for (const el of document.querySelectorAll("header *, div *")) { if (el.closest("a,button") && /^(my\s*tasks|account)$/i.test(el.textContent.trim())) el.closest("a,button").style.display = "none"; } }) }),
  hubfull: () => shot("/hub", "hub-full.png", { fullPage: true }),
  feedback: () => shot("/chapter-1", "feedback.png", { ch1Mode: true, prep: (p) => p.evaluate(() => window.scrollTo(0, 330)) }),
  read: () => shot("/chapter-8", "read.png", { prep: async (p) => { await p.getByText("Read the lesson").first().click(); await p.waitForTimeout(1200); await p.evaluate(() => window.scrollTo(0, 120)); } }),
  readfull: () => shot("/chapter-8", "read-full.png", { fullPage: true, prep: async (p) => { await p.getByText("Read the lesson").first().click(); await p.waitForTimeout(1200); } }),
  feedbackfull: () => shot("/chapter-1", "feedback-full.png", { ch1Mode: true, fullPage: true }),
  tasks: () => shot("/tasks", "tasks.png"),
  tasksfull: () => shot("/tasks", "tasks-full.png", { fullPage: true }),
  lesson: () => shot("/chapter-8", "lesson.png"),
  lessonfull: () => shot("/chapter-8", "lesson-full.png", { fullPage: true }),
  landing: () => shot("/", "landing.png", {}),
};
for (const j of which.length ? which : Object.keys(jobs)) await jobs[j]();
await browser.close();
server.close();
