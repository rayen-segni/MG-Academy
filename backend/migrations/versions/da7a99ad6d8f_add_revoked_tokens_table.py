"""add revoked tokens table

Revision ID: da7a99ad6d8f
Revises: c68f7a44ae1e
Create Date: 2026-06-22 14:40:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'da7a99ad6d8f'
down_revision: Union[str, Sequence[str], None] = 'c68f7a44ae1e'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
    CREATE TABLE IF NOT EXISTS revoked_tokens (
        id SERIAL PRIMARY KEY,
        token VARCHAR(512) UNIQUE NOT NULL,
        expires_at TIMESTAMP NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_revoked_tokens_token ON revoked_tokens(token);
    """)


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS revoked_tokens;")
