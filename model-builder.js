// ============================================================
// model-builder.js — Generates AI model configs via Gemini API
// ============================================================

import { generateId } from './storage.js';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

const MODEL_CATEGORIES = [
  { id: 'assistant',   label: 'Personal Assistant',  icon: '🤖', gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6)' },
  { id: 'writer',      label: 'Content Writer',       icon: '✍️',  gradient: 'linear-gradient(135deg, #f59e0b, #ef4444)' },
  { id: 'analyst',     label: 'Data Analyst',         icon: '📊', gradient: 'linear-gradient(135deg, #06b6d4, #3b82f6)' },
  { id: 'tutor',       label: 'Tutor / Educator',     icon: '🎓', gradient: 'linear-gradient(135deg, #10b981, #059669)' },
  { id: 'coder',       label: 'Code Expert',          icon: '💻', gradient: 'linear-gradient(135deg, #ec4899, #8b5cf6)' },
  { id: 'creative',    label: 'Creative AI',           icon: '🎨', gradient: 'linear-gradient(135deg, #f97316, #eab308)' },
  { id: 'support',     label: 'Customer Support',     icon: '💬', gradient: 'linear-gradient(135deg, #14b8a6, #06b6d4)' },
  { id: 'researcher',  label: 'Research Assistant',   icon: '🔬', gradient: 'linear-gradient(135deg, #a855f7, #ec4899)' },
];

export function getCategories() {
  return MODEL_CATEGORIES;
}

export function getCategoryById(id) {
  return MODEL_CATEGORIES.find(c => c.id === id) || MODEL_CATEGORIES[0];
}

// ── Build the meta-prompt ─────────────────────────────────────
function buildMetaPrompt(userDescription, category) {
  return `You are an expert AI system designer. Your job is to create a complete AI model configuration based on the user's task description.

USER'S TASK DESCRIPTION: "${userDescription}"
SELECTED CATEGORY: "${category}"

Generate a complete AI model specification in valid JSON format with EXACTLY this structure:
{
  "name": "<A short, catchy, professional name for this AI model (2-4 words)>",
  "tagline": "<A single compelling sentence describing what this model does>",
  "category": "${category}",
  "systemPrompt": "<A detailed, role-specific system prompt (150-300 words) that defines the AI's persona, expertise, communication style, constraints, and how it should handle requests. Make it rich and specific to the task.>",
  "temperature": <A number between 0.1 and 1.0 appropriate for this task type>,
  "capabilities": ["<capability 1>", "<capability 2>", "<capability 3>", "<capability 4>"],
  "exampleQuestions": ["<example question 1>", "<example question 2>", "<example question 3>"],
  "persona": "<2-3 sentences describing the model's personality, tone, and communication style>",
  "limitations": "<1-2 sentences on what this model won't do or its boundaries>"
}

Rules:
- Return ONLY valid JSON, no markdown, no code blocks, no extra text
- The systemPrompt must be detailed and make the AI behave exactly as intended for this specific task
- exampleQuestions should be realistic questions a user would ask this model
- capabilities should be concrete things this model excels at
- temperature: use 0.2-0.4 for factual/analytical tasks, 0.6-0.9 for creative tasks`;
}

// ── Call Gemini API ───────────────────────────────────────────
async function callGemini(apiKey, prompt, systemPrompt = null, history = [], temperature = 0.7) {
  const contents = [];

  if (history.length > 0) {
    contents.push(...history);
  }

  contents.push({
    role: 'user',
    parts: [{ text: prompt }],
  });

  const body = {
    contents,
    generationConfig: {
      temperature,
      maxOutputTokens: 2048,
    },
  };

  if (systemPrompt) {
    body.system_instruction = {
      parts: [{ text: systemPrompt }],
    };
  }

  const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const msg = err?.error?.message || `HTTP ${response.status}`;
    throw new Error(msg);
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

// ── Main: Generate a model config ────────────────────────────
export async function generateModelConfig(apiKey, userDescription, categoryId, onProgress) {
  const category = getCategoryById(categoryId);

  onProgress?.('Analyzing your requirements...');
  await delay(600);

  onProgress?.('Designing model architecture...');
  const metaPrompt = buildMetaPrompt(userDescription, category.label);

  let rawJson;
  try {
    rawJson = await callGemini(apiKey, metaPrompt, null, [], 0.7);
  } catch (err) {
    throw new Error(`Failed to connect to Gemini API: ${err.message}`);
  }

  onProgress?.('Parsing model configuration...');
  await delay(400);

  // Strip potential markdown code blocks
  const cleaned = rawJson
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  let config;
  try {
    config = JSON.parse(cleaned);
  } catch {
    // Try to extract JSON from the response
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        config = JSON.parse(jsonMatch[0]);
      } catch {
        throw new Error('Could not parse AI response. Please try again.');
      }
    } else {
      throw new Error('Could not parse AI response. Please try again.');
    }
  }

  onProgress?.('Finalizing your AI model...');
  await delay(500);

  // Build the final model object
  const model = {
    id: generateId(),
    name: config.name || 'Custom AI Model',
    tagline: config.tagline || userDescription,
    category: categoryId,
    categoryLabel: category.label,
    categoryIcon: category.icon,
    categoryGradient: config.gradient || category.gradient,
    systemPrompt: config.systemPrompt || '',
    temperature: clamp(parseFloat(config.temperature) || 0.7, 0.1, 1.0),
    capabilities: config.capabilities || [],
    exampleQuestions: config.exampleQuestions || [],
    persona: config.persona || '',
    limitations: config.limitations || '',
    userDescription,
    createdAt: new Date().toISOString(),
    lastUsed: null,
    chatHistory: [],
  };

  return model;
}

// ── Chat with a generated model ───────────────────────────────
export async function chatWithModel(apiKey, model, userMessage, history) {
  const geminiHistory = history.map(msg => ({
    role: msg.role === 'user' ? 'user' : 'model',
    parts: [{ text: msg.content }],
  }));

  return await callGemini(
    apiKey,
    userMessage,
    model.systemPrompt,
    geminiHistory,
    model.temperature
  );
}

// ── Helpers ───────────────────────────────────────────────────
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function clamp(val, min, max) {
  return Math.min(Math.max(val, min), max);
}

export function exportModelAsJSON(model) {
  const exportable = {
    name: model.name,
    tagline: model.tagline,
    category: model.categoryLabel,
    systemPrompt: model.systemPrompt,
    temperature: model.temperature,
    capabilities: model.capabilities,
    exampleQuestions: model.exampleQuestions,
    persona: model.persona,
    limitations: model.limitations,
    createdAt: model.createdAt,
  };
  return JSON.stringify(exportable, null, 2);
}

export function exportModelAsPython(model) {
  return `# ${model.name} — Generated by AI Forge
# ${model.tagline}

import google.generativeai as genai

genai.configure(api_key="YOUR_API_KEY_HERE")

SYSTEM_PROMPT = """
${model.systemPrompt}
"""

model_config = genai.GenerationConfig(
    temperature=${model.temperature},
    max_output_tokens=2048,
)

model = genai.GenerativeModel(
    model_name="gemini-2.0-flash",
    system_instruction=SYSTEM_PROMPT,
    generation_config=model_config,
)

chat = model.start_chat(history=[])

def ask(message: str) -> str:
    response = chat.send_message(message)
    return response.text

# Example usage:
# print(ask("${model.exampleQuestions?.[0] || 'Hello, who are you?'}"))
`;
}
