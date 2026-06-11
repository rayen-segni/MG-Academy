"""Add default value for user role_id (2)

Revision ID: 34603698d9b4
Revises: 90732c50672a
Create Date: 2026-06-11 21:40:48.673049

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '34603698d9b4'
down_revision: Union[str, Sequence[str], None] = '90732c50672a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TABLE users ALTER COLUMN role_id SET DEFAULT 2;")
    pass


def downgrade() -> None:
    op.execute("ALTER TABLE users ALTER COLUMN role_id DROP DEFAULT;")
    pass
