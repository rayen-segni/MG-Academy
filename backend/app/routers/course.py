from fastapi import APIRouter, Depends, HTTPException, status
from psycopg import Connection
from psycopg.errors import UniqueViolation
import re

from app import oauth2, database, schemas, utils
from app.utils import build_update_query


router = APIRouter(
    prefix="/v1/course",
    tags=["Courses"],
)


def generate_course_slug(title: str, price: float, db: Connection, exclude_slug: str = None) -> str:
    # Lowercase title, remove non-alphanumeric, separate words with dashes
    normalized = re.sub(r'[^a-z0-9\-]+', '', re.sub(r'[\s\_]+', '-', title.lower()))
    normalized = re.sub(r'-+', '-', normalized).strip('-')
    
    price_str = f"{price}".replace('.', '-')
    if price_str.endswith('-0'):
        price_str = price_str[:-2]
    elif price_str.endswith('-00'):
        price_str = price_str[:-3]
        
    base_slug = f"{normalized}-{price_str}"
    
    if not base_slug.strip('-'):
        base_slug = "course"
        
    unique_slug = base_slug
    counter = 1
    
    with db.cursor() as cur:
        while True:
            if exclude_slug and unique_slug == exclude_slug:
                break
            cur.execute("SELECT 1 FROM courses WHERE slug = %s;", (unique_slug,))
            if not cur.fetchone():
                break
            unique_slug = f"{base_slug}-{counter}"
            counter += 1
            
    return unique_slug


@router.get("/", response_model=list[schemas.CourseResponse])
def get_courses(
    db: Connection = Depends(database.get_db),
    limit: int = 10,
    offset: int = 0,
    search: str | None = None,
):
    # Public endpoint: no authentication required
    with db.cursor() as cur:
        if search is not None:
            query = """
                SELECT c.id, c.title, c.slug, c.description, c.price, c.is_published, c.display_order, c.thumbnail_url
                FROM courses c
                WHERE c.title ILIKE %s OR c.description ILIKE %s
                ORDER BY c.display_order ASC, c.id ASC
                LIMIT %s OFFSET %s;
            """
            search_str = f"%{search}%"
            cur.execute(query, (search_str, search_str, limit, offset))
        else:
            query = """
                SELECT c.id, c.title, c.slug, c.description, c.price, c.is_published, c.display_order, c.thumbnail_url
                FROM courses c
                ORDER BY c.display_order ASC, c.id ASC
                LIMIT %s OFFSET %s;
            """
            cur.execute(query, (limit, offset))
        result = cur.fetchall()

    return result


@router.get("/{slug}", response_model=schemas.CourseResponse)
def get_course(
    slug: str,
    db: Connection = Depends(database.get_db),
):
    with db.cursor() as cur:
        query = """
            SELECT id, title, slug, description, price, is_published, display_order, thumbnail_url
            FROM courses
            WHERE slug = %s;
        """
        cur.execute(query, (slug,))
        course = cur.fetchone()
        if course is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
        return course


@router.post("/", status_code=status.HTTP_201_CREATED, response_model=schemas.CourseResponse)
def create_course(
    course: schemas.CourseCreate,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    # Security: only admins can mutate courses
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can create courses")

    generated_slug = generate_course_slug(course.title, course.price, db)

    with db.cursor() as cur:
        try:
            query = """
                INSERT INTO courses (title, slug, description, price, is_published, display_order, thumbnail_url, duration)
                VALUES (%s, %s, %s, %s, %s, %s, %s, 0)
                RETURNING id, title, slug, description, price, is_published, display_order, thumbnail_url;
            """
            cur.execute(
                query,
                (
                    course.title,
                    generated_slug,
                    course.description,
                    course.price,
                    course.is_published,
                    course.display_order,
                    course.thumbnail_url
                ),
            )
            new_course = cur.fetchone()
            db.commit()
            return new_course
        except UniqueViolation:
            db.rollback()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Course already exists")


@router.patch("/{slug}", response_model=schemas.CourseResponse)
def update_course(
    slug: str,
    course_data: schemas.CourseUpdate,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can update courses")

    # Ensure course exists
    with db.cursor() as cur:
        cur.execute("SELECT title, price, slug FROM courses WHERE slug = %s;", (slug,))
        existing_course = cur.fetchone()
        if existing_course is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    update_dict = course_data.model_dump(exclude_unset=True)
    
    # Ignore any client slug
    update_dict.pop("slug", None)
    
    # Regenerate slug if title or price changes
    if "title" in update_dict or "price" in update_dict:
        new_title = update_dict.get("title", existing_course.title)
        new_price = update_dict.get("price", existing_course.price)
        new_slug = generate_course_slug(new_title, new_price, db, exclude_slug=existing_course.slug)
        update_dict["slug"] = new_slug

    if not update_dict:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields provided for update")

    query, values = build_update_query(
        table_name="courses",
        data=update_dict,
        id_val=slug,
        id_column="slug",
        returning_fields="id, title, slug, description, price, is_published, display_order, thumbnail_url",
    )

    try:
        with db.cursor() as cur:
            cur.execute(query, values)
            updated_course = cur.fetchone()
            
            db.commit()
            if updated_course is None:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
            return updated_course
    except UniqueViolation:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Update violates a unique constraint",
        )


@router.delete("/{slug}", status_code=status.HTTP_204_NO_CONTENT)
def delete_course(
    slug: str,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can delete courses")

    with db.cursor() as cur:
        cur.execute("SELECT thumbnail_url FROM courses WHERE slug = %s;", (slug,))
        row = cur.fetchone()
        if row is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")
        thumbnail_url = row.thumbnail_url

        cur.execute("DELETE FROM courses WHERE slug = %s;", (slug,))
        db.commit()

        if thumbnail_url:
            utils.delete_file_from_uploads(thumbnail_url)

    return None
