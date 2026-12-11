import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

RAW_DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./nutriscan.db").strip()

# Normalize postgres:// URLs emitted by some cloud providers for SQLAlchemy 2.x
if RAW_DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = RAW_DATABASE_URL.replace("postgres://", "postgresql://", 1)
else:
    DATABASE_URL = RAW_DATABASE_URL

is_sqlite = DATABASE_URL.startswith("sqlite")

# connect_args={"check_same_thread": False} is required for SQLite when accessed across multiple threads
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if is_sqlite else {},
    pool_pre_ping=not is_sqlite,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """Dependency that provides an independent database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
