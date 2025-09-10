# Аналог ENOVIA - PLM система

Это веб-приложение, представляющее собой аналог системы ENOVIA для управления жизненным циклом продуктов (PLM).

## Архитектура

- **Frontend**: React + TypeScript + Material-UI + Vite
- **Backend**: FastAPI + SQLAlchemy + PostgreSQL
- **Файловое хранилище**: MinIO
- **База данных**: PostgreSQL

## Функциональность

- ✅ Аутентификация пользователей (регистрация/вход)
- ✅ Управление проектами (создание, просмотр, детали)
- ✅ Загрузка файлов в проекты
- ✅ Система ролей пользователей
- ✅ Версионирование файлов

## Установка и запуск

### Предварительные требования

- Node.js 18+
- Python 3.12+
- PostgreSQL 13+
- MinIO (для файлового хранилища)

### Backend

1. Перейдите в папку `back`:
```bash
cd back
```

2. Создайте виртуальное окружение:
```bash
python -m venv venv
```

3. Активируйте виртуальное окружение:
```bash
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate
```

4. Установите зависимости:
```bash
pip install -r requirements.txt
```

5. Настройте переменные окружения:
```bash
# Создайте файл .env
SECRET_KEY=your-secret-key-here
DATABASE_URL=postgresql://postgres:123@localhost:5432/plm_db
MINIO_ROOT_USER=minioadmin
MINIO_ROOT_PASSWORD=newpassword
```

6. Создайте базу данных PostgreSQL:
```sql
CREATE DATABASE plm_db;
```

7. Запустите MinIO:
```bash
# Скачайте MinIO и запустите
minio server ./data --console-address ":9091"
```

8. Запустите сервер:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend

1. Перейдите в папку `front`:
```bash
cd front
```

2. Установите зависимости:
```bash
npm install
```

3. Запустите dev сервер:
```bash
npm run dev
```

## API Endpoints

### Аутентификация
- `POST /auth/register` - Регистрация пользователя
- `POST /auth/login` - Вход в систему
- `GET /auth/users/me` - Получение данных текущего пользователя

### Проекты
- `POST /projects/` - Создание проекта
- `GET /projects/` - Получение списка проектов пользователя
- `GET /projects/{project_id}` - Получение деталей проекта

### Файлы
- `POST /projects/{project_id}/files/` - Загрузка файла в проект

## Структура проекта

```
anaeno/
├── back/                    # Backend (FastAPI)
│   ├── app/
│   │   ├── routers/        # API роутеры
│   │   ├── models.py       # SQLAlchemy модели
│   │   ├── schemas.py      # Pydantic схемы
│   │   └── database.py     # Настройка БД
│   ├── main.py            # Точка входа FastAPI
│   └── requirements.txt   # Python зависимости
├── front/                  # Frontend (React)
│   ├── src/
│   │   ├── pages/         # Компоненты страниц
│   │   ├── api.ts         # API клиент
│   │   └── App.tsx        # Главный компонент
│   └── package.json       # Node.js зависимости
└── README.md
```

## Разработка

### Backend
- Используйте `uvicorn main:app --reload` для разработки
- API документация доступна по адресу `http://localhost:8000/docs`

### Frontend
- Используйте `npm run dev` для разработки
- Приложение будет доступно по адресу `http://localhost:5173`

## Лицензия

MIT License
