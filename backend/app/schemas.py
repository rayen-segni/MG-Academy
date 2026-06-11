from pydantic import BaseModel, EmailStr

# User schemas for request and response validation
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

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    user_id: str | None = None
    role_id: str | None = None
