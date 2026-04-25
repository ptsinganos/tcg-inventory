import { Router } from 'express';
import { AiService } from '../services/AiService.js';

const router = Router();

router.post('/chat', async (req, res) => {
  const { messages } = req.body;
  if (!messages || !Array.isArray(messages)) {
    return res.status(400).json({ error: 'Messages array is required' });
  }

  try {
    const response = await AiService.chat(messages);
    res.json(response);
  } catch (error: any) {
    console.error('AI Service Error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
