# LegalConnect v2.0 — Pitch & Presentation Preparation Guide

## 1. 60-Second Elevator Pitch
> "In India, clients, advocates, and police officers still coordinate sensitive FIRs and evidence over WhatsApp and unverified PDFs—leading to tampering risks, mid-case lawyer lock-in, and confusion between legacy IPC/CrPC/IEA laws and the new 2024 BNS/BNSS/BSA criminal codes.
>
> **LegalConnect v2.0** is an independent, zero-trust coordination platform—not a replacement for CCTNS or e-Courts—connecting Clients, Advocates, and Police IOs across three role-guarded portals. Every document is AES-256-GCM encrypted, SHA-256 hashed, and streamed via 5-minute HMAC signed tokens with an append-only hash-chained audit ledger. Advocates are discovered neutrally under BCI Rule 36, and our RAG engine automatically filters statutes by incident date (`< 2024-07-01` vs `>= 2024-07-01`)."

---

## 2. Live Demo Checklist (Before You Present)
1. **Wake up Render Backend (30s before pitching):**
   Open `https://laywer-ato0.onrender.com/api/health` and confirm `{"status":"ok","supabase":{"configured":true,"connected":true}}`.
2. **Open Live Frontend:**
   `https://laywer-ten.vercel.app`
3. **Prepare 3 Fresh Accounts (or register live during the pitch):**
   - **Client** (`Role: Client`)
   - **Advocate A** (`Role: Lawyer`, Bar Enrolment e.g. `KAR/1428/2014`)
   - **Police IO** (`Role: Police_IO`)

---

## 3. 3-Minute Live Demo Script
1. **Multilingual & Neutral Discovery (Client Portal):**
   - Switch UI language between **English**, **ಕನ್ನಡ**, **हिन्दी**, and **తెలుగు**.
   - Open **Advocate Directory** and highlight **BCI Rule 36 compliance** (no star ratings, no paid rankings).
2. **Immutable Intake & Transitional Law (Client Portal):**
   - Open **Submit New Case**. Set Incident Date to `2023-10-15` → show badge switches to **Legacy IPC / CrPC / IEA**. Change to `2025-01-15` → switches to **BNS / BNSS / BSA 2023**.
   - Enter narrative, click **AI Fact Structuring Preview**, confirm, and submit.
   - Upload a document under **Upload Certified Copy (Unverified)** → show it works standalone tagged `UNVERIFIED_COPY` even without a Police IO.
3. **Explainable RAG & Private Notes (Advocate Portal):**
   - Sign in as **Advocate A** → **Incoming Requests** → check Conflict-of-Interest box → **Accept Case**.
   - Open **Active Case Workspace** → click **Run Statutory RAG** → show grounded sections with relevance scores and disclaimer.
   - Add a note in **Private Advocate Notebook** (explain it never leaks on NOC transfer).
4. **Disclosure Gates & Integrity (Police IO Portal):**
   - Sign in as **Police IO** → search the case by System Case ID (`LC-...`) or FIR → publish an `IO_VERIFIED` record with `LAWYER_ONLY_REDACTED` disclosure gate → verify OCR text.
5. **Security Proof (Client Portal):**
   - Sign back in as **Client** → show `LAWYER_ONLY_REDACTED` is hidden, click **Secure View** on a `CLIENT_AND_LAWYER` record to show the **5-minute HMAC token**, **watermark**, and **`SHA-256 VERIFIED`** badge, and download the **Case Brief**.

---

## 4. Likely Judge / Investor Q&A

**Q1: Are you replacing official police (CCTNS) or court (e-Courts) portals?**
> **No.** LegalConnect is an independent coordination layer. Clients and lawyers can coordinate standalone using `UNVERIFIED_COPY` uploads, and when an IO publishes an `IO_VERIFIED` record, both coexist with clear provenance badges.

**Q2: How do you prevent lawyer ranking bias under Bar Council of India rules?**
> Under **BCI Rule 36**, advocates cannot advertise or solicit. Our directory is strictly unranked and non-promotional—filterable only by practice category, city, language, and Bar enrolment year.

**Q3: What if an outgoing lawyer refuses to grant an NOC during a mid-case transfer?**
> We never allow an arbitrary admin bypass. Instead, if an NOC is disputed (`NOC_DISPUTED`), the client can upload a **Court Order / Vakalatnama Substitution** document (`POST /api/client/cases/:caseId/transfer/:transferId/court-override`), which is SHA-256 hashed, encrypted, and logged to the hash-chained `AuditLog`.

**Q4: How do you prevent evidence tampering or unauthorized file access (IDOR)?**
> There are zero public `/uploads` URLs. Files are encrypted at rest with **AES-256-GCM**, hashed with **SHA-256**, and streamed only via **5-minute HMAC signed tokens** after passing JWT `sessionVersion` checks, case-level IDOR middleware, and `disclosureClass` authorization.

**Q5: How do you handle India's 2024 criminal law transition?**
> Every RAG query filters the bare-act corpus by `case.incidentDate`: incidents before `2024-07-01` retrieve **IPC / CrPC / Indian Evidence Act**, while incidents on or after `2024-07-01` retrieve **BNS / BNSS / BSA**.

---

## 5. Feature-by-Feature Guide: How It Works & How to Use It

### A. Authentication, Registration & Multilingual UI
1. **Account Creation & Role-Based Access (`Client`, `Lawyer`, `Police_IO`)**
   - **How it works:** Passwords are hashed with `bcryptjs`; login/registration issues a short-lived JWT (`2h`) + rotating refresh token (`7d`) checked against `user.sessionVersion`. Every protected route enforces role guards (`requireRole`) and case-level IDOR checks (`authorizeCaseAccess`).
   - **How to use:** On `https://laywer-ten.vercel.app`, click **Create Account**, pick your role (`Client`, `Advocate`, or `Police IO`), fill in your details (Advocates can enter their Bar Enrolment Number), and submit.
2. **4-Language UI Switcher (`English`, `ಕನ್ನಡ`, `हिन्दी`, `తెలుగు`)**
   - **How it works:** `AuthContext` loads localized JSON dictionaries (`en.json`, `kn.json`, `hi.json`, `te.json`) and persists your selection in `localStorage`.
   - **How to use:** Use the language dropdown in the top-right navigation bar at any time to switch all portal labels instantly.

### B. Client Portal Features
3. **BCI Rule 36 Neutral Advocate Directory**
   - **How it works:** Queries `LawyerProfile` sorted deterministically by Bar enrolment year with zero star ratings, paid boosts, or promotional badges.
   - **How to use:** Open **Advocate Directory (BCI Rule 36 Neutral)**, filter by Practice Category, City, Language, or Enrolment Year, and click **Select Advocate**.
4. **Immutable Raw Intake & AI Fact Structuring**
   - **How it works:** Your original narrative is saved to `Case.rawNarrative` with `immutable: true` in Mongoose and protected by a PostgreSQL trigger (`trg_immutable_raw_narrative`) in Supabase. AI-organized facts are stored separately in `structuredFacts` only after you check confirmation.
   - **How to use:** Open **Submit New Case**, enter Title, Category, Incident Date, and your narrative, click **AI Fact Structuring Preview**, review the timeline, check the confirmation box, and click **Confirm Structured Facts & Submit**.
5. **Standalone Certified Copy Upload (`UNVERIFIED_COPY`)**
   - **How it works:** Even if a Police IO has not logged in, uploaded files are encrypted with **AES-256-GCM**, hashed with **SHA-256**, and tagged `UNVERIFIED_COPY` until an IO publishes an `IO_VERIFIED` record.
   - **How to use:** Open **My Cases** → select your case → use **Upload Certified Copy (Unverified)** on the right panel to attach your FIR or filing.
6. **5-Minute HMAC Secure Document Viewer & Integrity Badge**
   - **How it works:** No public `/uploads` folder exists. Clicking **Secure View** requests a 5-minute HMAC-SHA256 signed token bound to your user ID and role, decrypts the file, recomputes its SHA-256 hash (`VERIFIED` vs `TAMPERED`), and overlays a user-identifying watermark.
   - **How to use:** Click **Secure View** next to any permitted record in **Case Records & Evidence**.
7. **Case Brief Export & Support Escalations**
   - **How it works:** **Case Brief** compiles case metadata, immutable narrative, confirmed facts, SHA-256 record hashes, and shared court reports into a downloadable `.txt` file. **Support & Escalations** logs tickets (`SLA_DELAY`, `NOC_DISPUTE`, `EVIDENCE_INTEGRITY`, `TECHNICAL`) into `Complaint` and `AuditLog`.
   - **How to use:** Click **Case Brief** inside your case header to download, or open the **Support & Escalations** tab to file and track tickets.
8. **Mid-Case NOC Transfer & Court-Order Override**
   - **How it works:** Initiates a `Transfer` state machine (`NOC_REQUESTED` → `NOC_GRANTED` / `NOC_DISPUTED`). If the outgoing advocate disputes the NOC, the client can upload a Court Order / Vakalatnama Substitution (`COURT_ORDER_OVERRIDE_SUBMITTED` → `COMPLETED`) without an arbitrary admin bypass.
   - **How to use:** Click **Change Advocate / NOC Transfer**, pick the incoming advocate and reason, or upload a Court Order if the NOC is disputed.

### C. Advocate Portal Features
9. **Command Dashboard & Anonymized Conflict Check**
   - **How it works:** Displays pending requests with anonymized summaries (hiding sensitive PII until acceptance), 48-hour SLA countdowns/breaches, pending NOCs, and upcoming hearings.
   - **How to use:** Open **Incoming Requests**, verify there is no conflict of interest with the opposing party, check the confirmation box, and click **Accept Case** (or **Grant / Dispute NOC** for transfer requests).
10. **Explainable Statutory RAG Mapper (`BNS/BNSS/BSA` vs `IPC/CrPC/IEA`)**
    - **How it works:** Sends `case.rawNarrative` and `case.incidentDate` to the RAG engine, filtering bare acts by `incidentDate` (`< 2024-07-01` → legacy IPC/CrPC/IEA; `>= 2024-07-01` → BNS/BNSS/BSA) and returning grounded citations with relevance scores and disclaimers.
    - **How to use:** Open **Active Case Workspace** → click **Run Statutory RAG** → review suggestions and click **Pin** to save sections into **Recorded Sections**.
11. **Isolated Private Notebook & Court Reports**
    - **How it works:** `LawyerNote` documents are strictly queried by `ownerLawyerId === req.user._id` so they never leak to clients, Police IOs, or incoming lawyers after an NOC transfer. `CourtReport` entries use a `visibleToClient` toggle.
    - **How to use:** Add confidential strategy notes in **Private Advocate Notebook**, and log hearing dates/orders in **Court Reports & Hearing Logs** with **Share with Client Portal** toggled as needed.

### D. Police IO Portal Features
12. **Case Lookup, Disclosure-Gated Publishing & OCR Verification**
    - **How it works:** Searches cases by FIR Number, CNR Number, or System Case ID (`LC-...`), encrypts and versions uploaded evidence (`IO_VERIFIED`), enforces disclosure gates (`CLIENT_AND_LAWYER`, `LAWYER_ONLY_REDACTED`, `SEALED_COURT_ONLY`), and extracts OCR text for human confirmation.
    - **How to use:** Search a case in **Case Lookup**, choose the Document Type and Disclosure Gate under **Publish IO-Verified Record**, upload the file, and click **OCR Review** to edit and confirm the extracted text.

