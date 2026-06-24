import express from 'express';
import { handleChatStream } from '../controllers/chatController.js';
import { resolveAction } from '../services/intentRouter.js';

const router = express.Router();

// SSE Streaming chat completion
router.post('/', handleChatStream);

// Simple JSON endpoint to resolve action/intent locally
router.post('/resolve', (req, res) => {
  const { message } = req.body;
  if (!message) {
    return res.status(400).json({ error: 'message is required.' });
  }
  try {
    const result = resolveAction(message);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to resolve action', details: error.message });
  }
});

export default router;
