from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.connection import engine
from app.database.base import Base
# Register models
from app.models.user import User
from app.models.person import Person
from app.models.case import Case
from app.models.relationship import Relationship

from app.routes.user import router as user_router
from app.routes.person import router as person_router
from app.routes.case import router as case_router
from app.routes.relationship import router as relationship_router
from app.routes.graph import router as graph_router
from app.routes.ai import router as ai_router
from app.routes.fir import router as fir_router
from app.seed_data import seed_database

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Auto-create tables and seed initial data on startup
    Base.metadata.create_all(bind=engine)
    seed_database()
    yield

app = FastAPI(
    title="SentinelX Criminal Intelligence Backend",
    description="Backend API for SentinelX Crime Graph & Network Analysis System",
    version="1.0.0",
    lifespan=lifespan
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(user_router, prefix="/users", tags=["Users & Auth"])
app.include_router(person_router)
app.include_router(case_router)
app.include_router(relationship_router)
app.include_router(graph_router)
app.include_router(ai_router)
app.include_router(fir_router)

@app.get("/")
def home():
    return {
        "status": "online",
        "service": "SentinelX Intelligence Backend API",
        "version": "1.0.0",
        "docs_url": "/docs"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "sentinelx-api"}