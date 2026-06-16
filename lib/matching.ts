export function computeMatchScore(job: any, profile: any): number {
  if (!profile || !profile.skills?.length) return 0

  const titleText = (job.title || '').toLowerCase()
  const jobText = (
    titleText + ' ' +
    (job.description || '') + ' ' +
    (job.skills_required?.join(' ') || '') + ' ' +
    (job.company || '')
  ).toLowerCase()

  let score = 0

  // Skills match: up to 60 points, proportion-based
  const matched = profile.skills.filter((s: string) => jobText.includes(s.toLowerCase()))
  score += Math.round((matched.length / profile.skills.length) * 60)

  // Job type match: 20 points
  if (profile.job_types?.includes(job.job_type)) score += 20

  // Work mode match: 20 points (if profile has a preference)
  if (!profile.work_mode || profile.work_mode === 'any' || profile.work_mode === job.work_mode) {
    score += 20
  }

  return Math.min(100, score)
}

// Returns true if the score can be computed (profile has skills)
export function profileHasSkills(profile: any): boolean {
  return Array.isArray(profile?.skills) && profile.skills.length > 0
}
