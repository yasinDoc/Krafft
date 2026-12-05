import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'

const root = join(__dirname, '..', '..')
const migrationsDir = join(root, 'supabase', 'migrations')

export type Actor = { kind: 'anon' } | { kind: 'user'; id: string; aal?: 'aal1' | 'aal2' } | { kind: 'service' }

export const anon: Actor = { kind: 'anon' }
export const service: Actor = { kind: 'service' }
/** A signed-in user. Defaults to a two-factor session (aal2); pass 'aal1' for password-only. */
export const user = (id: string, aal: 'aal1' | 'aal2' = 'aal2'): Actor => ({ kind: 'user', id, aal })

/** A photo in the creator's own upload folder (what Krafft's signed uploads produce). */
export const imgFor = (userId: string, kind: 'products' | 'shops' = 'products', file = 'p.jpg') =>
  `https://res.cloudinary.com/krafft/image/upload/v1/krafft/${kind}/${userId}/${file}`
export const IMG = imgFor('00000000-0000-0000-0000-000000000000')

export const SHIPPING = {
  name: 'Ayesha Rahman',
  phone: '01712345678',
  address: 'House 12, Road 5, Dhanmondi',
  city: 'Dhaka',
  area: 'inside_dhaka',
}

/** A fresh database with the Supabase shim and every migration applied. */
export async function createDb() {
  const db = new PGlite()
  await db.exec(readFileSync(join(__dirname, 'supabase-shim.sql'), 'utf8'))
  for (const file of readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(migrationsDir, file), 'utf8'))
  }

  async function as<T = Record<string, unknown>>(actor: Actor, sql: string, params: unknown[] = []) {
    // Each call runs in its own transaction with the actor's role and JWT claims,
    // exactly like a PostgREST request.
    return db.transaction(async (tx) => {
      if (actor.kind === 'anon') {
        await tx.exec(`set local role anon; select set_config('request.jwt.claims', '{"role":"anon"}', true);`)
      } else if (actor.kind === 'service') {
        await tx.exec(`set local role service_role; select set_config('request.jwt.claims', '{"role":"service_role"}', true);`)
      } else {
        await tx.query(`select set_config('request.jwt.claims', $1, true)`, [
          JSON.stringify({ sub: actor.id, role: 'authenticated', aal: actor.aal ?? 'aal2' }),
        ])
        await tx.exec('set local role authenticated')
      }
      const res = await tx.query<T>(sql, params)
      return res.rows
    })
  }

  async function createUser(email: string, fullName = 'Test User') {
    const res = await db.query<{ id: string }>(
      `insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`,
      [email, JSON.stringify({ full_name: fullName })],
    )
    return res.rows[0]!.id
  }

  /** Superuser shortcut for test setup only. */
  async function sudo<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
    return (await db.query<T>(sql, params)).rows
  }

  async function makeAdmin(id: string) {
    await sudo(`update public.profiles set role = 'admin' where id = $1`, [id])
  }

  /** Creates an approved creator with one active product. */
  async function createCreator(username: string, opts: { price?: number; stock?: number; approve?: boolean } = {}) {
    const id = await createUser(`${username}@example.com`, username)
    await as(user(id), `insert into public.creator_profiles (user_id, shop_name, username) values ($1, $2, $3)`, [
      id,
      `${username} shop`,
      username,
    ])
    if (opts.approve !== false) {
      await sudo(`update public.creator_profiles set status = 'approved' where user_id = $1`, [id])
    }
    const [product] = await as<{ id: string }>(
      user(id),
      `insert into public.products (creator_id, title, price, category, images, stock, status)
       values ($1, $2, $3, 'handcraft', $4, $5, 'active') returning id`,
      [id, `${username} kantha quilt`, opts.price ?? 1000, [imgFor(id)], opts.stock ?? 5],
    )
    return { id, productId: product!.id }
  }

  return { db, as, sudo, createUser, makeAdmin, createCreator }
}

export type Db = Awaited<ReturnType<typeof createDb>>
