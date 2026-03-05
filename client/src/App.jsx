import { Routes, Route, Navigate } from "react-router-dom";

import HomePage from "./pages/HomePage.jsx";
import EditorPage from "./pages/EditorPage.jsx";
import PreviewPage from "./pages/PreviewPage.jsx";
import PreviewLatestPage from "./pages/PreviewLatestPage.jsx";

export default function App() {
  return (
    <Routes>

      {/* Home (Bonus feature - list all CVs) */}
      <Route path="/" element={<HomePage />} />

      {/* Required by assignment */}
      <Route path="/editor" element={<EditorPage mode="single" />} />
      <Route path="/preview" element={<PreviewLatestPage />} />

      {/* Bonus: create new CV */}
      <Route path="/editor/new" element={<EditorPage mode="create" />} />

      {/* Bonus: edit existing CV */}
      <Route path="/editor/:id" element={<EditorPage mode="edit" />} />

      {/* Bonus: preview specific CV */}
      <Route path="/preview/:id" element={<PreviewPage />} />

      {/* fallback - redirect unknown routes */}
      <Route path="*" element={<Navigate to="/editor" replace />} />

    </Routes>
  );
}