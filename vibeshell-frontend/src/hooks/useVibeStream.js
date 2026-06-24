import { useState, useCallback } from 'react';

// Default to local proxy server port 5000
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000/api/chat';

/**
 * Custom hook to stream chat completion chunk-by-chunk from VibeShell Proxy Backend.
 */
export function useVibeStream() {
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(null);

  const streamChat = useCallback(async (messages, vibe, freeMode, { onChunk, onAction, onError, onDone }) => {
    setIsStreaming(true);
    setError(null);

    try {
      const response = await fetch(BACKEND_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messages, vibe, freeMode }),
      });

      if (!response.ok) {
        throw new Error(`Server returned error: ${response.statusText} (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const event of events) {
          const dataLines = event
            .split('\n')
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trim());

          for (const data of dataLines) {
            if (!data) continue;

            if (data === '[DONE]') {
              if (onDone) onDone();
              break;
            }

            try {
              const parsed = JSON.parse(data);
              
              if (parsed.error) {
                throw new Error(parsed.error);
              }

              // Handle navigation action/intent matching
              if (parsed.action && onAction) {
                onAction(parsed.action, parsed.params);
              }

              // Handle text content chunk
              if (parsed.content && onChunk) {
                onChunk(parsed.content);
              }
            } catch (err) {
              console.error('Failed to parse SSE chunk:', err);
              if (err.message && !err.message.includes('JSON')) {
                throw err;
              }
            }
          }
        }
      }

      // Handle any trailing buffer contents
      const trailing = buffer.trim();
      if (trailing.startsWith('data:')) {
        const data = trailing.slice(5).trim();
        if (data && data !== '[DONE]') {
          try {
            const parsed = JSON.parse(data);
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.action && onAction) onAction(parsed.action, parsed.params);
            if (parsed.content && onChunk) onChunk(parsed.content);
          } catch (err) {
            if (err.message && !err.message.includes('JSON')) throw err;
          }
        }
      }

      if (onDone) onDone();

    } catch (err) {
      console.error('Streaming connection error:', err);
      setError(err.message || 'Connection lost. Check server status and try again.');
      if (onError) onError(err);
    } finally {
      setIsStreaming(false);
    }
  }, []);

  return { streamChat, isStreaming, error };
}
