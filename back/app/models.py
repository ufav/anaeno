import uuid
from datetime import datetime, timezone

from sqlalchemy import Column, String, TIMESTAMP, ForeignKey, Text, BigInteger, Integer
from sqlalchemy.dialects.postgresql import UUID as PG_UUID

from .database import Base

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

class FileVersionModel(Base):
    __tablename__ = "file_versions"
    id = Column(PG_UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    file_id = Column(PG_UUID(as_uuid=True), ForeignKey("files.id"), nullable=False)
    version_number = Column(Integer, nullable=False)
    file_path = Column(Text, nullable=False)
    size_bytes = Column(BigInteger, nullable=False)
    created_at = Column(TIMESTAMP(timezone=True), default=datetime.now(timezone.utc))
    created_by_user_id = Column(PG_UUID(as_uuid=True), ForeignKey("users.id"), nullable=False)