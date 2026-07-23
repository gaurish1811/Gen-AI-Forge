# VaultMind — Air-Gapped Privacy-First Executive Assistant

> **A local RAG-based AI assistant that processes sensitive documents entirely on-device. Zero cloud. Zero data egress.**

![Python](https://img.shields.io/badge/Python-3.12-blue) ![LangChain](https://img.shields.io/badge/LangChain-0.2-green) ![Ollama](https://img.shields.io/badge/Ollama-Local_LLM-orange) ![ChromaDB](https://img.shields.io/badge/ChromaDB-Vector_DB-purple) ![Streamlit](https://img.shields.io/badge/Streamlit-UI-red)

---

## What It Does

VaultMind lets you upload sensitive documents (PDFs, Word files, text) and ask natural language questions about them — all processed locally on your machine using a quantized 7B LLM. **No data is ever sent to any external server.**

- **Ask questions** across hundreds of documents in seconds
- **Summarize** contracts, reports, emails
- **Extract** specific information with source citations
- **Zero cloud dependency** — works fully offline

---

## Architecture

```
Your Documents (PDF/DOCX/TXT)
        ↓
[HuggingFace SentenceTransformers]  ← local embedding model
        ↓
[ChromaDB Vector Store]             ← local vector database (on disk)
        ↓
[LangChain RAG Pipeline]            ← retrieves relevant context
        ↓
[Ollama — Llama3 7B Q4]             ← local LLM inference
        ↓
Your Answer  ← 0 bytes sent to cloud
```

---

## Tech Stack

| Component | Technology | Purpose |
|---|---|---|
| LLM Inference | Ollama / Llama.cpp | Quantized local LLM |
| Orchestration | LangChain | RAG pipeline |
| Vector DB | ChromaDB | Local semantic storage |
| Embeddings | SentenceTransformers | Local text embeddings |
| UI | Streamlit | Web interface |
| Doc Parsing | PyPDF, python-docx | File loading |

---

## Setup & Run

### Prerequisites
- Python 3.10+
- [Ollama](https://ollama.com/download) installed

### 1. Install Ollama & pull a model
```bash
# After installing Ollama, pull the model
ollama pull llama3
```

### 2. Install Python dependencies
```bash
cd app
pip install -r requirements.txt
```

### 3. Run VaultMind
```bash
# In one terminal — start Ollama
ollama serve

# In another terminal — start the app
cd app
streamlit run main.py
```

### 4. Open in browser
Navigate to `http://localhost:8501`

---

## Usage

1. **Upload** documents using the sidebar uploader
2. Click **"Ingest Documents"** — they get embedded locally
3. **Ask questions** in the chat input
4. See answers with source citations and response time
5. **Privacy Monitor** always shows 0 network calls

---

## Resume Bullets

```
• Built a privacy-first local RAG system using LangChain, ChromaDB, and Ollama — 
  processes sensitive documents entirely on-device with zero cloud dependency

• Implemented 4-bit quantized LLM inference on consumer hardware using Llama 3 
  via Ollama/Llama.cpp, achieving sub-2s response times

• Designed full-stack architecture integrating local vector embeddings (SentenceTransformers), 
  semantic retrieval (ChromaDB), and a Streamlit UI — deployed as a standalone air-gapped assistant
```

---

## Project Structure

```
vaultmind/
├── app/
│   ├── main.py           # Streamlit UI
│   ├── rag_engine.py     # Core RAG logic
│   └── requirements.txt  # Dependencies
├── index.html            # Landing page
├── style.css
├── script.js
└── README.md
```

---

*Built with zero cloud dependencies. Your data stays on your machine.*
