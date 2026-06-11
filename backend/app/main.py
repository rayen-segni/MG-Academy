from fastapi import FastAPI
from .routers import user

app = FastAPI()

app.include_router(user.router)

@app.get("/v1")
def root():
    return {"message": "Welcome to the API v1!"}







