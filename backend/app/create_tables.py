from app.database.connection import engine
from app.database.base import Base
from app.models.user import User
from app.models.person import Person
from app.models.case import Case
from app.models.relationship import Relationship

Base.metadata.create_all(bind=engine)

print("Database tables created successfully!")