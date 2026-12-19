import asyncio
import os
from datetime import datetime, timezone
from uuid import uuid4

from dotenv import load_dotenv
from pymongo.errors import DuplicateKeyError

load_dotenv(".env")

from .database import connect, db, disconnect
from .security import hash_password, verify_password


def normalize_admin_email(value):
    return value.strip().lower()


def build_admin_document(email, password_hash, now):
    return {
        "_id": uuid4().hex,
        "name": "Platform Administrator",
        "email": email,
        "passwordHash": password_hash,
        "role": "admin",
        "accountStatus": "active",
        "emailVerified": True,
        "createdAt": now,
        "updatedAt": now,
    }


def repair_admin_updates(existing, email, password_hash, now):
    role = existing.get("role")
    if role not in (None, "admin"):
        raise RuntimeError(
            "ADMIN_EMAIL already belongs to a non-admin account"
        )
    updates = {}
    if not existing.get("name"):
        updates["name"] = "Platform Administrator"
    if role is None:
        updates["role"] = "admin"
    if "accountStatus" not in existing or existing.get("accountStatus") is None:
        updates["accountStatus"] = "active"
    if "emailVerified" not in existing or existing.get("emailVerified") is None:
        updates["emailVerified"] = True
    if not existing.get("createdAt"):
        updates["createdAt"] = now
    if not existing.get("passwordHash"):
        updates["passwordHash"] = password_hash
    if existing.get("email") != email:
        updates["email"] = email
    updates["updatedAt"] = now
    return updates


def verify_admin_document(user, password, require_password_match=True):
    if not user:
        raise RuntimeError("Admin account was not saved")
    if user.get("role") != "admin":
        raise RuntimeError("Saved account is not an admin")
    if user.get("accountStatus") != "active":
        raise RuntimeError("Saved admin account is not active")
    if not user.get("passwordHash"):
        raise RuntimeError("Saved admin account has no password hash")
    if require_password_match and not verify_password(password, user["passwordHash"]):
        raise RuntimeError(
            "Saved admin password hash does not match ADMIN_PASSWORD"
        )


async def seed():
    email = normalize_admin_email(os.getenv("ADMIN_EMAIL", ""))
    password = os.getenv("ADMIN_PASSWORD", "")
    if not email or not password or len(password) < 12:
        raise RuntimeError("ADMIN_EMAIL and a 12+ character ADMIN_PASSWORD are required")
    await connect()
    try:
        now = datetime.now(timezone.utc)
        password_hash = hash_password(password)
        users = db().users
        existing = await users.find_one({"email": email})
        password_hash_was_created = False
        if existing:
            updates = repair_admin_updates(
                existing, email, password_hash, now
            )
            password_hash_was_created = not existing.get("passwordHash")
            await users.update_one(
                {"_id": existing["_id"]},
                {"$set": updates},
            )
            password_hash_was_created = not existing.get("passwordHash")
            print("Admin repaired." if len(updates) > 1 else "Admin ready.")
        else:
            document = build_admin_document(email, password_hash, now)
            try:
                await users.insert_one(document)
            except DuplicateKeyError:
                existing = await users.find_one({"email": email})
                if not existing:
                    raise
                updates = repair_admin_updates(
                    existing, email, password_hash, now
                )
                await users.update_one(
                    {"_id": existing["_id"]},
                    {"$set": updates},
                )
            print("Admin created.")
            password_hash_was_created = True
        saved = await users.find_one({"email": email})
        verify_admin_document(
            saved,
            password,
            require_password_match=password_hash_was_created,
        )
        print("Admin verified.")
    finally:
        await disconnect()


if __name__ == "__main__":
    asyncio.run(seed())
