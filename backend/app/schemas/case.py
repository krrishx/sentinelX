from pydantic import BaseModel
from typing import Optional
from datetime import date as Date


class CaseCreate(BaseModel):
    case_id: str
    crime_type: str
    date: Optional[Date] = None
    location: Optional[str] = None


class CaseResponse(CaseCreate):
    id: int

    class Config:
        from_attributes = True