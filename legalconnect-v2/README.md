# LegalConnect v2.0 — Intelligent Legal Case & Evidence Coordination Platform

**LegalConnect v2.0** is a secure, role-based, three-portal legal case management and evidence coordination platform tailored for the Indian legal system.

## Architectural Positioning
- **Independent Coordination Platform:** LegalConnect is *not* a replacement for CCTNS, e-Courts, or official police/judicial databases.
- **Standalone Resilience:** Client and Lawyer workflows operate 100% end-to-end even when a Police/Investigation Officer (IO) has not logged in or linked records (`UNVERIFIED_COPY` vs `IO_VERIFIED`).
- **Indian Legal Compliance:**
  - **BCI Rule 36 Neutrality:** Unranked, non-promotional lawyer discovery (filterable only by practice category, city, language, and Bar enrolment year).
  - **Transitional Law Filtering:** Statutory RAG retrieval filtered by `case.incidentDate` (`< 2024-07-01` → IPC / CrPC / Indian Evidence Act; `>= 2024-07-01` → BNS / BNSS / BSA).
  - **Immutable Raw Intake:** Client's original `rawNarrative` is stored immutably; AI-structured facts live separately in `structuredFacts`.
  - **Court-Order NOC Override:** Mid-case lawyer transfer supports both standard NOC grant and Court-Order / Vakalatnama Substitution upload on dispute/refusal.

## Project Structure
- `client/` — React (Vite) + Tailwind CSS + Lucide React + `en`/`kn`/`hi` i18n
- `server/` — Node.js + Express + MongoDB (Mongoose) + RBAC/IDOR middleware + SHA-256 & HMAC signed URLs + hash-chained `AuditLog`
- `rag-engine/` — Python FastAPI + ChromaDB + Gemini `gemini-2.5-flash` Structured JSON statutory mapper + versioned Bare-Act JSON corpus

## Quick Start

### 1. Backend (`server/`)
```bash
cd server
cp .env.example .env
npm install
npm run seed   # Seeds demo Client, Lawyer A, Lawyer B, Police IO, and sample cases
npm run dev
```

### 2. Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```

### 3. RAG Engine (`rag-engine/`)
```bash
cd rag-engine
pip install -r requirements.txt
python indexer.py
uvicorn legal_rag_service:app --host 0.0.0.0 --port 8000
```

### Docker Compose
```bash
docker-compose up --build
```
