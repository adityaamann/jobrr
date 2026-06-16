import os
import httpx
import psycopg2
from dotenv import load_dotenv
from fetchers.utils import clean_html, extract_skills

load_dotenv()

RAPIDAPI_KEY = os.getenv("RAPIDAPI_KEY")

SKILLS = [
    'Python', 'JavaScript', 'TypeScript',
    'React', 'Node.js', 'SQL', 'PostgreSQL',
    'Docker', 'AWS', 'Machine Learning',
    'Deep Learning', 'NLP', 'TensorFlow',
    'PyTorch', 'Java', 'C++', 'Go',
    'FastAPI', 'Django', 'Next.js', 'Vue',
    'Redis', 'Kubernetes', 'Git', 'Linux',
    'Figma', 'Flutter', 'Swift', 'Kotlin',
    'Angular', 'MongoDB', 'GraphQL', 'REST',
]


async def fetch(query: str = "software engineer", location: str = "india") -> dict:
    jobs_saved = 0

    async with httpx.AsyncClient(timeout=30) as client:
        for page in range(1, 6):
            try:
                response = await client.get(
                    "https://jsearch.p.rapidapi.com/search",
                    headers={
                        "X-RapidAPI-Key": RAPIDAPI_KEY,
                        "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
                    },
                    params={
                        "query": f"{query} {location}",
                        "page": str(page),
                        "num_pages": "1",
                        "date_posted": "month",
                    },
                )
                data = response.json()
                jobs = data.get("data", [])
                if not jobs:
                    break

                conn = psycopg2.connect(os.getenv("DATABASE_URL"))
                cursor = conn.cursor()

                for job in jobs:
                    try:
                        desc = clean_html(job.get("job_description", "") or "")[:5000]
                        skills_found = [s for s in SKILLS if s.lower() in desc.lower()]

                        work_mode = "onsite"
                        if job.get("job_is_remote"):
                            work_mode = "remote"
                        elif "hybrid" in desc.lower():
                            work_mode = "hybrid"

                        location_str = (
                            (job.get("job_city") or "") + " " +
                            (job.get("job_country") or "")
                        ).strip()
                        is_indian = (
                            "india" in location_str.lower() or
                            job.get("job_country_code") == "IN"
                        )

                        job_type = (
                            "internship"
                            if "intern" in job.get("job_title", "").lower()
                            else "fulltime"
                        )

                        cursor.execute(
                            """
                            INSERT INTO jobs (
                                id, title, company, location,
                                job_type, work_mode, description,
                                skills_required, apply_url,
                                source, source_id,
                                is_indian, is_startup, posted_at
                            ) VALUES (
                                %(id)s, %(title)s, %(company)s,
                                %(location)s, %(job_type)s,
                                %(work_mode)s, %(description)s,
                                %(skills_required)s, %(apply_url)s,
                                %(source)s, %(source_id)s,
                                %(is_indian)s, %(is_startup)s,
                                %(posted_at)s
                            )
                            ON CONFLICT (source, source_id) DO NOTHING
                            """,
                            {
                                "id": f"jsearch_{job['job_id']}",
                                "title": job.get("job_title", ""),
                                "company": job.get("employer_name", ""),
                                "location": location_str,
                                "job_type": job_type,
                                "work_mode": work_mode,
                                "description": desc,
                                "skills_required": skills_found,
                                "apply_url": job.get("job_apply_link", ""),
                                "source": "jsearch",
                                "source_id": job["job_id"],
                                "is_indian": is_indian,
                                "is_startup": False,
                                "posted_at": job.get("job_posted_at_datetime_utc"),
                            },
                        )
                        jobs_saved += 1
                    except Exception as e:
                        print(f"Error saving job: {e}")
                        continue

                conn.commit()
                cursor.close()
                conn.close()

            except Exception as e:
                print(f"Page {page} error: {e}")
                break

    print(f"JSearch: saved {jobs_saved} jobs")
    return {"source": "jsearch", "saved": jobs_saved}
