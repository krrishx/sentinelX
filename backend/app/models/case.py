from sqlalchemy import Column, Integer, String, Date
from app.database.base import Base


class Case(Base):
    __tablename__ = "cases"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(String, unique=True, nullable=False, index=True)
    crime_type = Column(String, nullable=False)
    date = Column(Date)
    location = Column(String)