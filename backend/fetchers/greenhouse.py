import html as _html
import httpx
from datetime import datetime, timezone
from db import get_conn
from fetchers.utils import clean_html, extract_skills

INDIAN_COMPANIES = [
    "razorpay", "zepto", "cred", "meesho", "groww",
    "phonepe", "swiggy", "zomato",
]

GLOBAL_AI_COMPANIES = [
    "anthropic", "cohere", "mistral",
]

ALL_COMPANIES = [
    {"slug": slug, "is_indian": True} for slug in INDIAN_COMPANIES
] + [
    {"slug": slug, "is_indian": False} for slug in GLOBAL_AI_COMPANIES
]

BASE_URL = "https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true"


def _make_id(slug: str, job_id: str) -> str:
    return f"greenhouse-{slug}-{job_id}"


def _work_mode(title: str, content: str) -> str:
    text = (title + " " + content).lower()
    if "remote" in text:
        return "remote"
    if "hybrid" in text:
        return "hybrid"
    return "onsite"


async def fetch() -> dict:
    total_fetched = 0
    total_new = 0

    conn = get_conn()
    cur = conn.cursor()

    async with httpx.AsyncClient(timeout=30) as client:
        for company in ALL_COMPANIES:
            slug = company["slug"]
            is_indian = company["is_indian"]
            url = BASE_URL.format(slug=slug)

            try:
                resp = await client.get(url)
                if resp.status_code == 404:
                    continue
                resp.raise_for_status()
                data = resp.json()
            except Exception:
                continue

            jobs = data.get("jobs", [])
            for job in jobs:
                source_id = str(job.get("id", ""))
                if not source_id:
                    continue

                job_id = _make_id(slug, source_id)
                title = job.get("title", "")
                location = ""
                locs = job.get("offices", []) or job.get("location", {})
                if isinstance(locs, list) and locs:
                    location = locs[0].get("name", "")
                elif isinstance(locs, dict):
                    location = locs.get("name", "")

                content_raw = job.get("content", "") or ""
                apply_url = job.get("absolute_url", "")

                if not apply_url:
                    continue

                # Greenhouse returns HTML-entity-encoded HTML; unescape before stripping tags
                desc   = clean_html(_html.unescape(content_raw)) or (title + " " + title + " " + title)
                skills = extract_skills(desc + " " + title)

                try:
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
                            slug.capitalize(),
                            location[:255],
                            "fulltime",
                            _work_mode(title, desc),
                            desc,
                            skills,
                            apply_url,
                            "greenhouse",
                            source_id,
                            is_indian,
                            True,
                        ),
                    )
                    if cur.rowcount > 0:
                        total_new += 1
                    total_fetched += 1
                except Exception:
                    conn.rollback()
                    continue

    try:
        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new) values (%s, %s, %s)",
            ("greenhouse", total_fetched, total_new),
        )
        conn.commit()
    except Exception:
        conn.rollback()
    finally:
        cur.close()
        conn.close()

    return {"source": "greenhouse", "fetched": total_fetched, "new": total_new}
