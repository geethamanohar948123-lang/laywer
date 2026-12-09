import json
import os
from datetime import datetime
from typing import List, Optional
from fastapi import FastAPI
from pydantic import BaseModel, Field

from indexer import load_corpus_documents, CHROMA_PERSIST_DIR, COLLECTION_NAME

try:
    import chromadb
except ImportError:
    chromadb = None

try:
    from google import genai
    from google.genai import types
except ImportError:
    genai = None
    types = None

TRANSITION_DATE = datetime(2024, 7, 1)

app = FastAPI(title="LegalConnect v2.0 RAG Engine", version="2.0.0")
CORPUS_DOCS = load_corpus_documents()


class AnalyzeRequest(BaseModel):
    narrative: str
    incident_date: str
    category: Optional[str] = None
    language: Optional[str] = "en"


class StatutorySuggestion(BaseModel):
    act: str
    shortCode: str
    section: str
    title: str
    relevanceScore: float
    explanation: str
    matchedFacts: List[str] = Field(default_factory=list)
    cognizable: Optional[bool] = None
    bailable: Optional[bool] = None


class RagAnalysisResponse(BaseModel):
    applicableRegime: str
    incidentDate: str
    transitionRuleApplied: str
    summaryFacts: List[str]
    suggestions: List[StatutorySuggestion]
    disclaimer: str
    modelUsed: str


def determine_regime(incident_date_str: str) -> str:
    try:
        dt = datetime.fromisoformat(incident_date_str[:10])
    except ValueError:
        dt = datetime.utcnow()
    return "NEW_CRIMINAL_LAWS_2023" if dt >= TRANSITION_DATE else "LEGACY_IPC_CRPC_IEA"


def hybrid_retrieve(query: str, regime: str, top_k: int = 5):
    allowed_regimes = {regime, "SPECIAL_ACT"}
    candidates = [d for d in CORPUS_DOCS if d["metadata"]["regime"] in allowed_regimes]

    # Try ChromaDB vector search first if available
    if chromadb is not None and os.path.exists(CHROMA_PERSIST_DIR):
        try:
            client = chromadb.PersistentClient(path=CHROMA_PERSIST_DIR)
            collection = client.get_collection(COLLECTION_NAME)
            res = collection.query(
                query_texts=[query],
                n_results=min(top_k, len(candidates)),
                where={"regime": {"$in": list(allowed_regimes)}},
            )
            ids = res.get("ids", [[]])[0]
            id_map = {d["id"]: d for d in candidates}
            matched = [id_map[i] for i in ids if i in id_map]
            if matched:
                return matched
        except Exception:
            pass

    # Keyword + lexical overlap fallback
    tokens = {t.strip(".,!?;:\"'()").lower() for t in query.split() if len(t) > 2}
    scored = []
    for doc in candidates:
        raw = doc["raw"]
        haystack = f"{raw['title']} {raw['text']} {' '.join(raw.get('keywords', []))}".lower()
        kw_hits = sum(2 for kw in raw.get("keywords", []) if kw.lower() in query.lower())
        tok_hits = sum(1 for t in tokens if t in haystack)
        score = kw_hits + tok_hits
        scored.append((score, doc))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [d for s, d in scored[:top_k] if s > 0] or candidates[:3]


@app.get("/health")
def health():
    return {"status": "ok", "corpus_sections": len(CORPUS_DOCS)}


@app.post("/analyze", response_model=RagAnalysisResponse)
def analyze_case(req: AnalyzeRequest):
    regime = determine_regime(req.incident_date)
    transition_note = (
        "Incident >= 2024-07-01: Applying BNS / BNSS / BSA 2023 + Special Acts"
        if regime == "NEW_CRIMINAL_LAWS_2023"
        else "Incident < 2024-07-01: Applying Legacy IPC / CrPC / Indian Evidence Act + Special Acts"
    )
    retrieved = hybrid_retrieve(req.narrative, regime, top_k=5)

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if api_key and genai is not None and types is not None:
        try:
            client = genai.Client(api_key=api_key)
            context_text = json.dumps([d["raw"] for d in retrieved], indent=2)
            prompt = (
                f"You are an Indian legal research assistant. Analyze the client's narrative ONLY using the "
                f"retrieved statutory provisions below (regime: {regime}). Extract concise neutral facts and map "
                f"relevant sections with clear reasoning. Do NOT invent sections outside the context.\n\n"
                f"Incident Date: {req.incident_date}\nNarrative: {req.narrative}\n\n"
                f"Retrieved Bare-Act Corpus:\n{context_text}"
            )
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=RagAnalysisResponse,
                    temperature=0.1,
                ),
            )
            parsed = RagAnalysisResponse.model_validate_json(response.text)
            parsed.applicableRegime = regime
            parsed.transitionRuleApplied = transition_note
            parsed.modelUsed = "gemini-2.5-flash"
            return parsed
        except Exception:
            pass

    # Deterministic grounded fallback when GEMINI_API_KEY is not configured
    suggestions = []
    for idx, doc in enumerate(retrieved):
        raw = doc["raw"]
        matched_kw = [kw for kw in raw.get("keywords", []) if kw.lower() in req.narrative.lower()]
        suggestions.append(
            StatutorySuggestion(
                act=raw["act"],
                shortCode=raw["shortCode"],
                section=raw["section"],
                title=raw["title"],
                relevanceScore=round(max(0.55, 0.94 - idx * 0.08), 2),
                explanation=f"Retrieved under {regime} based on statutory elements: {raw['text'][:180]}...",
                matchedFacts=matched_kw or [raw["title"]],
                cognizable=raw.get("cognizable"),
                bailable=raw.get("bailable"),
            )
        )

    return RagAnalysisResponse(
        applicableRegime=regime,
        incidentDate=req.incident_date,
        transitionRuleApplied=transition_note,
        summaryFacts=[
            f"Incident Date recorded: {req.incident_date}",
            f"Statutory Regime: {regime}",
            f"Primary narrative excerpt: {req.narrative[:200]}",
        ],
        suggestions=suggestions,
        disclaimer="AI-assisted statutory retrieval for advocate review only. Not legal advice; advocate verification required.",
        modelUsed="grounded-hybrid-fallback",
    )
