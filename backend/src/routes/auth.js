import { Router } from 'express';
import { registerHandler, loginHandler, refreshHandler, meHandler, verifyMFAHandler, googleLoginHandler } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/register', registerHandler);
router.post('/login', loginHandler);
router.post('/verify-mfa', verifyMFAHandler);
router.post('/google', googleLoginHandler);
router.post('/refresh', refreshHandler);
router.get('/me', authenticate, meHandler);

export default router;
