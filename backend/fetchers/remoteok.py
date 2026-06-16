import httpx
from datetime import datetime, timezone
from db import get_conn
from fetchers.utils import clean_html, extract_skills

API_URL = "https://remoteok.com/api"


def _make_id(job_id) -> str:
    return f"remoteok-{job_id}"


async def fetch() -> dict:
    fetched = 0
    new_count = 0
    conn = get_conn()
    cur = conn.cursor()

    try:
        async with httpx.AsyncClient(
            timeout=30,
            headers={"User-Agent": "HireTrack/1.0 (job aggregator)"},
        ) as client:
            resp = await client.get(API_URL)
            resp.raise_for_status()
            data = resp.json()

        # First item is metadata, skip it
        jobs = [j for j in data if isinstance(j, dict) and j.get("id")]

        for job in jobs:
            job_id  = str(job.get("id", ""))
            title   = (job.get("position") or "")[:500]
            company = (job.get("company") or "")[:255]
            if not title or not company:
                continue

            location  = (job.get("location") or "Worldwide")[:255]
            apply_url = job.get("url") or job.get("apply_url") or ""
            tags      = job.get("tags") or []

            job_type = "fulltime"
            if any("intern" in t.lower() for t in tags) or "intern" in title.lower():
                job_type = "internship"
            elif any(t.lower() in ("contract", "freelance") for t in tags):
                job_type = "contract"

            epoch = job.get("epoch")
            if epoch:
                posted_at = datetime.fromtimestamp(epoch, tz=timezone.utc)
            else:
                posted_at = datetime.now(timezone.utc)

            desc_raw = job.get("description") or ""
            desc     = clean_html(desc_raw) or (title + " " + title + " " + title)
            skills   = extract_skills(desc + " " + title)

            cur.execute(
                """
                insert into jobs (
                    id, title, company, location, job_type, work_mode,
                    description, skills_required, apply_url, source, source_id,
                    is_indian, is_startup, posted_at
                ) values (
                    %s, %s, %s, %s, %s, %s,
                    %s, %s, %s, %s, %s,
                    %s, %s, %s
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
                    "remote",
                    desc,
                    skills,
                    apply_url,
                    "remoteok",
                    job_id,
                    False,
                    False,
                    posted_at,
                ),
            )
            if cur.rowcount > 0:
                new_count += 1
            fetched += 1

        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new) values (%s, %s, %s)",
            ("remoteok", fetched, new_count),
        )
        conn.commit()
    except Exception as e:
        conn.rollback()
        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new, error) values (%s, %s, %s, %s)",
            ("remoteok", fetched, new_count, str(e)),
        )
        conn.commit()
        raise
    finally:
        cur.close()
        conn.close()

    return {"source": "remoteok", "fetched": fetched, "new": new_count}
