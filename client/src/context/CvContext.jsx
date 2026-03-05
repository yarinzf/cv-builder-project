import React, { createContext, useContext, useMemo, useState } from "react";

const CvContext = createContext(null);

/* =========================
   Utils
========================= */

function uid(prefix = "id") {
  return `${prefix}_${crypto.randomUUID()}`;
}

function ensureId(obj, prefix) {
  if (obj && typeof obj === "object" && obj.id) return obj;
  return { id: uid(prefix), ...(obj || {}) };
}

const initialCv = {
  personal: {
    fullName: "",
    phone: "",
    email: "",
    address: "",
  },
  summary: "",
  skills: "",
  languages: [],
  educations: [],
  experiences: [],
  military: [],
};

function cloneInitial() {
  return structuredClone(initialCv);
}

/* =========================
   Normalize CV from server
========================= */

function normalizeCv(input) {
  const c = input && typeof input === "object" ? input : {};

  const personal =
    c.personal && typeof c.personal === "object" ? c.personal : {};

  const languages = Array.isArray(c.languages) ? c.languages : [];
  const educations = Array.isArray(c.educations) ? c.educations : [];
  const experiences = Array.isArray(c.experiences) ? c.experiences : [];
  const military = Array.isArray(c.military) ? c.military : [];

  return {
    personal: {
      fullName: String(personal.fullName || ""),
      phone: String(personal.phone || ""),
      email: String(personal.email || ""),
      address: String(personal.address || ""),
    },

    summary: String(c.summary || ""),
    skills: String(c.skills || ""),

    languages: languages.map((x) => ensureId(x, "lang")),
    educations: educations.map((x) => ensureId(x, "edu")),
    experiences: experiences.map((x) => ensureId(x, "exp")),
    military: military.map((x) => ensureId(x, "mil")),
  };
}

/* =========================
   Provider
========================= */

export function CvProvider({ children }) {
  const [cvData, setCvData] = useState(() => cloneInitial());
  const [currentCvId, setCurrentCvId] = useState(null);

  /* =========================
     Basic setters
  ========================= */

  const setPersonal = (patch) =>
    setCvData((p) => ({
      ...p,
      personal: { ...p.personal, ...(patch || {}) },
    }));

  const setSummary = (value) =>
    setCvData((p) => ({ ...p, summary: value }));

  const setSkills = (value) =>
    setCvData((p) => ({ ...p, skills: value }));

  const resetCv = () => {
    setCvData(cloneInitial());
    setCurrentCvId(null);
  };

  /* =========================
     Work Experiences
  ========================= */

  const addExperience = (exp) =>
    setCvData((p) => ({
      ...p,
      experiences: [...p.experiences, ensureId(exp, "exp")],
    }));

  const removeExperience = (id) =>
    setCvData((p) => ({
      ...p,
      experiences: p.experiences.filter((x) => x.id !== id),
    }));

  const editExperience = (id, patch) =>
    setCvData((p) => ({
      ...p,
      experiences: p.experiences.map((x) =>
        x.id === id ? { ...x, ...(patch || {}) } : x
      ),
    }));

  /* =========================
     Educations
  ========================= */

  const addEducation = (edu) =>
    setCvData((p) => ({
      ...p,
      educations: [...p.educations, ensureId(edu, "edu")],
    }));

  const removeEducation = (id) =>
    setCvData((p) => ({
      ...p,
      educations: p.educations.filter((x) => x.id !== id),
    }));

  const editEducation = (id, patch) =>
    setCvData((p) => ({
      ...p,
      educations: p.educations.map((x) =>
        x.id === id ? { ...x, ...(patch || {}) } : x
      ),
    }));

  /* =========================
     Languages
  ========================= */

  const addLanguage = (lang) =>
    setCvData((p) => ({
      ...p,
      languages: [...p.languages, ensureId(lang, "lang")],
    }));

  const removeLanguage = (id) =>
    setCvData((p) => ({
      ...p,
      languages: p.languages.filter((x) => x.id !== id),
    }));

  const editLanguage = (id, patch) =>
    setCvData((p) => ({
      ...p,
      languages: p.languages.map((x) =>
        x.id === id ? { ...x, ...(patch || {}) } : x
      ),
    }));

  /* =========================
     Military
  ========================= */

  const addMilitary = (m) =>
    setCvData((p) => ({
      ...p,
      military: [...p.military, ensureId(m, "mil")],
    }));

  const removeMilitary = (id) =>
    setCvData((p) => ({
      ...p,
      military: p.military.filter((x) => x.id !== id),
    }));

  const editMilitary = (id, patch) =>
    setCvData((p) => ({
      ...p,
      military: p.military.map((x) =>
        x.id === id ? { ...x, ...(patch || {}) } : x
      ),
    }));

  /* =========================
     Server actions
  ========================= */

  const startNew = () => {
    setCurrentCvId(null);
    setCvData(cloneInitial());
  };

  const loadCvById = async (id) => {
    try {
      const res = await fetch(`/api/cvs/${encodeURIComponent(id)}`);

      const data = await res.json().catch(() => ({}));

      if (!res.ok)
        throw new Error(data?.message || "Failed to load CV");

      const cv = data?.cv;

      const normalized = normalizeCv(cv?.cvData);

      setCurrentCvId(cv?.id || id);
      setCvData(normalized);

      return cv;
    } catch (err) {
      console.error("Load CV failed:", err);
      throw err;
    }
  };

  const createCvOnServer = async () => {
    const payload = { cvData: normalizeCv(cvData) };

    const res = await fetch("/api/cvs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok)
      throw new Error(data?.message || "Create failed");

    const newId = data?.cv?.id;

    if (newId) setCurrentCvId(newId);

    return data?.cv;
  };

  const updateCvOnServer = async (id) => {
    const payload = { cvData: normalizeCv(cvData) };

    const res = await fetch(`/api/cvs/${encodeURIComponent(id)}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok)
      throw new Error(data?.message || "Update failed");

    const updatedId = data?.cv?.id;

    if (updatedId) setCurrentCvId(updatedId);

    return data?.cv;
  };

  const value = useMemo(
    () => ({
      cvData,
      setCvData,

      currentCvId,
      setCurrentCvId,

      resetCv,
      startNew,

      loadCvById,
      createCvOnServer,
      updateCvOnServer,

      setPersonal,
      setSummary,
      setSkills,

      addExperience,
      removeExperience,
      editExperience,

      addEducation,
      removeEducation,
      editEducation,

      addLanguage,
      removeLanguage,
      editLanguage,

      addMilitary,
      removeMilitary,
      editMilitary,
    }),
    [cvData, currentCvId]
  );

  return (
    <CvContext.Provider value={value}>
      {children}
    </CvContext.Provider>
  );
}

/* =========================
   Hook
========================= */

export function useCv() {
  const ctx = useContext(CvContext);

  if (!ctx)
    throw new Error(
      "useCv must be used within CvProvider"
    );

  return ctx;
}