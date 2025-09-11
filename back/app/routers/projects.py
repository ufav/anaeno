from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID

from ..database import get_db
from ..models import ProjectModel, UserModel, PermissionLevel, ResourceType
from ..schemas import ProjectCreate, ProjectResponse, ProjectListResponse
from .auth import get_current_user
from ..permissions import grant_permission

router = APIRouter(tags=["projects"])

@router.post("/", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    project_data: ProjectCreate,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    new_project = ProjectModel(
        name=project_data.name,
        description=project_data.description,
        created_by_user_id=current_user.id
    )
    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    
    # Автоматически назначаем права владельца создателю проекта
    try:
        grant_permission(
            db=db,
            user_id=current_user.id,
            resource_type=ResourceType.PROJECT,
            resource_id=new_project.id,
            permission_level=PermissionLevel.OWNER,
            granted_by_user_id=current_user.id,
            expires_at=None
        )
    except Exception as e:
        # Не прерываем создание проекта, если не удалось назначить права
        pass
    
    return new_project

@router.get("/", response_model=ProjectListResponse)
def get_user_projects(
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Получаем все проекты, к которым у пользователя есть доступ
    from ..permissions import get_user_accessible_projects
    
    accessible_projects = get_user_accessible_projects(db, current_user.id)
    return {"projects": accessible_projects}

@router.get("/{project_id}", response_model=ProjectResponse)
def get_project_details(
    project_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Сначала проверяем, существует ли проект
    project = db.query(ProjectModel).filter(ProjectModel.id == project_id).first()
    
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден"
        )
    
    # Проверяем права доступа: либо создатель, либо есть права доступа
    from ..permissions import get_user_permission
    
    # Если пользователь - создатель проекта
    if project.created_by_user_id == current_user.id:
        return project
    
    # Проверяем права доступа
    permission = get_user_permission(
        db=db,
        user_id=current_user.id,
        resource_type=ResourceType.PROJECT,
        resource_id=project_id
    )
    
    if not permission or permission == PermissionLevel.NO_ACCESS:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="У вас нет прав доступа к этому проекту"
        )
    
    return project