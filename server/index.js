const express = require("express");
const cors = require("cors");
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");

// Import חסין לכל גרסאות הספרייה
const OpenAIModule = require("openai");
const OpenAI = OpenAIModule.default || OpenAIModule;

const app = express();
app.use(cors());
app.use(express.json());

/* =========================
   Persist to file (מומלץ ON)
========================= */
const PERSIST_TO_FILE = true;
const DATA_FILE = path.join(__dirname, "cvs-data.json");

/* =========================
   OpenAI Client (LAZY init - won't crash without .env)
========================= */
let openaiClient = null;

function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) return null;

  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }

  return openaiClient;
}

/* =========================
   Utils
========================= */

function uid(prefix = "cv") {
  return `${prefix}_${randomUUID()}`;
}

function nowIso() {
  return new Date().toISOString();
}

function extractName(cvData) {
  const name = cvData?.personal?.fullName;
  return typeof name === "string" && name.trim() ? name.trim() : "ללא שם";
}

function safeReadJson() {
  if (!PERSIST_TO_FILE) return null;
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function safeWriteJson(data) {
  if (!PERSIST_TO_FILE) return;
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch {
  }
}

/* =========================
   Data model:
   cvs = [{ id, name, createdAt, updatedAt, cvData }]
========================= */

let cvs = safeReadJson();
if (!Array.isArray(cvs)) cvs = [];

function getLatestCvItem() {
  if (!cvs.length) return null;

  return cvs
    .slice()
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0];
}

/* =========================
   Health
========================= */
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    cvsStored: cvs.length,
    persistToFile: PERSIST_TO_FILE,
    aiEnabled: Boolean(process.env.OPENAI_API_KEY),
  });
});

/* =========================
   CVs CRUD
========================= */

app.get("/api/cvs", (req, res) => {
  const list = cvs
    .slice()
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .map((x) => ({
      id: x.id,
      name: x.name,
      createdAt: x.createdAt,
      updatedAt: x.updatedAt,
    }));

  res.json({ cvs: list });
});

app.get("/api/cvs/:id", (req, res) => {
  const { id } = req.params;

  const item = cvs.find((x) => x.id === id);

  if (!item) {
    return res.status(404).json({ message: "CV not found" });
  }

  return res.json({ cv: item });
});

app.post("/api/cvs", (req, res) => {
  const { cvData } = req.body || {};

  if (!cvData || typeof cvData !== "object") {
    return res.status(400).json({ message: "cvData object is required" });
  }

  const item = {
    id: uid("cv"),
    name: extractName(cvData),
    createdAt: nowIso(),
    updatedAt: nowIso(),
    cvData,
  };

  cvs.push(item);

  safeWriteJson(cvs);

  return res.json({
    status: "created",
    cv: item,
  });
});

app.put("/api/cvs/:id", (req, res) => {
  const { id } = req.params;
  const { cvData } = req.body || {};

  if (!cvData || typeof cvData !== "object") {
    return res.status(400).json({ message: "cvData object is required" });
  }

  const idx = cvs.findIndex((x) => x.id === id);

  if (idx === -1) {
    return res.status(404).json({ message: "CV not found" });
  }

  const prev = cvs[idx];

  const updated = {
    ...prev,
    name: extractName(cvData),
    updatedAt: nowIso(),
    cvData,
  };

  cvs[idx] = updated;

  safeWriteJson(cvs);

  return res.json({
    status: "updated",
    cv: updated,
  });
});

app.delete("/api/cvs/:id", (req, res) => {
  const { id } = req.params;

  const before = cvs.length;

  cvs = cvs.filter((x) => x.id !== id);

  if (cvs.length === before) {
    return res.status(404).json({ message: "CV not found" });
  }

  safeWriteJson(cvs);

  return res.json({
    status: "deleted",
    id,
  });
});

app.post("/api/cvs/reset", (req, res) => {
  cvs = [];
  safeWriteJson(cvs);

  return res.json({
    status: "reset",
  });
});

/* =========================
   Backwards compatibility
========================= */

app.get("/api/cv", (req, res) => {
  const latest = getLatestCvItem();

  return res.json({
    cvData: latest?.cvData || null,
    latestId: latest?.id || null,
  });
});

app.post("/api/cv/save", (req, res) => {
  const { cvData, id } = req.body || {};

  if (!cvData || typeof cvData !== "object") {
    return res.status(400).json({ message: "cvData object is required" });
  }

  if (id) {
    const idx = cvs.findIndex((x) => x.id === id);

    if (idx === -1) {
      return res.status(404).json({ message: "CV not found" });
    }

    const prev = cvs[idx];

    const updated = {
      ...prev,
      name: extractName(cvData),
      updatedAt: nowIso(),
      cvData,
    };

    cvs[idx] = updated;

    safeWriteJson(cvs);

    return res.json({
      status: "updated",
      cv: updated,
    });
  }

  const item = {
    id: uid("cv"),
    name: extractName(cvData),
    createdAt: nowIso(),
    updatedAt: nowIso(),
    cvData,
  };

  cvs.push(item);

  safeWriteJson(cvs);

  return res.json({
    status: "created",
    cv: item,
  });
});

/* =========================
   AI Helpers
========================= */

function ensureKey(res) {
  if (!process.env.OPENAI_API_KEY) {
    res.status(500).json({
      message:
        "AI לא פעיל כי חסר OPENAI_API_KEY. כדי להפעיל: צור server/.env והוסף OPENAI_API_KEY=your_key ואז הרץ מחדש את השרת.",
    });
    return false;
  }
  return true;
}

// מסיר ניקוד (ליתר ביטחון) אם המודל בכל זאת החזיר ניקוד
function stripNiqqud(s) {
  // Hebrew diacritics range: U+0591..U+05C7
  return String(s || "").replace(/[\u0591-\u05C7]/g, "");
}

function toText(v) {
  return String(v ?? "").trim();
}

// פרומפט כללי בעברית: עברית בלבד, בלי ניקוד, בלי אנגלית, מקצועי, קצר
function baseHebrewSystem() {
  return [
    "אתה עוזר כתיבה מקצועי לקורות חיים.",
    "החזר תשובה בעברית בלבד.",
    "אל תוסיף ניקוד (נקודות/סימני ניקוד) לשום מילה, גם לא לשמות פרטיים.",
    "אל תכתוב באנגלית, לא מילים באנגלית ולא כותרות באנגלית.",
    "שמור על ניסוח מקצועי, ברור ותמציתי, עם דגש על אחריות/תרומה/הישגים.",
  ].join(" ");
}

/* Improve Summary */
app.post("/api/improve-summary", async (req, res) => {
  try {
    if (!ensureKey(res)) return;

    const openai = getOpenAIClient();
    if (!openai) return;

    const { text, language } = req.body || {};
    const input = toText(text);

    if (!input) {
      return res.status(400).json({ message: "text is required" });
    }

    const lang = toText(language) || "he";
    const system =
      lang === "he"
        ? baseHebrewSystem() +
          " כתוב תקציר קצר (2–4 משפטים) שמתאים לתחילת קורות חיים. בלי בולטים."
        : "You are a professional CV writing assistant. Improve the summary to be concise, professional, and achievement-oriented. No bullets.";

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.4,
      max_tokens: 220,
      messages: [
        { role: "system", content: system },
        { role: "user", content: input },
      ],
    });

    let improvedText = completion?.choices?.[0]?.message?.content?.trim() || "";
    improvedText = stripNiqqud(improvedText);

    return res.json({ improvedText });
  } catch (err) {
    console.error("AI improve-summary error:", err?.message || err);
    return res.status(err?.status || 500).json({
      message: "AI error",
      details: err?.message || "unknown",
    });
  }
});

/* Improve Experience (Work + Military) */
app.post("/api/improve-experience", async (req, res) => {
  try {
    if (!ensureKey(res)) return;

    const openai = getOpenAIClient();
    if (!openai) return;

    const { role, company, description, language, context } = req.body || {};
    const desc = toText(description);

    if (!desc) {
      return res.status(400).json({ message: "description is required" });
    }

    const lang = toText(language) || "he";
    const ctx = toText(context) || "work";

    const systemHe = [
      baseHebrewSystem(),
      "הפלט צריך להיות 3–6 נקודות בולטים קצרות (שורה לכל נקודה), בסגנון קורות חיים.",
      "התחל כל נקודה בפועל פעולה (למשל: ניהלתי/הובלתי/אבחנתי/תמכתי/ביצעתי/תיאמתי).",
      "אל תמציא עובדות שלא קיימות בטקסט.",
      "אם הטקסט קצר מאוד — עדיין החזר 2–4 בולטים איכותיים בלי להמציא פרטים.",
      ctx === "military"
        ? "זה ניסיון צבאי: הדגש משמעת, עבודה תחת לחץ, תחזוקה/אחריות/כשירות, עבודה בצוות."
        : "זה ניסיון תעסוקתי: הדגש שירות, עבודה בצוות, עמידה ביעדים, איכות, אחריות.",
    ].join(" ");

    const systemEn =
      "You are a professional CV writing assistant. Rewrite the experience description to be professional, clear, and results-focused. Keep it concise. Use 3-6 bullet points.";

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.35,
      max_tokens: 260,
      messages: [
        { role: "system", content: lang === "he" ? systemHe : systemEn },
        {
          role: "user",
          content:
            lang === "he"
              ? `תפקיד: ${toText(role)}\nארגון/יחידה: ${toText(company)}\nתיאור קיים:\n${desc}`
              : `Role: ${toText(role)}\nCompany: ${toText(company)}\nDescription:\n${desc}`,
        },
      ],
    });

    let improvedText = completion?.choices?.[0]?.message?.content?.trim() || "";
    improvedText = stripNiqqud(improvedText);

    if (!improvedText) improvedText = stripNiqqud(desc);

    return res.json({ improvedText });
  } catch (err) {
    console.error("AI improve-experience error:", err?.message || err);
    return res.status(err?.status || 500).json({
      message: "AI error",
      details: err?.message || "unknown",
    });
  }
});

/* =========================
   Server Start
========================= */

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});