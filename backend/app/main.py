from fastapi import FastAPI, Depends, HTTPException
from psycopg import Connection
from app.database import get_db

app = FastAPI()

@app.get("/")
def root():
    return {"message": "Hello World !"}

@app.get("/version")
def version(db: Connection = Depends(get_db)):
    with db.cursor() as cur:
        cur.execute("SELECT * FROM alembic_version;")
        row = cur.fetchall()
        return {"version": row[0][0]}

