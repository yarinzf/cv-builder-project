import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function PreviewLatestPage() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState("");
  const [latestId, setLatestId] = useState(null);

  const loadAndRedirect = async () => {
    setLoading(true);
    setErrMsg("");
    setLatestId(null);

    try {
      const res = await fetch("/api/cv");
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || "Failed to load CV");

      const id = data?.latestId || null;
      setLatestId(id);

      if (id) {
        // Redirect to the styled preview page
        navigate(`/preview/${encodeURIComponent(id)}`, { replace: true });
        return;
      }

      // No saved CV yet → stay here and show message + actions
      setLoading(false);
    } catch (e) {
      setErrMsg(
        "לא הצלחתי להתחבר לשרת או לטעון את הקו״ח.\nודא שהשרת רץ: cd server ואז node index.js"
      );
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAndRedirect();
  }, []);

  // While redirecting we show a simple loading screen
  if (loading) {
    return (
      <div className="page">
        <div className="panel" style={{ textAlign: "center" }}>
          <h2 style={{ marginTop: 0 }}>טוען תצוגה מקדימה…</h2>
          <p className="muted" style={{ margin: 0 }}>
            מחפש את הקו״ח האחרון ושולח לתצוגה המעוצבת.
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (errMsg) {
    return (
      <div className="page">
        <div className="panel">
          <h2 style={{ marginTop: 0 }}>שגיאה</h2>
          <pre className="errorBox" style={{ whiteSpace: "pre-wrap" }}>
            {errMsg}
          </pre>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
            <button className="btn btnPrimary" onClick={loadAndRedirect} type="button">
              נסה שוב
            </button>
            <button className="btn" onClick={() => navigate("/editor")} type="button">
              חזרה לעריכה
            </button>
            <Link className="btn" to="/">
              לכל הקו״ח
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // No CV saved yet
  return (
    <div className="page">
      <div className="topbar">
        <div>
          <h1 className="h1">תצוגה מקדימה (Preview)</h1>
          <div className="muted">
            {latestId ? (
              <span>
                מזהה אחרון: <code>{latestId}</code>
              </span>
            ) : (
              <span>עדיין אין קו״ח שמור לתצוגה.</span>
            )}
          </div>
        </div>

        <div className="topbar-actions">
          <button className="btn" onClick={() => navigate("/editor")} type="button">
            מעבר לעריכה
          </button>
          <Link className="btn" to="/">
            לכל הקו״ח
          </Link>
        </div>
      </div>

      <div className="panel">
        <p className="muted" style={{ marginTop: 0 }}>
          עדיין לא שמרת קו״ח. עבור ל־<b>/editor</b>, שמור, ואז חזור ל־<b>/preview</b>.
        </p>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn btnPrimary" onClick={() => navigate("/editor")} type="button">
            פתח עריכה
          </button>
          <button className="btn" onClick={loadAndRedirect} type="button">
            רענן
          </button>
        </div>
      </div>
    </div>
  );
}