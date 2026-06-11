import psycopg
from psycopg.rows import namedtuple_row
from app.setting import settings

# Construct the connection string
conn_string = (
    f"dbname={settings.DATABASE_NAME} "
    f"user={settings.DATABASE_USERNAME} "
    f"password={settings.DATABASE_PASSWORD} "
    f"host={settings.DATABASE_HOSTNAME} "
    f"port={settings.DATABASE_PORT}"
)

# FastAPI Dependency Generator
def get_db():
    """
    Yields a connection that stays open for the duration of an API request,
    and safely closes itself when the request is done.
    """
    # Setting row_factory on the connection makes all its cursors use namedtuple_row
    with psycopg.connect(conn_string, row_factory=namedtuple_row) as conn:
        yield conn

