import httpx
from datetime import datetime, timezone
from db import get_conn
from fetchers.utils import clean_html, extract_skills

API_URL = "https://remotive.com/api/remote-jobs?category=software-dev&limit=100"


def _make_id(source_id: str) -> str:
    return f"remotive-{source_id}"


async def fetch() -> dict:
    async with httpx.AsyncClient(timeout=30) as client:
        resp = await client.get(API_URL)
        resp.raise_for_status()
        data = resp.json()

    jobs = data.get("jobs", [])
    fetched = 0
    new_count = 0

    conn = get_conn()
    cur = conn.cursor()

    try:
        for job in jobs:
            source_id = str(job.get("id", ""))
            title = job.get("title", "")
            if not source_id or not title:
                continue

            job_id = _make_id(source_id)

            salary_min = None
            salary_max = None
            salary = job.get("salary", "")
            if salary and "$" in salary:
                parts = [p.strip().replace("$","").replace(",","").replace("k","000") for p in salary.split("-")]
                try:
                    nums = [int(p.split()[0]) for p in parts if p]
                    if len(nums) >= 1: salary_min = nums[0]
                    if len(nums) >= 2: salary_max = nums[1]
                except (ValueError, IndexError):
                    pass

            posted_raw = job.get("publication_date", "")
            try:
                posted_at = datetime.fromisoformat(posted_raw.replace("Z", "+00:00"))
            except Exception:
                posted_at = datetime.now(timezone.utc)

            desc_raw  = job.get("description", "") or ""
            desc      = clean_html(desc_raw) or (title + " " * 3)
            skills    = extract_skills(desc + " " + title)

            cur.execute(
                """
                insert into jobs (
                    id, title, company, location, job_type, work_mode,
                    salary_min, salary_max, description, skills_required,
                    apply_url, source, source_id, is_indian, is_startup, posted_at
                ) values (
                    %s, %s, %s, %s, %s, %s,
                    %s, %s, %s, %s,
                    %s, %s, %s, %s, %s, %s
                )
                on conflict (source, source_id) do update set
                    description     = excluded.description,
                    skills_required = excluded.skills_required
                """,
                (
                    job_id, title[:500],
                    job.get("company_name", "")[:255],
                    job.get("candidate_required_location", "")[:255],
                    "fulltime", "remote",
                    salary_min, salary_max,
                    desc, skills,
                    job.get("url", ""),
                    "remotive", source_id,
                    False, False, posted_at,
                ),
            )
            if cur.rowcount > 0:
                new_count += 1
            fetched += 1

        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new) values (%s, %s, %s)",
            ("remotive", fetched, new_count),
        )
        conn.commit()
    except Exception as e:
        conn.rollback()
        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new, error) values (%s, %s, %s, %s)",
            ("remotive", fetched, new_count, str(e)),
        )
        conn.commit()
        raise
    finally:
        cur.close()
        conn.close()

    return {"source": "remotive", "fetched": fetched, "new": new_count}
