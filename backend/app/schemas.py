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


class UserUpdate(User):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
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
    token_type: str


class TokenData(BaseModel):
    user_id: int | None = None
    role: str | None = None


# Course schemas
class Course(BaseModel):
    title: str
    slug: str
    description: str
    price: float
    duration: int
    is_published: bool
    display_order: int
    thumbnail_url: str

    model_config = {
        "from_attributes": True
    }


class CourseCreate(Course):
    pass


class CourseUpdate(Course):
    title: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    duration: Optional[int] = None
    is_published: Optional[bool] = None
    display_order: Optional[int] = None
    thumbnail_url: Optional[str] = None


class CourseResponse(Course):
    pass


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


class EnrollmentAdminListItem(BaseModel):
    course_title: str
    user_id: int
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

