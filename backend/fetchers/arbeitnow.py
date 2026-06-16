import httpx
from datetime import datetime, timezone
from db import get_conn
from fetchers.utils import clean_html, extract_skills

API_URL = "https://www.arbeitnow.com/api/job-board-api"


def _make_id(slug: str) -> str:
    return f"arbeitnow-{slug}"


def _is_indian(location: str) -> bool:
    return "india" in location.lower()


def _work_mode(job: dict) -> str:
    if job.get("remote"):
        return "remote"
    return "onsite"


PAGES = 5  # 100 jobs/page = up to 500 total


async def fetch() -> dict:
    fetched = 0
    new_count = 0
    all_jobs = []
    async with httpx.AsyncClient(timeout=30) as client:
        for page in range(1, PAGES + 1):
            try:
                resp = await client.get(API_URL, params={"page": page})
                resp.raise_for_status()
                data = resp.json()
                all_jobs.extend(data.get("data", []))
            except Exception:
                break
    jobs = all_jobs

    conn = get_conn()
    cur = conn.cursor()

    try:
        for job in jobs:
            slug = job.get("slug", "")
            if not slug:
                continue

            job_id = _make_id(slug)
            location = job.get("location", "")
            title = job.get("title", "")

            job_type = "fulltime"
            tags = [t.lower() for t in job.get("tags", [])]
            if "internship" in tags or "intern" in title.lower():
                job_type = "internship"

            desc_raw = job.get("description", "") or ""
            desc     = clean_html(desc_raw) or (title + " " + title + " " + title)
            skills   = extract_skills(desc + " " + title)

            cur.execute(
                """
                insert into jobs (
                    id, title, company, location, job_type, work_mode,
                    description, skills_required, apply_url, source, source_id,
                    is_indian, is_startup
                ) values (
                    %s, %s, %s, %s, %s, %s,
                    %s, %s, %s, %s, %s,
                    %s, %s
                )
                on conflict (source, source_id) do update set
                    description     = excluded.description,
                    skills_required = excluded.skills_required
                """,
                (
                    job_id,
                    title[:500],
                    job.get("company_name", "")[:255],
                    location[:255],
                    job_type,
                    _work_mode(job),
                    desc,
                    skills,
                    job.get("url", ""),
                    "arbeitnow",
                    slug,
                    _is_indian(location),
                    False,
                ),
            )
            if cur.rowcount > 0:
                new_count += 1
            fetched += 1

        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new) values (%s, %s, %s)",
            ("arbeitnow", fetched, new_count),
        )
        conn.commit()
    except Exception as e:
        conn.rollback()
        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new, error) values (%s, %s, %s, %s)",
            ("arbeitnow", fetched, new_count, str(e)),
        )
        conn.commit()
        raise
    finally:
        cur.close()
        conn.close()

    return {"source": "arbeitnow", "fetched": fetched, "new": new_count}
