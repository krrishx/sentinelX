from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import SessionLocal
from app.models.relationship import Relationship
from app.schemas.relationship import RelationshipCreate, RelationshipResponse


router = APIRouter(prefix="/relationships", tags=["Relationships"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=RelationshipResponse)
def create_relationship(
    relationship: RelationshipCreate,
    db: Session = Depends(get_db)
):
    new_relationship = Relationship(
    source_entity=relationship.source_entity,
    target_entity=relationship.target_entity,
    relationship_type=relationship.relationship_type
)  

    db.add(new_relationship)
    db.commit()
    db.refresh(new_relationship)

    return new_relationship


@router.get("/", response_model=list[RelationshipResponse])
def get_relationships(db: Session = Depends(get_db)):
    return db.query(Relationship).all()


@router.delete("/{relationship_id}")
def delete_relationship(
    relationship_id: int,
    db: Session = Depends(get_db)
):
    relationship = (
        db.query(Relationship)
        .filter(Relationship.id == relationship_id)
        .first()
    )

    if not relationship:
        return {"error": "Relationship not found"}

    db.delete(relationship)
    db.commit()

    return {"message": "Relationship deleted successfully"}