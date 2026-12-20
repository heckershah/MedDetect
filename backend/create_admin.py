"""Creates the first admin account (or promotes an existing user to admin).

Run:  python create_admin.py <username> <email> "<full name>"
The password is typed at a hidden prompt, so it never appears in any file.
"""
import asyncio
import sys
from datetime import datetime, timezone
from getpass import getpass

from pydantic import ValidationError

import auth
import database
from schemas import UserRegister


async def main():
    if len(sys.argv) != 4:
        sys.exit('Usage: python create_admin.py <username> <email> "<full name>"')
    username, email, full_name = sys.argv[1].lower(), sys.argv[2].lower(), sys.argv[3]
    client, db, problem = await database.connect()
    if problem:
        sys.exit(problem)
    if (await db.users.update_one({"username": username}, {"$set": {"role": "admin"}})).matched_count:
        print(username, "is now an admin")
    else:
        try:
            data = UserRegister(full_name=full_name, email=email, username=username, password=getpass("Password: "))
        except ValidationError as error:
            sys.exit(str(error))
        await db.users.insert_one({"full_name": data.full_name, "email": data.email.lower(), "username": username,
                                   "password_hash": auth.hash_password(data.password), "role": "admin",
                                   "created_at": datetime.now(timezone.utc)})
        print("Admin created:", username)
    await client.close()


if __name__ == "__main__":
    asyncio.run(main())
