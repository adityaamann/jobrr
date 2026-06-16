import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { sql } from '@/lib/db'

export async function GET(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const q        = searchParams.get('q') || ''
  const jobType  = searchParams.get('job_type') || ''
  const workMode = searchParams.get('work_mode') || ''
  const market   = searchParams.get('market') || ''
  const source   = searchParams.get('source') || ''
  const isStartup = searchParams.get('is_startup') === 'true'
  const sort     = searchParams.get('sort') || 'newest'
  const page     = Math.max(1, parseInt(searchParams.get('page') || '1'))
  const limit    = 24
  const offset   = (page - 1) * limit

  const rows = await sql`
    select *, count(*) over() as total_count
    from jobs
    where is_active = true
      and (
        ${q} = ''
        or (
          to_tsvector('english',
            coalesce(title,'') || ' ' ||
            coalesce(company,'') || ' ' ||
            coalesce(array_to_string(skills_required, ' '),'')
          ) @@ plainto_tsquery('english', ${q})
        )
        or title   ilike ${'%' + q + '%'}
        or company ilike ${'%' + q + '%'}
      )
      and (${jobType}  = '' or job_type  = ${jobType})
      and (${workMode} = '' or work_mode = ${workMode})
      and (${market}   = '' or (${market} = 'india'  and is_indian = true)
                             or (${market} = 'global' and is_indian = false))
      and (${source}   = '' or source = ${source})
      and (not ${isStartup} or is_startup = true)
    order by
      case when ${sort} = 'newest' then posted_at end desc nulls last,
      case when ${sort} = 'salary' then coalesce(salary_max, 0) end desc nulls last,
      posted_at desc
    limit ${limit} offset ${offset}
  `

  const rowsArr = rows as any[]
  const total = rowsArr.length > 0 ? parseInt(rowsArr[0].total_count) : 0
  const jobs = rowsArr.map((r: any) => {
    const { total_count, ...job } = r
    return job
  })

  return NextResponse.json({ jobs, total, page, pages: Math.ceil(total / limit) })
}
