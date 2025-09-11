"""
Роутер для управления правами доступа
"""
from typing import List, Optional
from uuid import UUID
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import UserModel, PermissionLevel, ResourceType
from ..schemas import (
    PermissionCreate, PermissionUpdate, PermissionResponse, 
    UserPermissionResponse
)
from .auth import get_current_user
from ..permissions import (
    get_user_permission, check_permission, can_manage_permissions,
    get_resource_users_with_permissions, grant_permission, revoke_permission
)

router = APIRouter(prefix="/permissions", tags=["permissions"])

@router.get("/{resource_type}/{resource_id}/users", response_model=List[UserPermissionResponse])
def get_resource_permissions(
    resource_type: ResourceType,
    resource_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить список пользователей с правами доступа к ресурсу"""
    # Проверяем, есть ли у пользователя право на управление правами
    if not can_manage_permissions(db, current_user.id, resource_type, resource_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="У вас нет прав на просмотр прав доступа к этому ресурсу"
        )
    
    users_with_permissions = get_resource_users_with_permissions(db, resource_type, resource_id)
    return users_with_permissions

@router.post("/grant", response_model=PermissionResponse)
def grant_resource_permission(
    permission_data: PermissionCreate,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Предоставить права доступа пользователю"""
    # Проверяем, есть ли у пользователя право на управление правами
    if not can_manage_permissions(db, current_user.id, permission_data.resource_type, permission_data.resource_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="У вас нет прав на управление правами доступа к этому ресурсу"
        )
    
    # Проверяем, что пользователь существует
    target_user = db.query(UserModel).filter(UserModel.id == permission_data.user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Пользователь не найден"
        )
    
    # Предоставляем права
    permission = grant_permission(
        db=db,
        user_id=permission_data.user_id,
        resource_type=permission_data.resource_type,
        resource_id=permission_data.resource_id,
        permission_level=permission_data.permission_level,
        granted_by_user_id=current_user.id,
        expires_at=permission_data.expires_at
    )
    
    return permission

@router.put("/{permission_id}", response_model=PermissionResponse)
def update_permission(
    permission_id: UUID,
    permission_update: PermissionUpdate,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Обновить права доступа"""
    from ..models import PermissionModel
    
    # Находим право доступа
    permission = db.query(PermissionModel).filter(PermissionModel.id == permission_id).first()
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Право доступа не найдено"
        )
    
    # Проверяем, есть ли у пользователя право на управление правами
    if not can_manage_permissions(db, current_user.id, permission.resource_type, permission.resource_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="У вас нет прав на управление правами доступа к этому ресурсу"
        )
    
    # Обновляем права
    permission.permission_level = permission_update.permission_level
    permission.expires_at = permission_update.expires_at
    db.commit()
    
    return permission

@router.delete("/{permission_id}")
def revoke_permission_by_id(
    permission_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Отозвать права доступа по ID"""
    from ..models import PermissionModel
    
    # Находим право доступа
    permission = db.query(PermissionModel).filter(PermissionModel.id == permission_id).first()
    if not permission:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Право доступа не найдено"
        )
    
    # Проверяем, есть ли у пользователя право на управление правами
    if not can_manage_permissions(db, current_user.id, permission.resource_type, permission.resource_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="У вас нет прав на управление правами доступа к этому ресурсу"
        )
    
    # Отзываем права
    db.delete(permission)
    db.commit()
    
    return {"message": "Права доступа отозваны"}

@router.delete("/{resource_type}/{resource_id}/users/{user_id}")
def revoke_user_permission(
    resource_type: ResourceType,
    resource_id: UUID,
    user_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Отозвать права доступа у пользователя"""
    # Проверяем, есть ли у пользователя право на управление правами
    if not can_manage_permissions(db, current_user.id, resource_type, resource_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="У вас нет прав на управление правами доступа к этому ресурсу"
        )
    
    # Отзываем права
    success = revoke_permission(db, user_id, resource_type, resource_id)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Права доступа не найдены"
        )
    
    return {"message": "Права доступа отозваны"}

@router.get("/check/{resource_type}/{resource_id}")
def check_user_permission(
    resource_type: ResourceType,
    resource_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Проверить права доступа текущего пользователя к ресурсу"""
    permission_level = get_user_permission(db, current_user.id, resource_type, resource_id)
    
    return {
        "user_id": current_user.id,
        "resource_type": resource_type,
        "resource_id": resource_id,
        "permission_level": permission_level,
        "can_read": check_permission(db, current_user.id, resource_type, resource_id, PermissionLevel.VIEWER),
        "can_write": check_permission(db, current_user.id, resource_type, resource_id, PermissionLevel.EDITOR),
        "can_delete": check_permission(db, current_user.id, resource_type, resource_id, PermissionLevel.EDITOR),
        "can_manage_permissions": check_permission(db, current_user.id, resource_type, resource_id, PermissionLevel.OWNER)
    }
