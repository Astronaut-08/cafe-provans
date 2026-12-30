from datetime import date, datetime, time
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator, model_validator

from app.core.money import Money
from app.db.enums import PromotionStatus

Id = Annotated[int, Field(ge=1, le=2_147_483_647)]
Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Price = Annotated[Decimal, Field(ge=0, le=100_000, max_digits=10, decimal_places=2)]


class PromotionItemRead(BaseModel):
    dish_id: int
    name: str
    quantity: int
    unit_price: Money      # ціна однієї одиниці в цьому закладі
    is_available: bool


class PromotionRead(BaseModel):
    id: int
    title: str
    description: str | None
    price: Money                 # скільки платить гість: фіксована ціна акції або сума позицій
    items_total: Money           # скільки коштували б ті самі позиції окремо
    savings: Money               # items_total - price, якщо ціна акції вигідніша, інакше 0
    show_on_home: bool
    has_unavailable_items: bool  # лише коли pause_if_unavailable = false: акція видима, а частини немає
    start_time: time | None      # щоденне вікно дії (місцевий час закладу)
    end_time: time | None
    start_date: date | None
    end_date: date | None
    items: list[PromotionItemRead]


# ---------- керування акціями (адмін) ----------

class PromotionItemWrite(BaseModel):
    model_config = ConfigDict(extra='forbid')

    dish_id: Id
    quantity: int = Field(1, ge=1, le=50)


class _PromotionFields(BaseModel):
    """Спільне для створення і зміни. NULL у даті чи годині означає «без обмеження»,
    NULL у custom_price означає «ціна дорівнює сумі страв»."""
    model_config = ConfigDict(extra='forbid')

    description: Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)] | None = None
    custom_price: Price | None = None
    start_time: time | None = None
    end_time: time | None = None
    start_date: date | None = None
    end_date: date | None = None

    @field_validator('description', mode='before')
    @classmethod
    def _blank_to_none(cls, value):
        return None if isinstance(value, str) and not value.strip() else value


def _unique_locations(value: list[int] | None) -> list[int] | None:
    return None if value is None else list(dict.fromkeys(value))


def _unique_dishes(value: list[PromotionItemWrite] | None) -> list[PromotionItemWrite] | None:
    if value is not None and len({item.dish_id for item in value}) != len(value):
        raise ValueError('Одну страву вказано кілька разів: збільште її кількість')
    return value


class PromotionCreate(_PromotionFields):
    title: Title
    status: PromotionStatus = PromotionStatus.draft
    show_on_home: bool = False
    pause_if_unavailable: bool = True
    location_ids: list[Id] = Field(default_factory=list, max_length=200)
    items: list[PromotionItemWrite] = Field(default_factory=list, max_length=20)

    _locations = field_validator('location_ids')(_unique_locations)
    _items = field_validator('items')(_unique_dishes)


class PromotionUpdate(_PromotionFields):
    """PATCH: змінюється лише передане. `items` і `location_ids`, якщо передані, ЗАМІНЮЮТЬ увесь набір."""
    title: Title | None = None
    status: PromotionStatus | None = None
    show_on_home: bool | None = None
    pause_if_unavailable: bool | None = None
    location_ids: list[Id] | None = Field(default=None, max_length=200)
    items: list[PromotionItemWrite] | None = Field(default=None, max_length=20)

    _locations = field_validator('location_ids')(_unique_locations)
    _items = field_validator('items')(_unique_dishes)

    @model_validator(mode='after')
    def _forbid_null_for_required(self) -> 'PromotionUpdate':
        for field in ('title', 'status', 'show_on_home', 'pause_if_unavailable', 'location_ids', 'items'):
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f'Поле {field} не може бути null')
        return self


class PromotionItemBrief(BaseModel):
    dish_id: int
    quantity: int


class PromotionAdminRead(BaseModel):
    id: int
    title: str
    description: str | None
    status: PromotionStatus
    custom_price: Money | None
    start_time: time | None
    end_time: time | None
    start_date: date | None
    end_date: date | None
    show_on_home: bool
    pause_if_unavailable: bool
    location_ids: list[int]
    items: list[PromotionItemBrief]
    created_at: datetime
