import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine
from app.models import UserModel, ProjectModel, DirectoryModel, FileModel, FileVersionModel
from app.routers import auth, projects

# Создание таблиц, если их нет
Base.metadata.create_all(bind=engine)

app = FastAPI()

origins = [
    "http://localhost",
    "http://localhost:5173",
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
app.include_router(projects.router, prefix="/projects")

# Эндпоинт для проверки статуса
@app.get("/")
def read_root():
    return {"message": "Аналог ENOVIA работает!"}