import httpx
from bs4 import BeautifulSoup
from datetime import datetime, timezone
from db import get_conn
import hashlib

URL = "https://www.workatastartup.com/jobs"


def _make_id(apply_url: str) -> str:
    return "yc-" + hashlib.md5(apply_url.encode()).hexdigest()[:16]


async def fetch() -> dict:
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36"
    }
    async with httpx.AsyncClient(timeout=30, follow_redirects=True) as client:
        resp = await client.get(URL, headers=headers)
        resp.raise_for_status()

    soup = BeautifulSoup(resp.text, "html.parser")
    job_cards = soup.select("div.job, article.job, div[data-job-id], .job-listing")

    fetched = 0
    new_count = 0

    conn = get_conn()
    cur = conn.cursor()

    try:
        for card in job_cards[:100]:
            title_el = card.select_one("h3, h2, .job-title, a[href*='/jobs/']")
            if not title_el:
                continue

            title = title_el.get_text(strip=True)
            link_el = card.select_one("a[href*='/jobs/']") or card.select_one("a")
            if not link_el:
                continue

            href = link_el.get("href", "")
            apply_url = href if href.startswith("http") else f"https://www.workatastartup.com{href}"

            company_el = card.select_one(".company-name, .company, h4")
            company = company_el.get_text(strip=True) if company_el else "YC Company"

            location_el = card.select_one(".location, .job-location")
            location = location_el.get_text(strip=True) if location_el else ""

            job_id = _make_id(apply_url)

            cur.execute(
                """
                insert into jobs (
                    id, title, company, location, job_type, work_mode,
                    apply_url, source, source_id, is_startup
                ) values (
                    %s, %s, %s, %s, %s, %s,
                    %s, %s, %s, %s
                )
                on conflict (source, source_id) do nothing
                """,
                (
                    job_id,
                    title[:500],
                    company[:255],
                    location[:255],
                    "fulltime",
                    "remote" if "remote" in location.lower() else "onsite",
                    apply_url,
                    "yc",
                    job_id,
                    True,
                ),
            )
            if cur.rowcount > 0:
                new_count += 1
            fetched += 1

        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new) values (%s, %s, %s)",
            ("yc", fetched, new_count),
        )
        conn.commit()
    except Exception as e:
        conn.rollback()
        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new, error) values (%s, %s, %s, %s)",
            ("yc", fetched, new_count, str(e)),
        )
        conn.commit()
        raise
    finally:
        cur.close()
        conn.close()

    return {"source": "yc", "fetched": fetched, "new": new_count}
