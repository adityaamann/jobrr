from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.background import BackgroundScheduler
from contextlib import asynccontextmanager
import asyncio
from fetchers import remotive, arbeitnow, greenhouse, yc, wellfound, themuse, remoteok, jsearch
from db import get_conn


async def run_all_fetchers():
    results = {}
    for name, mod in [
        ("remotive",  remotive),
        ("arbeitnow", arbeitnow),
        ("greenhouse", greenhouse),
        ("themuse",   themuse),
        ("remoteok",  remoteok),
        ("yc",        yc),
        ("wellfound", wellfound),
    ]:
        try:
            results[name] = await mod.fetch()
        except Exception as e:
            results[name] = {"error": str(e)}
    return results


def scheduled_fetch():
    asyncio.run(run_all_fetchers())


scheduler = BackgroundScheduler()


@asynccontextmanager
async def lifespan(app: FastAPI):
    scheduler.add_job(scheduled_fetch, "interval", hours=6, id="fetch_all")
    scheduler.start()
    yield
    scheduler.shutdown()


app = FastAPI(title="HireTrack API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:3002",
        "https://hiretrack.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/fetch/remotive")
async def fetch_remotive():
    return await remotive.fetch()


@app.post("/fetch/arbeitnow")
async def fetch_arbeitnow():
    return await arbeitnow.fetch()


@app.post("/fetch/greenhouse")
async def fetch_greenhouse():
    return await greenhouse.fetch()


@app.post("/fetch/themuse")
async def fetch_themuse():
    return await themuse.fetch()


@app.post("/fetch/remoteok")
async def fetch_remoteok():
    return await remoteok.fetch()


@app.post("/fetch/yc")
async def fetch_yc():
    return await yc.fetch()


@app.post("/fetch/wellfound")
async def fetch_wellfound():
    return await wellfound.fetch()


@app.post("/fetch/jsearch")
async def fetch_jsearch(
    query: str = "software engineer",
    location: str = "india",
):
    return await jsearch.fetch(query=query, location=location)


@app.post("/fetch/all")
async def fetch_all():
    return await run_all_fetchers()


@app.get("/stats")
def stats():
    conn = get_conn()
    cur = conn.cursor()
    try:
        cur.execute("""
            select
                source,
                count(*) as total,
                count(*) filter (where fetched_at > now() - interval '24h') as today
            from jobs
            where is_active = true
            group by source
            order by total desc
        """)
        by_source = cur.fetchall()

        cur.execute("select count(*) as total from jobs where is_active = true")
        total = cur.fetchone()["total"]

        cur.execute("""
            select source, jobs_fetched, jobs_new, error, ran_at
            from fetch_logs
            order by ran_at desc
            limit 10
        """)
        recent_logs = cur.fetchall()

        return {
            "total_active_jobs": total,
            "by_source": [dict(r) for r in by_source],
            "recent_fetch_logs": [dict(r) for r in recent_logs],
        }
    finally:
        cur.close()
        conn.close()
