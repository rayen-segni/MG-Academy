from fastapi import APIRouter, Depends, HTTPException, status
from psycopg import Connection
from psycopg.errors import UniqueViolation, ForeignKeyViolation
from psycopg.rows import dict_row

from app import database, oauth2, schemas
from app.utils import build_update_query


router = APIRouter(
    prefix="/v1/news",
    tags=["News"],
)


@router.get("/admin", response_model=list[schemas.NewsResponseAdmin])
def list_news_admin(
    db: Connection = Depends(database.get_db),
    limit: int = 10,
    offset: int = 0,
    search: str | None = None,
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can view news items")

    with db.cursor(row_factory=dict_row) as cur:
        if search:
            search_query = f"%{search}%"
            cur.execute(
                """
                SELECT id, title, slug, content, cover_image, published, published_at, display_order, course_id, created_at, updated_at
                FROM news
                WHERE title ILIKE %s OR content ILIKE %s
                ORDER BY display_order ASC, id ASC
                LIMIT %s OFFSET %s;
                """,
                (search_query, search_query, limit, offset),
            )
        else:
            cur.execute(
                """
                SELECT id, title, slug, content, cover_image, published, published_at, display_order, course_id, created_at, updated_at
                FROM news
                ORDER BY display_order ASC, id ASC
                LIMIT %s OFFSET %s;
                """,
                (limit, offset),
            )
        return cur.fetchall()


@router.post("/admin", status_code=status.HTTP_201_CREATED, response_model=schemas.NewsResponseAdmin)
def create_news_admin(
    news: schemas.NewsCreate,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can create news items")

    with db.cursor(row_factory=dict_row) as cur:
        try:
            cur.execute(
                """
                INSERT INTO news (title, slug, content, cover_image, published, published_at, display_order, course_id)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id, title, slug, content, cover_image, published, published_at, display_order, course_id, created_at, updated_at;
                """,
                (
                    news.title,
                    news.slug,
                    news.content,
                    news.cover_image,
                    news.published,
                    news.published_at,
                    news.display_order,
                    news.course_id,
                ),
            )
            created_news = cur.fetchone()
            db.commit()
            return created_news
        except UniqueViolation:
            db.rollback()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="News slug already exists")
        except ForeignKeyViolation:
            db.rollback()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Course not exist")


@router.patch("/admin/{slug}", response_model=schemas.NewsResponseAdmin)
def update_news_admin(
    slug: str,
    news_data: schemas.NewsUpdate,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can update news items")

    update_dict = news_data.model_dump(exclude_unset=True)
    if not update_dict:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields provided for update")

    query, values = build_update_query(
        table_name="news",
        data=update_dict,
        id_val=slug,
        id_column="slug",
        returning_fields="id, title, slug, content, cover_image, published, published_at, display_order, course_id, created_at, updated_at",
    )

    try:
        with db.cursor(row_factory=dict_row) as cur:
            cur.execute(query, values)
            updated_news = cur.fetchone()
            db.commit()
            if updated_news is None:
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="News item not found")
            return updated_news
    except UniqueViolation:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="News slug already exists")


@router.delete("/admin/{slug}", status_code=status.HTTP_204_NO_CONTENT)
def delete_news_admin(
    slug: str,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can delete news items")

    with db.cursor() as cur:
        cur.execute("DELETE FROM news WHERE slug = %s;", (slug,))
        deleted_rows = cur.rowcount
        db.commit()

        if deleted_rows == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="News item not found")

    return None


@router.get("/{slug}", response_model=schemas.NewsResponseUser)
def show_news_for_user(
    slug: str,
    db: Connection = Depends(database.get_db),
):
    with db.cursor(row_factory=dict_row) as cur:
        cur.execute(
            """
            SELECT id, title, slug, cover_image, published_at, display_order, course_id
            FROM news
            WHERE slug = %s AND published = TRUE;
            """,
            (slug,),
        )
        news_item = cur.fetchone()
        if news_item is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="News item not found")

    return news_item


@router.get("/", response_model=list[schemas.NewsResponseUser])
def list_news_for_user(
    db: Connection = Depends(database.get_db),
    limit: int = 10,
    offset: int = 0,
    search: str | None = None,
):
    with db.cursor(row_factory=dict_row) as cur:
        if search:
            search_query = f"%{search}%"
            cur.execute(
                """
                SELECT id, title, slug, cover_image, published_at, display_order, course_id
                FROM news
                WHERE published = TRUE AND (title ILIKE %s OR content ILIKE %s)
                ORDER BY display_order ASC, published_at DESC, id ASC
                LIMIT %s OFFSET %s;
                """,
                (search_query, search_query, limit, offset),
            )
        else:
            cur.execute(
                """
                SELECT id, title, slug, cover_image, published_at, display_order, course_id
                FROM news
                WHERE published = TRUE
                ORDER BY display_order ASC, published_at DESC, id ASC
                LIMIT %s OFFSET %s;
                """,
                (limit, offset),
            )
        return cur.fetchall()
