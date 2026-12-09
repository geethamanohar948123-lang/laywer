import json
import os
from pathlib import Path

try:
    import chromadb
except ImportError:
    chromadb = None

CORPUS_DIR = Path(__file__).parent / "corpus"
CHROMA_PERSIST_DIR = os.getenv("CHROMA_PERSIST_DIR", str(Path(__file__).parent / "chroma_db"))
COLLECTION_NAME = "indian_bare_acts_v2"


def load_corpus_documents():
    docs = []
    for json_file in sorted(CORPUS_DIR.glob("*.json")):
        with open(json_file, "r", encoding="utf-8") as f:
            items = json.load(f)
            for idx, item in enumerate(items):
                doc_id = f"{item['shortCode']}_{item['section'].replace(' ', '_')}_{idx}"
                docs.append({
                    "id": doc_id,
                    "document": f"{item['act']} {item['section']} - {item['title']}: {item['text']} Keywords: {', '.join(item.get('keywords', []))}",
                    "metadata": {
                        "act": item["act"],
                        "shortCode": item["shortCode"],
                        "regime": item["regime"],
                        "effectiveDate": item["effectiveDate"],
                        "section": item["section"],
                        "title": item["title"],
                        "cognizable": str(item.get("cognizable")),
                        "bailable": str(item.get("bailable")),
                    },
                    "raw": item,
                })
    return docs


def build_index():
    docs = load_corpus_documents()
    if chromadb is None:
        print(f"[Indexer] chromadb not installed; loaded {len(docs)} sections for in-memory hybrid retrieval.")
        return len(docs)

    client = chromadb.PersistentClient(path=CHROMA_PERSIST_DIR)
    try:
        client.delete_collection(COLLECTION_NAME)
    except Exception:
        pass

    collection = client.create_collection(name=COLLECTION_NAME)
    collection.add(
        ids=[d["id"] for d in docs],
        documents=[d["document"] for d in docs],
        metadatas=[d["metadata"] for d in docs],
    )
    print(f"[Indexer] Indexed {len(docs)} bare-act sections into ChromaDB at {CHROMA_PERSIST_DIR}")
    return len(docs)


if __name__ == "__main__":
    build_index()
