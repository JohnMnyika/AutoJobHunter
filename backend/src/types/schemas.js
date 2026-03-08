import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
  organizationName: z.string().min(2).optional(),
  location: z.string().optional(),
  desiredSalary: z.number().int().positive().optional()
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export const switchTenantSchema = z.object({
  organizationId: z.string().uuid()
});

export const profileUpdateSchema = z.object({
  fullName: z.string().min(2).optional(),
  phone: z.string().min(7).optional(),
  telegramChatId: z.string().optional(),
  location: z.string().optional(),
  desiredSalary: z.number().int().positive().optional()
});

export const organizationCreateSchema = z.object({
  name: z.string().min(2)
});

export const organizationInviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(['admin', 'member']).default('member')
});

export const subscriptionUpgradeSchema = z.object({
  planCode: z.enum(['FREE', 'PRO'])
});
