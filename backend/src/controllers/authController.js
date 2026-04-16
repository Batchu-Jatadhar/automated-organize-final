import * as authService from '../services/authService.js';

export const registerHandler = async (req, res, next) => {
  try {
    const result = await authService.register(req.body);
    res.status(201).json(result);
  } catch (err) { next(err); }
};

export const loginHandler = async (req, res, next) => {
  try {
    const result = await authService.login(req.body);
    res.json(result);
  } catch (err) { next(err); }
};

export const verifyMFAHandler = async (req, res, next) => {
  try {
    const result = await authService.verifyMFA(req.body);
    res.json(result);
  } catch (err) { next(err); }
};

export const googleLoginHandler = async (req, res, next) => {
  try {
    const result = await authService.googleLogin(req.body);
    res.json(result);
  } catch (err) { next(err); }
};

export const refreshHandler = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ error: 'Refresh token required' });
    const result = await authService.refresh(refreshToken);
    res.json(result);
  } catch (err) { next(err); }
};

export const meHandler = (req, res) => {
  res.json({ user: req.user });
};
