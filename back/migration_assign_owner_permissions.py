"""
Миграция для назначения прав владельца существующим проектам и файлам
"""
import os
import sys
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# Добавляем путь к модулю app
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import DATABASE_URL
from app.models import ProjectModel, FileModel, PermissionModel, PermissionLevel, ResourceType
from app.database import SessionLocal

def run_migration():
    """Выполнить миграцию"""
    engine = create_engine(DATABASE_URL)
    SessionLocal.configure(bind=engine)
    db = SessionLocal()
    
    try:
        # Получаем все проекты
        projects = db.query(ProjectModel).all()
        print(f"📁 Найдено проектов: {len(projects)}")
        
        for project in projects:
            # Проверяем, есть ли уже права владельца
            existing_permission = db.query(PermissionModel).filter(
                PermissionModel.user_id == project.created_by_user_id,
                PermissionModel.resource_type == ResourceType.PROJECT,
                PermissionModel.resource_id == project.id,
                PermissionModel.permission_level == PermissionLevel.OWNER
            ).first()
            
            if not existing_permission:
                # Создаем права владельца для создателя проекта
                owner_permission = PermissionModel(
                    user_id=project.created_by_user_id,
                    resource_type=ResourceType.PROJECT,
                    resource_id=project.id,
                    permission_level=PermissionLevel.OWNER,
                    granted_by_user_id=project.created_by_user_id,
                    expires_at=None
                )
                db.add(owner_permission)
                print(f"✅ Назначены права владельца для проекта: {project.name}")
            else:
                print(f"ℹ️ Права владельца уже существуют для проекта: {project.name}")
        
        # Получаем все файлы
        files = db.query(FileModel).all()
        print(f"📄 Найдено файлов: {len(files)}")
        
        for file in files:
            # Проверяем, есть ли уже права владельца
            existing_permission = db.query(PermissionModel).filter(
                PermissionModel.user_id == file.created_by_user_id,
                PermissionModel.resource_type == ResourceType.FILE,
                PermissionModel.resource_id == file.id,
                PermissionModel.permission_level == PermissionLevel.OWNER
            ).first()
            
            if not existing_permission:
                # Создаем права владельца для создателя файла
                owner_permission = PermissionModel(
                    user_id=file.created_by_user_id,
                    resource_type=ResourceType.FILE,
                    resource_id=file.id,
                    permission_level=PermissionLevel.OWNER,
                    granted_by_user_id=file.created_by_user_id,
                    expires_at=None
                )
                db.add(owner_permission)
                print(f"✅ Назначены права владельца для файла: {file.name}")
            else:
                print(f"ℹ️ Права владельца уже существуют для файла: {file.name}")
        
        db.commit()
        print("✅ Миграция назначения прав владельца выполнена успешно!")
        
    except Exception as e:
        db.rollback()
        print(f"❌ Ошибка при выполнении миграции: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    run_migration()
