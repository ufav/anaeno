from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File as FastAPIFile
from fastapi.responses import Response
from sqlalchemy.orm import Session
from uuid import UUID
import io
import os
from datetime import datetime

from ..database import get_db
from ..models import FileModel, FileVersionModel, ProjectModel, UserModel, PermissionLevel, ResourceType
from ..schemas import FileVersionResponse
from .auth import get_current_user
from .files import MINIO_CLIENT, MINIO_BUCKET
from ..permissions import get_user_permission

router = APIRouter()

def check_project_access(db: Session, project_id: UUID, current_user: UserModel):
    """Проверяет права доступа пользователя к проекту"""
    # Сначала проверяем, существует ли проект
    project = db.query(ProjectModel).filter(ProjectModel.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден"
        )
    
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

@router.get("/{project_id}/files/{file_id}/versions", response_model=list[FileVersionResponse])
def get_file_versions(
    project_id: UUID,
    file_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить все версии файла"""
    # Проверяем, что проект существует и принадлежит пользователю
    # Проверяем права доступа к проекту
    project = check_project_access(db, project_id, current_user)
    
    # Проверяем, что файл существует и принадлежит проекту
    file_record = db.query(FileModel).filter(
        FileModel.id == file_id,
        FileModel.project_id == project_id
    ).first()
    if not file_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Файл не найден"
        )
    
    # Получаем все версии файла
    versions = db.query(FileVersionModel).filter(
        FileVersionModel.file_id == file_id
    ).order_by(FileVersionModel.version_number.desc()).all()
    
    return versions

@router.post("/{project_id}/files/{file_id}/versions", response_model=FileVersionResponse, status_code=status.HTTP_201_CREATED)
def create_file_version(
    project_id: UUID,
    file_id: UUID,
    file: UploadFile = FastAPIFile(...),
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Создать новую версию файла"""
    
    # Проверяем, что проект существует и принадлежит пользователю
    # Проверяем права доступа к проекту
    project = check_project_access(db, project_id, current_user)
    
    # Проверяем, что файл существует и принадлежит проекту
    file_record = db.query(FileModel).filter(
        FileModel.id == file_id,
        FileModel.project_id == project_id
    ).first()
    if not file_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Файл не найден"
        )
    
    try:
        # Читаем содержимое файла
        file_content = file.file.read()
        file.file.seek(0)  # Сбрасываем позицию для повторного чтения
        
        # Генерируем путь для новой версии
        new_version_number = file_record.current_version + 1
        object_name = f"projects/{project_id}/files/{file_id}/versions/v{new_version_number}_{file.filename}"
        
        # Загружаем файл в MinIO
        MINIO_CLIENT.put_object(
            bucket_name=MINIO_BUCKET,
            object_name=object_name,
            data=io.BytesIO(file_content),
            length=len(file_content),
            content_type=file.content_type
        )
        
        # Создаем запись о версии файла
        new_version = FileVersionModel(
            file_id=file_id,
            version_number=new_version_number,
            file_path=object_name,
            size_bytes=len(file_content),
            created_by_user_id=current_user.id
        )
        db.add(new_version)
        
        # Обновляем текущую версию файла
        file_record.current_version = new_version_number
        file_record.size_bytes = len(file_content)
        
        db.commit()
        db.refresh(new_version)
        
        return new_version
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Ошибка при создании версии файла: {e}")

@router.get("/{project_id}/files/{file_id}/versions/{version_id}/download")
def download_file_version(
    project_id: UUID,
    file_id: UUID,
    version_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Скачать конкретную версию файла"""
    # Проверяем, что проект существует и принадлежит пользователю
    # Проверяем права доступа к проекту
    project = check_project_access(db, project_id, current_user)
    
    # Проверяем, что файл существует и принадлежит проекту
    file_record = db.query(FileModel).filter(
        FileModel.id == file_id,
        FileModel.project_id == project_id
    ).first()
    if not file_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Файл не найден"
        )
    
    # Получаем версию файла
    version_record = db.query(FileVersionModel).filter(
        FileVersionModel.id == version_id,
        FileVersionModel.file_id == file_id
    ).first()
    if not version_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Версия файла не найдена"
        )
    
    try:
        # Скачиваем файл из MinIO
        response = MINIO_CLIENT.get_object(MINIO_BUCKET, version_record.file_path)
        return Response(
            content=response.read(),
            media_type="application/octet-stream",
            headers={"Content-Disposition": f"attachment; filename=v{version_record.version_number}_{file_record.name}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ошибка при скачивании версии файла: {e}")

@router.post("/{project_id}/files/{file_id}/versions/{version_id}/restore")
def restore_file_version(
    project_id: UUID,
    file_id: UUID,
    version_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Восстановить файл до указанной версии"""
    
    # Проверяем, что проект существует и принадлежит пользователю
    # Проверяем права доступа к проекту
    project = check_project_access(db, project_id, current_user)
    
    # Проверяем, что файл существует и принадлежит проекту
    file_record = db.query(FileModel).filter(
        FileModel.id == file_id,
        FileModel.project_id == project_id
    ).first()
    if not file_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Файл не найдена"
        )
    
    # Получаем версию файла
    version_record = db.query(FileVersionModel).filter(
        FileVersionModel.id == version_id,
        FileVersionModel.file_id == file_id
    ).first()
    if not version_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Версия файла не найдена"
        )
    
    try:
        # Создаем новую версию с содержимым восстановленной версии
        new_version_number = file_record.current_version + 1
        
        # Копируем файл из старой версии
        old_file_response = MINIO_CLIENT.get_object(MINIO_BUCKET, version_record.file_path)
        old_file_content = old_file_response.read()
        
        # Создаем новый путь для восстановленной версии
        new_object_name = f"projects/{project_id}/files/{file_id}/versions/v{new_version_number}_{file_record.name}"
        
        # Загружаем восстановленную версию
        MINIO_CLIENT.put_object(
            bucket_name=MINIO_BUCKET,
            object_name=new_object_name,
            data=io.BytesIO(old_file_content),
            length=len(old_file_content),
            content_type="application/octet-stream"
        )
        
        # Создаем запись о новой версии
        new_version = FileVersionModel(
            file_id=file_id,
            version_number=new_version_number,
            file_path=new_object_name,
            size_bytes=len(old_file_content),
            created_by_user_id=current_user.id
        )
        db.add(new_version)
        
        # Обновляем текущую версию файла
        file_record.current_version = new_version_number
        file_record.size_bytes = len(old_file_content)
        
        db.commit()
        db.refresh(new_version)
        
        return {"message": f"Файл восстановлен до версии {version_record.version_number}", "new_version": new_version_number}
        
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Ошибка при восстановлении версии файла: {e}")
