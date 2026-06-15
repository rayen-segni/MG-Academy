"""Add cetificate table

Revision ID: cceca3f36afb
Revises: 7e63d82d5dd7
Create Date: 2026-06-13 15:08:48.672423

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'cceca3f36afb'
down_revision: Union[str, Sequence[str], None] = '7e63d82d5dd7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute("""
    CREATE TABLE IF NOT EXISTS certificates (
        user_id INTEGER NOT NULL,
        course_id INTEGER NOT NULL,
        certificate_code VARCHAR(255) NOT NULL UNIQUE,
        issued_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        status VARCHAR(20) NOT NULL DEFAULT 'valid',
        pdf_url VARCHAR(255) NOT NULL,
        certification_url VARCHAR(255) NOT NULL,
        PRIMARY KEY (user_id, course_id),
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE,
        FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE SET NULL ON UPDATE CASCADE,
        CHECK (status IN ('valid', 'revoked'))
    )
    """)


def downgrade() -> None:
    """Downgrade schema."""
    op.execute("DROP TABLE IF EXISTS certificates")
