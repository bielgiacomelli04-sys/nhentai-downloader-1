import express from "express";
import cors from "cors";
import fs from "fs/promises";
import { createReadStream, createWriteStream } from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import archiver from "archiver";
import PDFDocument from "pdfkit";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config();
const API_KEY = process.env.API_KEY || "changeme";
const USER_PASSWORD = process.env.USER_PASSWORD || "";
const PORT = process.env.PORT ?? 5173;
const HOST = process.env.HOST || "0.0.0.0";
const MANGA_DIR = path.resolve("../manga");
const SUPPORTED = ["jpg","jpeg","png","webp","gif","bmp"];
const TEMP_DIR = path.join(os.tmpdir(), "nhentai-tmp");
const LOG_FILE = path.join(__dirname, "errors.txt");

let totalPages = 0;
let dirSizeBytes = 0;

async function logIssue(msg) {
  try {
    await fs.appendFile(
      LOG_FILE,
      `[${new Date().toISOString()}] ${msg}\n`,
      { encoding: "utf8" }
    );
  } catch (err) {
    console.warn(`Failed to write log entry: ${err.message}`);
  }
}

async function getDirSize(dir) {
  let size = 0;
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const e of entries) {
      const p = path.join(dir, e.name);
      try {
        if (e.isDirectory()) size += await getDirSize(p);
        else size += (await fs.stat(p)).size;
      } catch (err) {
        console.warn(`Failed to stat ${p}: ${err.message}`);
      }
    }
  } catch {}
  return size;
}

async function cleanTempDir() {
  try {
    await fs.mkdir(TEMP_DIR, { recursive: true });
    const files = await fs.readdir(TEMP_DIR);
    await Promise.all(files.map(f => fs.unlink(path.join(TEMP_DIR, f)).catch(() => {})));
  } catch {}
}

async function findPage(num, page) {
  for (const ext of SUPPORTED) {
    try {
      const p = path.join(MANGA_DIR, `${num}/${page}.${ext}`);
      await fs.access(p);
      return { path: p, ext };
    } catch {}
  }
  return null;
}

async function validateManga(num, { full = false, reason = "" } = {}) {
  const metaPath = path.join(MANGA_DIR, `${num}/meta.json`);
  let meta;
  try {
    const raw = await fs.readFile(metaPath, "utf8");
    meta = JSON.parse(raw);
  } catch (err) {
    await logIssue(`meta missing for ${num} (${reason || ""}): ${err.message}`);
    return { entry: null, missingPages: [] };
  }

  if (!meta.pages || meta.pages <= 0) {
    await logIssue(`invalid page count for ${num} (${reason || ""})`);
    return { entry: null, missingPages: [] };
  }

  const missingPages = [];
  const pagesToCheck = full ? Array.from({ length: meta.pages }, (_, i) => i + 1) : [1];
  for (const p of pagesToCheck) {
    const info = await findPage(num, p);
    if (!info) {
      missingPages.push(p);
      if (!full) break;
    }
  }

  if (missingPages.length) {
    const preview = missingPages.slice(0, 10).join(",");
    await logIssue(`missing pages for ${num} (${reason || ""}): ${preview}${missingPages.length > 10 ? "..." : ""}`);
  }

  return { entry: missingPages.length ? null : { number: num, ...meta }, missingPages };
}

const app = express();
app.use(express.json());

// Respond to all OPTIONS preflight requests for CORS
app.use(
  cors({
    origin: "*",                               // or a specific origin
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Auth-Token"],
    exposedHeaders: ["Content-Disposition"],
  })
);

app.use((req,res,next) => {
  if (req.path === "/api/login") return next();
  const header = req.headers["authorization"] || req.headers["x-auth-token"];
  const token  = header ? String(header).replace(/^Bearer\s+/i, "") : null;
  if (API_KEY && token !== API_KEY)
    return res.status(401).json({ error: "Unauthorized" });
  next();
});
app.use("/manga", express.static(MANGA_DIR, { maxAge: "1d" }));

let mangaCache = [];
let lastBuild = 0;

async function buildCache() {
  try {
    await fs.mkdir(MANGA_DIR, { recursive: true });
  } catch {}

  let dirs = [];
  try {
    dirs = await fs.readdir(MANGA_DIR, { withFileTypes: true });
  } catch (err) {
    console.error("Failed to read manga directory", err);
  }

  const numbers = dirs
    .filter(d => d.isDirectory() && /^\d+$/.test(d.name))
    .map(d => +d.name)
    .sort((a, b) => a - b);

  const out = [];
  totalPages = 0;
  for (const n of numbers) {
    const { entry, missingPages } = await validateManga(n, { full: false, reason: "build" });
    if (entry) {
      out.push(entry);
      totalPages += entry.pages;
    } else if (!missingPages.length) {
      console.warn(`Skipping ${n}: invalid metadata`);
    }
  }
  dirSizeBytes = await getDirSize(MANGA_DIR);
  mangaCache = out;
  lastBuild = Date.now();
  console.log(`[cache] built ${out.length} manga`);
}

await buildCache();
await cleanTempDir();

app.get("/api/login", (_req,res) => {
  res.json({ required: !!USER_PASSWORD });
});

app.post("/api/login", (req,res) => {
  const pass = req.body?.password || "";
  if (!USER_PASSWORD || pass === USER_PASSWORD) return res.json({ ok: true });
  res.status(401).json({ error: "Invalid password" });
});

app.post("/api/rescan", async (_req,res) => {
  await buildCache();
  res.json({
    ok: true,
    rebuilt: mangaCache.length,
    ts: lastBuild,
    totalPages,
    dirSizeBytes,
  });
});

app.get("/api/manga", (_req,res) => {
  res.setHeader("Cache-Control","no-store");
  res.json(mangaCache);
});

app.get("/api/stats", (_req,res) => {
  res.setHeader("Cache-Control","no-store");
  res.json({
    mangaCount: mangaCache.length,
    totalPages,
    dirSizeBytes,
    ts: lastBuild,
  });
});

app.get("/api/manga/:num", (req,res) => {
  const num = +req.params.num;
  const entry = mangaCache.find(m => m.number === num);
  if(!entry) return res.status(404).end();
  res.json(entry);
});

async function refreshManga(num, reason = "client") {
  const { entry, missingPages } = await validateManga(num, { full: true, reason });
  mangaCache = mangaCache.filter(m => m.number !== num);
  if (entry) {
    mangaCache.push(entry);
    mangaCache.sort((a, b) => a.number - b.number);
    totalPages = mangaCache.reduce((s, m) => s + (m.pages || 0), 0);
  }
  dirSizeBytes = await getDirSize(MANGA_DIR);
  lastBuild = Date.now();
  return { entry, missingPages };
}

app.post("/api/manga/:num/rescan", async (req,res) => {
  const num = +req.params.num;
  if (Number.isNaN(num)) return res.status(400).json({ error: "Invalid id" });
  const reason = req.body?.reason || "manual-rescan";
  const result = await refreshManga(num, reason);
  res.json({ ok: !!result.entry, missingPages: result.missingPages, ts: lastBuild });
});

app.get("/api/manga/:num/archive", async (req,res) => {
  const num = +req.params.num;
  const entryInCache = mangaCache.find(m => m.number === num);
  const { entry, missingPages } = await validateManga(num, { full: true, reason: "archive" });
  if(!entry && !entryInCache) return res.status(404).json({ error: "Not found" });
  if(missingPages.length) {
    await buildCache();
    return res.status(409).json({ error: "Missing pages", missingPages });
  }
  if(!entry) return res.status(404).json({ error: "Manga incomplete" });
  const fname = `doujinshi_${String(num).padStart(5, '0')}`;
  res.setHeader("Content-Type","application/zip");
  res.setHeader("Content-Disposition", `attachment; filename="${fname}.zip"`);
  const archive = archiver("zip", { zlib: { level: 9 } });
  archive.on("error", err => { console.error(err); res.end(); });
  archive.pipe(res);
  for(let i=1;i<=entry.pages;i++) {
    const info = await findPage(num,i);
    if(info) archive.file(info.path,{ name: `${i}.${info.ext}` });
  }
  archive.file(path.join(MANGA_DIR, `${num}/meta.json`), { name: "meta.json" });
  archive.finalize();
});

app.get("/api/manga/:num/pdf", async (req,res) => {
  const num = +req.params.num;
  const entryInCache = mangaCache.find(m => m.number === num);
  const { entry, missingPages } = await validateManga(num, { full: true, reason: "pdf" });
  if(!entry && !entryInCache) return res.status(404).json({ error: "Not found" });
  if(missingPages.length) {
    await buildCache();
    return res.status(409).json({ error: "Missing pages", missingPages });
  }
  if(!entry) return res.status(404).json({ error: "Manga incomplete" });
  try {
    await fs.mkdir(TEMP_DIR,{ recursive:true });
    const tmp = path.join(TEMP_DIR, `${num}-${Date.now()}.pdf`);
    const out = createWriteStream(tmp);
    const pdf = new PDFDocument({ autoFirstPage:false });
    pdf.pipe(out);
    for(let i=1;i<=entry.pages;i++) {
      const info = await findPage(num,i);
      if(!info) continue;
      const img = pdf.openImage(info.path);
      pdf.addPage({ size:[img.width,img.height], margin:0 });
      pdf.image(img,0,0);
    }
    pdf.end();
    out.on("close", () => {
      const fname = `doujinshi_${String(num).padStart(5, '0')}`;
      res.setHeader("Content-Type","application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${fname}.pdf"`);
      const stream = createReadStream(tmp);
      stream.pipe(res);
      stream.on("close", () => fs.unlink(tmp).catch(() => {}));
    });
  } catch(err) {
    console.error(err);
    res.status(500).end();
  }
});

function gracefulExit() {
  cleanTempDir().finally(() => process.exit());
}
process.on("SIGINT", gracefulExit);
process.on("SIGTERM", gracefulExit);

app.listen(PORT, HOST, () => {
  console.log(`🚀  http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT} (cache ${mangaCache.length})`);
});
