from jose import JWTError, jwt
from datetime import datetime, timedelta
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from psycopg import Connection
from .database import get_db
from .setting import settings
from . import schemas

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/v1/login/")

SECRET_KEY = settings.SECRET_KEY
ALGORITHM = settings.ALGORITHM
EXPIRE_MINUTES = settings.ACCESS_TOKEN_EXPIRE_MINUTES
REFRESH_EXPIRE_MINUTES = settings.REFRESH_TOKEN_EXPIRE_MINUTES

def create_access_token(data: dict):
    to_encode = data.copy() 

    expire = datetime.utcnow() + timedelta(minutes=EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "type": "access"})

    token = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

    return token


def create_refresh_token(data: dict):
    to_encode = data.copy()

    expire = datetime.utcnow() + timedelta(minutes=REFRESH_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "type": "refresh"})

    token = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

    return token


def verify_access_token(token: str, credentials_exception):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        role: str = payload.get("role")
        token_type: str = payload.get("type")

        if user_id is None or role is None or token_type != "access":
            raise credentials_exception
        
        token_data = schemas.TokenData(user_id=int(user_id), role=role)
    except (JWTError, ValueError):
        raise credentials_exception
    
    return token_data


def verify_refresh_token(token: str, credentials_exception):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        role: str = payload.get("role")
        token_type: str = payload.get("type")

        if user_id is None or role is None or token_type != "refresh":
            raise credentials_exception
        
        token_data = schemas.TokenData(user_id=int(user_id), role=role)
    except (JWTError, ValueError):
        raise credentials_exception
    
    return token_data


def is_token_revoked(token: str, db: Connection) -> bool:
    query = "SELECT 1 FROM revoked_tokens WHERE token = %s LIMIT 1;"
    with db.cursor() as cur:
        cur.execute(query, (token,))
        return cur.fetchone() is not None


def revoke_token(token: str, db: Connection):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        exp = payload.get("exp")
        expires_at = datetime.utcfromtimestamp(exp)
    except JWTError:
        expires_at = datetime.utcnow()
    
    query = """
    INSERT INTO revoked_tokens (token, expires_at)
    VALUES (%s, %s)
    ON CONFLICT (token) DO NOTHING;
    """
    with db.cursor() as cur:
        cur.execute(query, (token, expires_at))
        db.commit()


def get_current_user(token: str = Depends(oauth2_scheme), db: Connection = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if is_token_revoked(token, db):
        raise credentials_exception

    token_data = verify_access_token(token, credentials_exception)

    with db.cursor() as cur:
        cur.execute("SELECT is_active FROM users WHERE id = %s;", (token_data.user_id,))
        user = cur.fetchone()
        if user is None or not user.is_active:
            raise credentials_exception

    return token_data