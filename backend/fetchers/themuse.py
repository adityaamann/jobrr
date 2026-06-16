import httpx
from datetime import datetime, timezone
from db import get_conn
from fetchers.utils import clean_html, extract_skills

BASE_URL = "https://www.themuse.com/api/public/jobs"
PAGES    = 50  # pages 0-49, 20 jobs each = up to 1000 jobs


def _make_id(job_id) -> str:
    return f"themuse-{job_id}"


def _work_mode(job: dict) -> str:
    locs = [loc.get("name", "").lower() for loc in job.get("locations", [])]
    if any("remote" in l for l in locs):
        return "remote"
    if any("hybrid" in l for l in locs):
        return "hybrid"
    return "onsite"


def _location(job: dict) -> str:
    locs = [loc.get("name", "") for loc in job.get("locations", [])]
    return ", ".join(locs[:2])


async def fetch() -> dict:
    fetched = 0
    new_count = 0
    conn = get_conn()
    cur = conn.cursor()

    try:
        async with httpx.AsyncClient(timeout=30) as client:
            for page_num in range(PAGES):
                try:
                    resp = await client.get(BASE_URL, params={"page": page_num})
                    resp.raise_for_status()
                    data = resp.json()
                except Exception:
                    continue

                for job in data.get("results", []):
                    job_id = str(job.get("id", ""))
                    if not job_id:
                        continue

                    title   = (job.get("name") or "")[:500]
                    company = (job.get("company", {}).get("name") or "")[:255]
                    if not title or not company:
                        continue

                    location  = _location(job)[:255]
                    apply_url = job.get("refs", {}).get("landing_page") or ""

                    desc_raw = job.get("contents") or ""
                    desc     = clean_html(desc_raw) or (title + " " + title + " " + title)
                    skills   = extract_skills(desc + " " + title)

                    job_type = "fulltime"
                    if "intern" in title.lower():
                        job_type = "internship"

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
                            _make_id(job_id),
                            title,
                            company,
                            location,
                            job_type,
                            _work_mode(job),
                            desc,
                            skills,
                            apply_url,
                            "themuse",
                            job_id,
                            False,
                            False,
                        ),
                    )
                    if cur.rowcount > 0:
                        new_count += 1
                    fetched += 1

        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new) values (%s, %s, %s)",
            ("themuse", fetched, new_count),
        )
        conn.commit()
    except Exception as e:
        conn.rollback()
        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new, error) values (%s, %s, %s, %s)",
            ("themuse", fetched, new_count, str(e)),
        )
        conn.commit()
        raise
    finally:
        cur.close()
        conn.close()

    return {"source": "themuse", "fetched": fetched, "new": new_count}
