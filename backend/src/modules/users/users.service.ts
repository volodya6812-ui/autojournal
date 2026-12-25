/**
 * Работа с пользователями: поиск, создание, изменение профиля и пароля.
 * Наружу никогда не отдаётся поле password_hash.
 */
import { eq } from 'drizzle-orm';
import type { Db } from '../../db/index.js';
import { users } from '../../db/schema.js';
import { badRequest, conflict, notFound } from '../../utils/errors.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';

/** Публичные поля пользователя. */
const publicColumns = {
  id: users.id,
  email: users.email,
  name: users.name,
  createdAt: users.createdAt,
};

export type PublicUser = { id: number; email: string; name: string; createdAt: Date };

export async function findUserById(db: Db, id: number): Promise<PublicUser> {
  const [user] = await db.select(publicColumns).from(users).where(eq(users.id, id));
  if (!user) throw notFound('Пользователь не найден');
  return user;
}

export async function findUserWithPasswordByEmail(db: Db, email: string) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user ?? null;
}

export async function createUser(db: Db, data: { email: string; name: string; password: string }): Promise<PublicUser> {
  const existing = await findUserWithPasswordByEmail(db, data.email);
  if (existing) throw conflict('Пользователь с таким email уже зарегистрирован');
  const passwordHash = await hashPassword(data.password);
  const [user] = await db
    .insert(users)
    .values({ email: data.email, name: data.name, passwordHash })
    .returning(publicColumns);
  return user!;
}

export async function updateProfile(
  db: Db,
  userId: number,
  data: { name?: string; email?: string },
): Promise<PublicUser> {
  if (data.email) {
    const existing = await findUserWithPasswordByEmail(db, data.email);
    if (existing && existing.id !== userId) throw conflict('Этот email уже занят другим пользователем');
  }
  const [user] = await db.update(users).set(data).where(eq(users.id, userId)).returning(publicColumns);
  if (!user) throw notFound('Пользователь не найден');
  return user;
}

export async function changePassword(
  db: Db,
  userId: number,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) throw notFound('Пользователь не найден');
  const ok = await verifyPassword(currentPassword, user.passwordHash);
  if (!ok) throw badRequest('Текущий пароль указан неверно');
  await db
    .update(users)
    .set({ passwordHash: await hashPassword(newPassword) })
    .where(eq(users.id, userId));
}
