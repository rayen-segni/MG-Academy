from logging.config import fileConfig
from sqlalchemy import engine_from_config, pool
from alembic import context

# 1. Import your Pydantic settings instance
from app.setting import settings

config = context.config
config.set_main_option("sqlalchemy.url", f"postgresql+psycopg://{settings.DATABASE_USERNAME}:{settings.DATABASE_PASSWORD}@{settings.DATABASE_HOSTNAME}:{settings.DATABASE_PORT}/{settings.DATABASE_NAME}")

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# 2. Leave metadata as None since we are not using an ORM
target_metadata = None

DATABASE_URL = f"postgresql+psycopg://{settings.DATABASE_USERNAME}:{settings.DATABASE_PASSWORD}@{settings.DATABASE_HOSTNAME}:{settings.DATABASE_PORT}/{settings.DATABASE_NAME}"

def run_migrations_offline() -> None:
    # Read the database URL directly from the Pydantic settings object
    url = DATABASE_URL
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        as_sql=True,
    )

    with context.begin_transaction():
        context.run_migrations()

def run_migrations_online() -> None:
    # Inject the validated URL string into the SQLAlchemy engine configuration configuration
    configuration = config.get_section(config.config_ini_section, {})
    configuration["sqlalchemy.url"] = DATABASE_URL

    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection, target_metadata=target_metadata
        )

        with context.begin_transaction():
            context.run_migrations()

if context.is_offline_mode():
    run_migrations_offline()
else:
    try:
        run_migrations_online()
    except Exception as e:
        # If online migration fails (e.g., database not running), 
        # fall back to offline mode for Alembic commands like 'current'
        import sys
        if any(cmd in sys.argv for cmd in ['current', 'heads', 'branches', 'history', 'show']):
            run_migrations_offline()
        else:
            raise