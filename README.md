# LegalConnect v2.0 — Intelligent Legal Case & Evidence Coordination Platform

> **An independent, zero-trust legal coordination platform for the Indian legal ecosystem** — connecting **Clients**, **Advocates**, and **Investigation Officers (Police IO)** with cryptographic evidence integrity, Bar Council of India (BCI) Rule 36 neutrality, and automated 2024 Transitional Law (BNS / BNSS / BSA vs. IPC / CrPC / IEA) statutory mapping.

- **Live Web App (Vercel):** https://laywer-ten.vercel.app
- **Live API Health (Render):** https://laywer-ato0.onrender.com/api/health
- **Database & Private Vault:** MongoDB + Supabase PostgreSQL & Storage (`legalconnect-vault`)

---

## Why LegalConnect v2.0?

| Challenge in Indian Legal Coordination | LegalConnect v2.0 Solution |
| :--- | :--- |
| **Evidence Tampering & Unsecured Sharing** (WhatsApp/email PDFs) | **AES-256-GCM encrypted private vault**, **SHA-256** integrity verification, **5-minute HMAC signed view tokens** with dynamic user watermarks, and an **append-only hash-chained `AuditLog`**. |
| **BCI Rule 36 Violations** (paid lawyer rankings & star ratings) | **Strictly neutral, unranked Advocate Directory** filterable only by practice category, city, language, and Bar enrolment year. |
| **2024 Criminal Law Transition Confusion** | **Transitional Law RAG Filter** driven by `incidentDate` (`< 2024-07-01` → **IPC / CrPC / IEA**; `>= 2024-07-01` → **BNS / BNSS / BSA**). |
| **Mid-Case Lawyer Lock-in & Note Leaks** | **NOC Transfer Workflow + Court-Order / Vakalatnama Substitution Override**, while `PrivateNotebook` notes remain strictly isolated to `ownerLawyerId`. |
| **IO Dependency Bottlenecks** | **Standalone Resilience:** Client & Advocate workflows operate 100% end-to-end with `UNVERIFIED_COPY` uploads until an IO publishes `IO_VERIFIED` records. |

---

## Three-Portal Architecture

1. **Client Portal (`Client`)**
   - Multilingual UI (`English`, `ಕನ್ನಡ`, `हिन्दी`, `తెలుగు`)
   - Neutral BCI Rule 36 Advocate Discovery
   - Immutable Raw Narrative Intake + AI-Structured Fact Confirmation
   - Disclosure-Gated Evidence Viewer (`SHA-256 VERIFIED` + 5-min HMAC token)
   - Downloadable Case Brief, 48-hour SLA tracking, Support & Escalations, and NOC Transfer / Court-Order Override
2. **Advocate Portal (`Lawyer`)**
   - Command Dashboard (Pending Requests, 48h SLA alerts, Pending NOCs, Upcoming Hearings)
   - Anonymized Conflict-of-Interest Check before Case Acceptance
   - Explainable Statutory RAG Mapper (`gemini-2.5-flash` + Bare-Act JSON Corpus)
   - Recorded Sections & Precedents, Isolated Private Notebook, Court Reports (`visibleToClient` toggle), and Advocate History
3. **Police Investigation Officer Portal (`Police_IO`)**
   - Case Lookup by FIR Number, CNR Number, or System Case ID (`LC-...`)
   - Disclosure-Gated Evidence Publishing (`CLIENT_AND_LAWYER`, `LAWYER_ONLY_REDACTED`, `SEALED_COURT_ONLY`)
   - OCR Extraction & Human Verification Drawer

---

## Tech Stack

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide Icons, 4-language i18n (`en`, `kn`, `hi`, `te`)
- **Backend:** Node.js, Express, Mongoose, JWT + Refresh Token Rotation, RBAC & IDOR Middleware, AES-256-GCM + SHA-256 + HMAC
- **Database & Storage:** MongoDB + Supabase PostgreSQL (with `raw_narrative` immutability & append-only `audit_logs` triggers) + Supabase Private Storage
- **AI & RAG Engine:** Python FastAPI, ChromaDB, Gemini `gemini-2.5-flash` Structured JSON Outputs

---

## Local Development

See [`legalconnect-v2/README.md`](./legalconnect-v2/README.md) for local setup, Docker Compose, and RAG engine instructions.
