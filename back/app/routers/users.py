from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import UserModel
from ..schemas import UserResponse

router = APIRouter(tags=["users"])

@router.get("/users/by-email/{email}", response_model=UserResponse)
def get_user_by_email(email: str, db: Session = Depends(get_db)):
    """Получить пользователя по email."""
    user = db.query(UserModel).filter(UserModel.email == email).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Пользователь с таким email не найден"
        )
    return user

@router.get("/users/search", response_model=list[UserResponse])
def search_users(query: str, limit: int = 10, db: Session = Depends(get_db)):
    """Поиск пользователей по email или username."""
    if len(query) < 2:
        return []
    
    users = db.query(UserModel).filter(
        (UserModel.email.ilike(f"%{query}%")) | 
        (UserModel.username.ilike(f"%{query}%"))
    ).limit(limit).all()
    
    return users
