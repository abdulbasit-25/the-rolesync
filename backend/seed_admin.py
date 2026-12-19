import asyncio
import os
from datetime import datetime, timezone
from uuid import uuid4

from dotenv import load_dotenv

load_dotenv(".env")

from .database import connect, db, disconnect
from .security import hash_password


async def seed():
    email = os.getenv("ADMIN_EMAIL", "").lower()
    password = os.getenv("ADMIN_PASSWORD", "")
    if not email or not password or len(password) < 12:
        raise RuntimeError("ADMIN_EMAIL and a 12+ character ADMIN_PASSWORD are required")
    await connect()
    now = datetime.now(timezone.utc)
    result = await db().users.update_one(
        {"email": email},
        {"$setOnInsert": {
            "_id": uuid4().hex,
            "name": "Platform Administrator",
            "email": email,
            "passwordHash": hash_password(password),
            "role": "admin",
            "accountStatus": "active",
            "emailVerified": True,
            "createdAt": now,
            "updatedAt": now,
        }},
        upsert=True,
    )
    print("Admin ready." if result.upserted_id else "Admin already exists.")
    await disconnect()


if __name__ == "__main__":
    asyncio.run(seed())
