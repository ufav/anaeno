"""
Миграция для добавления таблицы permissions
"""
import os
import sys
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# Добавляем путь к модулю app
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import DATABASE_URL

def run_migration():
    """Выполнить миграцию"""
    engine = create_engine(DATABASE_URL)
    
    with engine.connect() as connection:
        # Создаем enum типы для PostgreSQL
        connection.execute(text("""
            DO $$ BEGIN
                CREATE TYPE permissionlevel AS ENUM ('owner', 'editor', 'viewer', 'no_access');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        """))
        
        connection.execute(text("""
            DO $$ BEGIN
                CREATE TYPE resourcetype AS ENUM ('project', 'directory', 'file');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        """))
        
        # Создаем таблицу permissions
        connection.execute(text("""
            CREATE TABLE IF NOT EXISTS permissions (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID NOT NULL REFERENCES users(id),
                resource_type resourcetype NOT NULL,
                resource_id UUID NOT NULL,
                permission_level permissionlevel NOT NULL,
                granted_by_user_id UUID NOT NULL REFERENCES users(id),
                granted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
                expires_at TIMESTAMP WITH TIME ZONE
            );
        """))
        
        # Создаем индексы для оптимизации
        connection.execute(text("""
            CREATE INDEX IF NOT EXISTS idx_permissions_user_resource 
            ON permissions(user_id, resource_type, resource_id);
        """))
        
        connection.execute(text("""
            CREATE INDEX IF NOT EXISTS idx_permissions_resource 
            ON permissions(resource_type, resource_id);
        """))
        
        connection.execute(text("""
            CREATE INDEX IF NOT EXISTS idx_permissions_expires 
            ON permissions(expires_at) WHERE expires_at IS NOT NULL;
        """))
        
        connection.commit()
        print("✅ Миграция permissions выполнена успешно!")

if __name__ == "__main__":
    run_migration()
