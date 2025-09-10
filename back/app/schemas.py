from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel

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
    class Config:
        from_attributes = True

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