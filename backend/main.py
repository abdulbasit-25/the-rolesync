import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pymongo.errors import PyMongoError

from .config import settings
from .database import connect, disconnect, ping
from .routers import auth, career, data, intelligence, jobs, profiles, admin, recruiters, resumes
from .rate_limit import auth_rate_limit


@asynccontextmanager
async def lifespan(app: FastAPI):
    connection_task = asyncio.create_task(connect())

    def log_connection_error(task):
        if task.cancelled():
            return
        error = task.exception()
        if error:
            logging.error("MongoDB connection failed: %s", type(error).__name__)

    connection_task.add_done_callback(log_connection_error)
    yield
    connection_task.cancel()
    await disconnect()


app = FastAPI(title="The RoleSync API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.middleware("http")(auth_rate_limit)
app.include_router(auth.router)
app.include_router(profiles.router)
app.include_router(jobs.router)
app.include_router(data.router)
app.include_router(admin.router)
app.include_router(recruiters.router)
app.include_router(resumes.router)
app.include_router(career.router)
app.include_router(intelligence.router)


@app.get("/api/health")
async def health():
    try:
        await ping()
    except (RuntimeError, OSError, PyMongoError):
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Database unavailable")
    return {"status": "ok", "database": "connected"}

