const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";


const getToken = () => {
  return localStorage.getItem("token");
};

const getAuthHeaders = () => {
  const token = getToken();

  return {
    "Content-Type": "application/json",
    ...(token && {
      Authorization: `Bearer ${token}`,
    }),
  };
};

async function parseBody(response) {
  try {
    return await response.json();
  } catch {
    return {}; // non-JSON body (proxy error page, empty 204, ...)
  }
}

function handleExpiredSession(response, endpoint) {
  // A 401 on anything except the login/signup calls means the token died.
  if (response.status === 401 && !endpoint.startsWith("/auth/login") && !endpoint.startsWith("/auth/signup")) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("auth:expired"));
  }
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;

  const headers = {
    ...getAuthHeaders(),
    ...options.headers,
  };
  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });
    const data = await parseBody(response);
    if (!response.ok) {
      handleExpiredSession(response, endpoint);
      throw new Error(
        data.message || `Request failed (${response.status}).`
      );
    }
    return data;
  } catch (error) {
    console.error(`[API Error] ${endpoint}:`, error.message);
    throw error;
  }
}
// ==========================================
// AUTH API
// ==========================================

export const signupUser = async (name, email, password) => {
  const data = await request("/auth/signup", {
    method: "POST",
    body: JSON.stringify({
      name,
      email,
      password,
    }),
  });

  localStorage.setItem("token", data.token);

  return data;
};

export const loginUser = async (email, password) => {
  const data = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email,
      password,
    }),
  });

  localStorage.setItem("token", data.token);

  return data;
};

export const logoutUser = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};

// Restores the session after a refresh (also validates the stored token).
export const fetchCurrentUser = async () => {
  return request("/auth/me");
};

// ==========================================
// PROJECT API
// ==========================================

export const fetchProjects = async () => {
  return request("/projects");
};

export const createProject = async (
  name,
  description,
  color
) => {
  return request("/projects", {
    method: "POST",
    body: JSON.stringify({
      name,
      description,
      color,
    }),
  });
};

// ==========================================
// NOTEBOOK API
// ==========================================

export const fetchNotebooks = async (projectId) => {
  return request(
    `/notebooks/project/${projectId}`
  );
};

export const createNotebook = async (
  projectId,
  title,
  unit,
  sourceName,
  sourceType
) => {
  return request("/notebooks", {
    method: "POST",
    body: JSON.stringify({
      projectId,
      title,
      unit,
      sourceName,
      sourceType,
    }),
  });
};

export const fetchNotebookDetails = async (
  notebookId
) => {
  return request(
    `/notebooks/${notebookId}/details`
  );
};

// ==========================================
// FILE UPLOAD + AI PROCESSING
// ==========================================

export const uploadAndProcessDocument = async (
  formData
) => {
  const token = getToken();

  const headers = {};

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/upload/process`,
      {
        method: "POST",
        headers,
        body: formData,
      }
    );

    const data = await parseBody(response);

    if (!response.ok) {
      handleExpiredSession(response, "/upload/process");
      throw new Error(
        data.message || "Upload processing failed."
      );
    }

    return data;
  } catch (error) {
    console.error(
      "[API Error] /upload/process:",
      error.message
    );

    throw error;
  }
};

// ==========================================
// MODE 1: LEARN (assess -> analyse -> targeted rounds)
// ==========================================

export const generateBaselineQuiz = (notebookId) =>
  request(`/notebooks/${notebookId}/quiz/baseline`, { method: "POST" });

export const submitQuiz = (notebookId, quizId, answers) =>
  request(`/notebooks/${notebookId}/quizzes/${quizId}/submit`, {
    method: "POST",
    body: JSON.stringify({ answers }),
  });

// kind: "adaptive" (targeted at weak topics) | "exam" (rapid-fire)
export const generateAdaptiveQuiz = (notebookId, kind = "adaptive", count = 10) =>
  request(`/notebooks/${notebookId}/quiz/adaptive`, {
    method: "POST",
    body: JSON.stringify({ kind, count }),
  });

// ==========================================
// RAG TUTOR + NOTES
// ==========================================

export const askTutor = (notebookId, message, history = [], scope = "notebook") =>
  request(`/notebooks/${notebookId}/chat`, {
    method: "POST",
    body: JSON.stringify({ message, history, scope }),
  });

export const addNote = (notebookId, text) =>
  request(`/notebooks/${notebookId}/notes`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });

export const deleteNote = (notebookId, noteId) =>
  request(`/notebooks/${notebookId}/notes/${noteId}`, { method: "DELETE" });

// ==========================================
// MODE 2: EXAM (night before)
// ==========================================

export const fetchExam = (notebookId, hours = 3) =>
  request(`/notebooks/${notebookId}/exam?hours=${hours}`);

export const buildExamPack = (notebookId) =>
  request(`/notebooks/${notebookId}/exam/pack`, { method: "POST" });
