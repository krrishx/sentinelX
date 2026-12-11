from pydantic import BaseModel, Field


class RelationshipCreate(BaseModel):
    source_entity: str
    target_entity: str
    relationship_type: str
    weight: float = Field(default=1.0, ge=0.0, le=1.0)
    reason: str | None = None


class RelationshipResponse(RelationshipCreate):
    id: int

    class Config:
        from_attributes = True