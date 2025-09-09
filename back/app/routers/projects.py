from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID

from ..database import get_db
from ..models import ProjectModel, UserModel
from ..schemas import ProjectCreate, ProjectResponse, ProjectListResponse
from .auth import get_current_user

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
    return new_project

@router.get("/", response_model=ProjectListResponse)
def get_user_projects(
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    projects = db.query(ProjectModel).filter(ProjectModel.created_by_user_id == current_user.id).all()
    return {"projects": projects}

@router.get("/{project_id}", response_model=ProjectResponse)
def get_project_details(
    project_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    project = db.query(ProjectModel).filter(
        ProjectModel.id == project_id,
        ProjectModel.created_by_user_id == current_user.id
    ).first()
    
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден или у вас нет прав доступа"
        )
    return project