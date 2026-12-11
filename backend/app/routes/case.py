from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import SessionLocal
from app.models.case import Case
from app.schemas.case import CaseCreate, CaseResponse


router = APIRouter(prefix="/cases", tags=["Cases"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/", response_model=CaseResponse)
def create_case(case: CaseCreate, db: Session = Depends(get_db)):
    new_case = Case(
        case_id=case.case_id,
        crime_type=case.crime_type,
        date=case.date,
        location=case.location
    )

    db.add(new_case)
    db.commit()
    db.refresh(new_case)

    return new_case


@router.get("/", response_model=list[CaseResponse])
def get_cases(db: Session = Depends(get_db)):
    return db.query(Case).all()


@router.put("/{case_id}", response_model=CaseResponse)
def update_case(
    case_id: int,
    case: CaseCreate,
    db: Session = Depends(get_db)
):
    existing_case = db.query(Case).filter(Case.id == case_id).first()

    if not existing_case:
        return {"error": "Case not found"}

    existing_case.case_id = case.case_id
    existing_case.crime_type = case.crime_type
    existing_case.date = case.date
    existing_case.location = case.location

    db.commit()
    db.refresh(existing_case)

    return existing_case


@router.delete("/{case_id}")
def delete_case(case_id: int, db: Session = Depends(get_db)):
    case = db.query(Case).filter(Case.id == case_id).first()

    if not case:
        return {"error": "Case not found"}

    db.delete(case)
    db.commit()

    return {"message": "Case deleted successfully"}