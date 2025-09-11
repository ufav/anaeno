"""
Роутер для работы с журналом активности
"""

from typing import Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import UserModel, ActivityLogModel, ActionType, ResourceType
from ..schemas import ActivityLogResponse, ActivityLogListResponse
from .auth import get_current_user
from ..activity_logger import ActivityLogger

router = APIRouter(tags=["activity_logs"])


@router.get("/activity-logs", response_model=ActivityLogListResponse)
def get_activity_logs(
    page: int = Query(1, ge=1, description="Номер страницы"),
    page_size: int = Query(50, ge=1, le=100, description="Размер страницы"),
    user_id: Optional[UUID] = Query(None, description="Фильтр по пользователю"),
    resource_type: Optional[ResourceType] = Query(None, description="Фильтр по типу ресурса"),
    action_type: Optional[ActionType] = Query(None, description="Фильтр по типу действия"),
    resource_id: Optional[UUID] = Query(None, description="Фильтр по ID ресурса"),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить журнал активности с фильтрацией"""
    
    # Получаем журнал активности
    activities, total = ActivityLogger.get_activity_logs(
        db=db,
        user_id=user_id,
        resource_type=resource_type,
        action_type=action_type,
        resource_id=resource_id,
        page=page,
        page_size=page_size
    )
    
    # Преобразуем в ответы с информацией о пользователе
    activity_responses = []
    for activity in activities:
        # Получаем информацию о пользователе
        user = db.query(UserModel).filter(UserModel.id == activity.user_id).first()
        username = user.username if user else "Неизвестный пользователь"
        
        activity_responses.append(ActivityLogResponse(
            id=activity.id,
            user_id=activity.user_id,
            username=username,
            action_type=activity.action_type,
            resource_type=activity.resource_type,
            resource_id=activity.resource_id,
            resource_name=activity.resource_name,
            description=activity.description,
            details=activity.details,
            ip_address=activity.ip_address,
            created_at=activity.created_at
        ))
    
    return ActivityLogListResponse(
        activities=activity_responses,
        total=total,
        page=page,
        page_size=page_size
    )


@router.get("/activity-logs/my", response_model=ActivityLogListResponse)
def get_my_activity_logs(
    page: int = Query(1, ge=1, description="Номер страницы"),
    page_size: int = Query(50, ge=1, le=100, description="Размер страницы"),
    resource_type: Optional[ResourceType] = Query(None, description="Фильтр по типу ресурса"),
    action_type: Optional[ActionType] = Query(None, description="Фильтр по типу действия"),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить журнал активности текущего пользователя"""
    
    # Получаем журнал активности только для текущего пользователя
    activities, total = ActivityLogger.get_activity_logs(
        db=db,
        user_id=current_user.id,
        resource_type=resource_type,
        action_type=action_type,
        page=page,
        page_size=page_size
    )
    
    # Преобразуем в ответы
    activity_responses = []
    for activity in activities:
        activity_responses.append(ActivityLogResponse(
            id=activity.id,
            user_id=activity.user_id,
            username=current_user.username,
            action_type=activity.action_type,
            resource_type=activity.resource_type,
            resource_id=activity.resource_id,
            resource_name=activity.resource_name,
            description=activity.description,
            details=activity.details,
            ip_address=activity.ip_address,
            created_at=activity.created_at
        ))
    
    return ActivityLogListResponse(
        activities=activity_responses,
        total=total,
        page=page,
        page_size=page_size
    )


@router.get("/activity-logs/summary")
def get_activity_summary(
    days: int = Query(30, ge=1, le=365, description="Количество дней для анализа"),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить сводку активности пользователя"""
    
    summary = ActivityLogger.get_user_activity_summary(
        db=db,
        user_id=current_user.id,
        days=days
    )
    
    return summary


@router.get("/activity-logs/resource/{resource_type}/{resource_id}", response_model=ActivityLogListResponse)
def get_resource_activity_logs(
    resource_type: ResourceType,
    resource_id: UUID,
    page: int = Query(1, ge=1, description="Номер страницы"),
    page_size: int = Query(50, ge=1, le=100, description="Размер страницы"),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить журнал активности для конкретного ресурса"""
    
    # Получаем журнал активности для ресурса
    activities, total = ActivityLogger.get_activity_logs(
        db=db,
        resource_type=resource_type,
        resource_id=resource_id,
        page=page,
        page_size=page_size
    )
    
    # Преобразуем в ответы с информацией о пользователе
    activity_responses = []
    for activity in activities:
        # Получаем информацию о пользователе
        user = db.query(UserModel).filter(UserModel.id == activity.user_id).first()
        username = user.username if user else "Неизвестный пользователь"
        
        activity_responses.append(ActivityLogResponse(
            id=activity.id,
            user_id=activity.user_id,
            username=username,
            action_type=activity.action_type,
            resource_type=activity.resource_type,
            resource_id=activity.resource_id,
            resource_name=activity.resource_name,
            description=activity.description,
            details=activity.details,
            ip_address=activity.ip_address,
            created_at=activity.created_at
        ))
    
    return ActivityLogListResponse(
        activities=activity_responses,
        total=total,
        page=page,
        page_size=page_size
    )
