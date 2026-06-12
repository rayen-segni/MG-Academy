from fastapi import APIRouter, Depends, HTTPException, status
from psycopg import Connection
from psycopg.errors import UniqueViolation

from app import oauth2, database, schemas
from app.utils import build_update_query


router = APIRouter(
    prefix="/v1/enrollment",
    tags=["Course Enrollment"],
)

