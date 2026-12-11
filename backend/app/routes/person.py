from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import SessionLocal
from app.models.person import Person
from app.schemas.person import PersonCreate, PersonResponse


router = APIRouter(prefix="/persons", tags=["Persons"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=PersonResponse)
def create_person(person: PersonCreate, db: Session = Depends(get_db)):
    new_person = Person(
        name=person.name,
        age=person.age,
        address=person.address,
        risk_score=person.risk_score
    )

    db.add(new_person)
    db.commit()
    db.refresh(new_person)

    return new_person


@router.get("/", response_model=list[PersonResponse])
def get_persons(db: Session = Depends(get_db)):
    return db.query(Person).all()


@router.put("/{person_id}", response_model=PersonResponse)
def update_person(
    person_id: int,
    person: PersonCreate,
    db: Session = Depends(get_db)
):
    existing_person = db.query(Person).filter(Person.id == person_id).first()

    if not existing_person:
        return {"error": "Person not found"}

    existing_person.name = person.name
    existing_person.age = person.age
    existing_person.address = person.address
    existing_person.risk_score = person.risk_score

    db.commit()
    db.refresh(existing_person)

    return existing_person
@router.delete("/{person_id}")
def delete_person(person_id: int, db: Session = Depends(get_db)):
    person = db.query(Person).filter(Person.id == person_id).first()

    if not person:
        return {"error": "Person not found"}

    db.delete(person)
    db.commit()

    return {"message": "Person deleted successfully"}