from pydantic import BaseModel, EmailStr
from typing import Optional, Literal
from datetime import datetime

# User schemas
class User(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: str

    model_config = {
        "from_attributes": True
    }


class UserCreate(User):
    password: str


class UserCreateAdmin(User):
    password: str
    role_id: Literal[1, 2] = 2


class UserUpdate(User):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None
    role_id: Optional[Literal[1, 2]] = None


class UserResponse(User):
    id: int
    is_active: bool
    role: str


# Authentication schemas
class Token(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str


class TokenData(BaseModel):
    user_id: int | None = None
    role: str | None = None


class TokenRefreshRequest(BaseModel):
    refresh_token: str


class LogoutRequest(BaseModel):
    refresh_token: str


# Course schemas
class CourseBase(BaseModel):
    title: str
    slug: Optional[str] = ""
    description: str
    price: float
    is_published: bool
    display_order: int
    thumbnail_url: str

class Course(CourseBase):
    id: int

    model_config = {
        "from_attributes": True
    }


class CourseCreate(CourseBase):
    pass


class CourseUpdate(BaseModel):
    title: Optional[str] = None
    slug: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    is_published: Optional[bool] = None
    display_order: Optional[int] = None
    thumbnail_url: Optional[str] = None


class CourseResponse(Course):
    pass

# Enrollments

class Enrollment(BaseModel):
    course_id: int


class EnrollFromUser(Enrollment):
    pass


class EnrollFromAdmin(Enrollment):
    user_id: int


class DeleteEnrollment(Enrollment):
    user_id: int


class EnrollmentResponse(BaseModel):
    first_name: str
    last_name: str
    title: str


class EnrollmentAdminListItem(Enrollment):
    course_title: str
    user_id: int
    user_first_name: str
    user_last_name: str
    user_email: str
    enrolled_at: datetime


class EnrollmentUserListItem(BaseModel):
    course_id: int
    title: str
    slug: str
    thumbnail_url: Optional[str] = None
    enrolled_at: datetime


# Certificate schemas
class CertificateBase(BaseModel):
    user_id: int
    course_id: int


class CertificateCreate(CertificateBase):
    pdf_url: Optional[str] = None


class CertificateResponse(CertificateBase):
    certificate_code: str
    issued_at: datetime
    status: Literal['valid', 'revoked']
    pdf_url: Optional[str] = None
    certification_url: str
    user_first_name: Optional[str] = None
    user_last_name: Optional[str] = None
    user_email: Optional[str] = None
    course_title: Optional[str] = None
    course_slug: Optional[str] = None
    course_thumbnail_url: Optional[str] = None


class VerifyResponse(BaseModel):
    user_id: int
    course_id: int
    status: Literal['valid', 'revoked']
    validation_time: datetime


class CertificateUpdate(CertificateBase):
    user_id: int
    course_id: int
    status: Optional[Literal['valid', 'revoked']] = None
    pdf_url: Optional[str] = None

# News

class News(BaseModel):
    title: str
    slug: Optional[str] = ""
    content: str
    cover_image: str
    course_id: Optional[int] = None
    published_at: Optional[datetime] = None

    model_config = {
        "from_attributes": True
    }


class NewsCreate(News):
    published: bool = False
    display_order: int = 0

    model_config = {
        "from_attributes": True
    }


class NewsUpdate(BaseModel):
    title: Optional[str] = None
    slug: Optional[str] = None
    content: Optional[str] = None
    cover_image: Optional[str] = None
    course_id: Optional[int] = None
    published: Optional[bool] = None
    published_at: Optional[datetime] = None
    display_order: Optional[int] = None

    model_config = {
        "from_attributes": True
    }


class NewsResponseAdmin(BaseModel):
    id: int
    title: str
    slug: str
    content: str
    cover_image: str
    published: bool
    published_at: Optional[datetime] = None
    display_order: int
    course_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    model_config = {
        "from_attributes": True
    }


class NewsResponseUser(BaseModel):
    id: int
    title: str
    slug: str
    cover_image: str
    published_at: Optional[datetime] = None
    display_order: int
    course_id: Optional[int] = None

    model_config = {
        "from_attributes": True
    }


# Service schemas
class ServiceBase(BaseModel):
    title: str
    description: str
    cover_image: str = ''
    display_order: int = 0

    model_config = {
        "from_attributes": True
    }


class ServiceCreate(ServiceBase):
    pass


class ServiceUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    cover_image: Optional[str] = None
    display_order: Optional[int] = None

    model_config = {
        "from_attributes": True
    }


class ServiceResponse(ServiceBase):
    id: int
    created_at: datetime
    updated_at: datetime
