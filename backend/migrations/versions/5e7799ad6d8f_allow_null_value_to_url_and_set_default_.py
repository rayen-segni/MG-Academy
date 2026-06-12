"""Allow null value to url and set default value for course

Revision ID: 5e7799ad6d8f
Revises: 34603698d9b4
Create Date: 2026-06-12 08:16:00.424154

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5e7799ad6d8f'
down_revision: Union[str, Sequence[str], None] = '34603698d9b4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""ALTER TABLE courses
    ALTER COLUMN thumbnail_url DROP NOT NULL,
    ALTER COLUMN thumbnail_url SET DEFAULT NULL;
    ALTER TABLE courses
    ALTER COLUMN display_order SET DEFAULT 1;
    """)
    pass


def downgrade() -> None:
    op.execute("""ALTER TABLE courses
    ALTER COLUMN thumbnail_url SET NOT NULL,
    ALTER COLUMN thumbnail_url DROP DEFAULT;
    ALTER TABLE courses
    ALTER COLUMN display_order DROP DEFAULT;
    """)
    pass
