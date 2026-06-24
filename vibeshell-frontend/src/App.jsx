import React, { useState } from 'react';
import { 
  Mail, 
  Folder, 
  Briefcase, 
  Cpu, 
  Terminal, 
  MapPin, 
  ArrowRight, 
  ExternalLink,
  Award,
  Sparkles
} from 'lucide-react';
import ChatWidget from './components/ChatWidget';
import portfolioData from './portfolioData.json';

// --- Inline Brand Icons to bypass lucide-react removals ---
const GithubIcon = (props) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={props.className}
    style={props.style}
  >
    <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
    <path d="M9 18c-4.51 2-5-2-7-2" />
  </svg>
);

const LinkedinIcon = (props) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={props.className}
    style={props.style}
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

export default function App() {
  const [activeTab, setActiveTab] = useState('all');

  const filteredProjects = activeTab === 'all' 
    ? portfolioData.projects
    : portfolioData.projects.filter(p => p.category.toLowerCase().includes(activeTab.toLowerCase()) || p.title.toLowerCase().includes(activeTab.toLowerCase()));

  // Get unique categories for project filter
  const categories = ['all', 'AI / Machine Learning', 'AI-Powered Lead Scoring', 'RAG Chatbot', 'Computer Vision', 'Web3'];

  return (
    <div className="min-h-screen bg-[#030712] text-zinc-100 selection:bg-lime-500/20 selection:text-lime-300 font-mono relative">
      {/* Scanlines overlay for retro terminal effect */}
      <div className="fixed inset-0 pointer-events-none z-50 scanline opacity-[0.15]"></div>
      
      {/* Glow effects */}
      <div className="fixed top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-cyan-500/5 blur-[120px] pointer-events-none"></div>
      <div className="fixed bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-lime-500/5 blur-[120px] pointer-events-none"></div>

      {/* Header / Nav */}
      <header className="sticky top-0 z-45 w-full border-b border-zinc-900 bg-[#030712]/80 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
          <a href="#" className="flex items-center gap-2 font-bold text-lime-400 group">
            <Terminal size={18} className="group-hover:rotate-6 transition-transform" />
            <span>VibeShell_</span>
          </a>
          <nav className="hidden md:flex items-center gap-6 text-xs text-zinc-400">
            <a href="#about-section" className="hover:text-lime-400 transition-colors">./about</a>
            <a href="#project-section" className="hover:text-lime-400 transition-colors">./projects</a>
            <a href="#experience-section" className="hover:text-lime-400 transition-colors">./experience</a>
            <a href="#tech-stack-section" className="hover:text-lime-400 transition-colors">./stack</a>
            <a href="#contact-section" className="hover:text-lime-400 transition-colors">./contact</a>
          </nav>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-6xl px-4 py-8 md:py-16 space-y-24 md:space-y-32">
        
        {/* HERO SECTION */}
        <section className="flex flex-col items-start gap-6 py-8 md:py-12 relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-zinc-800 bg-zinc-900/30 text-xs text-lime-400 animate-pulse">
            <Sparkles size={12} />
            <span>System Status: Fully Operational</span>
          </div>
          <div className="space-y-4">
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-zinc-100">
              Hi, I'm <span className="text-transparent bg-clip-text bg-gradient-to-r from-lime-400 to-cyan-400">{portfolioData.profile.name}</span>
            </h1>
            <p className="text-lg md:text-xl font-mono text-zinc-400 max-w-2xl font-sans">
              {portfolioData.profile.role}. {portfolioData.profile.bio}
            </p>
          </div>
          
          <div className="flex flex-wrap gap-4 mt-4">
            <a 
              href="#about-section" 
              className="inline-flex items-center gap-2 bg-lime-500 text-black px-5 py-2.5 rounded font-bold text-xs hover:bg-lime-400 transition-colors"
            >
              <span>Explore Portfolio</span>
              <ArrowRight size={14} />
            </a>
            <button 
              onClick={() => window.dispatchEvent(new CustomEvent('toggle-terminal'))}
              className="inline-flex items-center gap-2 border border-zinc-800 bg-zinc-950 px-5 py-2.5 rounded text-xs text-lime-400 font-bold hover:bg-zinc-900 transition-colors"
            >
              <Terminal size={14} />
              <span>Launch VibeShell CLI</span>
            </button>
          </div>
        </section>

        {/* ABOUT SECTION */}
        <section id="about-section" className="scroll-mt-24 space-y-8">
          <div className="flex items-center gap-3 border-b border-zinc-900 pb-3">
            <h2 className="text-xl md:text-2xl font-bold text-lime-400">01. ABOUT ME</h2>
            <span className="h-[1px] flex-1 bg-zinc-900"></span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-4 text-zinc-400 leading-relaxed font-sans text-sm md:text-base">
              <p>
                I am based in <span className="text-zinc-200 font-mono font-semibold">{portfolioData.profile.location}</span>. My journey revolves around designing, training, and building scalable Artificial Intelligence systems, Machine Learning frameworks, and full-stack web applications.
              </p>
              <p>
                Whether it is parsing blockchain transactions to calculate probability metrics, designing RAG-based virtual assistants to optimize citizen workflows, or building multi-vendor platforms with secure payment gateways, I focus on delivering real business impact and high-performance solutions.
              </p>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono text-zinc-300 pt-4">
                <div className="flex items-center gap-2">
                  <MapPin size={12} className="text-cyan-400" />
                  <span>Location: {portfolioData.profile.location}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail size={12} className="text-cyan-400" />
                  <span>Email: {portfolioData.profile.email}</span>
                </div>
              </div>
            </div>
            {/* Social card */}
            <div className="bg-zinc-950/50 border border-zinc-900 p-6 rounded-lg flex flex-col justify-between gap-6 backdrop-blur-sm">
              <div className="space-y-2">
                <h3 className="font-bold text-zinc-300 text-sm">CONNECT_WITH_ME</h3>
                <p className="text-xs text-zinc-500 font-sans">Reach out via GitHub or LinkedIn. Code and professional history updated weekly.</p>
              </div>
              <div className="flex flex-col gap-2">
                <a 
                  href={portfolioData.profile.socials.github} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="flex items-center justify-between p-3 rounded bg-zinc-900/30 border border-zinc-800 hover:border-lime-500/50 text-xs transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <GithubIcon className="w-3.5 h-3.5 text-lime-400" />
                    <span>github.com/heriarista</span>
                  </span>
                  <ExternalLink size={12} className="text-zinc-600" />
                </a>
                <a 
                  href={portfolioData.profile.socials.linkedin} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="flex items-center justify-between p-3 rounded bg-zinc-900/30 border border-zinc-800 hover:border-lime-500/50 text-xs transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <LinkedinIcon className="w-3.5 h-3.5 text-cyan-400" />
                    <span>linkedin/in/heriarista</span>
                  </span>
                  <ExternalLink size={12} className="text-zinc-600" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* PROJECTS SECTION */}
        <section id="project-section" className="scroll-mt-24 space-y-8">
          <div className="flex items-center gap-3 border-b border-zinc-900 pb-3">
            <h2 className="text-xl md:text-2xl font-bold text-lime-400">02. PAST EXPLORATIONS</h2>
            <span className="h-[1px] flex-1 bg-zinc-900"></span>
          </div>

          {/* Filter Tab bar */}
          <div className="flex flex-wrap gap-2 text-xs">
            {categories.map((cat, idx) => (
              <button 
                key={idx}
                onClick={() => setActiveTab(cat)}
                className={`px-3 py-1.5 rounded transition-colors ${
                  activeTab === cat 
                    ? 'bg-lime-500 text-black font-bold' 
                    : 'bg-zinc-900/50 text-zinc-400 hover:bg-zinc-900'
                }`}
              >
                {cat === 'all' ? './all_projects' : `./${cat.toLowerCase().replace(/[^a-z0-9]/g, '_')}`}
              </button>
            ))}
          </div>

          {/* Projects bento grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredProjects.map((p, idx) => (
              <div 
                key={idx}
                className="group flex flex-col justify-between bg-zinc-950/30 border border-zinc-900 p-6 rounded-md hover:border-zinc-800 hover:shadow-2xl transition-all duration-300 relative overflow-hidden"
              >
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <div className="p-2 bg-zinc-900/60 rounded text-lime-400 group-hover:scale-105 transition-transform">
                      <Folder size={18} />
                    </div>
                    <div className="flex gap-2 text-xs text-zinc-500 font-mono">
                      <span>{p.year}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-zinc-100 group-hover:text-lime-400 transition-colors flex items-center gap-2">
                      <span>{p.title}</span>
                      {p.links?.live && (
                        <a 
                          href={p.links.live} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-zinc-600 hover:text-cyan-400 inline-flex"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </h3>
                    <span className="inline-block text-[10px] text-cyan-400 font-semibold px-2 py-0.5 rounded bg-cyan-950/30 border border-cyan-900/30">
                      {p.category}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-400 font-sans leading-relaxed">
                    {p.tagline}
                  </p>

                  {/* Highlights/Features */}
                  <div className="space-y-1 pt-2">
                    <h4 className="text-[10px] text-zinc-500 font-bold tracking-wider">CORE_FEATURES</h4>
                    <ul className="text-[11px] text-zinc-400 space-y-1 list-none pl-0 font-sans">
                      {p.features.slice(0, 3).map((f, fIdx) => (
                        <li key={fIdx} className="flex items-start gap-1.5">
                          <span className="text-lime-500 font-mono text-[9px] mt-1">▶</span>
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Tech badges */}
                <div className="flex flex-wrap gap-1.5 pt-6 text-[10px]">
                  {p.stack.map((s, sIdx) => (
                    <span key={sIdx} className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800/60 text-zinc-400">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Achievement Highlight */}
          {portfolioData.achievements && portfolioData.achievements.length > 0 && (
            <div className="border border-lime-500/20 bg-lime-950/10 p-6 rounded-md flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs text-lime-400 font-bold bg-lime-950/30 px-2 py-1 rounded border border-lime-800/30">
                  <Award size={13} />
                  <span>Competition Milestone</span>
                </div>
                <h3 className="text-base font-bold text-zinc-100">{portfolioData.achievements[0].title}</h3>
                <p className="text-xs text-zinc-400 font-sans max-w-2xl">{portfolioData.achievements[0].description}</p>
              </div>
              <a 
                href={portfolioData.achievements[0].links.devfolio} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-xs bg-lime-500 text-black px-4 py-2 rounded font-bold hover:bg-lime-400 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>View Devfolio</span>
                <ExternalLink size={12} />
              </a>
            </div>
          )}
        </section>

        {/* EXPERIENCE SECTION */}
        <section id="experience-section" className="scroll-mt-24 space-y-8">
          <div className="flex items-center gap-3 border-b border-zinc-900 pb-3">
            <h2 className="text-xl md:text-2xl font-bold text-lime-400">03. CAREER JOURNEY</h2>
            <span className="h-[1px] flex-1 bg-zinc-900"></span>
          </div>

          <div className="space-y-8 relative before:absolute before:inset-0 before:left-3 before:h-full before:w-[1px] before:bg-zinc-900">
            {portfolioData.experience.map((exp, idx) => (
              <div key={idx} className="relative pl-8 group">
                {/* Timeline node */}
                <div className="absolute left-[7px] top-1.5 w-3 h-3 rounded-full bg-zinc-950 border border-zinc-800 group-hover:border-lime-500 transition-colors duration-300"></div>

                <div className="space-y-2">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-1">
                    <h3 className="text-sm font-bold text-zinc-100 group-hover:text-lime-400 transition-colors flex items-center gap-2">
                      <Briefcase size={13} className="text-zinc-600" />
                      <span>{exp.title}</span>
                    </h3>
                    <span className="text-[10px] text-zinc-500 font-mono">{exp.period}</span>
                  </div>

                  <ul className="text-xs text-zinc-400 space-y-1.5 font-sans leading-relaxed list-none pl-0">
                    {exp.description.map((d, dIdx) => (
                      <li key={dIdx} className="flex items-start gap-2">
                        <span className="text-cyan-400 font-mono text-[9px] mt-1">◇</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* TECH STACK & CAPABILITIES */}
        <section id="tech-stack-section" className="scroll-mt-24 space-y-12">
          
          {/* Tech Stack Sub-section */}
          <div className="space-y-8">
            <div className="flex items-center gap-3 border-b border-zinc-900 pb-3">
              <h2 className="text-xl md:text-2xl font-bold text-lime-400">04. TECH STACK</h2>
              <span className="h-[1px] flex-1 bg-zinc-900"></span>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {['Language', 'Deep Learning', 'Frontend', 'Backend', 'Database', 'Machine Learning'].map((cat, idx) => {
                const techs = portfolioData.techStack.filter(t => t.category.includes(cat) || t.category === cat);
                if (techs.length === 0) return null;
                return (
                  <div key={idx} className="bg-zinc-950/25 border border-zinc-900 p-4 rounded-md space-y-3">
                    <h3 className="text-[11px] text-zinc-500 font-bold uppercase tracking-wider flex items-center gap-1.5">
                      <Cpu size={12} className="text-cyan-400" />
                      <span>{cat}</span>
                    </h3>
                    <ul className="space-y-1.5 text-xs text-zinc-300 pl-0 list-none">
                      {techs.map((t, tIdx) => (
                        <li key={tIdx} className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-lime-400"></span>
                          <span>{t.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Capabilities Sub-section */}
          <div id="capabilities-section" className="scroll-mt-24 space-y-6">
            <div className="flex items-center gap-3 border-b border-zinc-900 pb-3">
              <h3 className="text-sm font-bold text-zinc-400">SPECIALIZATIONS / CAPABILITIES</h3>
              <span className="h-[1px] flex-1 bg-zinc-900"></span>
            </div>
            <div className="flex flex-wrap gap-2">
              {portfolioData.capabilities.map((cap, idx) => (
                <span 
                  key={idx} 
                  className="px-3.5 py-1.5 rounded bg-cyan-950/20 border border-cyan-800/30 text-cyan-400 text-xs font-semibold hover:border-cyan-400/50 transition-colors"
                >
                  {cap}
                </span>
              ))}
            </div>
          </div>

          {/* GitHub Stats Mockup */}
          <div id="github-stats-section" className="scroll-mt-24 space-y-6">
            <div className="flex items-center gap-3 border-b border-zinc-900 pb-3">
              <h3 className="text-sm font-bold text-zinc-400">CODING_ACTIVITY (GITHUB)</h3>
              <span className="h-[1px] flex-1 bg-zinc-900"></span>
            </div>
            <div className="bg-zinc-950/40 border border-zinc-900 p-6 rounded-md flex flex-col md:flex-row items-center gap-8 justify-between">
              <div className="space-y-2 max-w-md">
                <h4 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
                  <GithubIcon className="w-3.5 h-3.5 text-lime-400" />
                  <span>github.com/heriarista</span>
                </h4>
                <p className="text-xs text-zinc-400 font-sans">Open-source contributions, repositories, and activity tracked via Git. Check the profile for real-time repositories and commits.</p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <div className="text-center p-3 px-4 border border-zinc-900 bg-zinc-900/10 rounded">
                  <span className="block text-lg font-bold text-lime-400">50+</span>
                  <span className="text-[10px] text-zinc-500">Commits</span>
                </div>
                <div className="text-center p-3 px-4 border border-zinc-900 bg-zinc-900/10 rounded">
                  <span className="block text-lg font-bold text-cyan-400">10+</span>
                  <span className="text-[10px] text-zinc-500">Repositories</span>
                </div>
                <div className="text-center p-3 px-4 border border-zinc-900 bg-zinc-900/10 rounded">
                  <span className="block text-lg font-bold text-yellow-400">5+</span>
                  <span className="text-[10px] text-zinc-500">Organizations</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CONTACT SECTION / FOOTER */}
        <section id="contact-section" className="scroll-mt-24 pt-8 border-t border-zinc-900 pb-16 md:pb-24">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
            <div className="space-y-3">
              <h2 className="text-xl font-bold text-lime-400">LET'S_COLLABORATE</h2>
              <p className="text-xs text-zinc-400 max-w-md font-sans">
                I am open to machine learning projects, data analytics consulting, web platform developments, and full-stack integrations. Let's build something intelligent.
              </p>
            </div>
            
            <div className="flex flex-col gap-2 w-full md:w-auto">
              <a 
                href={`mailto:${portfolioData.profile.email}`}
                className="bg-lime-500 text-black font-bold text-xs p-3 px-6 rounded hover:bg-lime-400 transition-colors inline-flex items-center justify-center gap-2"
              >
                <Mail size={13} />
                <span>Contact Heri</span>
              </a>
              <div className="flex gap-2 justify-center pt-2">
                <a 
                  href={portfolioData.profile.socials.github} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="p-2 border border-zinc-800 rounded hover:border-lime-500 text-zinc-400 hover:text-lime-400 transition-colors flex items-center justify-center"
                  aria-label="GitHub Profile"
                >
                  <GithubIcon className="w-3.5 h-3.5" />
                </a>
                <a 
                  href={portfolioData.profile.socials.linkedin} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="p-2 border border-zinc-800 rounded hover:border-cyan-500 text-zinc-400 hover:text-cyan-400 transition-colors flex items-center justify-center"
                  aria-label="LinkedIn Profile"
                >
                  <LinkedinIcon className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
          
          <div className="text-center text-[10px] text-zinc-600 mt-16 font-mono">
            <span>© {new Date().getFullYear()} Heri Arista. Designed & Built in Indonesia.</span>
          </div>
        </section>
      </main>

      {/* Renders ChatWidget */}
      <ChatWidget />
    </div>
  );
}
