#!/usr/bin/env python3
"""
Миграция для добавления полей метаданных к файлам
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
            # Добавляем новые колонки для метаданных файлов
            print("Добавляем колонки метаданных к таблице files...")
            
            # Проверяем, существуют ли колонки
            result = connection.execute(text("""
                SELECT column_name 
                FROM information_schema.columns 
                WHERE table_name = 'files' 
                AND column_name IN ('description', 'tags', 'file_type', 'author', 'modified_at', 'modified_by_user_id')
            """))
            
            existing_columns = [row[0] for row in result.fetchall()]
            
            # Добавляем колонки, если их нет
            if 'description' not in existing_columns:
                connection.execute(text("ALTER TABLE files ADD COLUMN description TEXT"))
                print("  ✓ Добавлена колонка description")
            
            if 'tags' not in existing_columns:
                connection.execute(text("ALTER TABLE files ADD COLUMN tags TEXT"))
                print("  ✓ Добавлена колонка tags")
            
            if 'file_type' not in existing_columns:
                connection.execute(text("ALTER TABLE files ADD COLUMN file_type VARCHAR(100)"))
                print("  ✓ Добавлена колонка file_type")
            
            if 'author' not in existing_columns:
                connection.execute(text("ALTER TABLE files ADD COLUMN author VARCHAR(255)"))
                print("  ✓ Добавлена колонка author")
            
            if 'modified_at' not in existing_columns:
                connection.execute(text("ALTER TABLE files ADD COLUMN modified_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()"))
                print("  ✓ Добавлена колонка modified_at")
            
            if 'modified_by_user_id' not in existing_columns:
                connection.execute(text("ALTER TABLE files ADD COLUMN modified_by_user_id UUID REFERENCES users(id)"))
                print("  ✓ Добавлена колонка modified_by_user_id")
            
            # Обновляем существующие файлы, устанавливая modified_at = created_at
            print("Обновляем существующие файлы...")
            connection.execute(text("""
                UPDATE files 
                SET modified_at = created_at 
                WHERE modified_at IS NULL
            """))
            print("  ✓ Обновлены даты модификации для существующих файлов")
            
            # Коммитим изменения
            trans.commit()
            print("\n✅ Миграция успешно завершена!")
            
        except Exception as e:
            # Откатываем изменения в случае ошибки
            trans.rollback()
            print(f"\n❌ Ошибка при выполнении миграции: {e}")
            raise

if __name__ == "__main__":
    run_migration()
