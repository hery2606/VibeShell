import Cerebras from '@cerebras/cerebras_cloud_sdk';
import { generateSystemPrompt, buildScopedContext } from '../services/aiContextBuilder.js';
import { detectOffTopic, detectLanguage, resolveAction } from '../services/intentRouter.js';

// In-memory rate limiting map for Spam Protection
const ipCache = new Map();
const LIMIT_WINDOW_MS = 60 * 1000; // 1 minute window
const MAX_REQUESTS = 15;             // Max 8 requests per minute per IP

// In-memory cache for chat responses
const responseCache = new Map();
const CACHE_EXPIRY_MS = 60 * 60 * 1000; // 1 hour expiry

// Periodic cleanup of expired IP records to prevent memory leaks (every 10 minutes)
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of ipCache.entries()) {
    if (now > record.resetTime) {
      ipCache.delete(ip);
    }
  }
}, 10 * 60 * 1000);

export const handleChatStream = async (req, res) => {
  const { messages, vibe, freeMode } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Invalid request: messages array is required.' });
  }

  // Rate Limiting (Spam Check)
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown-ip';
  const now = Date.now();
  if (!ipCache.has(ip)) {
    ipCache.set(ip, { count: 1, resetTime: now + LIMIT_WINDOW_MS });
  } else {
    const record = ipCache.get(ip);
    if (now > record.resetTime) {
      record.count = 1;
      record.resetTime = now + LIMIT_WINDOW_MS;
    } else {
      record.count += 1;
      if (record.count > MAX_REQUESTS) {
        // Block request immediately and stream a friendly Indonesian warning notice
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders();
        res.write(`data: ${JSON.stringify({ content: "⚠️ **Terdeteksi aktivitas berlebih (Spam Protection)**: Kamu mengirim terlalu banyak pesan dalam waktu singkat. Harap tunggu sekitar 1 menit untuk mencoba kembali." })}\n\n`);
        res.write('data: [DONE]\n\n');
        return res.end();
      }
    }
  }

  const latestUserMessage = [...messages].reverse().find(m => m.role === 'user')?.content || '';
  const lang = detectLanguage(latestUserMessage);

  // Set Server-Sent Events headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Generate cache key
  const cacheKey = `${vibe || 'friendly'}:${freeMode ? 'free' : 'secure'}:${latestUserMessage.toLowerCase().trim()}`;
  const cachedRecord = responseCache.get(cacheKey);

  if (cachedRecord && Date.now() < cachedRecord.expiresAt) {
    console.log(`[Cache Hit] Serving cached response for key: "${cacheKey}"`);
    
    // Resolve and stream action locally if matched
    try {
      const actionObj = resolveAction(latestUserMessage);
      if (actionObj && actionObj.action) {
        res.write(`data: ${JSON.stringify({ action: actionObj.action, params: actionObj.params })}\n\n`);
      }
    } catch (err) {
      console.error('Error resolving action for cached response:', err);
    }

    // Stream the cached content words with small timeout to simulate typewriter
    const words = cachedRecord.content.split(/(\s+)/);
    for (const word of words) {
      if (res.writableEnded) break;
      res.write(`data: ${JSON.stringify({ content: word })}\n\n`);
      await new Promise(resolve => setTimeout(resolve, 8)); // fast typing effect
    }
    
    if (!res.writableEnded) {
      res.write('data: [DONE]\n\n');
      res.end();
    }
    return;
  }

  // Add a 900ms intentional delay to buffer requests, showing a professional loading feel and preventing 429 rate limit spam
  await new Promise(resolve => setTimeout(resolve, 900));

  // Resolve action/intent locally and send immediately if matched
  try {
    const actionObj = resolveAction(latestUserMessage);
    if (actionObj && actionObj.action) {
      res.write(`data: ${JSON.stringify({ action: actionObj.action, params: actionObj.params })}\n\n`);
    }
  } catch (err) {
    console.error('Error resolving action in controller:', err);
  }

  // 1. Off-topic filtering Layer
  const offTopicRejection = freeMode ? null : detectOffTopic(latestUserMessage, lang);
  if (offTopicRejection) {
    res.write(`data: ${JSON.stringify({ content: offTopicRejection })}\n\n`);
    res.write('data: [DONE]\n\n');
    return res.end();
  }

  // 2. Query Context & Inference
  const API_KEY = (process.env.CEREBRAS_API_KEY || '').trim();
  if (!API_KEY) {
    res.write(`data: ${JSON.stringify({ error: 'Cerebras API key is missing on the server.' })}\n\n`);
    res.write('data: [DONE]\n\n');
    return res.end();
  }

  const systemPrompt = generateSystemPrompt(vibe, freeMode);
  const scopedContext = buildScopedContext(latestUserMessage);

  const conversation = [
    { role: 'system', content: systemPrompt },
    ...(scopedContext ? [{ role: 'system', content: scopedContext }] : []),
    ...messages
  ];

  try {
    const cerebras = new Cerebras({
      apiKey: API_KEY
    });

    const stream = await cerebras.chat.completions.create({
      messages: conversation,
      model: 'gpt-oss-120b',
      stream: true,
      max_completion_tokens: 1024, // Constrained limit to prevent token waste
      temperature: 0.35,            // Structured response consistency
      top_p: 1,
    });

    let fullResponseContent = '';
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        fullResponseContent += content;
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    // Cache the successful response
    if (fullResponseContent.trim()) {
      responseCache.set(cacheKey, {
        content: fullResponseContent,
        expiresAt: Date.now() + CACHE_EXPIRY_MS
      });
      console.log(`[Cache Write] Cached response for key: "${cacheKey}"`);
    }
    
    res.write('data: [DONE]\n\n');
    res.end();

  } catch (error) {
    console.error('Error with Cerebras SDK chat stream:', error);
    console.log('Cerebras API call failed. Triggering local fallback stream.');
    const fallbackText = getLocalFallbackResponse(latestUserMessage, lang);
    
    // Cache the fallback response to avoid calling API next time
    if (fallbackText.trim()) {
      responseCache.set(cacheKey, {
        content: fallbackText,
        expiresAt: Date.now() + CACHE_EXPIRY_MS
      });
    }

    await streamText(fallbackText, res);
  }
};

// --- Local Offline Fallback Stream Helpers ---

async function streamText(text, res) {
  const words = text.split(' ');
  for (let i = 0; i < words.length; i++) {
    if (res.writableEnded) break;
    const word = words[i];
    const suffix = i === words.length - 1 ? '' : ' ';
    res.write(`data: ${JSON.stringify({ content: word + suffix })}\n\n`);
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  if (!res.writableEnded) {
    res.write('data: [DONE]\n\n');
    res.end();
  }
}

function getLocalFallbackResponse(query, lang) {
  const q = (query || '').toLowerCase().trim();
  // Force Indonesian language for all fallback responses
  const isEn = false;

  if (q.includes('project') || q.includes('proyek') || q.includes('projek') || q.includes('portfolio') || q.includes('work') || q.includes('karya') || q.includes('ls')) {
    return isEn 
      ? "I have built several projects in AI, Computer Vision, and Web3. Some highlights include **Base Realms** (on-chain RPG game, Base Indonesia Hackathon finalist), **LeadsUp** (AI-powered lead scoring), and **Flood Segmentation Analyzer** (U-Net & U-Net++). Type `ls` in this terminal to see the full list, or `cat <slug>` for detailed specifications!"
      : "Aku udah bikin beberapa project keren di bidang AI, Computer Vision, dan Web3. Contohnya **Base Realms** (game RPG on-chain, finalis nasional Base Indonesia Hackathon), **LeadsUp** (AI lead scoring perbankan), dan **Flood Segmentation Analyzer** (U-Net & U-Net++). Coba ketik `ls` di terminal ini buat lihat semua daftar project, atau `cat <slug>` buat lihat detailnya!";
  }

  if (q.includes('experience') || q.includes('pengalaman') || q.includes('karir') || q.includes('kerja') || q.includes('job') || q.includes('career') || q.includes('magang') || q.includes('internship')) {
    return isEn
      ? "My career journey in tech includes:\n\n- **AI Engineer Cohort at PIJAK** (Dicoding x IBM, 2026-Present)\n- **Machine Learning Cohort at ASAH** (Dicoding x Accenture, 2025-2026) as Project Manager\n- **Lab Assistant at Programming Lab Udinus** (2025-Present)\n- **Data Analyst at Blockvizo** (2024-2025)\n\nAsk me directly if you'd like more details!"
      : "Perjalanan karirku di bidang teknologi meliputi:\n\n- **AI Engineer Cohort di PIJAK** (Dicoding x IBM, 2026-Sekarang)\n- **Machine Learning Cohort di ASAH** (Dicoding x Accenture, 2025-2026) sebagai Project Manager\n- **Lab Assistant di Lab Pemrograman Udinus** (2025-Sekarang)\n- **Data Analyst di Blockvizo** (2024-2025)\n\nKalau mau detail lebih lanjut, tanya aja langsung!";
  }

  if (q.includes('tech') || q.includes('stack') || q.includes('skill') || q.includes('teknologi') || q.includes('tools') || q.includes('bahasa') || q.includes('python') || q.includes('react') || q.includes('tensor')) {
    return isEn
      ? "My core technical stack includes:\n\n- **Languages**: Python, SQL, JavaScript, Solidity\n- **AI / Deep Learning**: TensorFlow, PyTorch, Scikit-Learn, OpenCV\n- **Frontend**: React, Next.js, Tailwind CSS\n- **Backend & Database**: FastAPI, ExpressJS, PostgreSQL, Supabase\n- **DevOps**: Docker, Microsoft Azure"
      : "Stack teknologi utama yang sering aku pakai:\n\n- **Languages**: Python, SQL, JavaScript, Solidity\n- **AI / Deep Learning**: TensorFlow, PyTorch, Scikit-Learn, OpenCV\n- **Frontend**: React, Next.js, Tailwind CSS\n- **Backend & Database**: FastAPI, ExpressJS, PostgreSQL, Supabase\n- **DevOps**: Docker, Microsoft Azure";
  }

  if (q.includes('achievement') || q.includes('prestasi') || q.includes('lomba') || q.includes('menang') || q.includes('hackathon') || q.includes('award')) {
    return isEn
      ? "One of my proudest milestones is becoming a **National Finalist at the Base Indonesia Hackathon 2025** with **Base Realms**, a 16-bit on-chain RPG game featuring QRIS integration to onboard non-crypto players."
      : "Salah satu pencapaian terbesarku adalah menjadi **National Finalist di Base Indonesia Hackathon 2025** dengan proyek **Base Realms**, sebuah game RPG 16-bit onchain dengan integrasi pembayaran QRIS untuk mempermudah onboarding pengguna non-kripto.";
  }

  if (q.includes('contact') || q.includes('kontak') || q.includes('hubungi') || q.includes('email') || q.includes('linkedin') || q.includes('github') || q.includes('hire')) {
    return isEn
      ? "You can reach me via email at **heriarista@gmail.com** or connect on social media:\n\n- **GitHub**: github.com/heriarista\n- **LinkedIn**: linkedin.com/in/heriarista\n\nLet's connect!"
      : "Kamu bisa hubungi aku lewat email di **heriarista@gmail.com** atau lewat sosial media:\n\n- **GitHub**: github.com/heriarista\n- **LinkedIn**: linkedin.com/in/heriarista\n\nYuk connect!";
  }

  return isEn
    ? "Hello! I'm **Heri Arista**, an **AI Engineer & Full-Stack Developer** focused on building intelligent AI/ML systems and modern web apps.\n\n*(Note: Cerebras AI service is currently rate-limited, running in local fallback mode)*. How can I help you regarding my projects, experience, or skills?"
    : "Halo! Saya **Heri Arista**, seorang **AI Engineer & Full-Stack Developer**. Saya tertarik pada pengembangan sistem cerdas berbasis AI/ML dan pembuatan web modern.\n\n*(Catatan: Layanan AI Cerebras sedang penuh, ini adalah respon cadangan sistem)*. Ada yang bisa saya bantu terkait project, skill, atau karir saya?";
}
