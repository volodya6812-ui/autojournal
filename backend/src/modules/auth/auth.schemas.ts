/** Схемы запросов регистрации и входа. */
import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().email('Некорректный адрес электронной почты').max(255);

export const passwordSchema = z
  .string({ error: 'Введите пароль' })
  .min(6, 'Пароль должен быть не короче 6 символов')
  .max(72, 'Пароль должен быть не длиннее 72 символов')
  .regex(/[A-Za-zА-Яа-яЁё]/, 'Пароль должен содержать хотя бы одну букву')
  .regex(/\d/, 'Пароль должен содержать хотя бы одну цифру');

export const nameSchema = z
  .string({ error: 'Введите имя' })
  .trim()
  .min(2, 'Имя должно быть не короче 2 символов')
  .max(100, 'Имя должно быть не длиннее 100 символов');

export const registerSchema = z.object({
  email: emailSchema,
  name: nameSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Введите пароль'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
