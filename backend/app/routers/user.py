from fastapi import APIRouter, Depends, HTTPException, status, Response
from psycopg import Connection
from psycopg.errors import UniqueViolation
from app import oauth2
from .. import schemas, database, oauth2
from app.utils import check_id_exists, hash_password, build_update_query


router = APIRouter(
    prefix="/v1/user",
    tags=["Users"],
)


@router.get("/{id}", response_model=schemas.UserResponse)
def get_one_user(id: int,
                db: Connection = Depends(database.get_db),
                current_user: schemas.TokenData = Depends(oauth2.get_current_user)
                ):
    
    if id != current_user.user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only access your own user information")

    with db.cursor() as cur:
        query = """
                SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.is_active, r.name AS role 
                FROM users u
                INNER JOIN roles r ON u.role_id = r.id
                WHERE u.id = %s;
            """
        cur.execute(query, (id,))
        user : schemas.UserResponse | None = cur.fetchone()
        if user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        return user


@router.get("/", response_model=list[schemas.UserResponse])
def get_users(db: Connection = Depends(database.get_db),
            limit: int = 10, offset: int = 0, search: str | None = None,
            current_user: schemas.TokenData = Depends(oauth2.get_current_user)
            ):
    
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can access the list of users")

    with db.cursor() as cur:
        if search is not None:
            # 1. Use INNER JOIN to map role_id to r.name, aliased as 'role'
            query = """
                SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.is_active, r.name AS role 
                FROM users u
                INNER JOIN roles r ON u.role_id = r.id
                WHERE u.first_name ILIKE %s OR u.last_name ILIKE %s OR u.email ILIKE %s 
                LIMIT %s OFFSET %s;
            """
            search_str = f"%{search}%"
            cur.execute(query, (search_str, search_str, search_str, limit, offset))
        else:
            # 2. Replicated INNER JOIN for the default pagination view
            query = """
                SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.is_active, r.name AS role 
                FROM users u
                INNER JOIN roles r ON u.role_id = r.id
                LIMIT %s OFFSET %s;
            """
            cur.execute(query, (limit, offset))

        users = cur.fetchall()
    
    return users


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_user(user: schemas.UserCreate,
                db: Connection = Depends(database.get_db)):

    hashed_password = hash_password(user.password)
    user.password = hashed_password

    with db.cursor() as cur:
        try:
            query = """INSERT INTO users (first_name, last_name, email, phone, password)
                    VALUES (%s, %s, %s, %s, %s) RETURNING id;"""
            cur.execute(query, (user.first_name, user.last_name, user.email, user.phone, user.password))
            new_user = cur.fetchone()
            db.commit() # Commit changes if the insert succeeds
            return {"id" : new_user[0]}
            
        # 2. Catch the exact unique constraint violation error
        except UniqueViolation:
            db.rollback() 
            
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already exists."
            )


@router.post("/admin", status_code=status.HTTP_201_CREATED)
def create_user_admin(user: schemas.UserCreateAdmin,
                      db: Connection = Depends(database.get_db),
                      current_user: schemas.TokenData = Depends(oauth2.get_current_user)):
    
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="Only admins can create users directly")
    
    hashed_password = hash_password(user.password)
    user.password = hashed_password

    with db.cursor() as cur:
        try:
            query = """INSERT INTO users (first_name, last_name, email, phone, password, role_id)
                    VALUES (%s, %s, %s, %s, %s, %s) RETURNING id;"""
            cur.execute(query, (user.first_name, user.last_name, user.email, user.phone, user.password, user.role_id))
            new_user = cur.fetchone()
            db.commit()
            return {"id" : new_user[0]}
            
        except UniqueViolation:
            db.rollback() 
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already exists."
            )


@router.patch("/{id}", response_model=schemas.UserResponse)
def update_user(id: int,
                user_data: schemas.UserUpdate,
                db: Connection = Depends(database.get_db),
                current_user: schemas.TokenData = Depends(oauth2.get_current_user)
                ):

    # Check identity
    if current_user.user_id != id and current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="You can't perform update on other users")
    
    # Existing ID validation
    with db.cursor() as curr:
        curr.execute("SELECT id FROM users WHERE id = %s;", (id,))
        if curr.fetchone() is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                                detail="User Not Found")

    # Parsing into python dict and ignore none and unecessary fields
    update_dict = user_data.model_dump(exclude_unset=True)
    
    # Make sure that only the Admin can perform role update
    if update_dict.get("role_id") is not None:
        if current_user.role != "admin":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Only Admin can perform role update"
            )
    
    # Hash password if user provided it
    if update_dict.get("password") is not None:
        if current_user.user_id != id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                                detail="You can't perform password update on other users")
        update_dict["password"] = hash_password(update_dict["password"])

    if not update_dict:
        raise HTTPException(status_code=400, detail="No fields provided for update")
        
    # Call your utility function for the 'users' table
    query, values = build_update_query(
    table_name="users", 
    data=update_dict, 
    id_val=id,
    returning_fields="id, first_name, last_name, email, phone, is_active, (SELECT name FROM roles WHERE id = role_id) AS role"
)
    
    try:
        with db.cursor() as cur:
            cur.execute(query, values)
            updated_user = cur.fetchone()
            db.commit()
    # if the user want to change the email to existing email
    except UniqueViolation:
        db.rollback() # Best practice: roll back the broken transaction block
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Email already registered"
        )
        
    return updated_user


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(id: int,
                db: Connection = Depends(database.get_db),
                current_user: schemas.TokenData = Depends(oauth2.get_current_user),
                token: str = Depends(oauth2.oauth2_scheme)
                ):
    
    if id != current_user.user_id:
        if current_user.role != "admin":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                                detail="You can only delete your own user account")
    
    # Check if the deleted account is from admin and there's no admins in db
    if current_user.user_id == id and current_user.role == "admin":
        with db.cursor() as curr:
            curr.execute("SELECT id FROM users WHERE role_id = %s", (1,))
            if len(curr.fetchall()) <= 1:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                                    detail="There's no admins left in the database")
            

    with db.cursor() as cur:
        query = "DELETE FROM users WHERE id = %s;"
        cur.execute(query, (id,))
        deleted_rows = cur.rowcount
        db.commit()
        # If no rows were deleted, it means the user with the given ID does not exist
        if deleted_rows == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND,
                                detail=f"User with id {id} does not exist")
        
    # Perform token revocation if deleting self
    if id == current_user.user_id:
        oauth2.revoke_token(token, db)
        
    return None


