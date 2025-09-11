from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel

from .models import PermissionLevel, ResourceType, ActionType

class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class UserResponse(BaseModel):
    id: UUID
    username: str
    email: str
    role: str
    class Config:
        from_attributes = True

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None

class ProjectResponse(BaseModel):
    id: UUID
    name: str
    description: Optional[str]
    created_at: datetime
    created_by_user_id: UUID
    class Config:
        from_attributes = True

class ProjectListResponse(BaseModel):
    projects: list[ProjectResponse]

class FileResponse(BaseModel):
    id: UUID
    name: str
    directory_id: Optional[UUID]
    size_bytes: int
    current_version: int
    created_at: datetime
    created_by_user_id: UUID
    
    # Метаданные файла
    description: Optional[str] = None
    tags: Optional[str] = None
    file_type: Optional[str] = None
    author: Optional[str] = None
    modified_at: Optional[datetime] = None
    modified_by_user_id: Optional[UUID] = None
    
    class Config:
        from_attributes = True

class FileMetadataUpdate(BaseModel):
    description: Optional[str] = None
    tags: Optional[str] = None
    author: Optional[str] = None

class FileVersionResponse(BaseModel):
    id: UUID
    file_id: UUID
    version_number: int
    file_path: str
    size_bytes: int
    created_at: datetime
    created_by_user_id: UUID
    class Config:
        from_attributes = True

class DirectoryCreate(BaseModel):
    name: str
    parent_id: Optional[UUID] = None

class DirectoryResponse(BaseModel):
    id: UUID
    name: str
    parent_id: Optional[UUID]
    project_id: UUID
    created_at: datetime
    class Config:
        from_attributes = True

# Схемы для прав доступа
class PermissionCreate(BaseModel):
    user_id: UUID
    resource_type: ResourceType
    resource_id: UUID
    permission_level: PermissionLevel
    expires_at: Optional[datetime] = None

class PermissionUpdate(BaseModel):
    permission_level: PermissionLevel
    expires_at: Optional[datetime] = None

class PermissionResponse(BaseModel):
    id: UUID
    user_id: UUID
    resource_type: ResourceType
    resource_id: UUID
    permission_level: PermissionLevel
    granted_by_user_id: UUID
    granted_at: datetime
    expires_at: Optional[datetime]
    class Config:
        from_attributes = True

class UserPermissionResponse(BaseModel):
    user_id: UUID
    username: str
    email: str
    permission_level: PermissionLevel
    granted_at: datetime
    expires_at: Optional[datetime]
    class Config:
        from_attributes = True

class ActivityLogResponse(BaseModel):
    id: UUID
    user_id: UUID
    username: str
    action_type: ActionType
    resource_type: ResourceType
    resource_id: UUID
    resource_name: str
    description: Optional[str]
    details: Optional[str]
    ip_address: Optional[str]
    created_at: datetime
    class Config:
        from_attributes = True

class ActivityLogCreate(BaseModel):
    action_type: ActionType
    resource_type: ResourceType
    resource_id: UUID
    resource_name: str
    description: Optional[str] = None
    details: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None

class ActivityLogListResponse(BaseModel):
    activities: list[ActivityLogResponse]
    total: int
    page: int
    page_size: int