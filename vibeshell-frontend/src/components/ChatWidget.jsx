import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Terminal, Copy, Check, ExternalLink } from 'lucide-react';
import { useVibeStream } from '../hooks/useVibeStream';
import CommandLine from './CommandLine';
import portfolioData from '../portfolioData.json';

// --- Offline Command Handlers ---
const COMMANDS = {
  help: {
    desc: "Show available commands",
    run: () => [
      "  AVAILABLE COMMANDS",
      "  ──────────────────────────────",
      "  help       Show this help menu",
      "  ls         List all projects",
      "  cat <slug> View project details",
      "  vibe <mod> Change response vibe (friendly/professional/hacker)",
      "  neofetch   System info",
      "  whoami     Current user",
      "  date       Current date & time",
      "  history    Command history",
      "  clear      Clear terminal",
      "  free mode  Toggle general AI (free mode on/off)",
      "  ──────────────────────────────",
      "",
      "  Or just ask me anything about HERI ARISTA!"
    ].join('\n')
  },
  ls: {
    desc: "List all projects",
    run: () => {
      const lines = portfolioData.projects.map((p, i) =>
        `  ${String(i + 1).padStart(2, ' ')}  ${p.slug.padEnd(24, ' ')} ${p.category}`
      );
      return [
        "📁 Projects:",
        "  #   SLUG                     CATEGORY",
        "  ──  ───────────────────────── ──────────────────────",
        ...lines,
        "",
        `  Total: ${portfolioData.projects.length} projects`,
        "  Use 'cat <slug>' for details."
      ].join('\n');
    }
  },
  neofetch: {
    desc: "System info",
    run: () => {
      const p = portfolioData.profile;
      const techs = portfolioData.techStack.map(t => t.name);
      const techRows = [];
      for (let i = 0; i < techs.length; i += 4) {
        techRows.push(techs.slice(i, i + 4).join(', '));
      }
      return [
        "        ╭──────────────────────╮",
        "  ⣿⣿    │  HERI@VibeShell      │",
        "  ⣿⣿    ╰──────────────────────╯",
        "  ⣿⣿    ─────────────────────────",
        `  ⣿⣿    Name     : ${p.name}`,
        `  ⣿⣿    Role     : ${p.role}`,
        `  ⣿⣿    Location : ${p.location}`,
        `  ⣿⣿    Email    : ${p.email}`,
        `  ⣿⣿    GitHub   : ${p.socials.github}`,
        `  ⣿⣿    LinkedIn : ${p.socials.linkedin}`,
        "  ⣿⣿    ─────────────────────────",
        "  ⣿⣿    Stack:",
        ...techRows.map(row => `  ⣿⣿      ${row}`),
        `  ⣿⣿    Projects : ${portfolioData.projects.length}`,
      ].join('\n');
    }
  },
  date: {
    desc: "Current date & time",
    run: () => new Date().toString()
  },
  whoami: {
    desc: "Current user",
    run: () => "guest@vibeshell-visitor"
  }
};

const handleCat = (args) => {
  if (!args) {
    return "Usage: cat <project-slug>\nUse 'ls' to see available slugs.";
  }
  const slug = args.toLowerCase().trim();
  const project = portfolioData.projects.find(p =>
    p.slug.toLowerCase() === slug ||
    p.title.toLowerCase().includes(slug)
  );
  if (!project) {
    const slugList = portfolioData.projects.map(p => `  - ${p.slug}`).join('\n');
    return `Project '${args}' not found.\n\nAvailable projects:\n${slugList}`;
  }
  return [
    `📦 ${project.title}`,
    `   Category : ${project.category}`,
    `   Tagline  : ${project.tagline}`,
    `   Year     : ${project.year || 'N/A'}`,
    `   Stack    : ${project.stack.join(', ')}`,
    "",
    "   Features:",
    ...project.features.map(f => `     • ${f}`),
    "",
    "   Impact:",
    ...project.impact.map(i => `     • ${i}`),
    "",
    "   Links:",
    `     🌐 Live: ${project.links.live || 'N/A'}`,
    `     📂 Repo: ${project.links.repo || 'N/A'}`
  ].join('\n');
};

// --- Custom Markdown/Text Formatting Helper ---
function formatMessageText(text) {
  if (!text) return null;

  // Split by code blocks
  const parts = text.split(/(```[\s\S]*?```)/g);

  return parts.map((part, index) => {
    if (part.startsWith('```')) {
      const match = part.match(/```(\w*)\n([\s\S]*?)```/);
      const code = match ? match[2] : part.slice(3, -3);

      return (
        <pre key={index} className="bg-zinc-900 border border-zinc-800 p-2.5 rounded my-2 overflow-x-auto text-[11px] font-mono text-yellow-300">
          <code>{code.trim()}</code>
        </pre>
      );
    }

    // Process lists, bold, inline code, and links line-by-line
    const lines = part.split('\n');
    return (
      <div key={index}>
        {lines.map((line, lIdx) => {
          let content = line;

          // List item detection
          const isListItem = line.trim().startsWith('- ') || line.trim().startsWith('* ');
          if (isListItem) {
            content = line.replace(/^[\s]*[-*]\s+/, '');
          }

          // Parse links [text](url)
          const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
          const inlineParts = [];
          let lastIndex = 0;
          let match;

          while ((match = linkRegex.exec(content)) !== null) {
            const textBefore = content.substring(lastIndex, match.index);
            if (textBefore) inlineParts.push(textBefore);

            inlineParts.push(
              <a
                key={match.index}
                href={match[2]}
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-0.5 underline font-semibold transition-colors"
              >
                {match[1]} <ExternalLink size={10} />
              </a>
            );
            lastIndex = linkRegex.lastIndex;
          }
          if (lastIndex < content.length) {
            inlineParts.push(content.substring(lastIndex));
          }

          // Parse bold (**text**) and inline code (`code`)
          const finalRender = inlineParts.map((item, pIdx) => {
            if (typeof item !== 'string') return item;

            const boldCodeParts = item.split(/(\*\*.*?\*\*|`.*?`)/g);
            return boldCodeParts.map((subPart, sIdx) => {
              if (subPart.startsWith('**') && subPart.endsWith('**')) {
                return <strong key={sIdx} className="font-bold text-zinc-100">{subPart.slice(2, -2)}</strong>;
              }
              if (subPart.startsWith('`') && subPart.endsWith('`')) {
                return <code key={sIdx} className="bg-zinc-800 px-1 rounded text-pink-400 text-[11px] font-mono">{subPart.slice(1, -1)}</code>;
              }
              return subPart;
            });
          });

          if (isListItem) {
            return (
              <ul key={lIdx} className="list-disc pl-5 my-0.5">
                <li className="text-zinc-300">{finalRender}</li>
              </ul>
            );
          }

          return (
            <p key={lIdx} className="mb-0.5 text-zinc-300 last:mb-0 min-h-[1em]">
              {finalRender}
            </p>
          );
        })}
      </div>
    );
  });
}

// --- Main ChatWidget Component ---
export default function ChatWidget({ isOpen: controlledIsOpen, onOpenChange }) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const isOpen = controlledIsOpen ?? internalIsOpen;
  const setIsOpen = onOpenChange ?? setInternalIsOpen;

  const [messages, setMessages] = useState([
    { type: 'bot', text: "System Online. I'm HERI ARISTA's AI Assistant.\nType `help` for commands, or ask me anything!" }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [copiedIdx, setCopiedIdx] = useState(null);
  const [vibe, setVibe] = useState('friendly'); // 'friendly', 'professional', 'hacker'
  const [freeMode, setFreeMode] = useState(false);

  const requestQueueRef = useRef([]);
  const isStreamingRef = useRef(false);

  // Command History Navigation
  const [commandHistory, setCommandHistory] = useState([]);
  const historyIndexRef = useRef(-1);
  const savedInputRef = useRef("");

  const chatContainerRef = useRef(null);
  const inputRef = useRef(null);

  const { streamChat, isStreaming, error: streamError } = useVibeStream();

  const handleVibeChange = useCallback((mode) => {
    setVibe(mode);
    let systemNotice = "";
    if (mode === 'friendly') {
      systemNotice = "Mode Friendly ON";
    } else if (mode === 'professional') {
      systemNotice = "Mode Professional ON";
    } else if (mode === 'hacker') {
      systemNotice = "Mode Hacker ON";
    }
    setMessages(prev => [...prev, { type: 'bot', text: systemNotice, isTerminal: true }]);
  }, []);

  // Scroll to bottom helper
  const scrollToBottom = useCallback(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isStreaming, scrollToBottom]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // Keyboard shortcut Ctrl+K to toggle, Esc to close, and Custom Event from page
  useEffect(() => {
    const handleGlobalKeys = (e) => {
      if (!onOpenChange && (e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(prev => !prev);
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    const handleToggleEvent = () => {
      setIsOpen(prev => !prev);
    };
    window.addEventListener('keydown', handleGlobalKeys);
    window.addEventListener('toggle-terminal', handleToggleEvent);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeys);
      window.removeEventListener('toggle-terminal', handleToggleEvent);
    };
  }, [isOpen, onOpenChange, setIsOpen]);

  // Copy to Clipboard
  const handleCopy = useCallback((text, idx) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1500);
    });
  }, []);

  // Execute Navigation Actions
  const executeAction = useCallback((action, params) => {
    if (!action) return;

    if (action === 'scroll_to_hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Find target HTML element from sections in portfolioData.json
    const section = portfolioData.sections?.find(s => s.id === action);
    const targetId = section?.elementId;
    if (!targetId) return;

    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Handle local shell commands (offline, client-side only)
  const handleLocalCommand = (input) => {
    const trimmed = input.trim();
    const lower = trimmed.toLowerCase();

    if (lower === "clear") {
      setMessages([]);
      return true;
    }

    if (lower === "history") {
      if (commandHistory.length === 0) {
        setMessages(prev => [...prev,
          { type: 'user', text: trimmed },
          { type: 'bot', text: "No command history yet.", isTerminal: true }
        ]);
      } else {
        const histText = commandHistory.map((cmd, i) =>
          `  ${String(i + 1).padStart(3, ' ')}  ${cmd}`
        ).join('\n');
        setMessages(prev => [...prev,
          { type: 'user', text: trimmed },
          { type: 'bot', text: histText, isTerminal: true }
        ]);
      }
      return true;
    }

    if (lower.startsWith("cat ") || lower === "cat") {
      const args = trimmed.slice(4).trim();
      const result = handleCat(args || null);
      setMessages(prev => [...prev,
        { type: 'user', text: trimmed },
        { type: 'bot', text: result, isTerminal: true }
      ]);
      return true;
    }

    if (lower.startsWith("vibe ") || lower === "vibe") {
      const mode = trimmed.slice(4).trim().toLowerCase();
      let result = "";
      if (mode === "friendly" || mode === "ramah") {
        setVibe("friendly");
        result = "Mode Friendly ON";
      } else if (mode === "professional" || mode === "pro") {
        setVibe("professional");
        result = "Mode Professional ON";
      } else if (mode === "hacker" || mode === "retro") {
        setVibe("hacker");
        result = "Mode Hacker ON";
      } else {
        result = [
          "⚙️ Usage: vibe <mode>",
          "Available modes:",
          "  friendly / ramah       - Friendly and warm developer persona (default)",
          "  professional / pro     - Strict, technical, and formal tone",
          "  hacker / retro         - 80s terminal, geeky, sassy retro-hacker tone",
          "",
          `Current active vibe: ${vibe.toUpperCase()}`
        ].join('\n');
      }
      setMessages(prev => [...prev,
        { type: 'user', text: trimmed },
        { type: 'bot', text: result, isTerminal: true }
      ]);
      return true;
    }

    if (lower === "free mode on" || lower === "freemode on") {
      setFreeMode(true);
      setMessages(prev => [...prev,
        { type: 'user', text: trimmed },
        { type: 'bot', text: "🔓 **SECRET UNLOCKED**: Free Mode is now **ON**.\nI can now answer general questions (coding, cooking, news, etc.) while keeping Heri's personality! Type `free mode off` to disable.", isTerminal: true }
      ]);
      return true;
    }

    if (lower === "free mode off" || lower === "freemode off") {
      setFreeMode(false);
      setMessages(prev => [...prev,
        { type: 'user', text: trimmed },
        { type: 'bot', text: "🔒 **Free Mode** is now **OFF**. Back to secure portfolio-only context.", isTerminal: true }
      ]);
      return true;
    }

    if (COMMANDS[lower]) {
      const result = COMMANDS[lower].run();
      setMessages(prev => [...prev,
        { type: 'user', text: trimmed },
        { type: 'bot', text: result, isTerminal: true }
      ]);
      return true;
    }

    return false;
  };

  // Submit and stream message
  const handleSendMessage = useCallback(async (e, directMsg) => {
    if (e) e.preventDefault();
    const userMsg = (directMsg || inputValue).trim();
    if (!userMsg) return;

    // Add to history
    setCommandHistory(prev => [...prev, userMsg]);
    historyIndexRef.current = -1;
    savedInputRef.current = "";
    setInputValue("");

    // If currently streaming, enqueue the message for batch processing
    if (isStreamingRef.current) {
      requestQueueRef.current.push(userMsg);
      setMessages(prev => [
        ...prev,
        { type: 'user', text: userMsg },
        { type: 'bot', text: "⏳ Request queued in batch pipeline...", isTerminal: true }
      ]);
      return;
    }

    // Intercept Free Mode activation/deactivation
    const lowerMsg = userMsg.toLowerCase();
    if (lowerMsg === "free mode on" || lowerMsg === "freemode on") {
      setFreeMode(true);
      setMessages(prev => [
        ...prev,
        { type: 'user', text: userMsg },
        { type: 'bot', text: "🔓 **SECRET UNLOCKED**: Free Mode is now **ON**.\nI can now answer general questions (coding, cooking, news, etc.) while keeping Heri's personality! Type `free mode off` to disable.", isTerminal: true }
      ]);
      return;
    }
    if (lowerMsg === "free mode off" || lowerMsg === "freemode off") {
      setFreeMode(false);
      setMessages(prev => [
        ...prev,
        { type: 'user', text: userMsg },
        { type: 'bot', text: "🔒 **Free Mode** is now **OFF**. Back to secure portfolio-only context.", isTerminal: true }
      ]);
      return;
    }

    // 0. Filter local terminal commands
    if (handleLocalCommand(userMsg)) return;

    // Add user message to stack
    setMessages(prev => [...prev, { type: 'user', text: userMsg }]);

    // 1. Prepare chat stream parameters (filter previous custom layout metadata)
    const apiMessages = messages
      .filter(m => m.text && !m.isTerminal)
      .slice(-6)
      .map(m => ({
        role: m.type === 'bot' ? 'assistant' : 'user',
        content: m.text
      }));
    apiMessages.push({ role: 'user', content: userMsg });

    // Insert empty bot container for typing effect
    setMessages(prev => [...prev, { type: 'bot', text: "" }]);

    await streamChat(apiMessages, vibe, freeMode, {
      onChunk: (chunk) => {
        setMessages(prev => {
          if (prev.length === 0) return prev;
          const lastMsg = prev[prev.length - 1];
          if (lastMsg && lastMsg.type === 'bot') {
            return [
              ...prev.slice(0, -1),
              { ...lastMsg, text: lastMsg.text + chunk }
            ];
          }
          return prev;
        });
      },
      onAction: (action, params) => {
        executeAction(action, params);
      },
      onError: (err) => {
        setMessages(prev => {
          if (prev.length === 0) return prev;
          const lastMsg = prev[prev.length - 1];
          if (lastMsg && lastMsg.type === 'bot' && lastMsg.text === "") {
            return [
              ...prev.slice(0, -1),
              {
                ...lastMsg,
                text: `🔌 Error: ${err.message || 'Failed to stream response.'}`,
                isError: true
              }
            ];
          } else {
            return [
              ...prev,
              {
                type: 'bot',
                text: `🔌 Stream connection interrupted: ${err.message}`,
                isError: true
              }
            ];
          }
        });
      }
    });
  }, [inputValue, messages, streamChat, executeAction, vibe, freeMode]);

  // Sync isStreamingRef with isStreaming state
  useEffect(() => {
    isStreamingRef.current = isStreaming;
  }, [isStreaming]);

  // Automatically process batch queue when streaming finishes
  useEffect(() => {
    if (!isStreaming && requestQueueRef.current.length > 0) {
      const queuedItems = [...requestQueueRef.current];
      requestQueueRef.current = [];
      
      // Wait a brief 400ms for smooth transitions
      setTimeout(() => {
        if (queuedItems.length === 1) {
          handleSendMessage(null, queuedItems[0]);
        } else {
          const consolidatedQuery = "Berikut beberapa pertanyaan sekaligus:\n" + queuedItems.map((q, idx) => `${idx + 1}. ${q}`).join('\n');
          handleSendMessage(null, consolidatedQuery);
        }
      }, 400);
    }
  }, [isStreaming, handleSendMessage]);

  // Browse command history with arrow keys
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length === 0) return;
      if (historyIndexRef.current === -1) {
        savedInputRef.current = inputValue;
      }
      const newIdx = Math.min(historyIndexRef.current + 1, commandHistory.length - 1);
      historyIndexRef.current = newIdx;
      setInputValue(commandHistory[commandHistory.length - 1 - newIdx]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndexRef.current <= 0) {
        historyIndexRef.current = -1;
        setInputValue(savedInputRef.current);
        return;
      }
      const newIdx = historyIndexRef.current - 1;
      historyIndexRef.current = newIdx;
      setInputValue(commandHistory[commandHistory.length - 1 - newIdx]);
    }
  };

  const quickAction = (text) => {
    handleSendMessage(null, text);
  };

  return (
    <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-[100] flex flex-col items-end pointer-events-auto font-mono text-sm">
      
      {/* Terminal Widget */}
      {isOpen && (
        <div className="mb-3 md:mb-4 w-[min(95vw,480px)] bg-black/85 backdrop-blur-md border border-zinc-800 shadow-[0_0_20px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300 rounded-md">
          
          {/* Header Bar */}
          <div className="bg-zinc-900/90 px-3 py-2 flex justify-between items-center border-b border-zinc-800 select-none">
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/80"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80"></div>
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/80"></div>
              </div>
              <span className="ml-2 text-zinc-400 text-xs font-mono">guest@vibeshell: ~</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-zinc-600 text-[10px] hidden md:inline">Ctrl+K</span>
              <button 
                onClick={() => setIsOpen(false)}
                className="text-zinc-500 hover:text-zinc-300 transition-colors"
                aria-label="Close terminal"
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Vibe Mode Selector Bar */}
          <div className="bg-zinc-950 px-3 py-1.5 flex justify-between items-center border-b border-zinc-900 select-none text-[11px]">
            <div className="flex items-center gap-1.5 font-mono">
              <span className="text-zinc-500">VIBE:</span>
              <div className="flex gap-1">
                <button 
                  onClick={() => handleVibeChange('friendly')}
                  className={`px-1.5 py-0.5 rounded font-mono transition-all duration-200 ${vibe === 'friendly' ? 'bg-lime-500/20 text-lime-400 border border-lime-500/40 shadow-[0_0_8px_rgba(132,204,22,0.2)] font-bold' : 'text-zinc-500 hover:text-zinc-300 border border-transparent'}`}
                >
                  Ramah
                </button>
                <button 
                  onClick={() => handleVibeChange('professional')}
                  className={`px-1.5 py-0.5 rounded font-mono transition-all duration-200 ${vibe === 'professional' ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 shadow-[0_0_8px_rgba(6,182,212,0.2)] font-bold' : 'text-zinc-500 hover:text-zinc-300 border border-transparent'}`}
                >
                  Pro
                </button>
                <button 
                  onClick={() => handleVibeChange('hacker')}
                  className={`px-1.5 py-0.5 rounded font-mono transition-all duration-200 ${vibe === 'hacker' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/40 shadow-[0_0_8px_rgba(168,85,247,0.2)] font-bold' : 'text-zinc-500 hover:text-zinc-300 border border-transparent'}`}
                >
                  Hacker
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1 font-mono text-[10px]">
              {freeMode ? (
                <span className="text-emerald-400 flex items-center gap-1 animate-pulse">
                  <span>🔓</span> Free Mode
                </span>
              ) : (
                <span className="text-zinc-600 flex items-center gap-1">
                  <span>🔒</span> Secure
                </span>
              )}
            </div>
          </div>

          {/* Messages Log */}
          <div 
            ref={chatContainerRef}
            className="h-[50vh] md:h-[350px] overflow-y-auto p-4 flex flex-col gap-3 font-mono text-[12.5px] leading-relaxed scrollbar-thin"
          >
            <div className="text-zinc-500 text-[11px] border-b border-zinc-900 pb-2">
              System: VibeShell v1.0.0 (Node Proxy Gateway)
              <br />
              Session started on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
            </div>

            {messages.map((msg, idx) => (
              <div key={idx} className="flex flex-col gap-1 break-words group/msg relative">
                {msg.type === 'user' ? (
                  <div className="flex gap-2 text-lime-400">
                    <span className="shrink-0 select-none font-bold">{'>'}</span>
                    <span>{msg.text}</span>
                  </div>
                ) : (
                  <div className={`flex gap-2 ${msg.isError ? 'text-red-400' : 'text-zinc-200'}`}>
                    <span className={`shrink-0 select-none ${msg.isError ? 'text-red-400' : 'text-cyan-400 font-bold'}`}>●</span>
                    <div className="flex-1 min-w-0">
                      {msg.isTerminal ? (
                        <pre className="whitespace-pre-wrap text-[11.5px] text-zinc-300 font-mono bg-zinc-900/40 p-2 border border-zinc-950 rounded">{msg.text}</pre>
                      ) : (
                        <div className="text-[12.5px]">
                          {formatMessageText(msg.text)}
                        </div>
                      )}
                    </div>
                    {msg.text && !msg.isError && (
                      <button 
                        onClick={() => handleCopy(msg.text, idx)}
                        className="opacity-0 group-hover/msg:opacity-100 transition-opacity text-zinc-600 hover:text-zinc-300 absolute right-0 top-0 p-0.5"
                        title="Copy message content"
                      >
                        {copiedIdx === idx ? <Check size={11} className="text-green-400" /> : <Copy size={11} />}
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}

            {isStreaming && (
              <div className="flex gap-2 text-cyan-400">
                <span className="shrink-0 select-none animate-pulse">●</span>
                <span className="animate-pulse">_</span>
              </div>
            )}
          </div>

          {/* Quick Command Suggestions */}
          <div className="px-3 py-1.5 border-t border-zinc-900 bg-black/60 flex gap-2 overflow-x-auto no-scrollbar scroll-smooth">
            <button onClick={() => quickAction("Tell me about your tech stack")} className="text-[10px] text-zinc-400 border border-zinc-800 px-2 py-0.5 rounded hover:border-lime-500 hover:text-lime-400 transition-all whitespace-nowrap">./stack</button>
            <button onClick={() => quickAction("Show me your projects")} className="text-[10px] text-zinc-400 border border-zinc-800 px-2 py-0.5 rounded hover:border-lime-500 hover:text-lime-400 transition-all whitespace-nowrap">./projects</button>
            <button onClick={() => quickAction("Tell me about your experience")} className="text-[10px] text-zinc-400 border border-zinc-800 px-2 py-0.5 rounded hover:border-lime-500 hover:text-lime-400 transition-all whitespace-nowrap">./experience</button>
            <button onClick={() => quickAction("How can I contact you?")} className="text-[10px] text-zinc-400 border border-zinc-800 px-2 py-0.5 rounded hover:border-lime-500 hover:text-lime-400 transition-all whitespace-nowrap">./contact</button>
          </div>

          {/* CommandLine component input */}
          <CommandLine 
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onSubmit={handleSendMessage}
            onKeyDown={handleKeyDown}
            disabled={isStreaming}
            inputRef={inputRef}
          />
        </div>
      )}

      {/* Floating Toggle Icon */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="group flex items-center justify-center w-12 h-12 md:w-14 md:h-14 bg-zinc-950 border border-zinc-800 text-lime-400 shadow-[0_0_15px_rgba(0,0,0,0.5)] hover:bg-zinc-900 hover:border-zinc-700 transition-all rounded-full hover:scale-105"
        aria-label={isOpen ? "Close terminal" : "Open AI Terminal (Ctrl+K)"}
      >
        {isOpen ? <X size={18} /> : <Terminal size={20} className="group-hover:rotate-6 transition-transform" />}
      </button>
    </div>
  );
}
