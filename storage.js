// ============================================================
// storage.js — Model persistence using localStorage
// ============================================================

const STORAGE_KEYS = {
  MODELS: 'ai_forge_models',
  API_KEY: 'ai_forge_api_key',
  SETTINGS: 'ai_forge_settings',
};

// ── API Key ──────────────────────────────────────────────────
export function saveApiKey(key) {
  localStorage.setItem(STORAGE_KEYS.API_KEY, key);
}

export function loadApiKey() {
  return localStorage.getItem(STORAGE_KEYS.API_KEY) || '';
}

export function clearApiKey() {
  localStorage.removeItem(STORAGE_KEYS.API_KEY);
}

// ── Models ───────────────────────────────────────────────────
export function saveModel(model) {
  const models = loadAllModels();
  const idx = models.findIndex(m => m.id === model.id);
  if (idx >= 0) {
    models[idx] = model;
  } else {
    models.unshift(model); // newest first
  }
  localStorage.setItem(STORAGE_KEYS.MODELS, JSON.stringify(models));
  return model;
}

export function loadAllModels() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.MODELS)) || [];
  } catch {
    return [];
  }
}

export function loadModel(id) {
  return loadAllModels().find(m => m.id === id) || null;
}

export function deleteModel(id) {
  const models = loadAllModels().filter(m => m.id !== id);
  localStorage.setItem(STORAGE_KEYS.MODELS, JSON.stringify(models));
}

export function updateModelChat(id, history) {
  const model = loadModel(id);
  if (model) {
    model.chatHistory = history;
    model.lastUsed = new Date().toISOString();
    saveModel(model);
  }
}

// ── ID generation ────────────────────────────────────────────
export function generateId() {
  return `model_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
