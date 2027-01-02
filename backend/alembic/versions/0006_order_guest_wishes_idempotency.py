"""order guest wishes and idempotency

Побажання гостя до замовлення (коментар, прибори) і захист замовлення з сайту від дубля.

- customer_comment: коментар гостя до всього замовлення (кухня бачить його в картці);
- cutlery: чи потрібні прибори (для існуючих замовлень false);
- idempotency_key + request_hash: ключ, який сайт надсилає із замовленням, і відбиток тіла запиту.
  Повторний запит з тим самим ключем не створює друге замовлення. Унікальність лише в межах закладу
  і лише для рядків з ключем (замовлення офіціанта його не мають).

Revision ID: 0006
Revises: 0005
Create Date: 2027-01-01 16:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '0006'
down_revision: Union[str, Sequence[str], None] = '0005'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('orders', sa.Column('customer_comment', sa.Text(), nullable=True))
    op.add_column('orders', sa.Column('cutlery', sa.Boolean(), server_default=sa.text('false'), nullable=False))
    op.add_column('orders', sa.Column('idempotency_key', sa.String(length=64), nullable=True))
    op.add_column('orders', sa.Column('request_hash', sa.String(length=64), nullable=True))
    op.create_check_constraint(
        op.f('ck_orders_customer_comment_length'), 'orders', 'char_length(customer_comment) <= 1000',
    )
    op.create_check_constraint(
        op.f('ck_orders_idempotency_pair'), 'orders', '(idempotency_key IS NULL) = (request_hash IS NULL)',
    )
    op.create_index(
        'uq_orders_location_idempotency_key', 'orders', ['location_id', 'idempotency_key'], unique=True,
        postgresql_where=sa.text('idempotency_key IS NOT NULL'),
    )


def downgrade() -> None:
    op.drop_index(
        'uq_orders_location_idempotency_key', table_name='orders',
        postgresql_where=sa.text('idempotency_key IS NOT NULL'),
    )
    op.drop_constraint(op.f('ck_orders_idempotency_pair'), 'orders', type_='check')
    op.drop_constraint(op.f('ck_orders_customer_comment_length'), 'orders', type_='check')
    op.drop_column('orders', 'request_hash')
    op.drop_column('orders', 'idempotency_key')
    op.drop_column('orders', 'cutlery')
    op.drop_column('orders', 'customer_comment')
