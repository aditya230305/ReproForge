import uvicorn
import subprocess
import sys

from app.core.config import settings


if __name__ == "__main__":
    subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head"], check=True)
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
    )
