import { prisma } from '../config/db.js';
import { loginUser, registerUser } from '../services/authService.js';

function sanitizeUser(user) {
  const { passwordHash, ...rest } = user;
  return rest;
}

export async function register(req, res, next) {
  try {
    const { user, token } = await registerUser(req.body);
    return res.status(201).json({ user: sanitizeUser(user), token });
  } catch (e) {
    return next(e);
  }
}

export async function login(req, res, next) {
  try {
    const { user, token } = await loginUser(req.body);
    return res.json({ user: sanitizeUser(user), token });
  } catch (e) {
    return next(e);
  }
}

export async function me(req, res, next) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json({ user: sanitizeUser(user) });
  } catch (e) {
    return next(e);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const user = await prisma.user.update({
      where: { id: req.user.sub },
      data: req.body
    });
    return res.json({ user: sanitizeUser(user) });
  } catch (e) {
    return next(e);
  }
}
