from sqlalchemy import Column, Integer, String, Float
from app.database.base import Base


class Person(Base):
    __tablename__ = "persons"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    age = Column(Integer)
    address = Column(String)
    risk_score = Column(Float, default=0.0)