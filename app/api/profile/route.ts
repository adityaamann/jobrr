import { NextRequest, NextResponse } from 'next/server'
import { auth, currentUser } from '@clerk/nextjs/server'
import { sql } from '@/lib/db'

export async function GET() {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rows = await sql`select * from profiles where id = ${userId}`
  return NextResponse.json((rows as any[])[0] ?? null)
}

export async function POST(req: NextRequest) {
  const { userId } = await auth()
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await currentUser()
  const email = user?.emailAddresses[0]?.emailAddress ?? ''

  const body = await req.json()
  const {
    name = '',
    location = '',
    skills = [],
    experience_years = 0,
    job_types = [],
    work_mode = 'any',
    salary_min = 0,
    salary_max = 0,
    resume_url = '',
    linkedin_url = '',
    github_url = '',
  } = body

  await sql`
    insert into profiles (
      id, name, email, location, skills, experience_years,
      job_types, work_mode, salary_min, salary_max,
      resume_url, linkedin_url, github_url
    ) values (
      ${userId}, ${name}, ${email},
      ${location}, ${skills}, ${experience_years},
      ${job_types}, ${work_mode}, ${salary_min}, ${salary_max},
      ${resume_url}, ${linkedin_url}, ${github_url}
    )
    on conflict (id) do update set
      name = excluded.name,
      location = excluded.location,
      skills = excluded.skills,
      experience_years = excluded.experience_years,
      job_types = excluded.job_types,
      work_mode = excluded.work_mode,
      salary_min = excluded.salary_min,
      salary_max = excluded.salary_max,
      resume_url = excluded.resume_url,
      linkedin_url = excluded.linkedin_url,
      github_url = excluded.github_url
  `
  return NextResponse.json({ ok: true })
}
