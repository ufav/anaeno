import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine
from app.models import UserModel, ProjectModel, DirectoryModel, FileModel, FileVersionModel, PermissionModel, ActivityLogModel
from app.routers import auth, projects, files, directories, file_versions, search, permissions, users, activity_logs

# Создание таблиц, если их нет
Base.metadata.create_all(bind=engine)

app = FastAPI()

origins = [
    "http://localhost",
    "http://localhost:3000",
    "http://localhost:5173",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Подключение роутеров
app.include_router(auth.router, prefix="/auth")
app.include_router(users.router)
app.include_router(projects.router, prefix="/projects")
app.include_router(files.router, prefix="/projects")
app.include_router(directories.router, prefix="/projects")
app.include_router(file_versions.router, prefix="/projects")
app.include_router(search.router, prefix="/search")
app.include_router(permissions.router)
app.include_router(activity_logs.router)

# Эндпоинт для проверки статуса
@app.get("/")
def read_root():
    return {"message": "Аналог ENOVIA работает!"}