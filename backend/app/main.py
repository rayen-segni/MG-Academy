from fastapi import FastAPI, UploadFile, File, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os
import shutil
import uuid
import re
from .routers import user, auth, course, enrollment, certificate, news, service
from .setting import settings


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Upload subfolders
UPLOAD_SUBFOLDERS = ["courses", "news", "certificates", "qrcodes", "services"]
for subfolder in UPLOAD_SUBFOLDERS:
    path = os.path.join("uploads", subfolder)
    os.makedirs(path, exist_ok=True)
    app.mount(f"/uploads/{subfolder}", StaticFiles(directory=path), name=f"uploads_{subfolder}")

app.include_router(auth.router)
app.include_router(user.router)
app.include_router(course.router)
app.include_router(enrollment.router)
app.include_router(certificate.router)
app.include_router(certificate.public_router)
app.include_router(news.router)
app.include_router(service.router)


@app.get("/v1")
def root():
    return {"message": "Welcome to the API v1!"}


ALLOWED_FOLDERS = {"courses", "news", "certificates", "services"}

@app.post("/v1/upload")
def upload_file(
    file: UploadFile = File(...),
    slug: str | None = None,
    folder: str = Query(default="courses", description="Target subfolder: courses | news | certificates"),
):
    if folder not in ALLOWED_FOLDERS:
        folder = "courses"

    target_dir = os.path.join("uploads", folder)
    os.makedirs(target_dir, exist_ok=True)

    file_ext = os.path.splitext(file.filename)[1]

    if slug:
        clean_slug = re.sub(r'[^a-z0-9\-]+', '', re.sub(r'[\s\_]+', '-', slug.lower()))
        clean_slug = re.sub(r'-+', '-', clean_slug).strip('-')
        unique_filename = f"{clean_slug}-{uuid.uuid4().hex}{file_ext}"
    else:
        unique_filename = f"{uuid.uuid4().hex}{file_ext}"

    file_path = os.path.join(target_dir, unique_filename)
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    return {"url": f"{settings.CERT_BASE_URL}/uploads/{folder}/{unique_filename}"}

