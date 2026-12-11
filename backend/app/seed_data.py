from datetime import date
from app.database.connection import SessionLocal, engine
from app.database.base import Base
from app.models.user import User
from app.models.person import Person
from app.models.case import Case
from app.models.relationship import Relationship
from app.services.auth import hash_password

def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Check if already seeded
        if db.query(Person).count() > 0:
            print("Database already contains data, skipping seed.")
            return

        print("Seeding database with initial intelligence network...")

        # 1. Seed Demo Admin / Investigator User
        admin_user = User(
            name="Officer Aryan Verma",
            email="aryan.verma@sentinelx.gov",
            password=hash_password("SentinelX@2026")
        )
        db.add(admin_user)

        # 2. Seed Persons / Suspects
        persons_data = [
            {"name": 'Vikram "Viper" Singh', "age": 42, "address": "North Delhi / Burari", "risk_score": 96.0},
            {"name": 'Rajesh "Shadow" Malhotra', "age": 38, "address": "West Mumbai / Andheri", "risk_score": 89.0},
            {"name": 'Anand "Professor" Roy', "age": 51, "address": "Bangalore / Indiranagar", "risk_score": 92.0},
            {"name": 'Devraj "Ghost" Naik', "age": 35, "address": "North Delhi / Rohini", "risk_score": 84.0},
            {"name": 'Karan "Blade" Sharma', "age": 29, "address": "Noida / Sector 62", "risk_score": 78.0},
            {"name": 'Sameer "Scorpion" Khan', "age": 33, "address": "South Delhi / Jamia", "risk_score": 81.0},
            {"name": 'Pooja "Queenpin" Deshmukh', "age": 46, "address": "Pune / Shivaji Nagar", "risk_score": 91.0},
            {"name": 'Arjun "Hawkeye" Singhania', "age": 39, "address": "Gurugram / Cyber City", "risk_score": 74.0},
            {"name": 'Farooq "Czar" Ahmed', "age": 55, "address": "Old Delhi / Chandni Chowk", "risk_score": 95.0},
            {"name": 'Kavita "Falcon" Nair', "age": 31, "address": "Navi Mumbai / Vashi", "risk_score": 67.0},
        ]

        created_persons = []
        for p in persons_data:
            person = Person(**p)
            db.add(person)
            created_persons.append(person)

        # 3. Seed Cases
        cases_data = [
            {"case_id": "FIR-2026-104", "crime_type": "Illegal Arms Smuggling & Extortion", "date": date(2026, 1, 14), "location": "North Delhi Inland Container Depot"},
            {"case_id": "FIR-2026-090", "crime_type": "Crypto Ransomware & Multi-State Money Laundering", "date": date(2026, 2, 8), "location": "Bangalore Electronic City"},
            {"case_id": "FIR-2025-881", "crime_type": "Cross-Border Hawala Distribution Network", "date": date(2025, 11, 20), "location": "Mumbai Sea Port"},
            {"case_id": "FIR-2026-215", "crime_type": "High-Value Jewelry Vault Robbery", "date": date(2026, 3, 2), "location": "Pune Gold Souk"},
        ]

        created_cases = []
        for c in cases_data:
            case = Case(**c)
            db.add(case)
            created_cases.append(case)

        db.commit()

        # Refresh to get generated IDs (P001, P002, etc.)
        for p in created_persons:
            db.refresh(p)
        for c in created_cases:
            db.refresh(c)

        # 4. Seed Relationships
        relationships_data = [
            # Syndicate Alpha links
            {"source_entity": "P001", "target_entity": "P004", "relationship_type": "OPERATES_WITH", "weight": 0.95, "reason": "Frequent burner phone calls and shared safehouse"},
            {"source_entity": "P001", "target_entity": "P009", "relationship_type": "FINANCES", "weight": 0.88, "reason": "Monthly hawala transfers detected via Old Delhi jewelers"},
            {"source_entity": "P001", "target_entity": "C001", "relationship_type": "INVOLVED_IN", "weight": 0.98, "reason": "Primary mastermind identified in intercepted wiretaps"},
            {"source_entity": "P004", "target_entity": "C001", "relationship_type": "INVOLVED_IN", "weight": 0.85, "reason": "Vehicle seen transporting arms cache at container depot"},

            # Cobra Syndicate links
            {"source_entity": "P002", "target_entity": "P005", "relationship_type": "COMMANDS", "weight": 0.92, "reason": "Direct execution orders for extortion recovery"},
            {"source_entity": "P002", "target_entity": "P006", "relationship_type": "SUPPLIES_WEAPONS", "weight": 0.79, "reason": "Ballistic analysis links weapons to same supplier"},
            {"source_entity": "P002", "target_entity": "C003", "relationship_type": "INVOLVED_IN", "weight": 0.91, "reason": "Shell company offshore accounts traced to suspect"},

            # Shadow Cartel links
            {"source_entity": "P003", "target_entity": "P008", "relationship_type": "CYBER_COLLUSION", "weight": 0.89, "reason": "Shared private keys and encrypted communications server"},
            {"source_entity": "P003", "target_entity": "P007", "relationship_type": "LAUNDERS_FOR", "weight": 0.94, "reason": "Converted ransomware proceeds into real estate tokens"},
            {"source_entity": "P003", "target_entity": "C002", "relationship_type": "INVOLVED_IN", "weight": 0.96, "reason": "Malware payload infrastructure registered to dummy domain"},

            # Cross-syndicate bridge links
            {"source_entity": "P007", "target_entity": "P010", "relationship_type": "LOGISTICS_LINK", "weight": 0.75, "reason": "Coordinated transport corridors between Pune and Mumbai"},
            {"source_entity": "P007", "target_entity": "C004", "relationship_type": "INVOLVED_IN", "weight": 0.90, "reason": "CCTV facial recognition at vault entry"},
            {"source_entity": "P009", "target_entity": "P002", "relationship_type": "COMMUNICATION_LINK", "weight": 0.65, "reason": "Encrypted VoIP call logs recorded during raid"}
        ]

        for r in relationships_data:
            rel = Relationship(**r)
            db.add(rel)

        db.commit()
        print("Initial intelligence seed data created successfully!")

    except Exception as e:
        db.rollback()
        print(f"Error seeding database: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
