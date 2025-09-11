#!/usr/bin/env python3
"""
Миграция для создания таблицы журнала активности
"""

import os
import sys
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

# Добавляем путь к приложению
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import DATABASE_URL

def run_migration():
    """Выполнить миграцию"""
    engine = create_engine(DATABASE_URL)
    
    with engine.connect() as connection:
        # Начинаем транзакцию
        trans = connection.begin()
        
        try:
            # Проверяем, существует ли таблица
            result = connection.execute(text("""
                SELECT EXISTS (
                    SELECT FROM information_schema.tables 
                    WHERE table_name = 'activity_logs'
                )
            """))
            
            table_exists = result.scalar()
            
            if not table_exists:
                print("Создаем таблицу activity_logs...")
                
                # Создаем enum для типов действий
                connection.execute(text("""
                    CREATE TYPE actiontype AS ENUM (
                        'project_create', 'project_update', 'project_delete',
                        'file_upload', 'file_download', 'file_update', 'file_delete', 
                        'file_move', 'file_metadata_update', 'file_version_create', 
                        'file_version_restore', 'directory_create', 'directory_update', 
                        'directory_delete', 'permission_grant', 'permission_revoke', 
                        'permission_update', 'user_login', 'user_logout', 'user_register'
                    )
                """))
                print("  ✓ Создан enum actiontype")
                
                # Создаем таблицу activity_logs
                connection.execute(text("""
                    CREATE TABLE activity_logs (
                        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                        user_id UUID NOT NULL REFERENCES users(id),
                        action_type actiontype NOT NULL,
                        resource_type resourcetype NOT NULL,
                        resource_id UUID NOT NULL,
                        resource_name VARCHAR(255) NOT NULL,
                        description TEXT,
                        details TEXT,
                        ip_address VARCHAR(45),
                        user_agent TEXT,
                        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
                    )
                """))
                print("  ✓ Создана таблица activity_logs")
                
                # Создаем индексы для производительности
                connection.execute(text("""
                    CREATE INDEX idx_activity_logs_user_id ON activity_logs(user_id)
                """))
                connection.execute(text("""
                    CREATE INDEX idx_activity_logs_created_at ON activity_logs(created_at)
                """))
                connection.execute(text("""
                    CREATE INDEX idx_activity_logs_resource ON activity_logs(resource_type, resource_id)
                """))
                connection.execute(text("""
                    CREATE INDEX idx_activity_logs_action_type ON activity_logs(action_type)
                """))
                print("  ✓ Созданы индексы для производительности")
                
            else:
                print("Таблица activity_logs уже существует")
            
            # Коммитим изменения
            trans.commit()
            print("\n✅ Миграция журнала активности успешно завершена!")
            
        except Exception as e:
            # Откатываем изменения в случае ошибки
            trans.rollback()
            print(f"\n❌ Ошибка при выполнении миграции: {e}")
            raise

if __name__ == "__main__":
    run_migration()
