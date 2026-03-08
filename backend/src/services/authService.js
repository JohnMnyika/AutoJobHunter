import bcrypt from 'bcryptjs';
import { prisma } from '../config/db.js';
import { signJwt } from '../utils/jwt.js';

export async function registerUser(data) {
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing) throw new Error('Email already in use');

  const passwordHash = await bcrypt.hash(data.password, 12);
  const user = await prisma.user.create({
    data: {
      email: data.email,
      fullName: data.fullName,
      passwordHash,
      location: data.location,
      desiredSalary: data.desiredSalary
    }
  });

  const token = signJwt({ sub: user.id, email: user.email, isAdmin: user.email.startsWith('admin@') });
  return { user, token };
}

export async function loginUser(data) {
  const user = await prisma.user.findUnique({ where: { email: data.email } });
  if (!user) throw new Error('Invalid credentials');

  const ok = await bcrypt.compare(data.password, user.passwordHash);
  if (!ok) throw new Error('Invalid credentials');

  const token = signJwt({ sub: user.id, email: user.email, isAdmin: user.email.startsWith('admin@') });
  return { user, token };
}
