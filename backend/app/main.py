from fastapi import FastAPI
from .routers import user, auth, course, enrollment, certificate


app = FastAPI()

app.include_router(auth.router)
app.include_router(user.router)
app.include_router(course.router)
app.include_router(enrollment.router)
app.include_router(certificate.router)


@app.get("/v1")
def root():
    return {"message": "Welcome to the API v1!"}







