from sqlalchemy import Column, Integer, String, Float
from app.database.base import Base


class Relationship(Base):
    __tablename__ = "relationships"

    id = Column(Integer, primary_key=True, index=True)
    source_entity = Column(String, nullable=False)
    target_entity = Column(String, nullable=False)
    relationship_type = Column(String, nullable=False)
    weight = Column(Float, nullable=False, default=1.0)
    reason = Column(String, nullable=True)