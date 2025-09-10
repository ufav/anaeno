from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_
from uuid import UUID
from typing import Optional, List
from datetime import datetime

from ..database import get_db
from ..models import FileModel, ProjectModel, DirectoryModel, UserModel
from ..schemas import FileResponse, ProjectResponse, DirectoryResponse
from .auth import get_current_user

router = APIRouter()

@router.get("/search", response_model=dict)
def search_all(
    q: str = Query(..., description="Поисковый запрос"),
    file_types: Optional[str] = Query(None, description="Типы файлов (через запятую)"),
    date_from: Optional[datetime] = Query(None, description="Дата создания от"),
    date_to: Optional[datetime] = Query(None, description="Дата создания до"),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Универсальный поиск по файлам, проектам и папкам"""
    print(f"🔍 Поиск: '{q}' для пользователя {current_user.username}")
    
    # Базовые условия для проектов пользователя
    user_projects = db.query(ProjectModel).filter(
        ProjectModel.created_by_user_id == current_user.id
    ).all()
    user_project_ids = [p.id for p in user_projects]
    
    if not user_project_ids:
        return {
            "query": q,
            "files": [],
            "projects": [],
            "directories": [],
            "total_results": 0
        }
    
    # Поиск по файлам
    file_query = db.query(FileModel).filter(
        FileModel.project_id.in_(user_project_ids),
        or_(
            FileModel.name.ilike(f"%{q}%"),
            FileModel.name.ilike(f"%{q.lower()}%"),
            FileModel.name.ilike(f"%{q.upper()}%")
        )
    )
    
    # Фильтр по типам файлов
    if file_types:
        file_extensions = [f".{ext.strip()}" for ext in file_types.split(",")]
        file_query = file_query.filter(
            or_(*[FileModel.name.ilike(f"%{ext}") for ext in file_extensions])
        )
    
    # Фильтр по дате
    if date_from:
        file_query = file_query.filter(FileModel.created_at >= date_from)
    if date_to:
        file_query = file_query.filter(FileModel.created_at <= date_to)
    
    files = file_query.limit(50).all()
    
    # Поиск по проектам
    projects = db.query(ProjectModel).filter(
        ProjectModel.created_by_user_id == current_user.id,
        or_(
            ProjectModel.name.ilike(f"%{q}%"),
            ProjectModel.description.ilike(f"%{q}%")
        )
    ).limit(20).all()
    
    # Поиск по папкам
    directories = db.query(DirectoryModel).filter(
        DirectoryModel.project_id.in_(user_project_ids),
        DirectoryModel.name.ilike(f"%{q}%")
    ).limit(30).all()
    
    # Подсчитываем общее количество результатов
    total_results = len(files) + len(projects) + len(directories)
    
    print(f"✅ Найдено: {len(files)} файлов, {len(projects)} проектов, {len(directories)} папок")
    
    return {
        "query": q,
        "files": [FileResponse.model_validate(file) for file in files],
        "projects": [ProjectResponse.model_validate(project) for project in projects],
        "directories": [DirectoryResponse.model_validate(directory) for directory in directories],
        "total_results": total_results
    }

@router.get("/search/files", response_model=List[FileResponse])
def search_files(
    q: str = Query(..., description="Поисковый запрос"),
    project_id: Optional[UUID] = Query(None, description="ID проекта для поиска"),
    file_types: Optional[str] = Query(None, description="Типы файлов (через запятую)"),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Поиск только по файлам"""
    print(f"🔍 Поиск файлов: '{q}' в проекте {project_id}")
    
    # Определяем проекты для поиска
    if project_id:
        # Проверяем права доступа к проекту
        project = db.query(ProjectModel).filter(
            ProjectModel.id == project_id,
            ProjectModel.created_by_user_id == current_user.id
        ).first()
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Проект не найден или у вас нет прав доступа"
            )
        project_ids = [project_id]
    else:
        # Все проекты пользователя
        user_projects = db.query(ProjectModel).filter(
            ProjectModel.created_by_user_id == current_user.id
        ).all()
        project_ids = [p.id for p in user_projects]
    
    if not project_ids:
        return []
    
    # Поиск по файлам
    file_query = db.query(FileModel).filter(
        FileModel.project_id.in_(project_ids),
        or_(
            FileModel.name.ilike(f"%{q}%"),
            FileModel.name.ilike(f"%{q.lower()}%"),
            FileModel.name.ilike(f"%{q.upper()}%")
        )
    )
    
    # Фильтр по типам файлов
    if file_types:
        file_extensions = [f".{ext.strip()}" for ext in file_types.split(",")]
        file_query = file_query.filter(
            or_(*[FileModel.name.ilike(f"%{ext}") for ext in file_extensions])
        )
    
    files = file_query.limit(100).all()
    print(f"✅ Найдено {len(files)} файлов")
    
    return [FileResponse.model_validate(file) for file in files]

@router.get("/search/projects", response_model=List[ProjectResponse])
def search_projects(
    q: str = Query(..., description="Поисковый запрос"),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Поиск только по проектам"""
    print(f"🔍 Поиск проектов: '{q}'")
    
    projects = db.query(ProjectModel).filter(
        ProjectModel.created_by_user_id == current_user.id,
        or_(
            ProjectModel.name.ilike(f"%{q}%"),
            ProjectModel.description.ilike(f"%{q}%")
        )
    ).limit(50).all()
    
    print(f"✅ Найдено {len(projects)} проектов")
    return [ProjectResponse.model_validate(project) for project in projects]

@router.get("/search/directories", response_model=List[DirectoryResponse])
def search_directories(
    q: str = Query(..., description="Поисковый запрос"),
    project_id: Optional[UUID] = Query(None, description="ID проекта для поиска"),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Поиск только по папкам"""
    print(f"🔍 Поиск папок: '{q}' в проекте {project_id}")
    
    # Определяем проекты для поиска
    if project_id:
        # Проверяем права доступа к проекту
        project = db.query(ProjectModel).filter(
            ProjectModel.id == project_id,
            ProjectModel.created_by_user_id == current_user.id
        ).first()
        if not project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Проект не найден или у вас нет прав доступа"
            )
        project_ids = [project_id]
    else:
        # Все проекты пользователя
        user_projects = db.query(ProjectModel).filter(
            ProjectModel.created_by_user_id == current_user.id
        ).all()
        project_ids = [p.id for p in user_projects]
    
    if not project_ids:
        return []
    
    directories = db.query(DirectoryModel).filter(
        DirectoryModel.project_id.in_(project_ids),
        DirectoryModel.name.ilike(f"%{q}%")
    ).limit(100).all()
    
    print(f"✅ Найдено {len(directories)} папок")
    return [DirectoryResponse.model_validate(directory) for directory in directories]
