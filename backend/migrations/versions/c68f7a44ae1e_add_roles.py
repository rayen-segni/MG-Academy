"""add_roles

Revision ID: c68f7a44ae1e
Revises: 5bd92444554d
Create Date: 2026-06-20 14:48:51.252665

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c68f7a44ae1e'
down_revision: Union[str, Sequence[str], None] = '5bd92444554d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("""
        INSERT INTO roles VALUES(1, 'admin');
        INSERT INTO roles VALUES(2, 'user');
    """)
    pass


def downgrade() -> None:
    op.execute("""
        DELETE FROM roles WHERE id = 1;
        DELETE FROM roles WHERE id = 2;
    """)
    pass
