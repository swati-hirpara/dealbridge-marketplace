import express from 'express';
import WebsiteContent from '../models/WebsiteContent.js';
import PlatformSetting from '../models/PlatformSetting.js';

const router = express.Router();

router.get('/content', async (req, res) => {
  try {
    const filter = { active: true };
    if (req.query.type) filter.type = req.query.type;
    const content = await WebsiteContent.find(filter).sort({ sortOrder: 1, createdAt: -1 });
    return res.json(content);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/settings', async (_req, res) => {
  try {
    const settings = await PlatformSetting.find().lean();
    return res.json(Object.fromEntries(settings.map((item) => [item.key, item.value])));
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
