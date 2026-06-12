from fastapi import APIRouter, Depends, HTTPException, status
from psycopg import Connection
from app import oauth2, database, schemas


router = APIRouter(
    prefix="/v1/course",
    tags=["Courses"],
)

