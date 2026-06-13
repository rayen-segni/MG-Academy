from fastapi import APIRouter, Depends, HTTPException, status
from psycopg import Connection
from psycopg.rows import dict_row
from psycopg.errors import UniqueViolation
from datetime import datetime

from app import database, oauth2, schemas, utils


router = APIRouter(
    prefix="/v1",
    tags=["Certificates"],
)


@router.post("/certificates/admin", status_code=status.HTTP_201_CREATED, response_model=schemas.CertificateResponse)
def create_certificate_admin(
    data: schemas.CertificateCreate,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can create certificates")

    with db.cursor(row_factory=dict_row) as cur:
        # ensure the user is enrolled in the course
        cur.execute("SELECT 1 FROM course_enrollments WHERE user_id = %s AND course_id = %s;", (data.user_id, data.course_id))
        enrolled = cur.fetchone()
        if not enrolled:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User is not enrolled in the specified course")

        # generate certificate assets
        cert_code = utils.generate_certificate_code()
        public_url = utils.generate_verification_url(cert_code)
        path = utils.generate_img_path(data.course_id, data.user_id)

        try:
            insert_q = """
                INSERT INTO certificates (user_id, course_id, certificate_code, pdf_url, certification_url)
                VALUES (%s, %s, %s, %s, %s)
                RETURNING issued_at, status, certificate_code, pdf_url, certification_url;
            """
            cur.execute(insert_q, (data.user_id, data.course_id, cert_code, data.pdf_url or '', path))
            row = cur.fetchone()
            db.commit()

            # Save the QR code
            qr_code = utils.generate_qr_image(public_url)
            utils.save_qr_image(qr_code, path)

            return {
                "user_id": data.user_id,
                "course_id": data.course_id,
                "issued_at": row["issued_at"],
                "status": row["status"],
                "pdf_url": row["pdf_url"],
                "certification_url": path,
                "certificate_code": cert_code,
                
            }

        except UniqueViolation:
            db.rollback()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Certificate already exists for this user and course")


@router.get("/certificates/admin", response_model=list[schemas.CertificateResponse])
def list_certificates_admin(
    limit: int = 10,
    offset: int = 0,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can view certificates")

    with db.cursor(row_factory=dict_row) as cur:
        cur.execute(
            """
            SELECT user_id, course_id, certificate_code, issued_at, status, pdf_url, certification_url
            FROM certificates
            ORDER BY issued_at DESC, user_id ASC
            LIMIT %s OFFSET %s;
            """,
            (limit, offset),
        )
        return cur.fetchall()


@router.get("/certificates/verify/{code}", response_model=schemas.VerifyResponse)
def verify_certificate(code: str, db: Connection = Depends(database.get_db)):
    with db.cursor(row_factory=dict_row) as cur:
        cur.execute("SELECT user_id, course_id, status FROM certificates WHERE certificate_code = %s;", (code,))
        cert = cur.fetchone()
        if not cert:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")

        return {
            "user_id": cert["user_id"],
            "course_id": cert["course_id"],
            "status": cert["status"],
            "validation_time": datetime.utcnow(),
        }


@router.patch("/certificates/admin", response_model=schemas.CertificateResponse)
def update_certificate_admin(
    data: schemas.CertificateUpdate,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can update certificates")

    with db.cursor(row_factory=dict_row) as cur:
        cur.execute("SELECT user_id FROM certificates WHERE user_id = %s AND course_id = %s;", (data.user_id, data.course_id))
        exists = cur.fetchone()
        if not exists:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")

        updates = []
        params = []
        if data.status is not None:
            updates.append("status = %s")
            params.append(data.status)
        if data.pdf_url is not None:
            updates.append("pdf_url = %s")
            params.append(data.pdf_url)

        if not updates:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields to update")

        params.extend([data.user_id, data.course_id])
        update_q = f"UPDATE certificates SET {', '.join(updates)} WHERE user_id = %s AND course_id = %s RETURNING user_id, course_id, certificate_code, issued_at, status, pdf_url, certification_url;"

        try:
            cur.execute(update_q, tuple(params))
            row = cur.fetchone()
            db.commit()
            return {
                "user_id": row["user_id"],
                "course_id": row["course_id"],
                "certificate_code": row["certificate_code"],
                "issued_at": row["issued_at"],
                "status": row["status"],
                "pdf_url": row["pdf_url"],
                "certification_url": row["certification_url"],
            }

        except Exception:
            db.rollback()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Failed to update certificate")
