from fastapi import APIRouter, Depends, HTTPException, status
from psycopg import Connection
from psycopg.rows import dict_row

from app import database, oauth2, schemas


router = APIRouter(
    prefix="/v1/service",
    tags=["Services"],
)

_FIELDS = "id, title, description, cover_image, display_order, created_at, updated_at"


@router.get("/", response_model=list[schemas.ServiceResponse])
def get_services(
    db: Connection = Depends(database.get_db),
    limit: int = 20,
    offset: int = 0,
):
    """Public endpoint — returns all services ordered by display_order."""
    with db.cursor(row_factory=dict_row) as cur:
        cur.execute(
            f"SELECT {_FIELDS} FROM services ORDER BY display_order ASC, id ASC LIMIT %s OFFSET %s;",
            (limit, offset),
        )
        return cur.fetchall()


@router.post("/admin", status_code=status.HTTP_201_CREATED, response_model=schemas.ServiceResponse)
def create_service(
    service: schemas.ServiceCreate,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    """Admin only — create a new service."""
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can create services")

    with db.cursor(row_factory=dict_row) as cur:
        cur.execute(
            f"""
            INSERT INTO services (title, description, cover_image, display_order)
            VALUES (%s, %s, %s, %s)
            RETURNING {_FIELDS};
            """,
            (service.title, service.description, service.cover_image, service.display_order),
        )
        created = cur.fetchone()
        db.commit()
        return created


@router.patch("/admin/{id}", response_model=schemas.ServiceResponse)
def update_service(
    id: int,
    service_data: schemas.ServiceUpdate,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    """Admin only — update a service by ID."""
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can update services")

    with db.cursor(row_factory=dict_row) as cur:
        cur.execute("SELECT id FROM services WHERE id = %s;", (id,))
        if cur.fetchone() is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")

    update_dict = service_data.model_dump(exclude_unset=True)
    if not update_dict:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields provided for update")

    set_parts = [f"{key} = %s" for key in update_dict.keys()] + ["updated_at = NOW()"]
    set_clause = ", ".join(set_parts)
    values = list(update_dict.values()) + [id]

    query = f"UPDATE services SET {set_clause} WHERE id = %s RETURNING {_FIELDS};"

    with db.cursor(row_factory=dict_row) as cur:
        cur.execute(query, values)
        updated = cur.fetchone()
        db.commit()
        return updated


@router.delete("/admin/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_service(
    id: int,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    """Admin only — delete a service by ID."""
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can delete services")

    with db.cursor() as cur:
        cur.execute("DELETE FROM services WHERE id = %s;", (id,))
        deleted = cur.rowcount
        db.commit()

    if deleted == 0:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Service not found")

    return None
