import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

function timeAgo(iso) {
  if (!iso) return "—";
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "—";
  const diff = Date.now() - t;

  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "הרגע";
  if (mins < 60) return `לפני ${mins} דק'`;

  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `לפני ${hrs} שעות`;

  const days = Math.floor(hrs / 24);
  return `לפני ${days} ימים`;
}

export default function HomePage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState("");

  const [q, setQ] = useState("");
  const [sortBy, setSortBy] = useState("updated");

  const load = async () => {
    setLoading(true);
    setErrMsg("");
    try {
      const res = await fetch("/api/cvs");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Failed to load CVs");
      setItems(Array.isArray(data?.cvs) ? data.cvs : []);
    } catch (e) {
      setItems([]);
      setErrMsg(
        "לא הצלחתי לטעון את רשימת הקו״ח.\nודא שהשרת רץ ושה־proxy/כתובת ה־API מוגדרים נכון."
      );
    } finally {
      setLoading(false);
    }
  };

  const onDelete = async (id) => {
    if (!window.confirm("למחוק את הקו״ח האלה?")) return;
    try {
      const res = await fetch(`/api/cvs/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Delete failed");
      await load();
    } catch (e) {
      alert("שגיאה במחיקה: " + (e?.message || "unknown"));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();

    let arr = Array.isArray(items) ? items.slice() : [];

    if (needle) {
      arr = arr.filter((x) => String(x?.name || "").toLowerCase().includes(needle));
    }

    if (sortBy === "name") {
      arr.sort((a, b) => String(a?.name || "").localeCompare(String(b?.name || ""), "he"));
    } else {

      arr.sort((a, b) => String(b?.updatedAt || "").localeCompare(String(a?.updatedAt || "")));
    }

    return arr;
  }, [items, q, sortBy]);

  return (
    <div className="container">
      {/* Topbar clean + centered title */}
      <div className="topbar" style={{ justifyContent: "center" }}>
        <div className="brand" style={{ alignItems: "center", textAlign: "center" }}>
          <h1 style={{ fontSize: 22, margin: 0 }}>CV Builder Project</h1>
          <p style={{ margin: 0 }}>מסך ראשי — קו״ח שמורים</p>
        </div>
      </div>

      {/* Actions row */}
      <div
        className="panel"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 12,
        }}
      >
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link className="btn btnPrimary" to="/editor/new">
            צור קו״ח חדש
          </Link>
          <button className="btn" onClick={load} type="button">
            רענן
          </button>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input
            className="input"
            style={{ width: 260 }}
            placeholder="חיפוש לפי שם..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />

          <select className="input" style={{ width: 180 }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="updated">מיון: עודכן אחרון</option>
            <option value="name">מיון: לפי שם</option>
          </select>
        </div>
      </div>

      {loading && <div className="panel">טוען...</div>}

      {!loading && errMsg && (
        <div className="panel">
          <h3 style={{ marginTop: 0 }}>שגיאה</h3>
          <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{errMsg}</p>
          <div style={{ marginTop: 12 }}>
            <button className="btn" onClick={load} type="button">
              נסה שוב
            </button>
          </div>
        </div>
      )}

      {!loading && !errMsg && (
        <div className="panel">
          <div className="section-title">קו״ח שמורים</div>

          {!filtered.length ? (
            <p style={{ color: "var(--muted)", margin: 0 }}>
              {items.length ? "לא נמצאו תוצאות לחיפוש." : "אין עדיין קו״ח שמורים. לחץ על “צור קו״ח חדש”."}
            </p>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {filtered.map((cv) => (
                <div
                  key={cv.id}
                  style={{
                    border: "1px solid var(--line)",
                    borderRadius: 14,
                    padding: 12,
                    background: "rgba(255,255,255,0.03)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    flexWrap: "wrap",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800 }}>{cv.name || "ללא שם"}</div>

                    <div style={{ color: "var(--muted)", fontSize: 13, display: "flex", gap: 10, flexWrap: "wrap" }}>
                      <span>
                        עודכן:{" "}
                        {cv.updatedAt ? new Date(cv.updatedAt).toLocaleString("he-IL") : "—"}
                      </span>
                      <span>({timeAgo(cv.updatedAt)})</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <Link className="btn" to={`/preview/${encodeURIComponent(cv.id)}`}>
                      תצוגה
                    </Link>
                    <Link className="btn" to={`/editor/${encodeURIComponent(cv.id)}`}>
                      עריכה
                    </Link>
                    <button className="btn btnDanger" onClick={() => onDelete(cv.id)} type="button">
                      מחק
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}