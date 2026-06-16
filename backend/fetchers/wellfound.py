import httpx
from bs4 import BeautifulSoup
from db import get_conn
import hashlib

URL = "https://wellfound.com/jobs"
KEYWORDS = ["software", "engineer", "developer", "ai", "ml", "data", "backend", "frontend", "fullstack"]


def _make_id(apply_url: str) -> str:
    return "wellfound-" + hashlib.md5(apply_url.encode()).hexdigest()[:16]


def _is_relevant(title: str) -> bool:
    t = title.lower()
    return any(k in t for k in KEYWORDS)


async def fetch() -> dict:
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120 Safari/537.36"
    }
    async with httpx.AsyncClient(timeout=30, follow_redirects=True) as client:
        resp = await client.get(URL, headers=headers)
        resp.raise_for_status()

    soup = BeautifulSoup(resp.text, "html.parser")
    job_cards = soup.select("div[class*='job'], li[class*='job'], article")

    fetched = 0
    new_count = 0

    conn = get_conn()
    cur = conn.cursor()

    try:
        for card in job_cards[:100]:
            title_el = card.select_one("h2, h3, a[href*='/jobs/']")
            if not title_el:
                continue

            title = title_el.get_text(strip=True)
            if not title or not _is_relevant(title):
                continue

            link = card.select_one("a[href*='/jobs/']")
            if not link:
                continue

            href = link.get("href", "")
            apply_url = href if href.startswith("http") else f"https://wellfound.com{href}"

            company_el = card.select_one("[class*='company'], h4")
            company = company_el.get_text(strip=True) if company_el else "Startup"

            location_el = card.select_one("[class*='location']")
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
                    "wellfound",
                    job_id,
                    True,
                ),
            )
            if cur.rowcount > 0:
                new_count += 1
            fetched += 1

        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new) values (%s, %s, %s)",
            ("wellfound", fetched, new_count),
        )
        conn.commit()
    except Exception as e:
        conn.rollback()
        cur.execute(
            "insert into fetch_logs (source, jobs_fetched, jobs_new, error) values (%s, %s, %s, %s)",
            ("wellfound", fetched, new_count, str(e)),
        )
        conn.commit()
        raise
    finally:
        cur.close()
        conn.close()

    return {"source": "wellfound", "fetched": fetched, "new": new_count}
