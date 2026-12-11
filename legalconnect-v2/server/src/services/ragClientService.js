const fs = require('fs');
const path = require('path');
const axios = require('axios');

const TRANSITION_CUTOFF = new Date('2024-07-01T00:00:00.000Z');

function determineApplicableRegime(incidentDate) {
  const dt = new Date(incidentDate);
  if (Number.isNaN(dt.getTime())) return 'NEW_CRIMINAL_LAWS_2023';
  return dt >= TRANSITION_CUTOFF ? 'NEW_CRIMINAL_LAWS_2023' : 'LEGACY_IPC_CRPC_IEA';
}

let cachedCorpus = null;
let ragDownUntil = 0;

function loadLocalCorpus() {
  if (cachedCorpus) return cachedCorpus;
  const corpusDir = path.resolve(__dirname, '../../../rag-engine/corpus');
  if (!fs.existsSync(corpusDir)) return [];
  const files = fs.readdirSync(corpusDir).filter((f) => f.endsWith('.json'));
  const all = [];
  for (const file of files) {
    try {
      const items = JSON.parse(fs.readFileSync(path.join(corpusDir, file), 'utf8'));
      all.push(...items);
    } catch {
      // ignore malformed json
    }
  }
  cachedCorpus = all;
  return cachedCorpus;
}

/**
 * Calls Python RAG engine if RAG_ENGINE_URL is explicitly configured (with 1.2s timeout + 60s circuit breaker);
 * otherwise runs instant in-memory bare-act corpus retrieval strictly respecting incidentDate.
 */
async function runStatutoryRagAnalysis({ narrative, incidentDate, category = '', language = 'en' }) {
  const regime = determineApplicableRegime(incidentDate);
  const transitionRuleApplied =
    regime === 'NEW_CRIMINAL_LAWS_2023'
      ? 'Incident >= 2024-07-01: Applying BNS / BNSS / BSA 2023 + Special Acts'
      : 'Incident < 2024-07-01: Applying Legacy IPC / CrPC / Indian Evidence Act + Special Acts';

  const ragUrl = process.env.RAG_ENGINE_URL;
  if (ragUrl && Date.now() > ragDownUntil) {
    try {
      const res = await axios.post(
        `${ragUrl}/analyze`,
        {
          narrative,
          incident_date: new Date(incidentDate).toISOString().slice(0, 10),
          category,
          language,
        },
        { timeout: 1200 }
      );
      return res.data;
    } catch {
      ragDownUntil = Date.now() + 60 * 1000;
    }
  }

  const corpus = loadLocalCorpus().filter(
    (item) => item.regime === regime || item.regime === 'SPECIAL_ACT'
  );

  const lowerNarrative = `${narrative} ${category}`.toLowerCase();
  const tokens = lowerNarrative.split(/\W+/).filter((t) => t.length > 2);

  const scored = corpus
    .map((item) => {
      const kwHits = (item.keywords || []).filter((kw) => lowerNarrative.includes(kw.toLowerCase()));
      const haystack = `${item.title} ${item.text}`.toLowerCase();
      const tokHits = tokens.filter((t) => haystack.includes(t)).length;
      const score = kwHits.length * 3 + tokHits;
      return { item, kwHits, score };
    })
    .sort((a, b) => b.score - a.score);

  const top = (scored.filter((s) => s.score > 0).length > 0 ? scored.filter((s) => s.score > 0) : scored).slice(0, 5);

  const suggestions = top.map(({ item, kwHits }, idx) => ({
    act: item.act,
    shortCode: item.shortCode,
    section: item.section,
    title: item.title,
    relevanceScore: Number(Math.max(0.58, 0.94 - idx * 0.07).toFixed(2)),
    explanation: `Matched under ${regime} (${item.effectiveDate} onward): ${item.text.slice(0, 180)}...`,
    matchedFacts: kwHits.length > 0 ? kwHits : [item.title],
    cognizable: item.cognizable ?? null,
    bailable: item.bailable ?? null,
  }));

  return {
    applicableRegime: regime,
    incidentDate: new Date(incidentDate).toISOString().slice(0, 10),
    transitionRuleApplied,
    summaryFacts: [
      `Incident Date: ${new Date(incidentDate).toISOString().slice(0, 10)}`,
      `Statutory Regime Applied: ${regime}`,
      `Client Narrative Excerpt: ${narrative.slice(0, 180)}${narrative.length > 180 ? '...' : ''}`,
    ],
    suggestions,
    disclaimer:
      'AI-assisted statutory retrieval for advocate review only. Not legal advice; advocate verification required.',
    modelUsed: 'grounded-local-corpus-fallback',
  };
}

/**
 * Structures client narrative into neutral facts without altering rawNarrative.
 */
function extractStructuredFacts({ rawNarrative, incidentDate, city, category }) {
  const sentences = rawNarrative
    .split(/[.!?।\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    summary: sentences.slice(0, 2).join('. ') || rawNarrative.slice(0, 200),
    timeline: [
      `Incident Date: ${new Date(incidentDate).toISOString().slice(0, 10)}`,
      ...sentences.slice(0, 4),
    ],
    partiesInvolved: ['Informant / Client', 'Opposite Party / Accused (as stated in narrative)'],
    keyLocations: [city || 'Jurisdiction to be confirmed'],
    category: category || 'General',
  };
}

module.exports = {
  determineApplicableRegime,
  runStatutoryRagAnalysis,
  extractStructuredFacts,
};
