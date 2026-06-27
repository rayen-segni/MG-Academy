import os
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.responses import HTMLResponse, FileResponse
from fastapi.templating import Jinja2Templates
from psycopg import Connection
from psycopg.rows import dict_row
from psycopg.errors import UniqueViolation
from datetime import datetime

from app import database, oauth2, schemas, utils

current_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
templates = Jinja2Templates(directory=os.path.join(current_dir, "templates"))

def delete_file(path_or_url: str | None):
    if not path_or_url:
        return
    if "http" in path_or_url:
        parts = path_or_url.split("/uploads/")
        if len(parts) > 1:
            file_path = os.path.join("uploads", parts[-1])
        else:
            return
    else:
        file_path = path_or_url

    if os.path.exists(file_path):
        try:
            os.remove(file_path)
        except Exception as e:
            print(f"Failed to delete file {file_path}: {e}")

router = APIRouter(
    prefix="/v1",
    tags=["Certificates"],
)

public_router = APIRouter(
    tags=["Public Certificates"],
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

            # Fetch full details to return metadata
            cur.execute(
                """
                SELECT 
                    c.user_id, c.course_id, c.certificate_code, c.issued_at, c.status, c.pdf_url, c.certification_url,
                    u.first_name AS user_first_name, u.last_name AS user_last_name, u.email AS user_email,
                    co.title AS course_title, co.slug AS course_slug, co.thumbnail_url AS course_thumbnail_url
                FROM certificates c
                JOIN users u ON c.user_id = u.id
                JOIN courses co ON c.course_id = co.id
                WHERE c.user_id = %s AND c.course_id = %s;
                """,
                (data.user_id, data.course_id),
            )
            detail = cur.fetchone()

            return detail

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
            SELECT 
                c.user_id, c.course_id, c.certificate_code, c.issued_at, c.status, c.pdf_url, c.certification_url,
                u.first_name AS user_first_name, u.last_name AS user_last_name, u.email AS user_email,
                co.title AS course_title, co.slug AS course_slug, co.thumbnail_url AS course_thumbnail_url
            FROM certificates c
            JOIN users u ON c.user_id = u.id
            JOIN courses co ON c.course_id = co.id
            ORDER BY c.issued_at DESC, c.user_id ASC
            LIMIT %s OFFSET %s;
            """,
            (limit, offset),
        )
        return cur.fetchall()


@router.get("/certificates/api/verify/{code}", response_model=schemas.VerifyResponse)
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
        cur.execute("SELECT pdf_url FROM certificates WHERE user_id = %s AND course_id = %s;", (data.user_id, data.course_id))
        exists = cur.fetchone()
        if not exists:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")

        old_pdf_url = exists["pdf_url"]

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
            db.commit()

            # Clean up the old PDF file if a new one was uploaded
            if data.pdf_url is not None and old_pdf_url and old_pdf_url != data.pdf_url:
                delete_file(old_pdf_url)

            cur.execute(
                """
                SELECT 
                    c.user_id, c.course_id, c.certificate_code, c.issued_at, c.status, c.pdf_url, c.certification_url,
                    u.first_name AS user_first_name, u.last_name AS user_last_name, u.email AS user_email,
                    co.title AS course_title, co.slug AS course_slug, co.thumbnail_url AS course_thumbnail_url
                FROM certificates c
                JOIN users u ON c.user_id = u.id
                JOIN courses co ON c.course_id = co.id
                WHERE c.user_id = %s AND c.course_id = %s;
                """,
                (data.user_id, data.course_id),
            )
            row = cur.fetchone()
            return row

        except Exception:
            db.rollback()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Failed to update certificate")


@router.get("/certificates/verify/{code}", response_class=HTMLResponse)
@public_router.get("/certificates/verify/{code}", response_class=HTMLResponse)
def verify_certificate_html(code: str, request: Request, db: Connection = Depends(database.get_db)):
    with db.cursor(row_factory=dict_row) as cur:
        cur.execute(
            """
            SELECT 
                c.certificate_code,
                c.issued_at,
                c.status,
                c.pdf_url,
                u.first_name,
                u.last_name,
                u.email,
                co.title AS course_title,
                co.description AS course_description
            FROM certificates c
            JOIN users u ON c.user_id = u.id
            JOIN courses co ON c.course_id = co.id
            WHERE c.certificate_code = %s;
            """,
            (code,),
        )
        cert = cur.fetchone()
        
        if not cert:
            return templates.TemplateResponse(
                request=request,
                name="verify_certificate.html",
                context={
                    "status": "revoked",
                    "first_name": "Invalid",
                    "last_name": "Certificate",
                    "email": "N/A",
                    "course_title": "Certificate Not Found",
                    "course_description": "The verification code provided does not exist in our systems. Please check the QR code or URL and try again.",
                    "issued_at": "N/A",
                    "certificate_code": code,
                    "pdf_url": None
                }
            )

        issued_date_str = cert["issued_at"].strftime("%B %d, %Y")
        
        pdf_url = cert["pdf_url"]
        if pdf_url and "uploads/" in pdf_url:
            pdf_url = "/uploads/" + pdf_url.split("uploads/")[-1]
            
        return templates.TemplateResponse(
            request=request,
            name="verify_certificate.html",
            context={
                "status": cert["status"],
                "first_name": cert["first_name"],
                "last_name": cert["last_name"],
                "email": cert["email"],
                "course_title": cert["course_title"],
                "course_description": cert["course_description"],
                "issued_at": issued_date_str,
                "certificate_code": cert["certificate_code"],
                "pdf_url": pdf_url or None
            }
        )


@router.delete("/certificates/admin/{user_id}/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_certificate_admin(
    user_id: int,
    course_id: int,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can delete certificates")

    with db.cursor(row_factory=dict_row) as cur:
        # 1. Fetch the certificate to obtain file urls
        cur.execute(
            "SELECT pdf_url, certification_url FROM certificates WHERE user_id = %s AND course_id = %s;",
            (user_id, course_id),
        )
        cert = cur.fetchone()
        if not cert:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate not found")

        # 2. Delete database entry
        cur.execute(
            "DELETE FROM certificates WHERE user_id = %s AND course_id = %s;",
            (user_id, course_id),
        )
        db.commit()

        # 3. Clean up files
        delete_file(cert["pdf_url"])
        delete_file(cert["certification_url"])

    return None


@router.get("/certificates", response_model=list[schemas.CertificateResponse])
def list_certificates_user(
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
):
    with db.cursor(row_factory=dict_row) as cur:
        cur.execute(
            """
            SELECT 
                c.user_id, c.course_id, c.certificate_code, c.issued_at, c.status, c.pdf_url, c.certification_url,
                u.first_name AS user_first_name, u.last_name AS user_last_name, u.email AS user_email,
                co.title AS course_title, co.slug AS course_slug, co.thumbnail_url AS course_thumbnail_url
            FROM certificates c
            JOIN users u ON c.user_id = u.id
            JOIN courses co ON c.course_id = co.id
            WHERE c.user_id = %s
            ORDER BY c.issued_at DESC;
            """,
            (current_user.user_id,),
        )
        return cur.fetchall()


@router.get("/certificates/download/{code}", response_class=FileResponse)
def download_certificate_pdf(code: str, db: Connection = Depends(database.get_db)):
    with db.cursor(row_factory=dict_row) as cur:
        cur.execute(
            """
            SELECT c.pdf_url, u.first_name, u.last_name, co.title
            FROM certificates c
            JOIN users u ON c.user_id = u.id
            JOIN courses co ON c.course_id = co.id
            WHERE c.certificate_code = %s AND c.status = 'valid';
            """,
            (code,),
        )
        cert = cur.fetchone()
        if not cert or not cert["pdf_url"]:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Certificate PDF not found")
        
        pdf_url = cert["pdf_url"]
        parts = pdf_url.split("/uploads/")
        if len(parts) > 1:
            file_path = os.path.join("uploads", parts[-1])
        else:
            file_path = pdf_url

        if not os.path.exists(file_path):
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found on disk")

        # Format filename: fullname-coursetitle
        full_name = f"{cert['first_name']} {cert['last_name']}".strip()
        course_title = cert["title"]
        
        import re
        filename_suggested = f"{full_name}-{course_title}".lower()
        filename_suggested = re.sub(r'[\s\W\_]+', '-', filename_suggested)
        filename_suggested = re.sub(r'-+', '-', filename_suggested).strip('-')
        filename_suggested = filename_suggested or "certificate"
        filename_suggested = f"{filename_suggested}.pdf"

        return FileResponse(
            path=file_path,
            filename=filename_suggested,
            media_type="application/pdf"
        )



