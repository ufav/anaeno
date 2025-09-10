from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID
from typing import Optional
from datetime import datetime
from pydantic import BaseModel

from ..database import get_db
from ..models import ProjectModel, UserModel, DirectoryModel, FileModel
from ..schemas import FileResponse, DirectoryCreate, DirectoryResponse
from .auth import get_current_user

router = APIRouter(tags=["directories"])

@router.post("/{project_id}/directories/", response_model=DirectoryResponse, status_code=status.HTTP_201_CREATED)
def create_directory(
    project_id: UUID,
    directory_data: DirectoryCreate,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Создать новую директорию в проекте"""
    project = db.query(ProjectModel).filter(
        ProjectModel.id == project_id,
        ProjectModel.created_by_user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден или у вас нет прав доступа"
        )
    
    # Проверяем, что родительская директория существует (если указана)
    if directory_data.parent_id:
        parent_dir = db.query(DirectoryModel).filter(
            DirectoryModel.id == directory_data.parent_id,
            DirectoryModel.project_id == project_id
        ).first()
        if not parent_dir:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Родительская директория не найдена"
            )
    
    new_directory = DirectoryModel(
        name=directory_data.name,
        parent_id=directory_data.parent_id,
        project_id=project_id
    )
    db.add(new_directory)
    db.commit()
    db.refresh(new_directory)
    return new_directory

@router.get("/{project_id}/directories/", response_model=list[DirectoryResponse])
def get_project_directories(
    project_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить все директории проекта"""
    project = db.query(ProjectModel).filter(
        ProjectModel.id == project_id,
        ProjectModel.created_by_user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден или у вас нет прав доступа"
        )
    
    directories = db.query(DirectoryModel).filter(
        DirectoryModel.project_id == project_id
    ).all()
    return directories

@router.get("/{project_id}/directories/{directory_id}/files/", response_model=list[FileResponse])
def get_directory_files(
    project_id: UUID,
    directory_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить файлы в директории"""
    project = db.query(ProjectModel).filter(
        ProjectModel.id == project_id,
        ProjectModel.created_by_user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден или у вас нет прав доступа"
        )
    
    directory = db.query(DirectoryModel).filter(
        DirectoryModel.id == directory_id,
        DirectoryModel.project_id == project_id
    ).first()
    if not directory:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Директория не найдена"
        )
    
    files = db.query(FileModel).filter(
        FileModel.directory_id == directory_id
    ).all()
    return files

@router.delete("/{project_id}/directories/{directory_id}")
def delete_directory(
    project_id: UUID,
    directory_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Удалить директорию (только если она пустая)"""
    project = db.query(ProjectModel).filter(
        ProjectModel.id == project_id,
        ProjectModel.created_by_user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден или у вас нет прав доступа"
        )
    
    directory = db.query(DirectoryModel).filter(
        DirectoryModel.id == directory_id,
        DirectoryModel.project_id == project_id
    ).first()
    if not directory:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Директория не найдена"
        )
    
    # Проверяем, что директория пустая (нет файлов и поддиректорий)
    files_count = db.query(FileModel).filter(FileModel.directory_id == directory_id).count()
    subdirs_count = db.query(DirectoryModel).filter(DirectoryModel.parent_id == directory_id).count()
    
    if files_count > 0 or subdirs_count > 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Нельзя удалить непустую директорию"
        )
    
    db.delete(directory)
    db.commit()
    return {"message": "Директория успешно удалена"}
