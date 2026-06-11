from pydantic import BaseModel, EmailStr


class User(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    role_id: int

    model_config = {
        "from_attributes": True
    }

class UserCreate(User):
    password: str

class UserUpdate(User):
    first_name: str | None = None
    last_name: str | None = None
    email: str | None = None
    is_active: bool | None = None
    password: str | None = None
    role_id: int | None = None

class UserResponse(User):
    id: int
    is_active: bool



