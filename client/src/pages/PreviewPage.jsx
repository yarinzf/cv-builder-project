import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";

export default function PreviewPage() {
  const { id } = useParams();

  const [cv, setCv] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const load = async () => {
    if (!id) {
      setCv(null);
      setErrMsg("חסר מזהה CV בכתובת.");
      return;
    }

    setLoading(true);
    setErrMsg("");

    try {
      const res = await fetch(`/api/cvs/${encodeURIComponent(id)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Failed to load CV");
      setCv(data?.cv || null);
    } catch (e) {
      setCv(null);
      setErrMsg(
        "לא הצלחתי להתחבר לשרת או לטעון את הקו״ח.\nודא שהשרת רץ: cd server ואז node index.js"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const cvData = cv?.cvData || null;

  const personal = cvData?.personal || {};
  const experiences = Array.isArray(cvData?.experiences) ? cvData.experiences : [];
  const educations = Array.isArray(cvData?.educations) ? cvData.educations : [];
  const languages = Array.isArray(cvData?.languages) ? cvData.languages : [];
  const military = Array.isArray(cvData?.military) ? cvData.military : [];

  const skillsList = useMemo(() => {
    return String(cvData?.skills || "")
      .split(/,|\n|;/g)
      .map((s) => s.trim())
      .filter(Boolean);
  }, [cvData?.skills]);

  const copyEmail = async () => {
    if (!personal.email) return;
    try {
      await navigator.clipboard.writeText(personal.email);
      alert("האימייל הועתק ✅");
    } catch {
      window.prompt("העתק את האימייל:", personal.email);
    }
  };

  const titleName = personal.fullName?.trim() || cv?.name || "ללא שם";

  return (
    <div className="container">
      {/* Top actions only (clean) */}
      <div className="topbar no-print">
        <div className="nav">
          <Link className="btn" to="/">
            חזרה למסך הראשי
          </Link>

          {id ? (
            <Link className="btn" to={`/editor/${encodeURIComponent(id)}`}>
              עריכה
            </Link>
          ) : null}

          <button className="btn" onClick={load} type="button" disabled={!id || loading}>
            {loading ? "טוען..." : "רענן"}
          </button>

          <button
            className="btn btnPrimary"
            onClick={() => window.print()}
            type="button"
            disabled={!cvData}
            title="הדפסה / שמירה ל-PDF"
          >
            הדפס / PDF
          </button>
        </div>
      </div>

      {!id && (
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>חסר מזהה CV</h3>
          <p style={{ margin: 0 }}>חזור למסך הראשי ובחר קו״ח לתצוגה.</p>
          <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            <Link className="btn btnPrimary" to="/">
              למסך הראשי
            </Link>
          </div>
        </div>
      )}

      {id && loading && <div className="panel">טוען קו״ח...</div>}

      {id && !loading && errMsg && (
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>שגיאה</h3>
          <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{errMsg}</p>

          <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            <button className="btn" onClick={load} type="button">
              נסה שוב
            </button>
            <Link className="btn" to="/">
              מסך ראשי
            </Link>
          </div>
        </div>
      )}

      {id && !loading && !errMsg && !cvData && (
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>אין קו״ח להצגה</h3>
          <p style={{ margin: 0 }}>לא נמצא CV עם המזהה הזה.</p>

          <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
            <Link className="btn btnPrimary" to="/">
              חזרה למסך הראשי
            </Link>
          </div>
        </div>
      )}

      {id && !loading && !errMsg && cvData && (
        <div className="cv-paper">
          <div className="cv-layout">
            {/* RIGHT (Blue Sidebar) */}
            <aside className="cv-left">
              <div className="name">{titleName}</div>
              <div className="subtitle">קורות חיים</div>

              <div className="cv-block">
                <h4>יצירת קשר</h4>

                {personal.phone ? <p>{personal.phone}</p> : null}

                {personal.email ? (
                  <p style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <span>{personal.email}</span>
                    <button
                      className="btn no-print"
                      style={{
                        padding: "6px 10px",
                        borderRadius: 10,
                        borderColor: "rgba(255,255,255,0.35)",
                        background: "rgba(255,255,255,0.12)",
                      }}
                      onClick={copyEmail}
                      type="button"
                      title="העתק אימייל"
                    >
                      העתק
                    </button>
                  </p>
                ) : null}

                {personal.address ? <p>{personal.address}</p> : null}

                {!personal.phone && !personal.email && !personal.address ? <p>—</p> : null}
              </div>

              <div className="cv-block">
                <h4>מיומנויות</h4>
                {skillsList.length ? (
                  <ul>
                    {skillsList.slice(0, 14).map((s, i) => (
                      <li key={`${s}-${i}`}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <p>—</p>
                )}
              </div>

              <div className="cv-block">
                <h4>שפות</h4>
                {languages.length ? (
                  <ul>
                    {languages.map((l, i) => (
                      <li key={l.id || `${l.name}-${l.level}-${i}`}>
                        {l.name || "—"} — {l.level || "—"}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>—</p>
                )}
              </div>
            </aside>

            {/* LEFT (Main Content) */}
            <main className="cv-right">
              <div className="r-card">
                <div className="r-title">מי אני</div>
                <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>
                  {cvData.summary?.trim() ? cvData.summary : "—"}
                </p>
              </div>

              <div className="r-card">
                <div className="r-title">ניסיון תעסוקתי</div>
                {experiences.length ? (
                  <ul className="cv-exp">
                    {experiences.map((exp, i) => (
                      <li key={exp.id || `${exp.role}-${exp.company}-${exp.dates}-${i}`}>
                        <b>{exp.role || "—"}</b> — {exp.company || "—"}{" "}
                        <span className="muted">({exp.dates || "—"})</span>
                        {exp.description ? (
                          <div style={{ whiteSpace: "pre-wrap" }}>{exp.description}</div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ margin: 0 }}>—</p>
                )}
              </div>

              <div className="r-card">
                <div className="r-title">ניסיון צבאי</div>
                {military.length ? (
                  <ul className="cv-exp">
                    {military.map((m, i) => (
                      <li key={m.id || `${m.role}-${m.unit}-${m.dates}-${i}`}>
                        <b>{m.role || "—"}</b> — {m.unit || "—"}{" "}
                        <span className="muted">({m.dates || "—"})</span>
                        {m.description ? (
                          <div style={{ whiteSpace: "pre-wrap" }}>{m.description}</div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ margin: 0 }}>—</p>
                )}
              </div>

              <div className="r-card">
                <div className="r-title">השכלה</div>
                {educations.length ? (
                  <ul className="cv-exp">
                    {educations.map((e, i) => (
                      <li key={e.id || `${e.institution}-${e.degree}-${e.years}-${i}`}>
                        <b>{e.institution || "—"}</b> — {e.degree || "—"}{" "}
                        <span className="muted">{e.years ? `(${e.years})` : ""}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p style={{ margin: 0 }}>—</p>
                )}
              </div>
            </main>
          </div>
        </div>
      )}
    </div>
  );
}