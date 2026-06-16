import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { sql } from '@/lib/db'

export async function GET() {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rows = await sql`
    select a.*, j.title, j.company, j.location, j.job_type,
           j.work_mode, j.source, j.apply_url, j.posted_at as job_posted_at,
           j.is_startup, j.is_indian, j.salary_min, j.salary_max
    from applications a
    join jobs j on j.id = a.job_id
    where a.user_id = ${userId}
    order by a.created_at desc
  `
  return NextResponse.json(rows)
}

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { job_id, status = 'saved' } = await req.json()
  if (!job_id) return NextResponse.json({ error: 'job_id required' }, { status: 400 })

  const rows = await sql`
    insert into applications (user_id, job_id, status)
    values (${userId}, ${job_id}, ${status})
    on conflict (user_id, job_id) do update set
      status = case
        when ${status} = 'saved' then applications.status
        else excluded.status
      end
    returning *
  `
  return NextResponse.json((rows as any[])[0])
}

export async function PATCH(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, status, notes, next_step, reminder_date, applied_at } = await req.json()

  const rows = await sql`
    update applications set
      status = coalesce(${status ?? null}, status),
      notes = coalesce(${notes ?? null}, notes),
      next_step = coalesce(${next_step ?? null}, next_step),
      reminder_date = coalesce(${reminder_date ?? null}::date, reminder_date),
      applied_at = coalesce(${applied_at ?? null}::timestamptz, applied_at)
    where id = ${id} and user_id = ${userId}
    returning *
  `
  return NextResponse.json((rows as any[])[0])
}

export async function DELETE(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await req.json()
  await sql`delete from applications where id = ${id} and user_id = ${userId}`
  return NextResponse.json({ ok: true })
}
