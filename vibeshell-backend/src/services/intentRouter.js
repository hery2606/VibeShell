import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load portfolio data safely
const dataPath = path.join(__dirname, '../portfolioData.json');
const PORTFOLIO_DATA = JSON.parse(fs.readFileSync(dataPath, 'utf-8'));

const SECTION_REGISTRY = PORTFOLIO_DATA.sections;
const PROJECT_META = PORTFOLIO_DATA.projects;

// ─── Score Thresholds ────────────────────────────────────────────
const MIN_SCORE_THRESHOLD = 1;
const HIGH_CONFIDENCE_SCORE = 2.5;

const NAVIGATION_TRIGGERS = [
  'buka', 'open', 'lihat', 'show', 'go to', 'ke ', 'scroll', 'arahkan',
  'pindah', 'take me', 'jump to', 'navigate', 'tunjukin', 'tampilkan',
  'mau ke', 'ingin ke', 'ke bagian', 'ke section',
];

// ─── Off-Topic Detection ─────────────────────────────────────────
// Patterns that indicate the user is asking something outside portfolio context.
const OFF_TOPIC_PATTERNS = [
  // Programming help requests
  /\b(buatin?|buat(?:kan)?|write|code|tulis(?:kan)?)\s+(script|kode|code|program|function|fungsi|class|api)\b/i,
  /\b(debug|fix|solve|selesaikan|perbaiki)\s+(bug|error|code|kode)\b/i,
  // Math / calculations
  /\b(hitung|calculate|berapa\s+\d|what\s+is\s+\d|\d\s*[+\-*/]\s*\d)/i,
  // General knowledge / trivia
  /\b(siapa\s+presiden|who\s+is\s+the\s+president|capital\s+of|ibu\s*kota)\b/i,
  /\b(apa\s+itu|what\s+is)\s+(?!heri|portofolio|portfolio|project|projek)/i,
  // Weather, news, etc.
  /\b(cuaca|weather|berita|news|gosip)\b/i,
  // Translation / language tasks
  /\b(translate|terjemahkan|artikan)\b/i,
  // Creative writing unrelated to portfolio
  /\b(cerita|story|puisi|poem|lagu|song|essay)\b/i,
  // Explicit off-topic
  /\b(game|movie|film|musik|music|resep|recipe|masak|cook)\b/i,
];

// Whitelist - if matched, the message is always considered on-topic
const ON_TOPIC_OVERRIDES = [
  /heri/i,
  /portofolio|portfolio/i,
  /project|projek|proyek/i,
  ...PROJECT_META.flatMap(p => [
    new RegExp(escapeRegex(p.slug), 'i'),
    new RegExp(escapeRegex(p.title), 'i'),
  ]),
  // Friendly banter, jokes, laughter, and appreciation keywords
  /haha|wkwk|hehe|lol|kocak|gokil|lucu|canda|guyon|joke/i,
  /siapa\s+(kamu|lu|mu)|who\s+are\s+you|robot|ai|bot|pacar|kekasih|nikah|kayang|makan|minum/i,
  /hebat|keren|mantap|mantul|bagus|cool|awesome|ganteng|cantik/i,
  // Terminal features, limitations, and commands
  /terminal|chat|batasan|limit|fitur|perintah|command/i,
];

// ─── Project Matching ────────────────────────────────────────────
const PROJECT_ALIASES = PROJECT_META.map((p, idx) => ({
  slug: p.slug,
  title: p.title,
  id: idx + 1,
  category: p.category,
  searchTerms: [
    p.slug.toLowerCase(),
    p.title.toLowerCase(),
    ...p.title.toLowerCase().split(/[\s-]+/).filter(w => w.length > 2),
  ],
}));

const PROJECT_REFERENCE_TRIGGERS = [
  'project', 'projek', 'proyek', 'detail', 'tentang', 'about', 'case study',
  'show', 'lihat', 'buka', 'open', 'jelaskan', 'explain', 'ceritain',
];

// Slang, Typos & Mixed Language Dictionary for token normalization
const SLANG_TYPO_MAP = {
  // Slang & pronoun translations
  'lu': 'kamu',
  'luo': 'kamu',
  'elo': 'kamu',
  'u': 'kamu',
  'mu': 'kamu',
  'gw': 'saya',
  'gua': 'saya',
  'gue': 'saya',
  'gwe': 'saya',
  'gweeh': 'saya',
  'aku': 'saya',
  
  // Typos & Slang for verbs/actions
  'pake': 'pakai',
  'pakek': 'pakai',
  'pakey': 'pakai',
  'pakei': 'pakai',
  'tunjukin': 'lihat',
  'tampilin': 'lihat',
  'liatin': 'lihat',
  'liat': 'lihat',
  'sekrol': 'scroll',
  'skrol': 'scroll',
  'bukak': 'buka',
  
  // Typos & Slang for portfolio terms
  'projek': 'project',
  'proyek': 'project',
  'poyek': 'project',
  'prject': 'project',
  'portopolio': 'portfolio',
  'potofolio': 'portfolio',
  'porfolo': 'portfolio',
  'portofolo': 'portfolio',
  'portofoli': 'portfolio',
  'ekspiriens': 'experience',
  'ekspirens': 'experience',
  'expi': 'experience',
  'exp': 'experience',
  'kerjaan': 'experience',
  'magang': 'experience',
  'intern': 'experience',
  'skil': 'skill',
  'skils': 'skill',
  'kemampuan': 'skill',
  'keahlian': 'skill',
  
  // Typos & Slang for contact
  'kontak': 'contact',
  'hub': 'contact',
  'hubungi': 'contact',
  'imel': 'contact',
  'sosmed': 'contact',
  'medsos': 'contact',
  'linkin': 'linkedin',
  
  // Projects name typos mapping
  'baserealms': 'base realms',
  'realms': 'base realms',
  'leads up': 'leadsup',
  'leadup': 'leadsup',
  'polsek': 'polsek rembang',
  'rembang': 'polsek rembang',
  'flood': 'flood segmentation',
  'banjir': 'flood segmentation',
  'qmeal': 'qmeal e-kantin',
  'kantin': 'qmeal e-kantin',
  'sitemu': 'sitemu lost found',
  'lost': 'sitemu lost found',
  'found': 'sitemu lost found',
  'vegetable': 'vegetable image classification',
  'sayur': 'vegetable image classification',
  'accounting': 'financial assistant bot',
  'finance': 'financial assistant bot',
  'keuangan': 'financial assistant bot'
};

// ─── Utility Functions ───────────────────────────────────────────
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Levenshtein Distance helper for typo tolerance
function levenshteinDistance(s1, s2) {
  const m = s1.length;
  const n = s2.length;
  if (Math.abs(m - n) > 2) return 99; // Quick length filter

  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (s1[i - 1] === s2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + 1
        );
      }
    }
  }
  return dp[m][n];
}

function isFuzzyMatch(word, target) {
  if (word === target) return true;
  const wLen = word.length;
  const tLen = target.length;
  if (Math.abs(wLen - tLen) > 2) return false;

  const dist = levenshteinDistance(word, target);
  if (tLen >= 6) {
    return dist <= 2;
  }
  if (tLen >= 4) {
    return dist <= 1;
  }
  return false;
}

function normalize(text) {
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');

  // Map slang, typos, and mixed language tokens to standard counterparts
  return raw
    .split(' ')
    .map(word => SLANG_TYPO_MAP[word] || word)
    .join(' ');
}

function hasNavigationTrigger(normalizedMsg) {
  // 1. Direct multi-word check
  const directMatch = NAVIGATION_TRIGGERS.some(trigger => normalizedMsg.includes(trigger));
  if (directMatch) return true;

  // 2. Fuzzy token check
  const words = normalizedMsg.split(' ');
  const SINGLE_WORD_TRIGGERS = ['buka', 'open', 'lihat', 'show', 'scroll', 'arahkan', 'pindah', 'tunjukin', 'tampilkan', 'navigate', 'jump'];
  
  for (const word of words) {
    for (const trigger of SINGLE_WORD_TRIGGERS) {
      if (isFuzzyMatch(word, trigger)) {
        return true;
      }
    }
  }
  return false;
}

function wordCount(text) {
  if (!text) return 0;
  return text.split(' ').filter(Boolean).length;
}

function tokenize(text) {
  return normalize(text)
    .split(' ')
    .filter(token => token.length > 2);
}

function scoreProjectMention(normalizedMsg, project) {
  let score = 0;

  if (normalizedMsg.includes(project.slug)) score += 5;
  if (normalizedMsg.includes(project.title.toLowerCase())) score += 4;

  const msgWords = normalizedMsg.split(' ');

  for (const term of project.searchTerms) {
    if (term.length < 3) continue;
    
    if (term.includes(' ')) {
      if (normalizedMsg.includes(term)) score += 1;
    } else {
      for (const word of msgWords) {
        if (word === term) {
          score += 1.5;
          break;
        } else if (isFuzzyMatch(word, term)) {
          score += 1.0;
          break;
        }
      }
    }
  }

  const msgTokens = tokenize(normalizedMsg);
  const projectTokens = tokenize(project.title).concat(tokenize(project.slug));
  const overlap = msgTokens.filter(token => projectTokens.includes(token)).length;
  score += overlap * 1.5;

  return score;
}

function scoreSynonyms(normalizedMsg, synonyms) {
  let score = 0;
  const msgWords = normalizedMsg.split(' ');

  for (const synonym of synonyms) {
    // If synonym has multiple words, use direct substring check
    if (synonym.includes(' ')) {
      if (normalizedMsg.includes(synonym)) {
        const wordCount = synonym.split(' ').length;
        score += 1 + (wordCount - 1) * 0.5;
      }
    } else {
      // Single-word synonym: check exact and fuzzy match against each token
      for (const word of msgWords) {
        if (word === synonym) {
          score += 1.5;
          break;
        } else if (isFuzzyMatch(word, synonym)) {
          score += 1.0;
          break;
        }
      }
    }
  }
  return score;
}

function matchProjectIntent(normalizedMsg) {
  const hasOpenTrigger = hasNavigationTrigger(normalizedMsg);
  const hasProjectContext = PROJECT_REFERENCE_TRIGGERS.some(t => normalizedMsg.includes(t));

  let best = null;
  let secondBest = null;

  for (const project of PROJECT_ALIASES) {
    const score = scoreProjectMention(normalizedMsg, project);
    if (!best || score > best.score) {
      secondBest = best;
      best = { slug: project.slug, score };
    } else if (!secondBest || score > secondBest.score) {
      secondBest = { slug: project.slug, score };
    }
  }

  if (!best || best.score < 3) return null;

  const margin = best.score - (secondBest?.score || 0);
  const isClear = margin >= 1.25;

  if ((hasOpenTrigger || hasProjectContext) && isClear) {
    return { slug: best.slug };
  }

  return null;
}

function matchSectionIntent(normalizedMsg) {
  let bestAction = null;
  let bestScore = 0;
  let secondBestScore = 0;

  for (const section of SECTION_REGISTRY) {
    const score = scoreSynonyms(normalizedMsg, section.synonyms);
    if (score > bestScore) {
      secondBestScore = bestScore;
      bestScore = score;
      bestAction = section.id;
    } else if (score > secondBestScore) {
      secondBestScore = score;
    }
  }

  if (bestScore < MIN_SCORE_THRESHOLD) return null;

  const msgWordCount = wordCount(normalizedMsg);
  const triggeredByNavVerb = hasNavigationTrigger(normalizedMsg);
  const hasClearWinner = bestScore - secondBestScore >= 0.75;
  const shortQuery = msgWordCount <= 6;

  if (triggeredByNavVerb) return bestAction;
  if (bestScore >= HIGH_CONFIDENCE_SCORE && hasClearWinner) return bestAction;
  if (shortQuery && bestScore >= 1.5 && hasClearWinner) return bestAction;

  return null;
}

// ─── Public API ──────────────────────────────────────────────────

/**
 * Detect if a message is off-topic.
 */
export function detectOffTopic(userMessage, lang = 'id') {
  const msg = normalize(userMessage);

  const isOverridden = ON_TOPIC_OVERRIDES.some(pattern => pattern.test(msg));
  if (isOverridden) return null;

  const isOffTopic = OFF_TOPIC_PATTERNS.some(pattern => pattern.test(msg));
  if (!isOffTopic) return null;

  return lang === 'en'
    ? "Hey, that's outside my portfolio scope! Feel free to ask about my projects, skills, or experience."
    : "Wah, itu di luar konteks portofolio saya. Tanya aja soal project, skill, atau pengalaman saya!";
}

/**
 * Simple language detector.
 */
export function detectLanguage(userMessage) {
  const indonesianMarkers = [
    'apa', 'siapa', 'dimana', 'bagaimana', 'gimana', 'kapan',
    'bisa', 'buka', 'lihat', 'tolong', 'kasih', 'tahu',
    'ceritakan', 'jelaskan', 'tentang', 'nya', 'aku', 'kamu',
    'dia', 'saya', 'kalau', 'yang', 'dan', 'atau', 'ini', 'itu',
    'mau', 'ingin', 'dong', 'deh', 'sih', 'aja', 'gak', 'nggak',
  ];

  const words = normalize(userMessage).split(' ');
  const idCount = words.filter(w => indonesianMarkers.includes(w)).length;

  return idCount >= 1 ? 'id' : 'en';
}

/**
 * Resolve the user's message to a navigation action.
 */
export function resolveAction(userMessage) {
  const msg = normalize(userMessage);

  const projectMatch = matchProjectIntent(msg);
  if (projectMatch) {
    return {
      action: 'open_project',
      params: { project_name: projectMatch.slug },
    };
  }

  const sectionAction = matchSectionIntent(msg);
  if (sectionAction) {
    return { action: sectionAction, params: null };
  }

  return { action: null, params: null };
}
