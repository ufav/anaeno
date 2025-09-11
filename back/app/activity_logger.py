"""
Сервис для логирования активности пользователей
"""

import json
from typing import Optional, Dict, Any
from sqlalchemy.orm import Session
from uuid import UUID

from .models import ActivityLogModel, UserModel, ActionType, ResourceType


class ActivityLogger:
    """Класс для логирования активности пользователей"""
    
    @staticmethod
    def log_activity(
        db: Session,
        user_id: UUID,
        action_type: ActionType,
        resource_type: ResourceType,
        resource_id: UUID,
        resource_name: str,
        description: Optional[str] = None,
        details: Optional[Dict[str, Any]] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ) -> ActivityLogModel:
        """
        Записать активность пользователя в журнал
        
        Args:
            db: Сессия базы данных
            user_id: ID пользователя
            action_type: Тип действия
            resource_type: Тип ресурса
            resource_id: ID ресурса
            resource_name: Название ресурса
            description: Описание действия
            details: Дополнительные детали (словарь)
            ip_address: IP адрес пользователя
            user_agent: User Agent браузера
            
        Returns:
            ActivityLogModel: Созданная запись в журнале
        """
        # Преобразуем details в JSON строку, если это словарь
        details_json = None
        if details:
            details_json = json.dumps(details, ensure_ascii=False)
        
        # Создаем запись в журнале
        activity_log = ActivityLogModel(
            user_id=user_id,
            action_type=action_type,
            resource_type=resource_type,
            resource_id=resource_id,
            resource_name=resource_name,
            description=description,
            details=details_json,
            ip_address=ip_address,
            user_agent=user_agent
        )
        
        db.add(activity_log)
        db.commit()
        db.refresh(activity_log)
        
        return activity_log
    
    @staticmethod
    def get_activity_logs(
        db: Session,
        user_id: Optional[UUID] = None,
        resource_type: Optional[ResourceType] = None,
        action_type: Optional[ActionType] = None,
        resource_id: Optional[UUID] = None,
        page: int = 1,
        page_size: int = 50
    ) -> tuple[list[ActivityLogModel], int]:
        """
        Получить журнал активности с фильтрацией
        
        Args:
            db: Сессия базы данных
            user_id: Фильтр по пользователю
            resource_type: Фильтр по типу ресурса
            action_type: Фильтр по типу действия
            resource_id: Фильтр по ID ресурса
            page: Номер страницы (начиная с 1)
            page_size: Размер страницы
            
        Returns:
            tuple: (список записей, общее количество)
        """
        query = db.query(ActivityLogModel).join(UserModel)
        
        # Применяем фильтры
        if user_id:
            query = query.filter(ActivityLogModel.user_id == user_id)
        if resource_type:
            query = query.filter(ActivityLogModel.resource_type == resource_type)
        if action_type:
            query = query.filter(ActivityLogModel.action_type == action_type)
        if resource_id:
            query = query.filter(ActivityLogModel.resource_id == resource_id)
        
        # Получаем общее количество
        total = query.count()
        
        # Применяем пагинацию
        offset = (page - 1) * page_size
        activities = query.order_by(ActivityLogModel.created_at.desc()).offset(offset).limit(page_size).all()
        
        return activities, total
    
    @staticmethod
    def get_user_activity_summary(
        db: Session,
        user_id: UUID,
        days: int = 30
    ) -> Dict[str, Any]:
        """
        Получить сводку активности пользователя за указанный период
        
        Args:
            db: Сессия базы данных
            user_id: ID пользователя
            days: Количество дней для анализа
            
        Returns:
            Dict: Сводка активности
        """
        from datetime import datetime, timedelta, timezone
        
        # Вычисляем дату начала периода
        start_date = datetime.now(timezone.utc) - timedelta(days=days)
        
        # Получаем все активности пользователя за период
        activities = db.query(ActivityLogModel).filter(
            ActivityLogModel.user_id == user_id,
            ActivityLogModel.created_at >= start_date
        ).all()
        
        # Группируем по типам действий
        action_counts = {}
        resource_counts = {}
        
        for activity in activities:
            action_type = activity.action_type.value
            resource_type = activity.resource_type.value
            
            action_counts[action_type] = action_counts.get(action_type, 0) + 1
            resource_counts[resource_type] = resource_counts.get(resource_type, 0) + 1
        
        return {
            "total_activities": len(activities),
            "period_days": days,
            "action_breakdown": action_counts,
            "resource_breakdown": resource_counts,
            "most_active_day": max(activities, key=lambda x: x.created_at).created_at if activities else None
        }


# Удобные функции для быстрого логирования
def log_file_upload(db: Session, user_id: UUID, file_id: UUID, file_name: str, **kwargs):
    """Логировать загрузку файла"""
    return ActivityLogger.log_activity(
        db=db,
        user_id=user_id,
        action_type=ActionType.FILE_UPLOAD,
        resource_type=ResourceType.FILE,
        resource_id=file_id,
        resource_name=file_name,
        description=f"Загружен файл {file_name}",
        **kwargs
    )

def log_file_download(db: Session, user_id: UUID, file_id: UUID, file_name: str, **kwargs):
    """Логировать скачивание файла"""
    return ActivityLogger.log_activity(
        db=db,
        user_id=user_id,
        action_type=ActionType.FILE_DOWNLOAD,
        resource_type=ResourceType.FILE,
        resource_id=file_id,
        resource_name=file_name,
        description=f"Скачан файл {file_name}",
        **kwargs
    )

def log_file_delete(db: Session, user_id: UUID, file_id: UUID, file_name: str, **kwargs):
    """Логировать удаление файла"""
    return ActivityLogger.log_activity(
        db=db,
        user_id=user_id,
        action_type=ActionType.FILE_DELETE,
        resource_type=ResourceType.FILE,
        resource_id=file_id,
        resource_name=file_name,
        description=f"Удален файл {file_name}",
        **kwargs
    )

def log_project_create(db: Session, user_id: UUID, project_id: UUID, project_name: str, **kwargs):
    """Логировать создание проекта"""
    return ActivityLogger.log_activity(
        db=db,
        user_id=user_id,
        action_type=ActionType.PROJECT_CREATE,
        resource_type=ResourceType.PROJECT,
        resource_id=project_id,
        resource_name=project_name,
        description=f"Создан проект {project_name}",
        **kwargs
    )

def log_file_metadata_update(db: Session, user_id: UUID, file_id: UUID, file_name: str, **kwargs):
    """Логировать обновление метаданных файла"""
    return ActivityLogger.log_activity(
        db=db,
        user_id=user_id,
        action_type=ActionType.FILE_METADATA_UPDATE,
        resource_type=ResourceType.FILE,
        resource_id=file_id,
        resource_name=file_name,
        description=f"Обновлены метаданные файла {file_name}",
        **kwargs
    )

def log_user_login(db: Session, user_id: UUID, username: str, **kwargs):
    """Логировать вход пользователя"""
    return ActivityLogger.log_activity(
        db=db,
        user_id=user_id,
        action_type=ActionType.USER_LOGIN,
        resource_type=ResourceType.PROJECT,  # Для системных действий используем PROJECT
        resource_id=user_id,  # Используем user_id как resource_id
        resource_name=username,
        description=f"Пользователь {username} вошел в систему",
        **kwargs
    )
