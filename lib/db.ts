import { neon } from '@neondatabase/serverless'

let _sql: ReturnType<typeof neon> | null = null

function createLazySql(): ReturnType<typeof neon> {
  return ((...args: Parameters<ReturnType<typeof neon>>) => {
    if (!_sql) {
      if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set')
      _sql = neon(process.env.DATABASE_URL)
    }
    return (_sql as any)(...args)
  }) as ReturnType<typeof neon>
}

export const sql = createLazySql()
