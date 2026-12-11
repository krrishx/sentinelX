from pydantic import BaseModel


class PersonCreate(BaseModel):
    name: str
    age: int | None = None
    address: str | None = None
    risk_score: float = 0.0


class PersonResponse(PersonCreate):
    id: int

    class Config:
        from_attributes = True