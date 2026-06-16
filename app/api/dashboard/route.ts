import { NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { sql } from '@/lib/db'

export async function GET() {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [stats, recentApps, profile] = await Promise.all([
    sql`
      select
        (select count(*) from jobs where is_active = true) as total_jobs,
        (select count(*) from jobs where is_active = true and fetched_at > now() - interval '24h') as new_today,
        (select count(*) from applications where user_id = ${userId}) as my_apps,
        (select count(*) from applications where user_id = ${userId} and status = 'interview') as interviews
    `,
    sql`
      select a.id, a.status, a.created_at, j.title, j.company, j.source, j.is_startup
      from applications a
      join jobs j on j.id = a.job_id
      where a.user_id = ${userId}
      order by a.created_at desc
      limit 5
    `,
    sql`select * from profiles where id = ${userId}`,
  ])

  const s = (stats as any[])[0] as any
  const myApps = parseInt(s.my_apps) || 0
  const interviews = parseInt(s.interviews) || 0

  return NextResponse.json({
    stats: {
      total_jobs: parseInt(s.total_jobs) || 0,
      new_today: parseInt(s.new_today) || 0,
      my_apps: myApps,
      interview_rate: myApps > 0 ? Math.round((interviews / myApps) * 100) : 0,
    },
    recent_applications: recentApps,
    profile: (profile as any[])[0] ?? null,
  })
}
