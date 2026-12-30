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

---

# Frontend

Welcome to the **MG-Academy Frontend API Architecture** documentation. This section covers the frontend design principles, folder structures, loading sequence, authentication handling, state management, and reusable components strategy for MG-Academy.

## 📁 Folder Structure & Tree

The frontend is organized inside the `frontend/` directory with a separation of concerns, modularized helper utilities, API service abstractions, and route guards.

```text
frontend/
├── index.html                  # Root landing & marketing page
├── config.js                   # Application configuration & constant parameters
│
├── assets/                     # Media files (images, icons, svgs, logos)
│
├── styles/
│   └── main.css                # Base stylesheet, Tailwind customizations, and animations
│
├── scripts/
│   ├── auth.js                 # Authentication manager (wires login/logout behavior)
│   ├── tokenManager.js         # JWT Token utilities (storage, expiration, check, extract)
│   ├── routeGuard.js           # Client-side router protection (student & admin checks)
│   └── tailwindConfig.js       # Centralized Tailwind theme overrides (logo color palettes)
│
├── services/
│   ├── apiClient.js            # Base request wrapper with bearer headers and token refresh retry
│   ├── authService.js          # Authentication endpoint consumer
│   ├── courseService.js        # Course catalog & administration endpoint consumer
│   ├── userService.js          # User registration & management endpoint consumer
│   ├── enrollmentService.js    # Course enrollment & user listing endpoint consumer
│   ├── certificateService.js   # Certificate issuance & validation endpoint consumer
│   └── newsService.js          # News & blog posting endpoint consumer
│
├── stores/
│   ├── authStore.js            # Alpine.js reactive store for authentication state
│   └── appStore.js             # Alpine.js reactive store for app loading, toasts, & component loading
│
├── utils/
│   ├── helpers.js              # Formatting strings, building URL queries, dynamic HTML loaders
│   ├── validators.js           # Lightweight input validation functions
│   ├── notifications.js        # Event dispatcher for system toast messages
│   └── storage.js              # Wrapper for localStorage and sessionStorage interactions
│
├── components/                 # Reusable UI widgets (HTML partials)
│   ├── loader.html             # Global spinner / component skeleton loaders
│   ├── modal.html              # Flexible modal popup overlay
│   ├── pagination.html         # Catalog and admin page pagination controls
│   ├── emptyState.html         # "No records found" illustration and message placeholder
│   └── toast.html              # Overlay alert notification toast alert layout
│
├── layouts/                    # Common interface structures (HTML partials)
│   ├── navbar.html             # Public primary header navigation
│   ├── footer.html             # Generic bottom footer
│   ├── sidebar.html            # Private student account navigation panel
│   └── adminSidebar.html       # Management area control board menu
│
├── pages/                      # Client views (Public & Student Authenticated Areas)
│   ├── catalog.html            # Course grid browser
│   ├── course-details.html     # Course info description, pricing, and enroll button
│   ├── news.html               # News listing announcement center
│   ├── news-details.html       # Individual article detail view page
│   ├── login.html              # Sign-in portal page
│   ├── register.html           # New user sign-up page
│   ├── verify.html             # Certificate validator search interface
│   ├── about.html              # Marketing static company info
│   ├── contact.html            # User inquiry form
│   ├── dashboard.html          # Student progress & current courses page
│   ├── profile.html            # Account detail editing & updating page
│   ├── enrollments.html        # Enrolled courses list
│   └── 404.html                # Not found landing page
│
└── admin/                      # Internal administration views (Access restricted to Admins)
    ├── dashboard.html          # Main reports & enrollment count stats
    ├── users.html              # User management screen (CRUD)
    ├── courses.html            # Course builder directory & course management (CRUD)
    ├── enrollments.html        # Manual student enrollment configuration panel (CRUD)
    ├── certificates.html       # PDF link attachments, issuance, & status editor (CRUD)
    └── news.html               # News & draft compiler dashboard (CRUD)
```

---

## ⚡ Loading Order of JavaScript Files

To maintain robust execution order without a compilation or bundling layer, JavaScript scripts should be included inside each HTML document's `<head>` or before `</body>` following a strict dependency sequence:

1. **Config & Environment**: `config.js` must load first.
2. **Utilities**: `utils/storage.js`, `utils/helpers.js`, `utils/validators.js`, and `utils/notifications.js` are loaded.
3. **Auth & Tokens**: `scripts/tokenManager.js` and `scripts/routeGuard.js`.
4. **Service Clients**: `services/apiClient.js` followed by individual services (`services/authService.js`, etc.).
5. **Alpine Stores**: `stores/appStore.js` and `stores/authStore.js` (these register themselves inside Alpine.js via the `alpine:init` hook).
6. **Alpine CDN script**: Loading Tailwind and Alpine.js via CDN.
   - Alpine.js script must have the `defer` attribute.
   - Example markup order:
   ```html
    <!-- 1. CSS & Framework CDNs -->
    <script src="https://cdn.tailwindcss.com"></script>
    <script src="/scripts/tailwindConfig.js"></script>
   
   <!-- 2. Configurations & Utilities -->
   <script src="/config.js"></script>
   <script src="/utils/storage.js"></script>
   <script src="/utils/helpers.js"></script>
   <script src="/utils/validators.js"></script>
   <script src="/utils/notifications.js"></script>
   
   <!-- 3. Authentication & API Services -->
   <script src="/scripts/tokenManager.js"></script>
   <script src="/scripts/routeGuard.js"></script>
   <script src="/services/apiClient.js"></script>
   <script src="/services/authService.js"></script>
   <script src="/services/courseService.js"></script>
   <script src="/services/userService.js"></script>
   <script src="/services/enrollmentService.js"></script>
   <script src="/services/certificateService.js"></script>
   <script src="/services/newsService.js"></script>
   
   <!-- 4. Global Reactivity Stores -->
   <script src="/stores/appStore.js"></script>
   <script src="/stores/authStore.js"></script>
   
   <!-- 5. Bootstrapper & Routing Guard -->
   <script src="/scripts/auth.js"></script>
   
   <!-- 6. Alpine JS Engine -->
   <script defer src="https://cdn.jsdelivr.net/npm/alpinejs@3.x.x/dist/cdn.min.js"></script>
   ```

---

## 🏷️ Recommended Naming Conventions

* **HTML Pages / Layouts**: kebab-case (e.g. `course-details.html`, `admin-sidebar.html`).
* **JavaScript files**: camelCase (e.g. `apiClient.js`, `courseService.js`, `appStore.js`).
* **Alpine Stores**: camelCase registration key (e.g. `Alpine.store('authStore', ...)` or simple `Alpine.store('auth', ...)`).
* **CSS classes**: Tailwind standard classes or kebab-case overrides (`.card-gradient`).
* **API endpoints**: RESTful kebab-case trailing slash (handled in FastAPI backend routes).

---

## 🔄 Interaction Model: Pages, Services, and Stores

```mermaid
graph TD
    Page[HTML View / Page] -->|Alpine Directives x-click, x-model| Store[Alpine Store authStore / appStore]
    Page -->|Call Direct Methods| Service[Service Layer authService, courseService...]
    Service -->|Uses| Client[API Client / fetch wrapper]
    Client -->|Fetches Data| FastAPI[FastAPI Backend Server]
    Client -->|Updates token state / checks expirations| Store
    Store -->|Triggers Reactivity / Updates DOM| Page
```

1. **Pages (HTML UI)**: Bind user actions directly to dynamic Alpine attributes (`x-data`, `x-on:click`, `x-model`).
2. **Services Layer**: Intercept user requests on the UI, format body fields, call backend routers via `apiClient.js`, and return parsed JSON data.
3. **Alpine Global Stores**: Store system-wide state like authenticated user details (`authStore.user`) or UI status indicators (`appStore.isLoading`). When a service updates, it updates store parameters, prompting Alpine to automatically re-render parts of the DOM.

---

## 🔑 Authentication Flow & Token Management

The frontend communicates with the FastAPI backend using JWT token credentials (Access Token & Refresh Token rotation).

1. **Login**: 
   - Student submits credentials at `login.html`.
   - `authService.login(email, password)` executes a `POST /v1/login/` sending form fields (`username` and `password`).
   - On success, `tokenManager.setTokens(response.access_token, response.refresh_token)` stores tokens in browser memory.
   - User is redirected to `/pages/dashboard.html` or `/admin/dashboard.html` depending on their role.
2. **Bearer Injection**:
   - `apiClient.js` intercepts outbound requests and appends `Authorization: Bearer <access_token>` headers.
3. **Access Token Expiration & Automatic Refresh**:
   - If the access token expires, an API call returns `401 Unauthorized`.
   - `apiClient.js` intercepts the `401` error, holds the pending request, and calls `authService.refreshTokens(refresh_token)` using the stored refresh token.
   - If successful, it receives a new token pair, commits them to storage, and completes the originally held request.
   - If the refresh token has also expired or fails validation, `tokenManager.clearTokens()` is called, and the user is redirected to `login.html`.
4. **Logout**:
   - Call `authService.logout(refresh_token)` which registers revocation on the FastAPI backend, deletes local tokens, and redirects back to the Home page.

---

## 🧩 Reusable Component Integration (Vanilla JS Strategy)

Since this stack operates without template precompilers, components and shared layouts (like navbar, footer, sidebar, modal) are loaded dynamically using one of two strategies:

### Strategy 1: Remote Component Loader (Dynamic Fetch)
A helper function `loadComponent(selector, path)` is registered in `utils/helpers.js` or `appStore.js` to dynamically fetch static HTML fragments and inject them into containers.

**Example Component Insertion:**
```html
<!-- Container element inside page -->
<div id="navbar-container" x-data x-init="$store.app.loadLayout('#navbar-container', '/layouts/navbar.html')"></div>
```

**JavaScript Implementation in `appStore.js` / `helpers.js`:**
```javascript
async function loadLayout(selector, url) {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Failed to load: ${url}`);
        const html = await response.text();
        document.querySelector(selector).innerHTML = html;
    } catch (err) {
        console.error("Component Loader Error:", err);
    }
}
```

### Strategy 2: Alpine-Driven Dynamic Templates
Reusable markup (like toast alerts or loader overlays) resides in the page once (typically inside `index.html` or shared wrappers) and reacts dynamically to stores:

```html
<!-- Global toast component -->
<div x-data x-show="$store.app.toast.visible" 
     class="fixed top-4 right-4 p-4 rounded shadow bg-green-500 text-white transition-opacity">
    <p x-text="$store.app.toast.message"></p>
</div>

---

## 📈 Search Engine Optimization (SEO) & Geotargeting (GEO)

To maximize discoverability and provide country-specific optimization, we implement the following stack elements:

### 1. Indexing & Sitemaps
* **robots.txt**: Grants permission to indexers for public directories (homepage, catalog, news, verify) while blacklisting private routes (`/admin/` and dashboard paths).
* **sitemap.xml**: Maps priority routes to ensure search bots index our catalogs and news updates promptly.

### 2. Geographic Metas (GEO Target)
Public pages feature coordinates and regional indicators targeting localized regions, e.g.:
```html
<meta name="geo.region" content="US-NY" />
<meta name="geo.placename" content="New York" />
<meta name="geo.position" content="40.7128;-74.0060" />
<meta name="ICBM" content="40.7128, -74.0060" />
```

### 3. Dynamic JSON-LD Structured Data
Structured schema markup is dynamically generated and injected into the page `<head>` during runtime resolution using the `helpers.injectSchema(data)` utility. This allows search engines to read course specs and news details as Rich Search Snippets:
* **Organization Schema**: Static markup inside `index.html`.
* **Course Schema**: Dynamically injected on `course-details.html`.
* **NewsArticle Schema**: Dynamically injected on `news-details.html`.

### 4. Translation & i18n Engine
Localization is handled on the client-side via `utils/i18n.js`. It reads language cookies/storage, sets the html `lang` attributes dynamically, and re-renders localized pages when the language setting changes.

