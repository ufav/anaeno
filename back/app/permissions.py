"""
Утилиты для работы с правами доступа
"""
from typing import Optional, List
from uuid import UUID
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_

from .models import (
    UserModel, ProjectModel, DirectoryModel, FileModel, 
    PermissionModel, PermissionLevel, ResourceType
)

def get_user_permission(
    db: Session, 
    user_id: UUID, 
    resource_type: ResourceType, 
    resource_id: UUID
) -> Optional[PermissionLevel]:
    """
    Получить уровень доступа пользователя к ресурсу
    """
    # Сначала проверяем прямые права
    permission = db.query(PermissionModel).filter(
        and_(
            PermissionModel.user_id == user_id,
            PermissionModel.resource_type == resource_type,
            PermissionModel.resource_id == resource_id,
            or_(
                PermissionModel.expires_at.is_(None),
                PermissionModel.expires_at > datetime.now(timezone.utc)
            )
        )
    ).first()
    
    if permission:
        return permission.permission_level
    
    # Если прямых прав нет, проверяем наследование от родительских ресурсов
    if resource_type == ResourceType.FILE:
        # Для файла проверяем права на папку и проект
        file_record = db.query(FileModel).filter(FileModel.id == resource_id).first()
        if file_record:
            # Проверяем права на папку
            if file_record.directory_id:
                folder_permission = get_user_permission(
                    db, user_id, ResourceType.DIRECTORY, file_record.directory_id
                )
                if folder_permission:
                    return folder_permission
            
            # Проверяем права на проект
            project_permission = get_user_permission(
                db, user_id, ResourceType.PROJECT, file_record.project_id
            )
            if project_permission:
                return project_permission
    
    elif resource_type == ResourceType.DIRECTORY:
        # Для папки проверяем права на проект
        directory_record = db.query(DirectoryModel).filter(DirectoryModel.id == resource_id).first()
        if directory_record:
            project_permission = get_user_permission(
                db, user_id, ResourceType.PROJECT, directory_record.project_id
            )
            if project_permission:
                return project_permission
    
    return PermissionLevel.NO_ACCESS

def check_permission(
    db: Session,
    user_id: UUID,
    resource_type: ResourceType,
    resource_id: UUID,
    required_level: PermissionLevel
) -> bool:
    """
    Проверить, есть ли у пользователя необходимый уровень доступа
    """
    user_permission = get_user_permission(db, user_id, resource_type, resource_id)
    
    # Определяем иерархию прав
    permission_hierarchy = {
        PermissionLevel.NO_ACCESS: 0,
        PermissionLevel.VIEWER: 1,
        PermissionLevel.EDITOR: 2,
        PermissionLevel.OWNER: 3
    }
    
    user_level = permission_hierarchy.get(user_permission, 0)
    required_level_value = permission_hierarchy.get(required_level, 0)
    
    return user_level >= required_level_value

def can_read(db: Session, user_id: UUID, resource_type: ResourceType, resource_id: UUID) -> bool:
    """Проверить право на чтение"""
    return check_permission(db, user_id, resource_type, resource_id, PermissionLevel.VIEWER)

def can_write(db: Session, user_id: UUID, resource_type: ResourceType, resource_id: UUID) -> bool:
    """Проверить право на запись"""
    return check_permission(db, user_id, resource_type, resource_id, PermissionLevel.EDITOR)

def can_delete(db: Session, user_id: UUID, resource_type: ResourceType, resource_id: UUID) -> bool:
    """Проверить право на удаление"""
    return check_permission(db, user_id, resource_type, resource_id, PermissionLevel.EDITOR)

def can_manage_permissions(db: Session, user_id: UUID, resource_type: ResourceType, resource_id: UUID) -> bool:
    """Проверить право на управление правами доступа"""
    return check_permission(db, user_id, resource_type, resource_id, PermissionLevel.OWNER)

def get_resource_users_with_permissions(
    db: Session,
    resource_type: ResourceType,
    resource_id: UUID
) -> List[dict]:
    """
    Получить список пользователей с их правами доступа к ресурсу
    """
    permissions = db.query(PermissionModel, UserModel).join(
        UserModel, PermissionModel.user_id == UserModel.id
    ).filter(
        and_(
            PermissionModel.resource_type == resource_type,
            PermissionModel.resource_id == resource_id,
            or_(
                PermissionModel.expires_at.is_(None),
                PermissionModel.expires_at > datetime.now(timezone.utc)
            )
        )
    ).all()
    
    result = []
    for permission, user in permissions:
        result.append({
            "user_id": user.id,
            "username": user.username,
            "email": user.email,
            "permission_level": permission.permission_level,
            "granted_at": permission.granted_at,
            "expires_at": permission.expires_at
        })
    
    return result

def grant_permission(
    db: Session,
    user_id: UUID,
    resource_type: ResourceType,
    resource_id: UUID,
    permission_level: PermissionLevel,
    granted_by_user_id: UUID,
    expires_at: Optional[datetime] = None
) -> PermissionModel:
    """
    Предоставить права доступа пользователю
    """
    # Проверяем, есть ли уже права у этого пользователя
    existing_permission = db.query(PermissionModel).filter(
        and_(
            PermissionModel.user_id == user_id,
            PermissionModel.resource_type == resource_type,
            PermissionModel.resource_id == resource_id
        )
    ).first()
    
    if existing_permission:
        # Обновляем существующие права
        existing_permission.permission_level = permission_level
        existing_permission.granted_by_user_id = granted_by_user_id
        existing_permission.expires_at = expires_at
        db.commit()
        return existing_permission
    else:
        # Создаем новые права
        new_permission = PermissionModel(
            user_id=user_id,
            resource_type=resource_type,
            resource_id=resource_id,
            permission_level=permission_level,
            granted_by_user_id=granted_by_user_id,
            expires_at=expires_at
        )
        db.add(new_permission)
        db.commit()
        return new_permission

def revoke_permission(
    db: Session,
    user_id: UUID,
    resource_type: ResourceType,
    resource_id: UUID
) -> bool:
    """
    Отозвать права доступа у пользователя
    """
    permission = db.query(PermissionModel).filter(
        and_(
            PermissionModel.user_id == user_id,
            PermissionModel.resource_type == resource_type,
            PermissionModel.resource_id == resource_id
        )
    ).first()
    
    if permission:
        db.delete(permission)
        db.commit()
        return True
    
    return False

def get_user_accessible_projects(db: Session, user_id: str) -> list:
    """Получить все проекты, к которым у пользователя есть доступ"""
    from .models import ProjectModel
    from sqlalchemy import or_
    
    # Получаем все права доступа пользователя к проектам
    permissions = db.query(PermissionModel).filter(
        PermissionModel.user_id == user_id,
        PermissionModel.resource_type == ResourceType.PROJECT,
        PermissionModel.permission_level != PermissionLevel.NO_ACCESS,
        or_(
            PermissionModel.expires_at.is_(None),
            PermissionModel.expires_at > datetime.now(timezone.utc)
        )
    ).all()
    
    # Получаем ID проектов с доступом
    accessible_project_ids = [p.resource_id for p in permissions]
    
    # Получаем проекты, к которым есть доступ, плюс проекты, созданные пользователем
    projects = db.query(ProjectModel).filter(
        or_(
            ProjectModel.id.in_(accessible_project_ids),
            ProjectModel.created_by_user_id == user_id
        )
    ).all()
    
    return projects
