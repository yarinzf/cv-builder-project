import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCv } from "../context/CvContext.jsx";

const LANGUAGE_LEVELS = ["בסיסי", "מתחיל", "בינוני", "מתקדם", "שפת אם"];

export default function EditorPage({ mode }) {
  const navigate = useNavigate();
  const { id } = useParams();

  const isCreate = mode === "create";
  const isEdit = mode === "edit";
  const isSingle = mode === "single";

  const {
    cvData,
    setCvData,
    resetCv,
    setPersonal,
    setSummary,
    setSkills,
    addExperience,
    removeExperience,
    addEducation,
    removeEducation,
    addLanguage,
    removeLanguage,
    addMilitary,
    removeMilitary,
  } = useCv();

  const [loading, setLoading] = useState(Boolean(isEdit || isSingle));
  const [errMsg, setErrMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const [improvingSummary, setImprovingSummary] = useState(false);
  const [improvingExp, setImprovingExp] = useState(false);
  const [improvingMil, setImprovingMil] = useState(false);

  // Compare modal state (Original vs AI)
  const [aiCompare, setAiCompare] = useState({
    open: false,
    title: "",
    original: "",
    improved: "",
    hint: "",
    onApply: null,
  });

  const closeCompare = () => {
    setAiCompare({ open: false, title: "", original: "", improved: "", hint: "", onApply: null });
  };

  const openCompare = ({ title, original, improved, hint, onApply }) => {
    setAiCompare({
      open: true,
      title: title || "השוואת טקסט",
      original: String(original || ""),
      improved: String(improved || ""),
      hint: String(hint || ""),
      onApply: typeof onApply === "function" ? onApply : null,
    });
  };

  const didHydrateFromServerRef = useRef(false);
  const userTouchedRef = useRef(false);

  // Drafts
  const [expDraft, setExpDraft] = useState({ role: "", company: "", dates: "", description: "" });
  const [eduDraft, setEduDraft] = useState({ institution: "", degree: "", years: "" });
  const [langDraft, setLangDraft] = useState({ name: "", level: "בינוני" });
  const [milDraft, setMilDraft] = useState({ role: "", unit: "", dates: "", description: "" });

  const normalizeAiError = (serverMessage) => {
    const msg = String(serverMessage || "");
    if (msg.includes("Missing OPENAI_API_KEY")) {
      return (
        "AI לא פעיל כי חסר API Key בשרת.\n\n" +
        "כדי להפעיל:\n" +
        "1) צור קובץ server/.env\n" +
        "2) הוסף בו: OPENAI_API_KEY=YOUR_KEY\n" +
        "3) הרץ מחדש את השרת (node index.js)"
      );
    }
    if (msg.includes("Incorrect API key") || msg.includes("invalid_api_key")) {
      return "ה-API Key לא תקין. צור מפתח חדש ב-OpenAI והדבק אותו ב-server/.env ואז הרץ מחדש את השרת.";
    }
    if (msg.includes("429")) {
      return "שגיאת 429 (Limit/Billing). כנראה שאין Billing פעיל או שהגעת למגבלה בחשבון OpenAI.";
    }
    return msg || "AI failed";
  };

  // =========================
  // Load CV for edit mode
  // =========================
  const loadForEdit = async () => {
    if (!isEdit && !isSingle) return;

    if (isEdit && !id) {
      setErrMsg("חסר מזהה CV בכתובת. חזור למסך הראשי ובחר קו״ח לעריכה.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrMsg("");

    try {
      const res = isSingle ? await fetch("/api/cv") : await fetch(`/api/cvs/${encodeURIComponent(id)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Failed to load CV");

      const serverCvData = isSingle ? data?.cvData : data?.cv?.cvData;
      if (!serverCvData || typeof serverCvData !== "object") {
        throw new Error("השרת החזיר CV לא תקין");
      }

      if (userTouchedRef.current) return;

      setCvData(serverCvData);
      didHydrateFromServerRef.current = true;
    } catch (e) {
      setErrMsg("לא הצלחתי לטעון את הקו״ח לעריכה.\nודא שהשרת רץ: cd server ואז node index.js");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    userTouchedRef.current = false;
    didHydrateFromServerRef.current = false;

    if (isCreate) {
      resetCv();
      setLoading(false);
      setErrMsg("");
      return;
    }

    if (isEdit || isSingle) {
      loadForEdit();
      return;
    }

    setErrMsg("מצב עמוד לא תקין (mode).");
    setLoading(false);

  }, [isCreate, isEdit, isSingle, id]);

  const touch = () => {
    userTouchedRef.current = true;
  };

  // =========================
  // Add items
  // =========================
  const onSaveExperience = () => {
    if (!expDraft.role.trim() || !expDraft.company.trim()) {
      alert("חובה למלא לפחות תפקיד וחברה בניסיון תעסוקתי");
      return;
    }
    touch();
    addExperience({
      role: expDraft.role.trim(),
      company: expDraft.company.trim(),
      dates: expDraft.dates.trim(),
      description: expDraft.description.trim(),
    });
    setExpDraft({ role: "", company: "", dates: "", description: "" });
  };

  const onSaveEducation = () => {
    if (!eduDraft.institution.trim() || !eduDraft.degree.trim()) {
      alert("חובה למלא לפחות מוסד ותואר/מסלול");
      return;
    }
    touch();
    addEducation({
      institution: eduDraft.institution.trim(),
      degree: eduDraft.degree.trim(),
      years: eduDraft.years.trim(),
    });
    setEduDraft({ institution: "", degree: "", years: "" });
  };

  const onSaveLanguage = () => {
    if (!langDraft.name.trim()) {
      alert("חובה למלא שם שפה");
      return;
    }
    touch();
    addLanguage({
      name: langDraft.name.trim(),
      level: langDraft.level,
    });
    setLangDraft({ name: "", level: "בינוני" });
  };

  const onSaveMilitary = () => {
    if (!milDraft.role.trim() && !milDraft.unit.trim()) {
      alert("מלא לפחות תפקיד או יחידה בניסיון צבאי");
      return;
    }
    touch();
    addMilitary({
      role: milDraft.role.trim(),
      unit: milDraft.unit.trim(),
      dates: milDraft.dates.trim(),
      description: milDraft.description.trim(),
    });
    setMilDraft({ role: "", unit: "", dates: "", description: "" });
  };

  // =========================
  // Save to server
  // =========================
  const onSaveCvToServer = async () => {
    const name = String(cvData?.personal?.fullName || "").trim();
    if (!name) {
      if (!window.confirm("לא מילאת שם מלא. לשמור בכל זאת?")) return;
    }

    setSaving(true);
    try {
      let res;
      if (isSingle) {
        res = await fetch("/api/cv/save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cvData }),
        });
      } else if (isCreate) {
        res = await fetch("/api/cvs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cvData }),
        });
      } else {
        if (!id) throw new Error("חסר מזהה CV לעריכה");
        res = await fetch(`/api/cvs/${encodeURIComponent(id)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cvData }),
        });
      }

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Save failed");

      const savedId = data?.cv?.id || id;
      if (!savedId && !isSingle) throw new Error("השרת לא החזיר מזהה CV");

      alert("הקו״ח נשמרו ✅");

      if (isSingle) navigate("/preview");
      else navigate(`/preview/${encodeURIComponent(savedId)}`);
    } catch (err) {
      alert("שגיאה בשמירה: " + (err?.message || "unknown"));
    } finally {
      setSaving(false);
    }
  };

  // =========================
  // AI
  // =========================
  const onImproveSummary = async () => {
    const original = String(cvData?.summary || "").trim();
    if (!original) return alert("אין טקסט לשיפור");

    setImprovingSummary(true);
    try {
      const res = await fetch("/api/improve-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: original,
          language: "he",
          tone: "professional",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(normalizeAiError(data?.message || data?.details));

      const improved = String(data?.improvedText || "").trim();
      if (!improved) return alert("השרת לא החזיר טקסט משופר");

      openCompare({
        title: "השוואה — תקציר (Summary)",
        original,
        improved,
        hint: "בחר אם להחליף את התקציר לטקסט המשופר.",
        onApply: () => {
          touch();
          setSummary(improved);
          closeCompare();
        },
      });
    } catch (err) {
      alert("שגיאה ב-AI (Summary): " + (err?.message || "unknown"));
    } finally {
      setImprovingSummary(false);
    }
  };

  const onImproveExperienceDraft = async () => {
    const original = String(expDraft?.description || "").trim();
    if (!original) return alert("אין תיאור לשיפור");

    setImprovingExp(true);
    try {
      const res = await fetch("/api/improve-experience", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: expDraft.role,
          company: expDraft.company,
          description: expDraft.description,
          language: "he",
          tone: "professional",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(normalizeAiError(data?.message || data?.details));

      const improved = String(data?.improvedText || "").trim();
      if (!improved) return alert("השרת לא החזיר טקסט משופר");

      openCompare({
        title: "השוואה — ניסיון תעסוקתי",
        original,
        improved,
        hint: "בחר אם להחליף את התיאור בטיוטת הניסיון התעסוקתי.",
        onApply: () => {
          setExpDraft((p) => ({ ...p, description: improved }));
          closeCompare();
        },
      });
    } catch (err) {
      alert("שגיאה ב-AI (Experience): " + (err?.message || "unknown"));
    } finally {
      setImprovingExp(false);
    }
  };

  const onImproveMilitaryDraft = async () => {
    const original = String(milDraft?.description || "").trim();
    if (!original) return alert("אין תיאור לשיפור");

    setImprovingMil(true);
    try {
      const res = await fetch("/api/improve-experience", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: milDraft.role,
          company: milDraft.unit, 
          description: milDraft.description,
          language: "he",
          tone: "professional",
          context: "military",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(normalizeAiError(data?.message || data?.details));

      const improved = String(data?.improvedText || "").trim();
      if (!improved) return alert("השרת לא החזיר טקסט משופר");

      openCompare({
        title: "השוואה — ניסיון צבאי",
        original,
        improved,
        hint: "בחר אם להחליף את התיאור בטיוטת הניסיון הצבאי.",
        onApply: () => {
          setMilDraft((p) => ({ ...p, description: improved }));
          closeCompare();
        },
      });
    } catch (err) {
      alert("שגיאה ב-AI (Military): " + (err?.message || "unknown"));
    } finally {
      setImprovingMil(false);
    }
  };

  const title = useMemo(() => {
    if (isCreate) return "יצירת קו״ח חדש";
    return "עריכת קו״ח";
  }, [isCreate]);

  // =========================
  // Helpers: preview link + action bars
  // =========================
  const previewHref = useMemo(() => {
    if (isSingle) return "/preview";
    if (isEdit && id) return `/preview/${encodeURIComponent(id)}`;
    return null;
  }, [isSingle, isEdit, id]);

  const renderActionBar = (pos) => (
    <div
      className="nav"
      style={{
        justifyContent: pos === "bottom" ? "space-between" : undefined,
        flexWrap: "wrap",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <Link className="btn" to="/">
          מסך ראשי
        </Link>

        {previewHref ? (
          <Link className="btn" to={previewHref}>
            לתצוגה
          </Link>
        ) : null}
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button className="btn btnPrimary" onClick={onSaveCvToServer} disabled={saving} type="button">
          {saving ? "שומר..." : "שמור"}
        </button>
      </div>
    </div>
  );

  // =========================
  // UI: Loading / Error
  // =========================
  if (loading) {
    return (
      <div className="container">
        <div className="panel">טוען קו״ח לעריכה...</div>
      </div>
    );
  }

  if (errMsg) {
    return (
      <div className="container">
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>שגיאה</h3>
          <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{errMsg}</p>
          <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            {isEdit || isSingle ? (
              <button className="btn" onClick={loadForEdit} type="button">
                נסה שוב
              </button>
            ) : null}
            <Link className="btn btnPrimary" to="/" type="button">
              מסך ראשי
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const safePersonal = cvData?.personal || { fullName: "", phone: "", email: "", address: "" };

  return (
    <div className="container">
      {/* Compare Modal */}
      {aiCompare.open ? (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.82)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 9999,
          }}
          onClick={closeCompare}
        >
          <div
            className="panel"
            style={{
            width: "min(1100px, 100%)",
            maxHeight: "85vh",
            overflow: "auto",
            backgroundColor: "#0b1220",
            border: "1px solid rgba(255,255,255,0.08)",
            boxShadow: "0 20px 60px rgba(0,0,0,0.55)"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="row" style={{ alignItems: "center" }}>
              <div className="section-title" style={{ margin: 0 }}>
                {aiCompare.title}
              </div>
              <button className="btn btnDanger" onClick={closeCompare} type="button">
                סגור
              </button>
            </div>

            {aiCompare.hint ? (
              <p style={{ marginTop: 8, color: "var(--muted)", whiteSpace: "pre-wrap" }}>{aiCompare.hint}</p>
            ) : null}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
              <div>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>מה שכתבת</div>
                <textarea className="textarea" rows={12} value={aiCompare.original} readOnly />
              </div>
              <div>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>מה שה-AI מציע</div>
                <textarea className="textarea" rows={12} value={aiCompare.improved} readOnly />
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
              <button
                className="btn btnPrimary"
                type="button"
                onClick={() => {
                  if (aiCompare.onApply) aiCompare.onApply();
                }}
                disabled={!aiCompare.onApply}
              >
                החלף למה שה-AI הציע ✅
              </button>

              <button className="btn" type="button" onClick={closeCompare}>
                השאר את מה שכתבתי ❌
              </button>

              <button
                className="btn"
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(aiCompare.improved || "");
                  alert("הטקסט המשופר הועתק ללוח ✅");
                }}
              >
                העתק את הטקסט המשופר
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Topbar */}
      <div className="topbar">
        <div className="brand">
          <h1>{title}</h1>
          <p style={{ margin: 0 }}>
            {String(safePersonal.fullName || "").trim() ? safePersonal.fullName : "ללא שם"}
          </p>
        </div>

        {renderActionBar("top")}
      </div>

      {/* פרטים אישיים */}
      <div className="panel">
        <div className="section-title">פרטים אישיים</div>

        <div className="form-grid">
          <div className="field">
            <label>שם מלא</label>
            <input
              className="input"
              value={safePersonal.fullName}
              onChange={(e) => {
                touch();
                setPersonal({ fullName: e.target.value });
              }}
            />
          </div>

          <div className="field">
            <label>טלפון</label>
            <input
              className="input"
              value={safePersonal.phone}
              onChange={(e) => {
                touch();
                setPersonal({ phone: e.target.value });
              }}
            />
          </div>

          <div className="field">
            <label>אימייל</label>
            <input
              className="input"
              value={safePersonal.email}
              onChange={(e) => {
                touch();
                setPersonal({ email: e.target.value });
              }}
            />
          </div>

          <div className="field" style={{ gridColumn: "1 / -1" }}>
            <label>כתובת מגורים</label>
            <input
              className="input"
              value={safePersonal.address}
              onChange={(e) => {
                touch();
                setPersonal({ address: e.target.value });
              }}
              placeholder="לדוגמה: רחובות, ישראל"
            />
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="panel" style={{ marginTop: 12 }}>
        <div className="row">
          <div className="section-title">מי אני (Summary)</div>
          <button className="btn" onClick={onImproveSummary} disabled={improvingSummary} type="button">
            {improvingSummary ? "משפר..." : "שפר תקציר 🤖"}
          </button>
        </div>
        <textarea
          className="textarea"
          rows={5}
          value={cvData.summary}
          onChange={(e) => {
            touch();
            setSummary(e.target.value);
          }}
          placeholder="כמה משפטים עליך..."
        />
      </div>

      {/* Skills */}
      <div className="panel" style={{ marginTop: 12 }}>
        <div className="section-title">מיומנויות (Skills)</div>
        <textarea
          className="textarea"
          rows={4}
          value={cvData.skills}
          onChange={(e) => {
            touch();
            setSkills(e.target.value);
          }}
          placeholder="הפרד בפסיקים/שורות: JavaScript, Node.js, MongoDB..."
        />
      </div>

      {/* Languages */}
      <div className="panel" style={{ marginTop: 12 }}>
        <div className="section-title">שפות</div>

        <div className="form-grid">
          <div className="field">
            <label>שפה</label>
            <input
              className="input"
              value={langDraft.name}
              onChange={(e) => setLangDraft((p) => ({ ...p, name: e.target.value }))}
              placeholder="לדוגמה: אנגלית"
            />
          </div>

          <div className="field">
            <label>רמת ידע</label>
            <select
              className="input"
              value={langDraft.level}
              onChange={(e) => setLangDraft((p) => ({ ...p, level: e.target.value }))}
            >
              {LANGUAGE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          <div className="field" style={{ alignSelf: "end" }}>
            <button className="btn btnPrimary" onClick={onSaveLanguage} type="button">
              הוסף שפה
            </button>
          </div>
        </div>

        {cvData.languages.length ? (
          <ul style={{ marginTop: 12, paddingRight: 18 }}>
            {cvData.languages.map((l) => (
              <li key={l.id} style={{ marginBottom: 8 }}>
                <b>{l.name}</b> — {l.level}{" "}
                <button
                  className="btn btnDanger"
                  onClick={() => {
                    touch();
                    removeLanguage(l.id);
                  }}
                  style={{ marginInlineStart: 10 }}
                  type="button"
                >
                  מחק
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p style={{ marginTop: 10, color: "var(--muted)" }}>עדיין לא הוספת שפות.</p>
        )}
      </div>

      {/* Educations */}
      <div className="panel" style={{ marginTop: 12 }}>
        <div className="section-title">השכלה</div>

        <div className="form-grid">
          <div className="field">
            <label>מוסד</label>
            <input
              className="input"
              value={eduDraft.institution}
              onChange={(e) => setEduDraft((p) => ({ ...p, institution: e.target.value }))}
              placeholder="לדוגמה: המכללה למינהל"
            />
          </div>

          <div className="field">
            <label>תואר / מסלול</label>
            <input
              className="input"
              value={eduDraft.degree}
              onChange={(e) => setEduDraft((p) => ({ ...p, degree: e.target.value }))}
              placeholder="לדוגמה: הנדסאי תוכנה"
            />
          </div>

          <div className="field">
            <label>שנים</label>
            <input
              className="input"
              value={eduDraft.years}
              onChange={(e) => setEduDraft((p) => ({ ...p, years: e.target.value }))}
              placeholder="2023-2026"
            />
          </div>

          <div className="field" style={{ alignSelf: "end" }}>
            <button className="btn btnPrimary" onClick={onSaveEducation} type="button">
              הוסף השכלה
            </button>
          </div>
        </div>

        {cvData.educations.length ? (
          <ul style={{ marginTop: 12, paddingRight: 18 }}>
            {cvData.educations.map((e) => (
              <li key={e.id} style={{ marginBottom: 10 }}>
                <b>{e.institution}</b> — {e.degree}{" "}
                <span style={{ color: "var(--muted)" }}>{e.years ? `(${e.years})` : ""}</span>
                <div>
                  <button
                    className="btn btnDanger"
                    onClick={() => {
                      touch();
                      removeEducation(e.id);
                    }}
                    style={{ marginTop: 8 }}
                    type="button"
                  >
                    מחק
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p style={{ marginTop: 10, color: "var(--muted)" }}>עדיין לא הוספת השכלה.</p>
        )}
      </div>

      {/* Work Experience */}
      <div className="panel" style={{ marginTop: 12 }}>
        <div className="row">
          <div className="section-title">ניסיון תעסוקתי</div>
          <button className="btn" onClick={onImproveExperienceDraft} disabled={improvingExp} type="button">
            {improvingExp ? "משפר..." : "שפר תיאור 🤖"}
          </button>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>תפקיד</label>
            <input className="input" value={expDraft.role} onChange={(e) => setExpDraft((p) => ({ ...p, role: e.target.value }))} />
          </div>

          <div className="field">
            <label>חברה</label>
            <input className="input" value={expDraft.company} onChange={(e) => setExpDraft((p) => ({ ...p, company: e.target.value }))} />
          </div>

          <div className="field">
            <label>תאריכים</label>
            <input
              className="input"
              value={expDraft.dates}
              onChange={(e) => setExpDraft((p) => ({ ...p, dates: e.target.value }))}
              placeholder="2023-2025"
            />
          </div>
        </div>

        <div className="field" style={{ marginTop: 10 }}>
          <label>תיאור</label>
          <textarea
            className="textarea"
            rows={4}
            value={expDraft.description}
            onChange={(e) => setExpDraft((p) => ({ ...p, description: e.target.value }))}
          />
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
          <button className="btn btnPrimary" onClick={onSaveExperience} type="button">
            הוסף ניסיון
          </button>
        </div>

        {cvData.experiences.length ? (
          <ul style={{ marginTop: 12, paddingRight: 18 }}>
            {cvData.experiences.map((exp) => (
              <li key={exp.id} style={{ marginBottom: 12 }}>
                <b>{exp.role}</b> — {exp.company}{" "}
                <span style={{ color: "var(--muted)" }}>({exp.dates || "—"})</span>
                <div style={{ whiteSpace: "pre-wrap" }}>{exp.description}</div>
                <button
                  className="btn btnDanger"
                  onClick={() => {
                    touch();
                    removeExperience(exp.id);
                  }}
                  style={{ marginTop: 8 }}
                  type="button"
                >
                  מחק
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p style={{ marginTop: 10, color: "var(--muted)" }}>עדיין לא הוספת ניסיון.</p>
        )}
      </div>

      {/* Military Experience */}
      <div className="panel" style={{ marginTop: 12 }}>
        <div className="row">
          <div className="section-title">ניסיון צבאי (אופציונלי)</div>
          <button className="btn" onClick={onImproveMilitaryDraft} disabled={improvingMil} type="button">
            {improvingMil ? "משפר..." : "שפר תיאור 🤖"}
          </button>
        </div>

        <div className="form-grid">
          <div className="field">
            <label>תפקיד</label>
            <input
              className="input"
              value={milDraft.role}
              onChange={(e) => setMilDraft((p) => ({ ...p, role: e.target.value }))}
              placeholder="לדוגמה: מכונאי טנקים"
            />
          </div>

          <div className="field">
            <label>יחידה</label>
            <input
              className="input"
              value={milDraft.unit}
              onChange={(e) => setMilDraft((p) => ({ ...p, unit: e.target.value }))}
              placeholder="לדוגמה: גדוד 198"
            />
          </div>

          <div className="field">
            <label>תאריכים</label>
            <input
              className="input"
              value={milDraft.dates}
              onChange={(e) => setMilDraft((p) => ({ ...p, dates: e.target.value }))}
              placeholder="2020-2023"
            />
          </div>
        </div>

        <div className="field" style={{ marginTop: 10 }}>
          <label>תיאור</label>
          <textarea
            className="textarea"
            rows={4}
            value={milDraft.description}
            onChange={(e) => setMilDraft((p) => ({ ...p, description: e.target.value }))}
            placeholder="אחריות, מערכות, הישגים..."
          />
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 10 }}>
          <button className="btn btnPrimary" onClick={onSaveMilitary} type="button">
            הוסף ניסיון צבאי
          </button>
        </div>

        {cvData.military.length ? (
          <ul style={{ marginTop: 12, paddingRight: 18 }}>
            {cvData.military.map((m) => (
              <li key={m.id} style={{ marginBottom: 12 }}>
                <b>{m.role || "—"}</b> — {m.unit || "—"}{" "}
                <span style={{ color: "var(--muted)" }}>({m.dates || "—"})</span>
                <div style={{ whiteSpace: "pre-wrap" }}>{m.description}</div>
                <button
                  className="btn btnDanger"
                  onClick={() => {
                    touch();
                    removeMilitary(m.id);
                  }}
                  style={{ marginTop: 8 }}
                  type="button"
                >
                  מחק
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p style={{ marginTop: 10, color: "var(--muted)" }}>אין ניסיון צבאי (וזה בסדר).</p>
        )}
      </div>

      {/* Action bar bottom */}
      <div className="panel" style={{ marginTop: 12 }}>
        <div className="section-title">פעולות</div>
        {renderActionBar("bottom")}
        <p style={{ marginTop: 10, marginBottom: 0, color: "var(--muted)" }}>
          טיפ: אם סיימת למלא הכל למטה — הכפתורים כאן חוסכים גלילה למעלה.
        </p>
      </div>
    </div>
  );
}