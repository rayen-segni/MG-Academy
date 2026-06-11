from fastapi import APIRouter, Depends, HTTPException, status
from psycopg import Connection

from app import oauth2
from .. import schemas, database, oauth2
from app.utils import hash_password 


router = APIRouter(
    prefix="/v1/user",
    tags=["users"],
)


@router.get("/{id}", response_model=schemas.UserResponse)
def get_one_user(id: int,
                db: Connection = Depends(database.get_db),
                current_user: schemas.TokenData = Depends(oauth2.get_current_user)
                ):
    if id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only access your own user information")

    with db.cursor() as cur:
        cur.execute("SELECT * FROM users WHERE id = %s;", (id,))
        user : schemas.UserResponse | None = cur.fetchone()
        if user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        return {"result": user}


@router.get("/", response_model=list[schemas.UserResponse])
def get_users(db: Connection = Depends(database.get_db),
            limit: int = 10, offset: int = 0, search: str | None = None,
            current_user: schemas.TokenData = Depends(oauth2.get_current_user)
            ):
    if current_user.role != "admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only admins can access the list of users")

    with db.cursor() as cur:
        if search is not None:
            query = "SELECT * FROM users WHERE first_name ILIKE %s OR last_name ILIKE %s OR email ILIKE %s LIMIT %s OFFSET %s;"
            search_str = f"%{search}%"
            cur.execute(query, (search_str, search_str, search_str, limit, offset))
        else:
            query = "SELECT * FROM users LIMIT %s OFFSET %s;"
            cur.execute(query, (limit, offset))

        users = cur.fetchall()
    
    return {"result": users}


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_user(user: schemas.UserCreate,
                db: Connection = Depends(database.get_db)):
    
    # Check if a user with the same email already exists
    query = "SELECT id FROM users WHERE email = %s;"
    with db.cursor() as cur:
        cur.execute(query, (user.email,))
        existing_user = cur.fetchone()
        if existing_user is not None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"User with email {user.email} already exists")
    
    # Hash the password before storing it in the database
    hashed_password = hash_password(user.password)
    user.password = hashed_password


    with db.cursor() as cur:
        cur.execute(
            "INSERT INTO users (first_name, last_name, email, password) VALUES (%s, %s, %s, %s) RETURNING id;",
            (user.first_name, user.last_name, user.email, user.password)
        )

        new_user_id = cur.fetchone().id
        db.commit()
        return {"id": new_user_id}


@router.put("/{id}")
def update_user(id: int,
                user_data: schemas.UserUpdate,
                db: Connection = Depends(database.get_db),
                current_user: schemas.TokenData = Depends(oauth2.get_current_user)
                ):
    query = "SELECT * FROM users WHERE id = %s;"
    with db.cursor() as cur:
        cur.execute(query, (id,))
        existing_user = cur.fetchone()
        if existing_user is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"User with id {id} does not exist")


    if id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="You can only update your own user information")

    # 1. Extract ONLY the fields the user explicitly sent in the request payload.
    # If they only sent {"first_name": "Rayen"}, update_dict will be exactly: {"first_name": "Rayen"}
    update_dict = user_data.model_dump(exclude_unset=True)
    # Safety check: if they sent an empty JSON {}, don't do unnecessary DB work
    if not update_dict:
        raise HTTPException(status_code=400, detail="No fields provided for update")
        
    # 2. Dynamically construct the SET clause of your SQL query.
    # This loops through the keys and joins them: "first_name = %s, email = %s"
    set_clause = ", ".join([f"{key} = %s" for key in update_dict.keys()])
    
    # 3. Extract the corresponding values in the exact same order
    values = list(update_dict.values())
    values.append(id) # Append the ID so it fills the WHERE id = %s parameter
    
    # 4. Assemble the final query string dynamically
    query = f"UPDATE users SET {set_clause} WHERE id = %s;"
    
    with db.cursor() as cur:
        cur.execute(query, values)
        db.commit()
    return {"result": "User updated successfully"}


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(id: int,
                db: Connection = Depends(database.get_db),
                current_user: schemas.TokenData = Depends(oauth2.get_current_user)
                ):
    
    if id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="You can only delete your own user account")
    
    query = "DELETE FROM users WHERE id = %s;"
    with db.cursor() as cur:
        cur.execute(query, (id,))
        deleted_rows = cur.rowcount
        db.commit()
        # If no rows were deleted, it means the user with the given ID does not exist
        if deleted_rows == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"User with id {id} does not exist")
        
    return {"result": "User deleted successfully"}


