from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security.oauth2 import OAuth2PasswordRequestForm
from psycopg import Connection
from app import database
from .. import schemas, database, oauth2
from app.utils import hash_password, verify_password


router = APIRouter(
    prefix="/v1/login",
    tags=["Authentication"],
)

@router.post("/", status_code=status.HTTP_200_OK)
def login(user_credentials: OAuth2PasswordRequestForm = Depends(),
            db: Connection = Depends(database.get_db)):
    
    query = """SELECT u.id id, u.password password, u.is_active, r.name role
    FROM users u 
    INNER JOIN roles r ON r.id = u.role_id 
    WHERE email = %s;
    """
    with db.cursor() as cur:
        cur.execute(query, (user_credentials.username,))
        user = cur.fetchone()
        if user is None:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid Credentials")
        
        # Verify the provided password against the stored hashed password
        if not verify_password(user_credentials.password, user.password):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid Credentials")
        
        if not user.is_active:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User is not active")
        

        access_token = oauth2.create_access_token(data={"user_id": user.id, "role": user.role})

        return {"access_token": access_token, "token_type": "bearer"}