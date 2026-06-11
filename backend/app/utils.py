import bcrypt

def hash_password(plain_password: str) -> str:
    
    # 1. Convert the password string into a bytes object
    password_bytes = plain_password.encode('utf-8')
    
    # 2. Generate a secure salt and hash the bytes
    salt = bcrypt.gensalt()
    hashed_bytes = bcrypt.hashpw(password_bytes, salt)
    
    # 3. Decode back to a standard UTF-8 string to save safely in PostgreSQL
    generated_hash = hashed_bytes.decode('utf-8')
    return generated_hash

def verify_password(plain_password: str, hashed_password: str) -> bool:
    # Convert both incoming raw text and stored hash back to bytes for comparison
    password_bytes = plain_password.encode('utf-8')
    hashed_bytes = hashed_password.encode('utf-8')
    
    return bcrypt.checkpw(password_bytes, hashed_bytes)