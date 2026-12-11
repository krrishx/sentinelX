"""
Generate a synthetic criminal intelligence training dataset (~1800 rows).
Features are engineered from real-world criminal network analysis patterns.
Used to train the ML risk score predictor.
"""
import csv
import random
import os
from pathlib import Path

random.seed(42)

OUTPUT_DIR = Path(__file__).resolve().parent.parent / "ml_models"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
OUTPUT_FILE = OUTPUT_DIR / "training_data.csv"

# Feature definitions
CRIME_TYPES = [
    "Armed Robbery", "Drug Trafficking", "Money Laundering", "Cyber Fraud",
    "Extortion", "Illegal Arms Smuggling", "Kidnapping", "Murder",
    "Human Trafficking", "Counterfeiting", "Vehicle Theft", "Burglary",
    "Assault", "Forgery", "Organized Crime", "Terror Financing",
    "Gold Smuggling", "Land Grabbing", "Contract Killing", "Crypto Heist"
]

LOCATIONS = [
    "Delhi NCR", "Mumbai", "Bangalore", "Kolkata", "Chennai", "Hyderabad",
    "Pune", "Ahmedabad", "Jaipur", "Lucknow", "Chandigarh", "Noida",
    "Gurugram", "Patna", "Bhopal", "Indore", "Nagpur", "Varanasi",
    "Surat", "Visakhapatnam"
]

GANGS = [
    "Syndicate Alpha", "Cobra Syndicate", "Shadow Cartel", "Red Tiger Clan",
    "Iron Fist Network", "Black Lotus Triad", "Golden Hawk Mafia",
    "Silver Fox Ring", "Venom Brotherhood", "Phoenix Syndicate",
    "Lone Wolf", "Independent", "Unknown Affiliation"
]

RELATIONSHIP_TYPES = [
    "OPERATES_WITH", "FINANCES", "COMMANDS", "SUPPLIES_WEAPONS",
    "CYBER_COLLUSION", "LAUNDERS_FOR", "LOGISTICS_LINK", "COMMUNICATION_LINK",
    "INVOLVED_IN", "FAMILY_TIE", "INFORMANT_LINK"
]


def generate_row(idx: int) -> dict:
    # Base profile
    is_high_risk = random.random() < 0.3
    is_bridge = random.random() < 0.15
    is_kingpin = random.random() < 0.08

    # Network topology features
    degree_centrality = round(random.uniform(0.01, 0.95), 4)
    if is_kingpin:
        degree_centrality = round(random.uniform(0.7, 0.98), 4)
    elif is_bridge:
        degree_centrality = round(random.uniform(0.4, 0.8), 4)

    betweenness_centrality = round(random.uniform(0.0, 0.95), 4)
    if is_bridge:
        betweenness_centrality = round(random.uniform(0.6, 0.99), 4)
    elif is_kingpin:
        betweenness_centrality = round(random.uniform(0.5, 0.95), 4)

    closeness_centrality = round(random.uniform(0.1, 0.9), 4)
    eigenvector_centrality = round(random.uniform(0.0, 1.0), 4)
    if is_kingpin:
        eigenvector_centrality = round(random.uniform(0.6, 1.0), 4)

    pagerank = round(random.uniform(0.001, 0.15), 6)
    if is_kingpin:
        pagerank = round(random.uniform(0.05, 0.2), 6)

    # Criminal profile features
    connected_cases = random.randint(0, 12)
    if is_high_risk:
        connected_cases = random.randint(3, 15)
    if is_kingpin:
        connected_cases = random.randint(6, 20)

    known_associates = random.randint(0, 25)
    if is_high_risk:
        known_associates = random.randint(5, 30)
    if is_kingpin:
        known_associates = random.randint(10, 40)

    previous_convictions = random.randint(0, 8)
    if is_high_risk:
        previous_convictions = random.randint(1, 12)

    years_active = random.randint(0, 25)
    if is_kingpin:
        years_active = random.randint(8, 30)

    age = random.randint(18, 65)

    # Cross-state activity
    states_active_in = random.randint(1, 6)
    if is_kingpin:
        states_active_in = random.randint(3, 10)

    # Communication patterns
    encrypted_comms_detected = random.randint(0, 50)
    if is_high_risk:
        encrypted_comms_detected = random.randint(10, 100)

    burner_phones_count = random.randint(0, 15)
    if is_high_risk:
        burner_phones_count = random.randint(3, 25)

    # Financial indicators
    suspicious_transactions = random.randint(0, 30)
    if is_kingpin:
        suspicious_transactions = random.randint(10, 80)

    estimated_illegal_wealth_lakhs = round(random.uniform(0, 500), 2)
    if is_kingpin:
        estimated_illegal_wealth_lakhs = round(random.uniform(100, 5000), 2)
    elif is_high_risk:
        estimated_illegal_wealth_lakhs = round(random.uniform(20, 1000), 2)

    # Community features
    community_size = random.randint(2, 20)
    community_avg_risk = round(random.uniform(20, 90), 2)
    if is_kingpin:
        community_avg_risk = round(random.uniform(60, 95), 2)

    is_community_leader = 1 if is_kingpin else (1 if random.random() < 0.05 else 0)

    # Behavioral flags
    has_international_links = 1 if random.random() < (0.6 if is_kingpin else 0.15) else 0
    has_political_connections = 1 if random.random() < (0.4 if is_kingpin else 0.08) else 0
    is_repeat_offender = 1 if previous_convictions >= 2 else 0
    has_pending_warrants = 1 if random.random() < (0.5 if is_high_risk else 0.1) else 0
    is_absconding = 1 if random.random() < (0.3 if is_high_risk else 0.05) else 0

    # Crime severity weighting
    primary_crime = random.choice(CRIME_TYPES)
    crime_severity = {
        "Murder": 10, "Terror Financing": 10, "Human Trafficking": 9,
        "Kidnapping": 9, "Contract Killing": 10, "Illegal Arms Smuggling": 8,
        "Drug Trafficking": 8, "Armed Robbery": 7, "Money Laundering": 7,
        "Extortion": 6, "Crypto Heist": 7, "Cyber Fraud": 6,
        "Gold Smuggling": 5, "Organized Crime": 8, "Counterfeiting": 5,
        "Vehicle Theft": 4, "Burglary": 4, "Assault": 5,
        "Forgery": 4, "Land Grabbing": 5
    }.get(primary_crime, 5)

    # TARGET: Risk score calculation (realistic formula with balanced weights)
    base_risk = (
        degree_centrality * 8 +
        betweenness_centrality * 10 +
        eigenvector_centrality * 5 +
        min(pagerank * 100, 5) +
        min(connected_cases, 10) * 1.2 +
        min(known_associates, 15) * 0.4 +
        previous_convictions * 2.5 +
        min(years_active, 15) * 0.3 +
        crime_severity * 1.2 +
        states_active_in * 0.8 +
        min(encrypted_comms_detected, 30) * 0.05 +
        burner_phones_count * 0.3 +
        min(suspicious_transactions, 20) * 0.15 +
        has_international_links * 3 +
        has_political_connections * 2 +
        is_repeat_offender * 4 +
        has_pending_warrants * 5 +
        is_absconding * 6 +
        is_community_leader * 4 +
        community_avg_risk * 0.05
    )

    # Add noise
    noise = random.gauss(0, 4)
    risk_score = max(1, min(100, round(base_risk + noise)))

    return {
        "suspect_id": f"S{idx:04d}",
        "age": age,
        "degree_centrality": degree_centrality,
        "betweenness_centrality": betweenness_centrality,
        "closeness_centrality": closeness_centrality,
        "eigenvector_centrality": eigenvector_centrality,
        "pagerank": pagerank,
        "connected_cases": connected_cases,
        "known_associates": known_associates,
        "previous_convictions": previous_convictions,
        "years_active": years_active,
        "states_active_in": states_active_in,
        "encrypted_comms_detected": encrypted_comms_detected,
        "burner_phones_count": burner_phones_count,
        "suspicious_transactions": suspicious_transactions,
        "estimated_illegal_wealth_lakhs": estimated_illegal_wealth_lakhs,
        "community_size": community_size,
        "community_avg_risk": community_avg_risk,
        "is_community_leader": is_community_leader,
        "has_international_links": has_international_links,
        "has_political_connections": has_political_connections,
        "is_repeat_offender": is_repeat_offender,
        "has_pending_warrants": has_pending_warrants,
        "is_absconding": is_absconding,
        "primary_crime_type": primary_crime,
        "crime_severity": crime_severity,
        "primary_location": random.choice(LOCATIONS),
        "gang_affiliation": random.choice(GANGS),
        "primary_relationship_type": random.choice(RELATIONSHIP_TYPES),
        "risk_score": risk_score
    }


def main():
    rows = [generate_row(i) for i in range(1, 1801)]
    fieldnames = list(rows[0].keys())

    with open(OUTPUT_FILE, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    print(f"Generated {len(rows)} training rows -> {OUTPUT_FILE}")

    # Print feature stats
    scores = [r["risk_score"] for r in rows]
    print(f"Risk score range: {min(scores)} - {max(scores)}")
    print(f"Mean risk score: {sum(scores)/len(scores):.1f}")
    high_risk = sum(1 for s in scores if s >= 70)
    print(f"High risk (>=70): {high_risk} ({high_risk/len(rows)*100:.1f}%)")


if __name__ == "__main__":
    main()
