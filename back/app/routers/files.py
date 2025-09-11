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
from ..models import ProjectModel, UserModel, FileModel, PermissionLevel, ResourceType
from ..schemas import FileResponse, FileMetadataUpdate
from .auth import get_current_user
from ..permissions import grant_permission, get_user_permission
from ..activity_logger import log_file_upload, log_file_download, log_file_delete, log_file_metadata_update

router = APIRouter(tags=["files"])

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
    pass

@router.post("/{project_id}/files/", response_model=FileResponse, status_code=status.HTTP_201_CREATED)
def upload_file(
    project_id: UUID,
    file: UploadFile = FastAPIFile(...),
    directory_id: Optional[UUID] = None,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    
    # Проверяем права доступа к проекту
    project = check_project_access(db, project_id, current_user)
    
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
            created_by_user_id=current_user.id,
            file_type=file.content_type,
            author=current_user.username,
            modified_at=datetime.now()
        )
        db.add(new_file)
        db.commit()
        db.refresh(new_file)
        
        # Автоматически назначаем права владельца создателю файла
        try:
            grant_permission(
                db=db,
                user_id=current_user.id,
                resource_type=ResourceType.FILE,
                resource_id=new_file.id,
                permission_level=PermissionLevel.OWNER,
                granted_by_user_id=current_user.id,
                expires_at=None
            )
        except Exception as e:
            # Не прерываем загрузку файла, если не удалось назначить права
            pass

        # Логируем загрузку файла
        try:
            log_file_upload(
                db=db,
                user_id=current_user.id,
                file_id=new_file.id,
                file_name=new_file.name,
                details={
                    "file_size": new_file.size_bytes,
                    "file_type": new_file.file_type,
                    "directory_id": str(new_file.directory_id) if new_file.directory_id else None
                }
            )
        except Exception as e:
            # Не прерываем загрузку файла, если не удалось записать в журнал
            pass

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
    
    # Проверяем права доступа к проекту
    project = check_project_access(db, project_id, current_user)
    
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
    else:
        files = db.query(FileModel).filter(
            FileModel.directory_id.is_(None),
            FileModel.project_id == project_id
        ).all()
    
    return files

@router.get("/{project_id}/files/{file_id}/download")
def download_file(
    project_id: UUID,
    file_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Скачать файл"""
    # Проверяем права доступа к проекту
    project = check_project_access(db, project_id, current_user)
    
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
        file_content = response.read()
        
        # Логируем скачивание файла
        try:
            log_file_download(
                db=db,
                user_id=current_user.id,
                file_id=file_record.id,
                file_name=file_record.name,
                details={
                    "file_size": file_record.size_bytes,
                    "file_type": file_record.file_type
                }
            )
        except Exception as e:
            # Не прерываем скачивание файла, если не удалось записать в журнал
            pass
        
        return Response(
            content=file_content,
            media_type="application/octet-stream",
            headers={"Content-Disposition": f"attachment; filename={file_record.name}"}
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ошибка при скачивании файла: {e}")

@router.patch("/{project_id}/files/{file_id}")
def move_file(
    project_id: UUID,
    file_id: UUID,
    request_data: dict,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Переместить файл в другую директорию"""
    directory_id = request_data.get('directory_id')
    
    # Проверяем права доступа к проекту
    project = check_project_access(db, project_id, current_user)
    
    file_record = db.query(FileModel).filter(
        FileModel.id == file_id,
        FileModel.project_id == project_id
    ).first()
    if not file_record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Файл не найден"
        )
    
    # Если указана директория, проверяем что она существует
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
    
    try:
        # Обновляем directory_id файла
        file_record.directory_id = directory_id
        db.commit()
        
        return {"message": "Файл успешно перемещен"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Ошибка при перемещении файла: {e}")

@router.patch("/{project_id}/files/{file_id}/metadata", response_model=FileResponse)
def update_file_metadata(
    file_id: UUID,
    project_id: UUID,
    metadata: FileMetadataUpdate,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Обновить метаданные файла"""
    # Проверяем права доступа к проекту
    project = check_project_access(db, project_id, current_user)
    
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
        # Обновляем метаданные
        if metadata.description is not None:
            file_record.description = metadata.description
        if metadata.tags is not None:
            file_record.tags = metadata.tags
        if metadata.author is not None:
            file_record.author = metadata.author
        
        file_record.modified_at = datetime.now()
        file_record.modified_by_user_id = current_user.id
        
        db.commit()
        db.refresh(file_record)
        
        # Логируем обновление метаданных
        try:
            log_file_metadata_update(
                db=db,
                user_id=current_user.id,
                file_id=file_record.id,
                file_name=file_record.name,
                details={
                    "updated_fields": {
                        "description": metadata.description is not None,
                        "tags": metadata.tags is not None,
                        "author": metadata.author is not None
                    },
                    "new_values": {
                        "description": metadata.description,
                        "tags": metadata.tags,
                        "author": metadata.author
                    }
                }
            )
        except Exception as e:
            # Не прерываем обновление, если не удалось записать в журнал
            pass
        
        return file_record
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Ошибка при обновлении метаданных: {e}")

@router.delete("/{project_id}/files/{file_id}")
def delete_file(
    project_id: UUID,
    file_id: UUID,
    current_user: UserModel = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Удалить файл"""
    # Проверяем права доступа к проекту
    project = check_project_access(db, project_id, current_user)
    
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
        # Логируем удаление файла (до удаления из БД)
        try:
            log_file_delete(
                db=db,
                user_id=current_user.id,
                file_id=file_record.id,
                file_name=file_record.name,
                details={
                    "file_size": file_record.size_bytes,
                    "file_type": file_record.file_type,
                    "directory_id": str(file_record.directory_id) if file_record.directory_id else None
                }
            )
        except Exception as e:
            # Не прерываем удаление файла, если не удалось записать в журнал
            pass
        
        # Удаляем файл из MinIO
        MINIO_CLIENT.remove_object(MINIO_BUCKET, file_record.file_path)
        
        # Удаляем запись из БД
        db.delete(file_record)
        db.commit()
        
        return {"message": "Файл успешно удален"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Ошибка при удалении файла: {e}")