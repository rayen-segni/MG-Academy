from fastapi import APIRouter, Depends, HTTPException, status
from psycopg import Connection
from psycopg.errors import ForeignKeyViolation, UniqueViolation
from psycopg.rows import dict_row

from app import oauth2, database, schemas



router = APIRouter(
    prefix="/v1/enrollment",
    tags=["Course Enrollment"],
)


@router.post("/admin", status_code=status.HTTP_201_CREATED)
def enroll_from_admin(
    data: schemas.EnrollFromAdmin,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can enroll users in courses",
        )

    with db.cursor(row_factory=dict_row) as cur:
        # 1. Fetch both targets at once to minimize database roundtrips
        cur.execute(
            """
            SELECT u.id, u.is_active, r.name AS role 
            FROM users u
            INNER JOIN roles r ON u.role_id = r.id
            WHERE u.id = %s;
            """,
            (data.user_id,),
        )
        user = cur.fetchone()
        
        cur.execute("SELECT id, title, is_published FROM courses WHERE id = %s;", (data.course_id,))
        course = cur.fetchone()

        # 2. Validate existence 
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
        if not course:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")

        # 3. Validate business rules 
        if not user["is_active"]:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User is inactive.")
        if user["role"] == "admin":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Admins cannot be enrolled in courses.")
        if not course["is_published"]:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Course is not published.")

        # 4. Perform Insert safely knowing validation passed
        try:
            insert_query = """
                INSERT INTO course_enrollments (user_id, course_id)
                VALUES (%s, %s)
                RETURNING (SELECT first_name FROM users WHERE id = user_id) as first_name,
                            (SELECT last_name FROM users WHERE id = user_id) as last_name,
                            (SELECT title FROM courses WHERE id = course_id) as title;
            """
            cur.execute(insert_query, (data.user_id, data.course_id))
            result : schemas.EnrollmentResponse = cur.fetchone()
            db.commit()
            
            # Combine fetched data to match EnrollmentResponse perfectly
            return result

        except UniqueViolation:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User already enrolled in this course."
            )

@router.post("/", status_code=status.HTTP_201_CREATED, response_model=schemas.EnrollmentResponse)
def enroll_from_user(
    data: schemas.EnrollFromUser,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    with db.cursor(row_factory=dict_row) as cur:
        # Block admin users from enrolling in courses
        if current_user.role == "admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Admins cannot enroll in courses."
            )

        # 1. Fetch the course and the user's details at the same time
        cur.execute("SELECT title, is_published FROM courses WHERE id = %s;", (data.course_id,))
        course = cur.fetchone()
        
        cur.execute("SELECT first_name, last_name FROM users WHERE id = %s;", (current_user.user_id,))
        user = cur.fetchone()

        # 2. Clear, distinct validation checks
        if not course:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, 
                detail=f"Course with ID {data.course_id} does not exist."
            )
            
        if not course["is_published"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, 
                detail="Cannot enroll in an unpublished course."
            )

        # 3. Safe, standard INSERT operation
        try:
            insert_query = """
                INSERT INTO course_enrollments (user_id, course_id)
                VALUES (%s, %s);
            """
            cur.execute(insert_query, (current_user.user_id, data.course_id))
            db.commit()
            
            # Construct the clean key-value response directly using our verified data
            return {
                "first_name": user["first_name"],
                "last_name": user["last_name"],
                "title": course["title"]
            }

        except UniqueViolation:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You are already enrolled in this course."
            )

@router.get("/admin", response_model=list[schemas.EnrollmentAdminListItem])
def get_enrollments_for_admin(
    db: Connection = Depends(database.get_db),
    limit: int = 10,
    offset: int = 0,
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admins can view enrollments",
        )

    with db.cursor(row_factory=dict_row) as cur:
        cur.execute(
            """
            SELECT
                ce.course_id AS course_id,
                c.title AS course_title,
                ce.user_id AS user_id,
                u.first_name AS user_first_name,
                u.last_name AS user_last_name,
                u.email AS user_email,
                ce.enrolled_at AS enrolled_at
            FROM course_enrollments ce
            INNER JOIN courses c ON c.id = ce.course_id
            INNER JOIN users u ON u.id = ce.user_id
            INNER JOIN roles r ON u.role_id = r.id
            WHERE r.name != 'admin'
            ORDER BY ce.enrolled_at DESC, ce.user_id ASC
            LIMIT %s OFFSET %s;
            """,
            (limit, offset),
        )
        rows = cur.fetchall()

    return rows


@router.delete("/", status_code=status.HTTP_204_NO_CONTENT)
def delete_enrollment(
    data: schemas.DeleteEnrollment,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only admin can delete enrollment",
        )

    with db.cursor() as cur:
        cur.execute(
            """
            DELETE FROM course_enrollments
            WHERE user_id = %s AND course_id = %s;
            """,
            (data.user_id, data.course_id),
        )
        deleted_rows = cur.rowcount
        db.commit()

        if deleted_rows == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enrollment not found")

    return None


@router.get("/", response_model=list[schemas.EnrollmentUserListItem])
def get_user_enrollments(
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    with db.cursor(row_factory=dict_row) as cur:
        cur.execute(
            """
            SELECT 
                ce.course_id AS course_id,
                c.title AS title,
                c.slug AS slug,
                c.thumbnail_url AS thumbnail_url,
                ce.enrolled_at AS enrolled_at
            FROM course_enrollments ce
            INNER JOIN courses c ON c.id = ce.course_id
            WHERE ce.user_id = %s
            ORDER BY ce.enrolled_at DESC;
            """,
            (current_user.user_id,),
        )
        rows = cur.fetchall()
    return rows
