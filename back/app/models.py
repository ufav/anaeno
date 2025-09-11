import uuid
from datetime import datetime, timezone
from enum import Enum

from sqlalchemy import Column, String, TIMESTAMP, ForeignKey, Text, BigInteger, Integer, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID as PG_UUID

from .database import Base

class PermissionLevel(str, Enum):
    OWNER = "owner"      # Полный доступ
    EDITOR = "editor"    # Чтение, запись, удаление
    VIEWER = "viewer"    # Только чтение
    NO_ACCESS = "no_access"  # Нет доступа

class ResourceType(str, Enum):
    PROJECT = "project"
    DIRECTORY = "directory"
    FILE = "file"

class ActionType(str, Enum):
    # Проекты
    PROJECT_CREATE = "project_create"
    PROJECT_UPDATE = "project_update"
    PROJECT_DELETE = "project_delete"
    
    # Файлы
    FILE_UPLOAD = "file_upload"
    FILE_DOWNLOAD = "file_download"
    FILE_UPDATE = "file_update"
    FILE_DELETE = "file_delete"
    FILE_MOVE = "file_move"
    FILE_METADATA_UPDATE = "file_metadata_update"
    FILE_VERSION_CREATE = "file_version_create"
    FILE_VERSION_RESTORE = "file_version_restore"
    
    # Папки
    DIRECTORY_CREATE = "directory_create"
    DIRECTORY_UPDATE = "directory_update"
    DIRECTORY_DELETE = "directory_delete"
    
    # Права доступа
    PERMISSION_GRANT = "permission_grant"
    PERMISSION_REVOKE = "permission_revoke"
    PERMISSION_UPDATE = "permission_update"
    
    # Система
    USER_LOGIN = "user_login"
    USER_LOGOUT = "user_logout"
    USER_REGISTER = "user_register"

class UserModel(Base):
    __tablename__ = "users"
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    username = Column(String(50), unique=True, nullable=False)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default='user')
    created_at = Column(TIMESTAMP(timezone=True), default=datetime.now(timezone.utc))

class ProjectModel(Base):
    __tablename__ = "projects"
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    created_at = Column(TIMESTAMP(timezone=True), default=datetime.now(timezone.utc))
    created_by_user_id = Column(PG_UUID(as_uuid=True), ForeignKey("users.id"))

class DirectoryModel(Base):
    __tablename__ = "directories"
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    parent_id = Column(PG_UUID(as_uuid=True), ForeignKey("directories.id"))
    project_id = Column(PG_UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), default=datetime.now(timezone.utc))

class FileModel(Base):
    __tablename__ = "files"
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name = Column(String(255), nullable=False)
    project_id = Column(PG_UUID(as_uuid=True), ForeignKey("projects.id"), nullable=False)
    directory_id = Column(PG_UUID(as_uuid=True), ForeignKey("directories.id"))
    file_path = Column(Text, nullable=False)
    size_bytes = Column(BigInteger, nullable=False)
    current_version = Column(Integer, nullable=False, default=1)
    created_at = Column(TIMESTAMP(timezone=True), default=datetime.now(timezone.utc))
    created_by_user_id = Column(PG_UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    
    # Метаданные файла
    description = Column(Text)  # Описание файла
    tags = Column(Text)  # Теги через запятую
    file_type = Column(String(100))  # MIME тип файла
    author = Column(String(255))  # Автор файла (может отличаться от created_by_user_id)
    modified_at = Column(TIMESTAMP(timezone=True), default=datetime.now(timezone.utc))
    modified_by_user_id = Column(PG_UUID(as_uuid=True), ForeignKey("users.id"))

class FileVersionModel(Base):
    __tablename__ = "file_versions"
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    file_id = Column(PG_UUID(as_uuid=True), ForeignKey("files.id"), nullable=False)
    version_number = Column(Integer, nullable=False)
    file_path = Column(Text, nullable=False)
    size_bytes = Column(BigInteger, nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), default=datetime.now(timezone.utc))
    created_by_user_id = Column(PG_UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)

class PermissionModel(Base):
    __tablename__ = "permissions"
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(PG_UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    resource_type = Column(SQLEnum(ResourceType), nullable=False)
    resource_id = Column(PG_UUID(as_uuid=True), nullable=False)  # ID проекта, папки или файла
    permission_level = Column(SQLEnum(PermissionLevel), nullable=False)
    granted_by_user_id = Column(PG_UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    granted_at = Column(TIMESTAMP(timezone=True), default=datetime.now(timezone.utc))
    expires_at = Column(TIMESTAMP(timezone=True))  # Опционально - срок действия прав

class ActivityLogModel(Base):
    __tablename__ = "activity_logs"
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(PG_UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)
    action_type = Column(SQLEnum(ActionType), nullable=False)  # Тип действия
    resource_type = Column(SQLEnum(ResourceType), nullable=False)  # Тип ресурса (project, file, directory)
    resource_id = Column(PG_UUID(as_uuid=True), nullable=False)  # ID ресурса
    resource_name = Column(String(255), nullable=False)  # Название ресурса
    description = Column(Text)  # Описание действия
    details = Column(Text)  # Дополнительные детали (JSON)
    ip_address = Column(String(45))  # IP адрес пользователя
    user_agent = Column(Text)  # User Agent браузера
    created_at = Column(TIMESTAMP(timezone=True), default=datetime.now(timezone.utc))