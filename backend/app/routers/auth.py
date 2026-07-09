from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security.oauth2 import OAuth2PasswordRequestForm
from psycopg import Connection
from app import database
from .. import schemas, database, oauth2
from app.utils import hash_password, verify_password
from app.limiter import limiter


router = APIRouter(
    prefix="/v1/login",
    tags=["Authentication"],
)

@router.post("/", status_code=status.HTTP_200_OK, response_model=schemas.Token)
def login(request: Request,
            user_credentials: OAuth2PasswordRequestForm = Depends(),
            db: Connection = Depends(database.get_db)):
    
    # Extract client IP
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        client_ip = forwarded_for.split(",")[0].strip()
    else:
        client_ip = request.client.host if request.client else "127.0.0.1"

    # Check rate limit
    is_allowed, retry_after = limiter.check_rate_limit(client_ip)
    if not is_allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "message": "Too many login attempts. Please try again later.",
                "retry_after": retry_after
            },
            headers={"Retry-After": str(retry_after)}
        )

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
        refresh_token = oauth2.create_refresh_token(data={"user_id": user.id, "role": user.role})

        # Reset rate limiter on successful login
        limiter.reset_attempts(client_ip)

        return {"access_token": access_token, "refresh_token": refresh_token, "token_type": "bearer"}


@router.post("/refresh", response_model=schemas.Token)
def refresh(
    refresh_request: schemas.TokenRefreshRequest,
    db: Connection = Depends(database.get_db)
):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    # Check if the refresh token is revoked
    if oauth2.is_token_revoked(refresh_request.refresh_token, db):
        raise credentials_exception
        
    # Verify the refresh token
    token_data = oauth2.verify_refresh_token(refresh_request.refresh_token, credentials_exception)
    
    # Check user existence and status in the DB
    query = """
    SELECT u.id, u.is_active, r.name role
    FROM users u
    INNER JOIN roles r ON r.id = u.role_id
    WHERE u.id = %s;
    """
    with db.cursor() as cur:
        cur.execute(query, (token_data.user_id,))
        user = cur.fetchone()
        if user is None:
            raise credentials_exception
        if not user.is_active:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="User is not active")
        
        # Generate new pair
        new_access_token = oauth2.create_access_token(data={"user_id": user.id, "role": user.role})
        new_refresh_token = oauth2.create_refresh_token(data={"user_id": user.id, "role": user.role})
        
    # Revoke old refresh token for rotation
    oauth2.revoke_token(refresh_request.refresh_token, db)
    
    return {"access_token": new_access_token, "refresh_token": new_refresh_token, "token_type": "bearer"}


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    logout_request: schemas.LogoutRequest,
    db: Connection = Depends(database.get_db),
    current_user: schemas.TokenData = Depends(oauth2.get_current_user),
    token: str = Depends(oauth2.oauth2_scheme)
):
    # Blacklist both access token and refresh token
    oauth2.revoke_token(token, db)
    oauth2.revoke_token(logout_request.refresh_token, db)
    return