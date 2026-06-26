import bcrypt
from uuid import uuid4
import qrcode
from qrcode.image.base import BaseImage
import os
from datetime import datetime


def hash_password(plain_password: str) -> str:
    
    # 1. Convert the password string into a bytes object
    password_bytes = plain_password.encode('utf-8')
    
    # 2. Generate a secure salt and hash the bytes
    salt = bcrypt.gensalt()
    hashed_bytes = bcrypt.hashpw(password_bytes, salt)
    
    # 3. Decode back to a standard UTF-8 string to save safely in PostgreSQL
    generated_hash = hashed_bytes.decode('utf-8')
    return generated_hash

def verify_password(plain_password: str, hashed_password: str) -> bool:
    # Convert both incoming raw text and stored hash back to bytes for comparison
    password_bytes = plain_password.encode('utf-8')
    hashed_bytes = hashed_password.encode('utf-8')
    
    return bcrypt.checkpw(password_bytes, hashed_bytes)


def build_update_query(table_name: str, data: dict, id_val: int, id_column: str = "id", returning_fields: str = "*"):
    """
    Dynamically constructs a safe SQL update statement with a RETURNING clause
    and parameter tuple for ANY table based on the dictionary keys passed to it.
    """
    # 1. Build the SET clause (e.g., "first_name = %s, email = %s")
    set_clause = ", ".join([f"{key} = %s" for key in data.keys()])
    
    # 2. Assemble the full query string with the RETURNING clause (No early semicolon!)
    query = f"UPDATE {table_name} SET {set_clause} WHERE {id_column} = %s RETURNING {returning_fields};"
    
    # 3. Collect the dictionary values and append the ID parameter at the end
    values = list(data.values())
    values.append(id_val)
    
    return query, values

def check_id_exists(table_name: str, id_val: int, db):
    query = f"SELECT id FROM {table_name} WHERE id = %s;"
    with db.cursor() as cur:
        cur.execute(query, (id_val,))
        existing_id = cur.fetchone()
        return existing_id is not None



from app.setting import settings

BASE_URL = settings.CERT_BASE_URL


def generate_certificate_code() -> str:
    """1. Generates a unique certificate code using UUID v4."""
    return uuid4().hex


def generate_verification_url(certificate_code: str) -> str:
    """2. Generates the verification public URL string based on the certificate code."""
    return f"{BASE_URL}/certificates/verify/{certificate_code}"


def generate_qr_image(url: str) -> BaseImage:
    """3. Generates a QR code image from a given URL and returns the PIL/Image object."""
    return qrcode.make(url)

def generate_img_path(course_id: int, user_id: int) -> str:
    """4. Returns the local file path for a QR code image (stored in uploads/qrcodes/)."""
    folder = os.path.join("uploads", "qrcodes")
    os.makedirs(folder, exist_ok=True)

    filename = f"{course_id}-{user_id}-{datetime.utcnow().strftime('%Y-%m-%d-%H')}.png"
    file_path = os.path.join(folder, filename)

    return file_path

def save_qr_image(img: BaseImage, path: str):
    img.save(path)


def delete_file_from_uploads(url: str | None):
    """Deletes a file from uploads/ (including subfolders) if the url points to a local upload."""
    if not url:
        return
    if "/uploads/" in url:
        # Extract everything after /uploads/ to support both flat and subfolder paths
        relative = url.split("/uploads/")[-1]
        file_path = os.path.join("uploads", relative)
        if os.path.exists(file_path):
            try:
                os.remove(file_path)
            except Exception as e:
                print(f"Failed to delete file {file_path}: {e}")

