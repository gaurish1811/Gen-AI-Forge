# ⚡ AI Forge — The AI that builds AI Models

> A meta-AI web application that generates fully configured, task-specific AI agents on demand using Generative AI.

![AI Forge](https://img.shields.io/badge/Built%20with-Generative%20AI-6366f1?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-Live-10b981?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-a855f7?style=for-the-badge)

## 🚀 Live Demo
[**Try AI Forge →**](https://YOUR-USERNAME.github.io/ai-forge)

---

## 🧠 What is AI Forge?

AI Forge is a **Generative AI application** that uses one AI model to generate and configure other AI models. You describe a task in plain English — AI Forge designs a complete AI agent for it in seconds.

### The Meta-AI Concept
```
Your description → AI Forge → Gemini/Groq API → AI designs another AI → You get a custom agent
```

---

## ✨ Features

- 🤖 **Instant AI Model Generation** — Describe any task, get a fully configured AI agent
- ⚡ **Auto Category Detection** — Automatically detects the right category as you type
- 💬 **Chat with your Models** — Full conversation interface with history
- 📚 **Model Library** — Save and manage multiple AI agents
- 📤 **Export Models** — Download as JSON or Python code
- 🔒 **100% Private** — Your API key never leaves your browser
- 🌍 **Works Everywhere** — Supports Groq (free, no billing) + Google Gemini

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| AI Provider | Groq API (Llama 3.3 70B) / Google Gemini |
| Storage | Browser localStorage |
| Deployment | GitHub Pages |

---

## ⚡ Quick Start

1. **Clone the repo**
   ```bash
   git clone https://github.com/YOUR-USERNAME/ai-forge.git
   ```

2. **Open `index.html`** in your browser — no server needed!

3. **Get a free Groq API key** at [console.groq.com/keys](https://console.groq.com/keys)

4. **Paste your key** and start building AI models!

---

## 🏗️ How It Works

### 1. Meta-Prompt Engineering
When you describe a task, AI Forge sends a carefully crafted **meta-prompt** to the AI:
```
"You are an AI system designer. Design a complete AI model for: [your description]
Return JSON with: name, tagline, systemPrompt, temperature, capabilities, examples..."
```

### 2. Auto Category Detection
As you type, a keyword scoring algorithm instantly detects the most relevant category — no API call needed.

### 3. Model Storage
Generated model configurations are stored in `localStorage` as JSON, giving each model a persistent identity, chat history, and settings.

### 4. Chat Layer
Each chat injects the model's `systemPrompt` into every API call, making the AI respond in character.

---

## 📁 Project Structure

```
ai-forge/
├── index.html      # Main app (all-in-one, no build step)
├── style.css       # Design system + component styles
└── README.md       # This file
```

---

## 🌐 Deploy Your Own

### GitHub Pages (Free)
1. Push to GitHub
2. Go to repo **Settings → Pages**
3. Set source to **main branch**
4. Your app is live at `https://YOUR-USERNAME.github.io/ai-forge`

---

## 💡 What Makes This Different from Just Using ChatGPT?

| Feature | ChatGPT | AI Forge |
|---------|---------|---------|
| Persistent named agents | ❌ | ✅ |
| Auto system prompt design | ❌ | ✅ |
| Multiple specialist models | ❌ | ✅ |
| Export as Python code | ❌ | ✅ |
| 100% runs in browser | ❌ | ✅ |
| Your own API key | ❌ | ✅ |

---

## 🔑 API Providers

### Groq (Recommended — Free, No Billing)
- Sign up at [console.groq.com](https://console.groq.com)
- Get key instantly, no credit card needed
- Runs Llama 3.3 70B — extremely fast

### Google Gemini
- Get key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey)
- May require billing in some regions

---

## 📄 License

MIT License — free to use, modify, and distribute.

---

Built with ❤️ using Generative AI
