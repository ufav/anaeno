import os
import io
import uuid
from typing import Optional
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File as FastAPIFile
from fastapi.responses import Response
from sqlalchemy.orm import Session
from uuid import UUID
from minio import Minio

from ..database import get_db
from ..models import ProjectModel, UserModel, FileModel
from ..schemas import FileResponse
from .auth import get_current_user

router = APIRouter(tags=["files"])

# Настройка клиента MinIO
MINIO_CLIENT = Minio(
    "127.0.0.1:9000",
    access_key=os.getenv("MINIO_ROOT_USER", "minioadmin"),
    secret_key=os.getenv("MINIO_ROOT_PASSWORD", "newpassword"),
    secure=False
)

MINIO_BUCKET = "anaeno-storage"

try:
    if not MINIO_CLIENT.bucket_exists(MINIO_BUCKET):
        MINIO_CLIENT.make_bucket(MINIO_BUCKET)
except Exception as e:
    print(f"Error checking/creating MinIO bucket: {e}")

@router.post("/{project_id}/files/", response_model=FileResponse, status_code=status.HTTP_201_CREATED)
def upload_file(
    project_id: UUID,
    file: UploadFile = FastAPIFile(...),
    directory_id: Optional[UUID] = None,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    print(f"📤 Загрузка файла {file.filename} в проект {project_id}, директория: {directory_id}")
    
    project = db.query(ProjectModel).filter(
        ProjectModel.id == project_id,
        ProjectModel.created_by_user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден или у вас нет прав доступа"
        )
    
    # Проверяем, что директория существует (если указана)
    if directory_id:
        from ..models import DirectoryModel
        directory = db.query(DirectoryModel).filter(
            DirectoryModel.id == directory_id,
            DirectoryModel.project_id == project_id
        ).first()
        if not directory:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Директория не найдена"
            )
    
    file_extension = os.path.splitext(file.filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    object_name = f"{project_id}/{unique_filename}"
    
    try:
        file_content = file.file.read()
        MINIO_CLIENT.put_object(
            bucket_name=MINIO_BUCKET,
            object_name=object_name,
            data=io.BytesIO(file_content),
            length=len(file_content),
            content_type=file.content_type
        )
        
        new_file = FileModel(
            name=file.filename,
            project_id=project_id,
            directory_id=directory_id,
            file_path=object_name,
            size_bytes=len(file_content),
            created_by_user_id=current_user.id
        )
        db.add(new_file)
        db.commit()
        db.refresh(new_file)

        print(f"✅ Файл {file.filename} успешно загружен с directory_id: {directory_id}")
        return new_file

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Ошибка при загрузке файла: {e}")

@router.get("/{project_id}/files/", response_model=list[FileResponse])
def get_project_files(
    project_id: UUID,
    directory_id: Optional[UUID] = None,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Получить список файлов проекта (в корневой директории или в указанной директории)"""
    print(f"🔍 Запрос файлов для проекта {project_id}, директория: {directory_id}")
    
    project = db.query(ProjectModel).filter(
        ProjectModel.id == project_id,
        ProjectModel.created_by_user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден или у вас нет прав доступа"
        )
    
    if directory_id:
        # Проверяем, что директория существует
        from ..models import DirectoryModel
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
            FileModel.directory_id == directory_id,
            FileModel.project_id == project_id
        ).all()
        print(f"📁 Найдено {len(files)} файлов в директории {directory_id}")
    else:
        files = db.query(FileModel).filter(
            FileModel.directory_id.is_(None),
            FileModel.project_id == project_id
        ).all()
        print(f"📁 Найдено {len(files)} файлов в корневой директории")
    
    for file in files:
        print(f"  - {file.name} (directory_id: {file.directory_id})")
    
    return files

@router.get("/{project_id}/files/{file_id}/download")
def download_file(
    project_id: UUID,
    file_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Скачать файл"""
    project = db.query(ProjectModel).filter(
        ProjectModel.id == project_id,
        ProjectModel.created_by_user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден или у вас нет прав доступа"
        )
    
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
        response = MINIO_CLIENT.get_object(MINIO_BUCKET, file_record.file_path)
        return Response(
            content=response.read(),
            media_type="application/octet-stream",
            headers={"Content-Disposition": f"attachment; filename={file_record.name}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ошибка при скачивании файла: {e}")

@router.delete("/{project_id}/files/{file_id}")
def delete_file(
    project_id: UUID,
    file_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Удалить файл"""
    project = db.query(ProjectModel).filter(
        ProjectModel.id == project_id,
        ProjectModel.created_by_user_id == current_user.id
    ).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Проект не найден или у вас нет прав доступа"
        )
    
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
        # Удаляем файл из MinIO
        MINIO_CLIENT.remove_object(MINIO_BUCKET, file_record.file_path)
        
        # Удаляем запись из БД
        db.delete(file_record)
        db.commit()
        
        return {"message": "Файл успешно удален"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Ошибка при удалении файла: {e}")