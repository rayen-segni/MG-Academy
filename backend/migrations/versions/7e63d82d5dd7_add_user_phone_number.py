"""Add user phone number

Revision ID: 7e63d82d5dd7
Revises: 5e7799ad6d8f
Create Date: 2026-06-12 19:41:32.684433

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7e63d82d5dd7'
down_revision: Union[str, Sequence[str], None] = '5e7799ad6d8f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.execute(
        "ALTER TABLE users ADD COLUMN phone VARCHAR(20) NOT NULL DEFAULT ''"
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.execute(
        "ALTER TABLE users DROP COLUMN phone"
    )
