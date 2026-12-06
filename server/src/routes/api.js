import { Router } from 'express';
import multer from 'multer';

import {
  createOrUpdateProfile,
  getProfileById,
} from '../controllers/profileController.js';

import {
  getRankedFounders,
  getFounderById,
  verifyFounderMX,
} from '../controllers/founderController.js';

import {
  generateDraft,
  sendTestEmail,
  getOutreachLogs,
  updateOutreachStatus,
} from '../controllers/outreachController.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are supported for CV upload.'));
    }
  },
});

router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Profile
router.post('/profile', upload.single('cv'), createOrUpdateProfile);
router.get('/profile/:id', getProfileById);

// Founders & Matching
router.get('/founders', getRankedFounders);
router.get('/founders/:id', getFounderById);
router.post('/founders/:id/verify-mx', verifyFounderMX);

// Outreach & Tracking
router.post('/outreach/draft', generateDraft);
router.post('/outreach/send', sendTestEmail);
router.get('/outreach', getOutreachLogs);
router.patch('/outreach/:id', updateOutreachStatus);

export default router;
