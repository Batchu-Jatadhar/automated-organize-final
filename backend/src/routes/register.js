import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import { logger } from '../utils/logger.js';
import { query } from '../db/pool.js';

const router = Router();

// Encryption helpers
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
const IV_LENGTH = 16;

function encrypt(text) {
  if (!text) return text;
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(text) {
  if (!text) return text;
  const textParts = text.split(':');
  const iv = Buffer.from(textParts.shift(), 'hex');
  const encryptedText = Buffer.from(textParts.join(':'), 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY, 'hex'), iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}

/* ── GET form info + count ──────────────────────────────────────────────── */
router.get('/:goalId', async (req, res) => {
  try {
    const { goalId } = req.params;

    const { rows: taskRows } = await query('SELECT department, result FROM tasks WHERE goal_id = $1', [goalId]);
    
    // Find operations tasks
    const opsTask = taskRows.find(t => t.department === 'operations');
    const mktTask = taskRows.find(t => t.department === 'marketing');

    let formSchema = null;
    let eventInfo = null;

    if (opsTask && opsTask.result) {
      try {
        const parsed = JSON.parse(opsTask.result);
        formSchema = parsed.registration_form;
      } catch (e) {}
    }
    
    if (mktTask && mktTask.result) {
      try {
        eventInfo = JSON.parse(mktTask.result);
      } catch (e) {}
    }

    const { rows: regCountRows } = await query('SELECT COUNT(*) FROM registrations WHERE goal_id = $1', [goalId]);
    const registrationCount = parseInt(regCountRows[0].count, 10) || 0;

    res.json({
      goalId,
      registrationCount,
      tasks: [ 
        { department: 'operations', result: JSON.stringify({ registration_form: formSchema }) },
        { department: 'marketing', result: JSON.stringify(eventInfo) }
      ],
      registrations: [], // Never expose PII here 
    });
  } catch (err) {
    logger.error('Failed to get registration info', { error: err.message });
    res.status(500).json({ error: 'Internal server error' });
  }
});

/* ── POST submit registration ───────────────────────────────────────────── */
router.post('/:goalId', async (req, res) => {
  try {
    const { goalId } = req.params;
    const data = req.body;

    if (!data || Object.keys(data).length === 0) {
      return res.status(400).json({ error: 'Registration data is required' });
    }

    const id = uuidv4();
    
    // Encrypt Data
    const encryptedData = encrypt(JSON.stringify(data));

    await query(
      `INSERT INTO registrations (id, goal_id, data) VALUES ($1, $2, $3)`,
      [id, goalId, encryptedData]
    );

    const { rows: regCountRows } = await query('SELECT COUNT(*) FROM registrations WHERE goal_id = $1', [goalId]);
    const number = parseInt(regCountRows[0].count, 10);

    logger.info('New registration submitted', { goalId, id });

    return res.status(201).json({
      success: true,
      id,
      message: `Registration confirmed for ${data.full_name || 'participant'}`,
      submittedAt: new Date().toISOString(),
      registrationNumber: number,
    });
  } catch (err) {
    logger.error('Registration submission failed', { error: err.message });
    res.status(500).json({ error: 'Failed to save registration' });
  }
});

/* ── GET list all registrations (admin, returns count only publicly) ─────── */
router.get('/:goalId/list', authenticate, async (req, res) => {
  try {
    const { goalId } = req.params;
    const { rows } = await query('SELECT id, data, created_at FROM registrations WHERE goal_id = $1', [goalId]);
    
    const regs = rows.map(r => {
      let data = {};
      try {
        data = JSON.parse(decrypt(r.data));
      } catch(e) {}
      
      return {
        id: r.id,
        name: data?.full_name,
        email: data?.email,
        university: data?.university,
        team: data?.team_name,
        submittedAt: r.created_at,
      };
    });

    res.json({
      goalId,
      total: regs.length,
      registrations: regs,
    });
  } catch (err) {
    logger.error('Failed to list registrations', { error: err.message });
    res.status(500).json({ error: 'Interal server error' });
  }
});

export default router;
