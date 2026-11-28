import secrets

import bcrypt
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import User, Workspace, WorkspaceMembership
from app.schemas.auth import LoginRequest, RegisterRequest
from app.services.security import BCRYPT_ROUNDS, hash_password, verify_password

DUMMY_PASSWORD_HASH = bcrypt.hashpw(
    secrets.token_bytes(32),
    bcrypt.gensalt(rounds=BCRYPT_ROUNDS),
).decode("ascii")


class EmailAlreadyRegistered(Exception):
    pass


def normalize_email(email: str) -> str:
    return email.strip().casefold()


def _constraint_name(error: IntegrityError) -> str | None:
    original = error.orig
    name = getattr(original, "constraint_name", None)
    if name is not None:
        return str(name)
    diagnostic = getattr(original, "diag", None)
    name = getattr(diagnostic, "constraint_name", None)
    return str(name) if name is not None else None


async def register_user(session: AsyncSession, request: RegisterRequest) -> User:
    email = normalize_email(str(request.email))
    hashed_password = await run_in_threadpool(hash_password, request.password)

    user = User(
        email=email,
        hashed_password=hashed_password,
        full_name=request.full_name,
    )
    try:
        async with session.begin():
            existing_user_id = await session.scalar(
                select(User.id).where(User.email == email)
            )
            if existing_user_id is not None:
                raise EmailAlreadyRegistered

            session.add(user)
            await session.flush()
            workspace = Workspace(
                name="Personal workspace",
                owner_id=user.id,
            )
            session.add(workspace)
            await session.flush()
            session.add(
                WorkspaceMembership(
                    user_id=user.id,
                    workspace_id=workspace.id,
                    role="owner",
                )
            )
    except IntegrityError as exc:
        if _constraint_name(exc) == "uq_users_email":
            raise EmailAlreadyRegistered from exc
        raise

    return user


async def authenticate_user(
    session: AsyncSession,
    request: LoginRequest,
) -> User | None:
    email = normalize_email(str(request.email))
    user = await session.scalar(select(User).where(User.email == email))
    encoded_hash = user.hashed_password if user is not None else DUMMY_PASSWORD_HASH
    password_matches = await run_in_threadpool(
        verify_password,
        request.password,
        encoded_hash,
    )
    if user is None or not user.is_active or not password_matches:
        return None
    return user
