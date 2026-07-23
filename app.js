// ============================================================
// app.js — Core application controller
// ============================================================

import { saveApiKey, loadApiKey, clearApiKey, saveModel, loadAllModels, deleteModel, updateModelChat, loadModel } from './storage.js';
import { generateModelConfig, chatWithModel, getCategories, getCategoryById, exportModelAsJSON, exportModelAsPython } from './model-builder.js';

// ── State ────────────────────────────────────────────────────
let state = {
  screen: 'setup',       // 'setup' | 'dashboard' | 'builder' | 'review' | 'chat'
  apiKey: '',
  models: [],
  currentModel: null,
  chatHistory: [],
  builderStep: 1,        // 1=describe, 2=generating, 3=review
  builderData: {
    description: '',
    category: 'assistant',
  },
  generatedConfig: null,
  isLoading: false,
};

// ── Boot ─────────────────────────────────────────────────────
export function init() {
  state.apiKey = loadApiKey();
  state.models = loadAllModels();

  if (state.apiKey) {
    navigate('dashboard');
  } else {
    navigate('setup');
  }

  bindGlobalEvents();
}

// ── Navigation ────────────────────────────────────────────────
export function navigate(screen, payload = {}) {
  state.screen = screen;
  Object.assign(state, payload);
  render();
}

// ── Render dispatcher ─────────────────────────────────────────
function render() {
  const app = document.getElementById('app');
  app.className = `screen-${state.screen}`;

  switch (state.screen) {
    case 'setup':     renderSetup(app); break;
    case 'dashboard': renderDashboard(app); break;
    case 'builder':   renderBuilder(app); break;
    case 'chat':      renderChat(app); break;
  }
}

// ── Screen: API Key Setup ─────────────────────────────────────
function renderSetup(app) {
  app.innerHTML = `
    <div class="setup-screen">
      <div class="setup-card glass-card">
        <div class="setup-logo">
          <div class="logo-icon">⚡</div>
          <h1 class="logo-text">AI Forge</h1>
          <p class="logo-sub">The AI that builds AI models</p>
        </div>

        <div class="setup-content">
          <h2>Connect Your AI Engine</h2>
          <p class="setup-desc">AI Forge uses Google's Gemini API to generate and power your custom AI models. Your API key is stored only in this browser — never sent to any third party.</p>

          <div class="input-group">
            <label for="api-key-input">Gemini API Key</label>
            <div class="input-wrapper">
              <input
                type="password"
                id="api-key-input"
                placeholder="AIza..."
                class="text-input"
                autocomplete="off"
              />
              <button class="btn-icon" id="toggle-key-visibility" title="Show/Hide key">
                <span class="eye-icon">👁</span>
              </button>
            </div>
            <p class="input-hint">
              Get a free key at <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com</a>
            </p>
          </div>

          <div id="setup-error" class="error-msg hidden"></div>

          <button id="setup-submit" class="btn-primary btn-full">
            <span>Connect & Launch</span>
            <span class="btn-arrow">→</span>
          </button>
        </div>

        <div class="setup-features">
          <div class="feature-chip">🔒 Stored locally only</div>
          <div class="feature-chip">⚡ Free to start</div>
          <div class="feature-chip">🤖 Generate unlimited models</div>
        </div>
      </div>
    </div>
  `;

  // Toggle visibility
  document.getElementById('toggle-key-visibility').addEventListener('click', () => {
    const input = document.getElementById('api-key-input');
    input.type = input.type === 'password' ? 'text' : 'password';
  });

  // Submit
  document.getElementById('setup-submit').addEventListener('click', handleSetupSubmit);
  document.getElementById('api-key-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') handleSetupSubmit();
  });
}

async function handleSetupSubmit() {
  const input = document.getElementById('api-key-input');
  const key = input.value.trim();
  const errEl = document.getElementById('setup-error');
  const btn = document.getElementById('setup-submit');

  if (!key) {
    showError(errEl, 'Please enter your API key');
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Verifying...';
  errEl.classList.add('hidden');

  // Quick validation call
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Hi' }] }] }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || 'Invalid API key');
    }
    saveApiKey(key);
    state.apiKey = key;
    navigate('dashboard');
  } catch (err) {
    showError(errEl, `❌ ${err.message}`);
    btn.disabled = false;
    btn.innerHTML = '<span>Connect & Launch</span><span class="btn-arrow">→</span>';
  }
}

// ── Screen: Dashboard ─────────────────────────────────────────
function renderDashboard(app) {
  state.models = loadAllModels();
  const models = state.models;

  app.innerHTML = `
    <div class="dashboard-screen">
      <!-- Header -->
      <header class="app-header">
        <div class="header-logo">
          <span class="logo-icon-sm">⚡</span>
          <span class="header-brand">AI Forge</span>
        </div>
        <div class="header-actions">
          <span class="model-count">${models.length} model${models.length !== 1 ? 's' : ''}</span>
          <button class="btn-ghost" id="change-key-btn" title="Change API Key">🔑 API Key</button>
          <button class="btn-primary" id="create-model-btn">
            <span>+ Create Model</span>
          </button>
        </div>
      </header>

      <!-- Hero -->
      <div class="dashboard-hero">
        <div class="hero-text">
          <h1>Your AI Model <span class="gradient-text">Factory</span></h1>
          <p>Describe any task — AI Forge generates a fully configured AI model for it in seconds.</p>
        </div>
        ${models.length === 0 ? `
        <div class="hero-cta">
          <button class="btn-primary btn-large" id="hero-create-btn">
            <span class="btn-icon-lg">🤖</span>
            Build Your First AI Model
          </button>
        </div>` : ''}
      </div>

      <!-- Model Grid -->
      ${models.length > 0 ? `
      <section class="models-section">
        <div class="section-header">
          <h2>Your AI Models</h2>
          <span class="section-hint">Click any model to chat with it</span>
        </div>
        <div class="models-grid" id="models-grid">
          ${models.map(m => renderModelCard(m)).join('')}
        </div>
      </section>` : `
      <section class="empty-state">
        <div class="empty-icon">🏗️</div>
        <h3>No models yet</h3>
        <p>Create your first AI model to get started. It only takes 30 seconds!</p>
        <div class="example-tasks">
          <p class="example-label">Try creating a model for:</p>
          <div class="example-chips">
            ${getExampleTasks().map(t => `<button class="example-chip" data-task="${t}">${t}</button>`).join('')}
          </div>
        </div>
      </section>`}
    </div>
  `;

  // Bind events
  document.getElementById('create-model-btn')?.addEventListener('click', () => navigate('builder', { builderStep: 1, builderData: { description: '', category: 'assistant' } }));
  document.getElementById('hero-create-btn')?.addEventListener('click', () => navigate('builder', { builderStep: 1, builderData: { description: '', category: 'assistant' } }));
  document.getElementById('change-key-btn')?.addEventListener('click', handleChangeKey);

  // Model card events
  document.querySelectorAll('.model-card-chat').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.dataset.id;
      openModel(id);
    });
  });
  document.querySelectorAll('.model-card-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = e.currentTarget.dataset.id;
      handleDeleteModel(id);
    });
  });
  document.querySelectorAll('.model-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (!e.target.closest('button')) {
        const id = card.dataset.id;
        openModel(id);
      }
    });
  });

  // Example task chips
  document.querySelectorAll('.example-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      navigate('builder', {
        builderStep: 1,
        builderData: { description: chip.dataset.task, category: 'assistant' }
      });
    });
  });
}

function renderModelCard(model) {
  const cat = getCategoryById(model.category);
  const date = new Date(model.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `
    <div class="model-card" data-id="${model.id}" style="--card-gradient: ${model.categoryGradient || cat.gradient}">
      <div class="model-card-glow"></div>
      <div class="model-card-inner">
        <div class="model-card-header">
          <div class="model-icon" style="background: ${model.categoryGradient || cat.gradient}">${model.categoryIcon || cat.icon}</div>
          <div class="model-card-meta">
            <span class="model-category-label">${model.categoryLabel || cat.label}</span>
            <span class="model-date">${date}</span>
          </div>
          <button class="model-card-delete btn-icon-danger" data-id="${model.id}" title="Delete model">🗑</button>
        </div>
        <div class="model-card-body">
          <h3 class="model-name">${model.name}</h3>
          <p class="model-tagline">${model.tagline}</p>
        </div>
        <div class="model-card-footer">
          <div class="model-caps">
            ${(model.capabilities || []).slice(0, 2).map(c => `<span class="cap-tag">${c}</span>`).join('')}
          </div>
          <button class="btn-chat model-card-chat" data-id="${model.id}">
            Chat <span class="arrow-right">→</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

function getExampleTasks() {
  return [
    'Summarize legal contracts',
    'Write cold sales emails',
    'Explain code to beginners',
    'Plan weekly meal prep',
    'Answer customer support questions about software',
  ];
}

function handleChangeKey() {
  if (confirm('Change your API key? You\'ll be taken back to the setup screen.')) {
    clearApiKey();
    state.apiKey = '';
    navigate('setup');
  }
}

function handleDeleteModel(id) {
  const model = loadModel(id);
  if (!model) return;
  if (confirm(`Delete "${model.name}"? This cannot be undone.`)) {
    deleteModel(id);
    state.models = loadAllModels();
    renderDashboard(document.getElementById('app'));
  }
}

function openModel(id) {
  const model = loadModel(id);
  if (!model) return;
  navigate('chat', {
    currentModel: model,
    chatHistory: model.chatHistory || [],
  });
}

// ── Screen: Builder ───────────────────────────────────────────
function renderBuilder(app) {
  if (state.builderStep === 1) renderBuilderStep1(app);
  else if (state.builderStep === 2) renderBuilderStep2(app);
  else if (state.builderStep === 3) renderBuilderStep3(app);
}

function renderBuilderStep1(app) {
  const categories = getCategories();
  app.innerHTML = `
    <div class="builder-screen">
      <header class="builder-header">
        <button class="btn-back" id="back-to-dashboard">← Dashboard</button>
        <div class="step-indicator">
          <div class="step active">1</div>
          <div class="step-line"></div>
          <div class="step">2</div>
          <div class="step-line"></div>
          <div class="step">3</div>
        </div>
        <span class="step-label">Describe Your Model</span>
      </header>

      <div class="builder-content">
        <div class="builder-card glass-card">
          <div class="builder-title-group">
            <h2>What should your AI model do?</h2>
            <p>Describe the task in plain English. Be as specific or as broad as you like — AI Forge will figure out the rest.</p>
          </div>

          <div class="input-group">
            <label for="model-description">Task Description</label>
            <textarea
              id="model-description"
              class="text-area"
              placeholder="e.g. A customer support agent for a SaaS product that helps users with billing questions, account issues, and general troubleshooting..."
              rows="5"
            >${state.builderData.description}</textarea>
            <div class="char-counter"><span id="char-count">0</span>/500</div>
          </div>

          <div class="input-group">
            <label>Model Category</label>
            <div class="category-grid" id="category-grid">
              ${categories.map(cat => `
                <button class="category-btn ${state.builderData.category === cat.id ? 'selected' : ''}"
                  data-cat="${cat.id}"
                  style="--cat-gradient: ${cat.gradient}">
                  <span class="cat-icon">${cat.icon}</span>
                  <span class="cat-label">${cat.label}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="builder-actions">
            <button class="btn-primary btn-large" id="generate-btn">
              <span class="btn-icon-lg">⚙️</span>
              Generate AI Model
              <span class="btn-arrow">→</span>
            </button>
          </div>
        </div>

        <div class="builder-tips">
          <h3>✨ Tips for great results</h3>
          <ul>
            <li>Mention the <strong>target audience</strong> (e.g., "for beginners", "for enterprise users")</li>
            <li>Specify the <strong>tone</strong> (e.g., "formal", "friendly", "concise")</li>
            <li>Include <strong>what it should NOT do</strong> for better guardrails</li>
            <li>Add <strong>domain context</strong> (e.g., "in the legal field", "for e-commerce")</li>
          </ul>
        </div>
      </div>
    </div>
  `;

  // Back
  document.getElementById('back-to-dashboard').addEventListener('click', () => navigate('dashboard'));

  // Category selection
  document.querySelectorAll('.category-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      state.builderData.category = btn.dataset.cat;
    });
  });

  // Char counter
  const textarea = document.getElementById('model-description');
  const counter = document.getElementById('char-count');
  counter.textContent = textarea.value.length;
  textarea.addEventListener('input', () => {
    counter.textContent = textarea.value.length;
    if (textarea.value.length > 500) textarea.value = textarea.value.slice(0, 500);
  });

  // Generate
  document.getElementById('generate-btn').addEventListener('click', () => {
    const desc = document.getElementById('model-description').value.trim();
    if (!desc) {
      document.getElementById('model-description').focus();
      document.getElementById('model-description').classList.add('input-error');
      return;
    }
    state.builderData.description = desc;
    state.builderStep = 2;
    renderBuilderStep2(document.getElementById('app'));
    startGeneration();
  });
}

const generationSteps = [
  { msg: 'Analyzing your task requirements...', pct: 15 },
  { msg: 'Designing model architecture...', pct: 35 },
  { msg: 'Crafting the system prompt...', pct: 55 },
  { msg: 'Configuring capabilities & personality...', pct: 75 },
  { msg: 'Running final optimization pass...', pct: 90 },
  { msg: 'Finalizing your model...', pct: 98 },
];

function renderBuilderStep2(app) {
  app.innerHTML = `
    <div class="builder-screen generating-screen">
      <div class="generating-card glass-card">
        <div class="generating-animation">
          <div class="orbit-ring ring-1"></div>
          <div class="orbit-ring ring-2"></div>
          <div class="orbit-ring ring-3"></div>
          <div class="center-core">⚡</div>
        </div>
        <h2 class="generating-title">Building Your AI Model</h2>
        <p id="generating-status" class="generating-status">Initializing...</p>
        <div class="progress-bar-container">
          <div class="progress-bar" id="progress-bar" style="width: 5%"></div>
        </div>
        <p class="generating-hint">AI Forge is designing a custom AI specifically for your task</p>
      </div>
    </div>
  `;
}

async function startGeneration() {
  let stepIndex = 0;
  const interval = setInterval(() => {
    if (stepIndex < generationSteps.length) {
      const step = generationSteps[stepIndex];
      const statusEl = document.getElementById('generating-status');
      const barEl = document.getElementById('progress-bar');
      if (statusEl) statusEl.textContent = step.msg;
      if (barEl) barEl.style.width = `${step.pct}%`;
      stepIndex++;
    }
  }, 900);

  try {
    const model = await generateModelConfig(
      state.apiKey,
      state.builderData.description,
      state.builderData.category,
      (msg) => {
        const el = document.getElementById('generating-status');
        if (el) el.textContent = msg;
      }
    );

    clearInterval(interval);
    const barEl = document.getElementById('progress-bar');
    if (barEl) barEl.style.width = '100%';

    await delay(500);
    state.generatedConfig = model;
    state.builderStep = 3;
    renderBuilderStep3(document.getElementById('app'));
  } catch (err) {
    clearInterval(interval);
    const app = document.getElementById('app');
    app.innerHTML = `
      <div class="builder-screen">
        <div class="error-card glass-card">
          <div class="error-icon">⚠️</div>
          <h2>Generation Failed</h2>
          <p>${err.message}</p>
          <div class="error-actions">
            <button class="btn-primary" id="retry-btn">Try Again</button>
            <button class="btn-ghost" id="back-btn">← Back</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('retry-btn')?.addEventListener('click', () => {
      state.builderStep = 2;
      renderBuilderStep2(document.getElementById('app'));
      startGeneration();
    });
    document.getElementById('back-btn')?.addEventListener('click', () => {
      state.builderStep = 1;
      renderBuilder(document.getElementById('app'));
    });
  }
}

function renderBuilderStep3(app) {
  const model = state.generatedConfig;
  const cat = getCategoryById(model.category);

  app.innerHTML = `
    <div class="builder-screen review-screen">
      <header class="builder-header">
        <button class="btn-back" id="back-to-step1">← Redesign</button>
        <div class="step-indicator">
          <div class="step done">✓</div>
          <div class="step-line done"></div>
          <div class="step done">✓</div>
          <div class="step-line done"></div>
          <div class="step active">3</div>
        </div>
        <span class="step-label">Review & Launch</span>
      </header>

      <div class="review-layout">
        <!-- Model Preview Card -->
        <div class="review-preview">
          <div class="preview-model-card" style="--card-gradient: ${model.categoryGradient || cat.gradient}">
            <div class="preview-card-glow"></div>
            <div class="preview-icon" style="background: ${model.categoryGradient || cat.gradient}">${model.categoryIcon || cat.icon}</div>
            <div class="preview-name-edit">
              <input type="text" id="model-name-input" class="name-edit-input" value="${model.name}" />
            </div>
            <p class="preview-tagline">${model.tagline}</p>
            <div class="preview-stats">
              <div class="stat"><span class="stat-label">Category</span><span class="stat-value">${model.categoryLabel || cat.label}</span></div>
              <div class="stat"><span class="stat-label">Temperature</span><span class="stat-value">${model.temperature.toFixed(1)}</span></div>
              <div class="stat"><span class="stat-label">Capabilities</span><span class="stat-value">${model.capabilities?.length || 0}</span></div>
            </div>
            <div class="preview-caps">
              ${(model.capabilities || []).map(c => `<span class="cap-tag">${c}</span>`).join('')}
            </div>
          </div>

          <div class="review-actions-sidebar">
            <button class="btn-primary btn-full btn-large" id="launch-btn">
              🚀 Launch & Chat
            </button>
            <button class="btn-secondary btn-full" id="save-btn">
              💾 Save to Library
            </button>
            <button class="btn-ghost btn-full" id="regenerate-btn">
              🔄 Regenerate
            </button>
          </div>
        </div>

        <!-- Config Details -->
        <div class="review-details">
          <div class="review-section glass-card">
            <h3>💬 Persona</h3>
            <p>${model.persona}</p>
          </div>

          <div class="review-section glass-card">
            <h3>🎯 Example Questions</h3>
            <ul class="example-q-list">
              ${(model.exampleQuestions || []).map(q => `<li>"${q}"</li>`).join('')}
            </ul>
          </div>

          <div class="review-section glass-card expandable">
            <div class="section-toggle" id="toggle-prompt">
              <h3>⚙️ System Prompt</h3>
              <span class="toggle-arrow">▼</span>
            </div>
            <div class="expandable-content" id="prompt-content" style="display:none">
              <textarea class="prompt-editor" id="system-prompt-editor" rows="10">${model.systemPrompt}</textarea>
            </div>
          </div>

          <div class="review-section glass-card">
            <h3>🚫 Limitations</h3>
            <p>${model.limitations}</p>
          </div>

          <div class="review-section glass-card export-section">
            <h3>📤 Export</h3>
            <div class="export-actions">
              <button class="btn-export" id="export-json">Export as JSON</button>
              <button class="btn-export" id="export-python">Export as Python</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;

  // Back
  document.getElementById('back-to-step1')?.addEventListener('click', () => {
    state.builderStep = 1;
    renderBuilder(document.getElementById('app'));
  });

  // Toggle system prompt
  document.getElementById('toggle-prompt')?.addEventListener('click', () => {
    const content = document.getElementById('prompt-content');
    const arrow = document.querySelector('.toggle-arrow');
    if (content.style.display === 'none') {
      content.style.display = 'block';
      arrow.textContent = '▲';
    } else {
      content.style.display = 'none';
      arrow.textContent = '▼';
    }
  });

  // Launch
  document.getElementById('launch-btn')?.addEventListener('click', () => {
    applyReviewEdits();
    const saved = saveModel(state.generatedConfig);
    navigate('chat', { currentModel: saved, chatHistory: [] });
  });

  // Save only
  document.getElementById('save-btn')?.addEventListener('click', () => {
    applyReviewEdits();
    saveModel(state.generatedConfig);
    navigate('dashboard');
  });

  // Regenerate
  document.getElementById('regenerate-btn')?.addEventListener('click', () => {
    state.builderStep = 2;
    renderBuilderStep2(document.getElementById('app'));
    startGeneration();
  });

  // Export
  document.getElementById('export-json')?.addEventListener('click', () => {
    applyReviewEdits();
    downloadText(`${model.name}.json`, exportModelAsJSON(state.generatedConfig));
  });
  document.getElementById('export-python')?.addEventListener('click', () => {
    applyReviewEdits();
    downloadText(`${model.name.replace(/\s+/g, '_').toLowerCase()}.py`, exportModelAsPython(state.generatedConfig));
  });
}

function applyReviewEdits() {
  const nameInput = document.getElementById('model-name-input');
  const promptEditor = document.getElementById('system-prompt-editor');
  if (nameInput) state.generatedConfig.name = nameInput.value.trim() || state.generatedConfig.name;
  if (promptEditor) state.generatedConfig.systemPrompt = promptEditor.value;
}

// ── Screen: Chat ──────────────────────────────────────────────
function renderChat(app) {
  const model = state.currentModel;
  const cat = getCategoryById(model.category);

  app.innerHTML = `
    <div class="chat-screen">
      <!-- Sidebar -->
      <aside class="chat-sidebar">
        <div class="sidebar-header">
          <button class="btn-back" id="back-from-chat">← Library</button>
        </div>
        <div class="sidebar-model-card" style="--card-gradient: ${model.categoryGradient || cat.gradient}">
          <div class="sidebar-model-icon" style="background: ${model.categoryGradient || cat.gradient}">${model.categoryIcon || cat.icon}</div>
          <h3 class="sidebar-model-name">${model.name}</h3>
          <p class="sidebar-model-tagline">${model.tagline}</p>
          <div class="sidebar-meta">
            <span class="meta-chip">${model.categoryLabel || cat.label}</span>
            <span class="meta-chip">temp: ${model.temperature?.toFixed(1)}</span>
          </div>
        </div>

        <div class="sidebar-section">
          <h4>Try asking:</h4>
          <div class="example-q-chips">
            ${(model.exampleQuestions || []).map(q => `
              <button class="example-q-chip" data-q="${q}">${q}</button>
            `).join('')}
          </div>
        </div>

        <div class="sidebar-section sidebar-capabilities">
          <h4>Capabilities:</h4>
          <ul>
            ${(model.capabilities || []).map(c => `<li><span class="cap-bullet">▸</span>${c}</li>`).join('')}
          </ul>
        </div>

        <div class="sidebar-actions">
          <button class="btn-ghost btn-full" id="clear-chat-btn">🗑 Clear Chat</button>
          <button class="btn-ghost btn-full" id="export-json-chat">📤 Export Config</button>
        </div>
      </aside>

      <!-- Chat Main -->
      <main class="chat-main">
        <div class="chat-header">
          <div class="chat-model-info">
            <div class="chat-model-icon-sm" style="background: ${model.categoryGradient || cat.gradient}">${model.categoryIcon || cat.icon}</div>
            <div>
              <h2 class="chat-model-name">${model.name}</h2>
              <span class="chat-status">● Online</span>
            </div>
          </div>
          <button class="btn-ghost" id="back-from-chat-mobile">← Back</button>
        </div>

        <div class="chat-messages" id="chat-messages">
          ${state.chatHistory.length === 0 ? renderWelcomeMessage(model) : ''}
          ${state.chatHistory.map(msg => renderMessage(msg)).join('')}
        </div>

        <div class="chat-input-area">
          <div class="chat-input-wrapper">
            <textarea
              id="chat-input"
              class="chat-textarea"
              placeholder="Message ${model.name}..."
              rows="1"
            ></textarea>
            <button class="btn-send" id="send-btn" title="Send message">
              <span class="send-icon">↑</span>
            </button>
          </div>
          <p class="chat-disclaimer">AI Forge • Powered by Gemini</p>
        </div>
      </main>
    </div>
  `;

  scrollToBottom();
  setupChatEvents(model);
}

function renderWelcomeMessage(model) {
  return `
    <div class="message-welcome">
      <div class="welcome-icon">${model.categoryIcon || '🤖'}</div>
      <h3>Hi! I'm ${model.name}</h3>
      <p>${model.tagline}</p>
    </div>
  `;
}

function renderMessage(msg) {
  const isUser = msg.role === 'user';
  return `
    <div class="message ${isUser ? 'message-user' : 'message-ai'}">
      ${!isUser ? `<div class="message-avatar">${state.currentModel?.categoryIcon || '🤖'}</div>` : ''}
      <div class="message-bubble">
        <div class="message-content">${formatMessageContent(msg.content)}</div>
        <div class="message-time">${formatTime(msg.timestamp)}</div>
      </div>
    </div>
  `;
}

function renderTypingIndicator() {
  return `
    <div class="message message-ai" id="typing-indicator">
      <div class="message-avatar">${state.currentModel?.categoryIcon || '🤖'}</div>
      <div class="message-bubble">
        <div class="typing-dots">
          <span></span><span></span><span></span>
        </div>
      </div>
    </div>
  `;
}

function formatMessageContent(text) {
  // Basic markdown-like formatting
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');
}

function formatTime(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function setupChatEvents(model) {
  const input = document.getElementById('chat-input');
  const sendBtn = document.getElementById('send-btn');

  // Auto-resize textarea
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 150) + 'px';
  });

  // Send on Enter (Shift+Enter = new line)
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  sendBtn.addEventListener('click', sendMessage);

  // Example question chips
  document.querySelectorAll('.example-q-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      input.value = chip.dataset.q;
      input.focus();
    });
  });

  // Back buttons
  document.getElementById('back-from-chat')?.addEventListener('click', () => navigate('dashboard'));
  document.getElementById('back-from-chat-mobile')?.addEventListener('click', () => navigate('dashboard'));

  // Clear chat
  document.getElementById('clear-chat-btn')?.addEventListener('click', () => {
    if (confirm('Clear chat history?')) {
      state.chatHistory = [];
      updateModelChat(model.id, []);
      renderChat(document.getElementById('app'));
    }
  });

  // Export
  document.getElementById('export-json-chat')?.addEventListener('click', () => {
    downloadText(`${model.name}.json`, exportModelAsJSON(model));
  });
}

async function sendMessage() {
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if (!text || state.isLoading) return;

  state.isLoading = true;
  input.value = '';
  input.style.height = 'auto';

  const userMsg = { role: 'user', content: text, timestamp: new Date().toISOString() };
  state.chatHistory.push(userMsg);

  const messagesEl = document.getElementById('chat-messages');
  messagesEl.innerHTML += renderMessage(userMsg);
  messagesEl.innerHTML += renderTypingIndicator();
  scrollToBottom();

  document.getElementById('send-btn').disabled = true;

  try {
    // Build history for API (exclude last user msg since we pass it separately)
    const historyForApi = state.chatHistory.slice(0, -1);
    const response = await chatWithModel(state.apiKey, state.currentModel, text, historyForApi);

    const aiMsg = { role: 'assistant', content: response, timestamp: new Date().toISOString() };
    state.chatHistory.push(aiMsg);

    // Update model in storage
    updateModelChat(state.currentModel.id, state.chatHistory);

    // Remove typing indicator and add real message
    document.getElementById('typing-indicator')?.remove();
    messagesEl.innerHTML += renderMessage(aiMsg);
    scrollToBottom();
  } catch (err) {
    document.getElementById('typing-indicator')?.remove();
    messagesEl.innerHTML += `
      <div class="message message-ai">
        <div class="message-avatar">⚠️</div>
        <div class="message-bubble error-bubble">
          <div class="message-content">Error: ${err.message}</div>
        </div>
      </div>
    `;
    state.chatHistory.pop(); // Remove the user message that failed
    scrollToBottom();
  } finally {
    state.isLoading = false;
    document.getElementById('send-btn').disabled = false;
    document.getElementById('chat-input')?.focus();
  }
}

// ── Utility ───────────────────────────────────────────────────
function scrollToBottom() {
  setTimeout(() => {
    const el = document.getElementById('chat-messages');
    if (el) el.scrollTop = el.scrollHeight;
  }, 50);
}

function showError(el, msg) {
  el.textContent = msg;
  el.classList.remove('hidden');
}

function downloadText(filename, content) {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function delay(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function bindGlobalEvents() {
  // Keyboard shortcut: Escape = back
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state.screen === 'chat' || state.screen === 'builder') {
        navigate('dashboard');
      }
    }
  });
}
