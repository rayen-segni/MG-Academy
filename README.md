# Backend

Welcome to the **MG-Academy Backend API** documentation. This guide provides comprehensive information on the backend architecture, local environment setup, authentication flows, global Pydantic schemas, and structured documentation of all API endpoints to assist with frontend development.

---

## 🛠️ Tech Stack & Architecture

The backend of MG-Academy is built using:
- **FastAPI**: A modern, high-performance web framework for building APIs with Python 3.8+.
- **Psycopg 3**: PostgreSQL database adapter for Python, using native connection pooling and structured query execution.
- **Pydantic v2**: Data validation and settings management using python type annotations.
- **Alembic**: Lightweight database migration tool for usage with Python.
- **Uvicorn**: An ASGI web server implementation for Python.

### Directory Structure
```
backend/
├── app/
│   ├── routers/            # API Endpoints / Controllers
│   │   ├── auth.py         # Login & JWT generation
│   │   ├── user.py         # User registration & management
│   │   ├── course.py       # Course catalog & administration
│   │   ├── enrollment.py   # Enrollment management
│   │   ├── certificate.py  # Certificate issuing & verification
│   │   └── news.py         # News posts & announcements
│   ├── database.py         # Database connection generator
│   ├── main.py             # FastAPI App initialization & router mounting
│   ├── oauth2.py           # JWT generation, decoding, & dependency injection
│   ├── schemas.py          # Request & Response Pydantic models
│   ├── setting.py          # Environment settings validation
│   └── utils.py            # Password hashing, query builders, & QR generation
├── migrations/             # Database migration scripts
├── alembic.ini             # Alembic configuration
├── requirements.txt        # Python package dependencies
└── run_serv                # Bash script to start the development server
```

---

## ⚙️ Local Development Setup

To run the backend server locally, follow these steps:

1. **Navigate to the Backend directory**:
   ```bash
   cd backend
   ```

2. **Create a Virtual Environment**:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```

3. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Environment Variables**:
   Create a `.env` file in the `backend/` root directory with the following variables:
   ```env
   DATABASE_HOSTNAME=localhost
   DATABASE_PORT=5432
   DATABASE_NAME=mg_academy
   DATABASE_USERNAME=your_db_user
   DATABASE_PASSWORD=your_db_password
   SECRET_KEY=your_super_secret_jwt_key
   ALGORITHM=HS256
   ACCESS_TOKEN_EXPIRE_MINUTES=60
   REFRESH_TOKEN_EXPIRE_MINUTES=10080
   CERT_BASE_URL=http://localhost:8000
   CERT_QR_FOLDER=codes
   ```

5. **Run Migrations**:
   ```bash
   alembic upgrade head
   ```

6. **Start the Development Server**:
   ```bash
   ./run_serv
   ```
   *The server runs locally at `http://127.0.0.1:8000`. The interactive OpenAPI/Swagger docs are available at `http://127.0.0.1:8000/docs`.*

---

## 🔐 Authentication & Authorization Flow

MG-Academy uses **JWT (JSON Web Token)** for securing endpoints. It implements an access token and refresh token rotation flow.

### Flow Overview
1. The frontend authenticates via `POST /v1/login/` sending user credentials in **Form Data** (standard OAuth2 flow).
2. The server responds with an `access_token`, a `refresh_token`, and `token_type: "bearer"`.
3. The frontend must store both tokens securely.
4. For subsequent requests to authenticated routes, the frontend must attach the access token in the headers:
   ```http
   Authorization: Bearer <your_access_token>
   ```
5. When the access token expires (configured via `ACCESS_TOKEN_EXPIRE_MINUTES`), the frontend must request a new token pair using the `POST /v1/login/refresh` endpoint, sending the current `refresh_token` in the body.
6. To end the session and invalidate both tokens, the frontend calls `POST /v1/login/logout`, passing the `refresh_token` in the request body and the `access_token` in the `Authorization` header.

### User Roles
Each user has a role mapped by a `role_id` associated with a database record:
- **`user`**: Standard student/learner. Can view courses, news, and enroll in courses.
- **`admin`**: System administrator. Has full CRUD access to courses, news, enrollments, certificates, and user management.

---

## 📋 Global Schemas & Models

These are the primary structures used for data transfer. Refer to [schemas.py](file:///home/rayen/Desktop/projects/MG-Academy-1/backend/app/schemas.py) for the direct code declarations.

### 👤 User Models
```python
# Base fields
class User:
    first_name: str
    last_name: str
    email: EmailStr
    phone: str

# POST Request Body
class UserCreate(User):
    password: str

# PATCH Request Body (All fields optional)
class UserUpdate(User):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    is_active: Optional[bool] = None
    password: Optional[str] = None
    role_id: Optional[Literal[1, 2]] = None # 1 = admin, 2 = user

# GET Response Body
class UserResponse(User):
    id: int
    is_active: bool
    role: str # E.g., 'admin' or 'user'
```

### 📚 Course Models
```python
# Base fields & GET Response Body
class Course:
    id: int
    title: str
    slug: str
    description: str
    price: float
    duration: int # e.g. Duration in hours
    is_published: bool
    display_order: int
    thumbnail_url: str

# POST Request Body
class CourseCreate(Course):
    pass

# PATCH Request Body (All fields optional)
class CourseUpdate(Course):
    title: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = None
    duration: Optional[int] = None
    is_published: Optional[bool] = None
    display_order: Optional[int] = None
    thumbnail_url: Optional[str] = None
```

### 🎓 Enrollment Models
```python
# Base schema
class Enrollment:
    course_id: int

# POST Request Body (Student self-enrollment)
class EnrollFromUser(Enrollment):
    pass

# POST Request Body (Admin manual enrollment)
class EnrollFromAdmin(Enrollment):
    user_id: int

# DELETE Request Body (Admin unenrollment)
class DeleteEnrollment(Enrollment):
    user_id: int

# Response on Successful Enrollment
class EnrollmentResponse:
    first_name: str
    last_name: str
    title: str # Course Title

# Admin GET List Item
class EnrollmentAdminListItem(Enrollment):
    course_title: str
    user_id: int
    enrolled_at: datetime
```

### 🏆 Certificate Models
```python
# Base fields
class CertificateBase:
    user_id: int
    course_id: int

# POST Request Body
class CertificateCreate(CertificateBase):
    pdf_url: Optional[str] = None

# GET Response Body
class CertificateResponse(CertificateBase):
    certificate_code: str
    issued_at: datetime
    status: Literal['valid', 'revoked']
    pdf_url: Optional[str] = None
    certification_url: str # Path to QR code asset

# PATCH Request Body
class CertificateUpdate(CertificateBase):
    status: Optional[Literal['valid', 'revoked']] = None
    pdf_url: Optional[str] = None

# Certificate Verification Response
class VerifyResponse:
    user_id: int
    course_id: int
    status: Literal['valid', 'revoked']
    validation_time: datetime
```

### 📰 News Models
```python
# Base fields
class News:
    title: str
    slug: str
    content: str
    cover_image: str
    course_id: Optional[int] = None
    published_at: Optional[datetime] = None

# POST Request Body
class NewsCreate(News):
    published: bool = False
    display_order: int = 0

# PATCH Request Body (All fields optional)
class NewsUpdate:
    title: Optional[str] = None
    slug: Optional[str] = None
    content: Optional[str] = None
    cover_image: Optional[str] = None
    course_id: Optional[int] = None
    published: Optional[bool] = None
    published_at: Optional[datetime] = None
    display_order: Optional[int] = None

# GET Response Body for Admin
class NewsResponseAdmin:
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

# GET Response Body for General Public / Users
class NewsResponseUser:
    id: int
    title: str
    slug: str
    cover_image: str
    published_at: Optional[datetime] = None
    display_order: int
    course_id: Optional[int] = None
```

---

## 📡 API Endpoints Details

### 🔒 Authentication Router (`/v1/login`)

#### ➔ `POST /v1/login/`
* **Description**: User login. Exchange email and password for a JWT bearer token and a refresh token.
* **Role required**: Public (Guest)
* **Request Type**: `application/x-www-form-urlencoded` (Form Data)
* **Request Fields**:
  - `username` (string, required): The user's email address.
  - `password` (string, required): The raw password.
* **Responses**:
  * **`200 OK`**: Successfully authenticated. Returns `Token` schema.
    ```json
    {
      "access_token": "eyJhbGciOi...",
      "refresh_token": "eyJhbGciOi...",
      "token_type": "bearer"
    }
    ```
  * **`403 Forbidden`**: "Invalid Credentials". Email or password is incorrect.
  * **`400 Bad Request`**: "User is not active". The user account has been deactivated.

#### ➔ `POST /v1/login/refresh`
* **Description**: Refresh access token. Exchange a valid refresh token for a new set of access/refresh tokens (utilizing refresh token rotation).
* **Role required**: Public (Guest)
* **Request Type**: `application/json`
* **Request Body**: `TokenRefreshRequest` schema.
  ```json
  {
    "refresh_token": "eyJhbGciOi..."
  }
  ```
* **Responses**:
  * **`200 OK`**: Successfully refreshed. Returns a new `Token` schema.
  * **`401 Unauthorized`**: "Could not validate credentials". The refresh token is invalid, expired, or has already been used/revoked.
  * **`400 Bad Request`**: "User is not active".

#### ➔ `POST /v1/login/logout`
* **Description**: Logout user. Immediately blacklists both the active access token and the provided refresh token.
* **Role required**: Authenticated User (requires active access token in headers).
* **Request Type**: `application/json`
* **Headers**: `Authorization: Bearer <access_token>`
* **Request Body**: `LogoutRequest` schema.
  ```json
  {
    "refresh_token": "eyJhbGciOi..."
  }
  ```
* **Responses**:
  * **`204 No Content`**: Successfully logged out and tokens revoked.
  * **`401 Unauthorized`**: "Could not validate credentials".

---

### 👤 Users Router (`/v1/user`)

#### ➔ `POST /v1/user/`
* **Description**: Register a new user account.
* **Role required**: Public (Guest)
* **Request Body**: `UserCreate` schema.
* **Responses**:
  * **`201 Created`**: User successfully registered.
    ```json
    {
      "id": 42
    }
    ```
  * **`400 Bad Request`**: "Email already exists." The email address is already bound to an account.

#### ➔ `GET /v1/user/{id}`
* **Description**: Fetch profile details of a specific user.
* **Role required**: Authenticated owner of the account (`id` must match the token's `user_id`).
* **Path Parameters**:
  - `id` (integer, required): The ID of the user.
* **Headers**: `Authorization: Bearer <token>`
* **Responses**:
  * **`200 OK`**: Success. Returns `UserResponse` schema.
  * **`401 Unauthorized`**: Token missing, expired, or invalid.
  * **`403 Forbidden`**: "You can only access your own user information". Raised if a user requests a different ID.
  * **`404 Not Found`**: "User not found".

#### ➔ `GET /v1/user/`
* **Description**: Retrieve a list of registered users.
* **Role required**: Admin only.
* **Query Parameters**:
  - `limit` (integer, optional, default: 10): Max number of users to fetch.
  - `offset` (integer, optional, default: 0): Pagination offset.
  - `search` (string, optional): String matching query against user first name, last name, or email.
* **Headers**: `Authorization: Bearer <token>`
* **Responses**:
  * **`200 OK`**: Success. Returns `list[UserResponse]`.
  * **`401 Unauthorized`**: Missing or invalid token.
  * **`403 Forbidden`**: "Only admins can access the list of users".

#### ➔ `PATCH /v1/user/{id}`
* **Description**: Update user fields.
* **Role required**: Authenticated Owner or Admin.
  * *Note: Only **Admin** can modify `role_id`.*
  * *Note: Users can only modify their own `password`.*
* **Path Parameters**:
  - `id` (integer, required): User ID to modify.
* **Headers**: `Authorization: Bearer <token>`
* **Request Body**: `UserUpdate` schema.
* **Responses**:
  * **`200 OK`**: Success. Returns updated `UserResponse` schema.
  * **`400 Bad Request`**: "No fields provided for update" or "Email already registered".
  * **`401 Unauthorized`**: "You can't perform update on other users" or "You can't perform password update on other users".
  * **`403 Forbidden`**: "Only Admin can perform role update".
  * **`404 Not Found`**: "User Not Found".

#### ➔ `DELETE /v1/user/{id}`
* **Description**: Delete a user's account.
* **Role required**: Authenticated Owner or Admin.
* **Path Parameters**:
  - `id` (integer, required): User ID to delete.
* **Headers**: `Authorization: Bearer <token>`
* **Responses**:
  * **`204 No Content`**: Success. No body returned.
  * **`400 Bad Request`**: "There's no admins left in the database". Raised if the last active admin tries to self-delete.
  * **`403 Forbidden`**: "You can only delete your own user account" (for non-admins targeting other accounts).
  * **`404 Not Found`**: "User with id {id} does not exist".

---

### 📚 Courses Router (`/v1/course`)

#### ➔ `GET /v1/course/`
* **Description**: Retrieve a list of courses sorted by `display_order` ascending, then by database `id` ascending.
* **Role required**: Public (Guest)
* **Query Parameters**:
  - `limit` (integer, optional, default: 10): Max number of courses.
  - `offset` (integer, optional, default: 0): Pagination offset.
  - `search` (string, optional): Query matching course title or description.
* **Responses**:
  * **`200 OK`**: Success. Returns `list[CourseResponse]`.

#### ➔ `GET /v1/course/{slug}`
* **Description**: Fetch detailed information of a course using its unique slug.
* **Role required**: Public (Guest)
* **Path Parameters**:
  - `slug` (string, required): Unique URL-friendly course identifier.
* **Responses**:
  * **`200 OK`**: Success. Returns `CourseResponse` schema.
  * **`404 Not Found`**: "Course not found".

#### ➔ `POST /v1/course/`
* **Description**: Add a new course to the platform.
* **Role required**: Admin only.
* **Headers**: `Authorization: Bearer <token>`
* **Request Body**: `CourseCreate` schema.
* **Responses**:
  * **`201 Created`**: Success. Returns the inserted `CourseResponse` schema.
  * **`400 Bad Request`**: "Course already exists" (slug conflict).
  * **`403 Forbidden`**: "Only admins can create courses".

#### ➔ `PATCH /v1/course/{slug}`
* **Description**: Modify course fields by slug.
* **Role required**: Admin only.
* **Path Parameters**:
  - `slug` (string, required): Course slug to update.
* **Headers**: `Authorization: Bearer <token>`
* **Request Body**: `CourseUpdate` schema.
* **Responses**:
  * **`200 OK`**: Success. Returns updated `CourseResponse` schema.
  * **`400 Bad Request`**: "No fields provided for update" or "Update violates a unique constraint".
  * **`403 Forbidden`**: "Only admins can update courses".
  * **`404 Not Found`**: "Course not found".

#### ➔ `DELETE /v1/course/{slug}`
* **Description**: Delete a course.
* **Role required**: Admin only.
* **Path Parameters**:
  - `slug` (string, required): Course slug to delete.
* **Headers**: `Authorization: Bearer <token>`
* **Responses**:
  * **`204 No Content`**: Success.
  * **`403 Forbidden`**: "Only admins can delete courses".
  * **`404 Not Found`**: "Course not found".

---

### 🎓 Course Enrollment Router (`/v1/enrollment`)

#### ➔ `POST /v1/enrollment/`
* **Description**: Self-enroll current user in a course.
* **Role required**: Authenticated User.
* **Headers**: `Authorization: Bearer <token>`
* **Request Body**: `EnrollFromUser` schema.
* **Responses**:
  * **`201 Created`**: Success. Returns user and course enrollment info.
    ```json
    {
      "first_name": "Jane",
      "last_name": "Doe",
      "title": "Introduction to Python"
    }
    ```
  * **`400 Bad Request`**: "Cannot enroll in an unpublished course." or "You are already enrolled in this course."
  * **`404 Not Found`**: "Course with ID {course_id} does not exist."

#### ➔ `POST /v1/enrollment/admin`
* **Description**: Enroll a specific active user in a published course.
* **Role required**: Admin only.
* **Headers**: `Authorization: Bearer <token>`
* **Request Body**: `EnrollFromAdmin` schema.
* **Responses**:
  * **`201 Created`**: Success. Returns `EnrollmentResponse` schema.
  * **`400 Bad Request`**: "User is inactive." or "Course is not published." or "User already enrolled in this course."
  * **`403 Forbidden`**: "Only admins can enroll users in courses".
  * **`404 Not Found`**: "User not found." or "Course not found."

#### ➔ `GET /v1/enrollment/admin`
* **Description**: View all student course enrollments.
* **Role required**: Admin only.
* **Query Parameters**:
  - `limit` (integer, optional, default: 10): Max enrollments list size.
  - `offset` (integer, optional, default: 0): Pagination offset.
* **Headers**: `Authorization: Bearer <token>`
* **Responses**:
  * **`200 OK`**: Success. Returns `list[EnrollmentAdminListItem]`.
  * **`403 Forbidden`**: "Only admins can view enrollments".

#### ➔ `DELETE /v1/enrollment/`
* **Description**: Unenroll a student from a course.
* **Role required**: Admin only.
* **Headers**: `Authorization: Bearer <token>`
* **Request Body**: `DeleteEnrollment` schema.
* **Responses**:
  * **`204 No Content`**: Success.
  * **`403 Forbidden`**: "Only admin can delete enrollment".
  * **`404 Not Found`**: "Enrollment not found".

---

### 🏆 Certificates Router (`/v1`)

#### ➔ `POST /v1/certificates/admin`
* **Description**: Issue a certificate for a user enrolled in a course. Generates a unique UUID code, builds a verification URL, generates a QR code image locally, and saves the certificate record.
* **Role required**: Admin only.
* **Headers**: `Authorization: Bearer <token>`
* **Request Body**: `CertificateCreate` schema.
* **Responses**:
  * **`201 Created`**: Success. Returns `CertificateResponse` schema.
  * **`400 Bad Request`**: "User is not enrolled in the specified course" or "Certificate already exists for this user and course".
  * **`403 Forbidden`**: "Only admins can create certificates".

#### ➔ `GET /v1/certificates/admin`
* **Description**: List all issued certificates.
* **Role required**: Admin only.
* **Query Parameters**:
  - `limit` (integer, optional, default: 10)
  - `offset` (integer, optional, default: 0)
* **Headers**: `Authorization: Bearer <token>`
* **Responses**:
  * **`200 OK`**: Success. Returns `list[CertificateResponse]`.
  * **`403 Forbidden`**: "Only admins can view certificates".

#### ➔ `GET /v1/certificates/verify/{code}`
* **Description**: Public endpoint to verify certificate validity.
* **Role required**: Public (Guest)
* **Path Parameters**:
  - `code` (string, required): The unique certificate UUID code.
* **Responses**:
  * **`200 OK`**: Verification metadata. Returns `VerifyResponse` schema.
    ```json
    {
      "user_id": 42,
      "course_id": 1,
      "status": "valid",
      "validation_time": "2026-06-22T13:52:11.123Z"
    }
    ```
  * **`404 Not Found`**: "Certificate not found".

#### ➔ `PATCH /v1/certificates/admin`
* **Description**: Update certificate status (`valid` or `revoked`) or the underlying PDF file link.
* **Role required**: Admin only.
* **Headers**: `Authorization: Bearer <token>`
* **Request Body**: `CertificateUpdate` schema.
* **Responses**:
  * **`200 OK`**: Success. Returns updated `CertificateResponse` schema.
  * **`400 Bad Request`**: "No fields to update" or "Failed to update certificate".
  * **`403 Forbidden`**: "Only admins can update certificates".
  * **`404 Not Found`**: "Certificate not found".

---

### 📰 News Router (`/v1/news`)

#### ➔ `GET /v1/news/`
* **Description**: List published news items sorted by `display_order` ascending, then by published date descending.
* **Role required**: Public (Guest)
* **Query Parameters**:
  - `limit` (integer, optional, default: 10)
  - `offset` (integer, optional, default: 0)
  - `search` (string, optional): Filters news items by title or content.
* **Responses**:
  * **`200 OK`**: Success. Returns `list[NewsResponseUser]`.

#### ➔ `GET /v1/news/{slug}`
* **Description**: Fetch details of a single published news post.
* **Role required**: Public (Guest)
* **Path Parameters**:
  - `slug` (string, required): The unique slug of the news article.
* **Responses**:
  * **`200 OK`**: Success. Returns `NewsResponseUser` schema.
  * **`404 Not Found`**: "News item not found" (occurs if article does not exist or `published` is false).

#### ➔ `GET /v1/news/admin`
* **Description**: List all news items (drafts and published) for administration.
* **Role required**: Admin only.
* **Query Parameters**:
  - `limit` (integer, optional, default: 10)
  - `offset` (integer, optional, default: 0)
  - `search` (string, optional): Filters by title or content.
* **Headers**: `Authorization: Bearer <token>`
* **Responses**:
  * **`200 OK`**: Success. Returns `list[NewsResponseAdmin]`.
  * **`403 Forbidden`**: "Only admins can view news items".

#### ➔ `POST /v1/news/admin`
* **Description**: Create a new news post.
* **Role required**: Admin only.
* **Headers**: `Authorization: Bearer <token>`
* **Request Body**: `NewsCreate` schema.
* **Responses**:
  * **`201 Created`**: Success. Returns `NewsResponseAdmin` schema.
  * **`400 Bad Request`**: "News slug already exists" or "Course not exist" (referencing invalid `course_id`).
  * **`403 Forbidden`**: "Only admins can create news items".

#### ➔ `PATCH /v1/news/admin/{slug}`
* **Description**: Update news article contents or settings.
* **Role required**: Admin only.
* **Path Parameters**:
  - `slug` (string, required): Slug of the news post to edit.
* **Headers**: `Authorization: Bearer <token>`
* **Request Body**: `NewsUpdate` schema.
* **Responses**:
  * **`200 OK`**: Success. Returns updated `NewsResponseAdmin` schema.
  * **`400 Bad Request`**: "No fields provided for update" or "News slug already exists".
  * **`403 Forbidden`**: "Only admins can update news items".
  * **`404 Not Found`**: "News item not found".

#### ➔ `DELETE /v1/news/admin/{slug}`
* **Description**: Delete a news article.
* **Role required**: Admin only.
* **Path Parameters**:
  - `slug` (string, required): Slug of the news post to delete.
* **Headers**: `Authorization: Bearer <token>`
* **Responses**:
  * **`204 No Content`**: Success.
  * **`403 Forbidden`**: "Only admins can delete news items".
  * **`404 Not Found`**: "News item not found".

