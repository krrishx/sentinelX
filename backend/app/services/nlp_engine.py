"""
Phase 2: NLP Entity Extraction Engine
Uses spaCy to extract persons, locations, vehicles, weapons, and crime types from FIR text.
Custom entity patterns are layered on top of the base en_core_web_sm model.
"""
import re
import logging
from typing import Optional

logger = logging.getLogger("sentinelx.ai.nlp_engine")

_nlp = None

# Custom patterns for Indian FIR entity recognition
VEHICLE_PATTERN = re.compile(
    r'\b([A-Z]{2}[\s\-]?\d{1,2}[\s\-]?[A-Z]{1,3}[\s\-]?\d{4})\b'
)

WEAPON_KEYWORDS = [
    "pistol", "revolver", "gun", "rifle", "ak-47", "ak47", "knife", "dagger",
    "machete", "sword", "bomb", "explosive", "grenade", "firearm", "ammunition",
    "cartridge", "country-made", "desi katta", "taser", "acid", "poisn"
]

CRIME_TYPE_KEYWORDS = {
    "murder": "Murder", "homicide": "Murder", "killed": "Murder",
    "robbery": "Armed Robbery", "loot": "Armed Robbery", "dacoity": "Armed Robbery",
    "theft": "Theft", "stole": "Theft", "stolen": "Theft",
    "kidnap": "Kidnapping", "abduct": "Kidnapping", "ransom": "Kidnapping",
    "extort": "Extortion", "hafta": "Extortion", "threatening": "Extortion",
    "drug": "Drug Trafficking", "narcotic": "Drug Trafficking", "heroin": "Drug Trafficking",
    "cocaine": "Drug Trafficking", "ganja": "Drug Trafficking", "mdma": "Drug Trafficking",
    "fraud": "Financial Fraud", "cheating": "Financial Fraud", "scam": "Financial Fraud",
    "cyber": "Cyber Crime", "hacking": "Cyber Crime", "phishing": "Cyber Crime",
    "laundering": "Money Laundering", "hawala": "Money Laundering",
    "smuggling": "Smuggling", "contraband": "Smuggling",
    "arms": "Illegal Arms", "weapon": "Illegal Arms", "illegal possession": "Illegal Arms",
    "assault": "Assault", "grievous hurt": "Assault",
    "rape": "Sexual Assault", "molestation": "Sexual Assault",
    "terror": "Terrorism", "blast": "Terrorism", "ied": "Terrorism",
}

# Indian location markers
LOCATION_MARKERS = [
    "nagar", "pur", "pura", "puram", "abad", "garh", "ganj", "khana",
    "road", "street", "lane", "colony", "sector", "block", "market",
    "chowk", "maidan", "bridge", "station", "depot", "port", "hub"
]


def _load_nlp():
    """Lazily load spaCy model with custom patterns."""
    global _nlp
    if _nlp is not None:
        return _nlp

    try:
        import spacy
        from spacy.language import Language
        from spacy.tokens import Span

        _nlp = spacy.load("en_core_web_sm")
        logger.info("spaCy en_core_web_sm loaded successfully")

        # Add custom entity ruler for Indian FIR patterns
        if "entity_ruler" not in _nlp.pipe_names:
            ruler = _nlp.add_pipe("entity_ruler", before="ner")
            patterns = []

            # Common Indian names that appear in FIRs
            indian_criminal_titles = ["Don", "Bhai", "Dada", "Anna", "Chacha"]
            for title in indian_criminal_titles:
                patterns.append({"label": "PERSON", "pattern": [{"LOWER": title.lower()}]})

            # FIR number patterns
            patterns.append({"label": "CASE_REF", "pattern": [
                {"TEXT": {"REGEX": r"FIR[\-/]?\d+"}}
            ]})

            ruler.add_patterns(patterns)

    except Exception as e:
        logger.warning(f"spaCy model load failed: {e}. Using regex-only fallback.")
        _nlp = None

    return _nlp


def extract_entities(text: str) -> dict:
    """
    Extract intelligence entities from FIR/incident text.
    Returns categorized entities with confidence scores.
    """
    nlp = _load_nlp()

    result = {
        "persons": [],
        "locations": [],
        "vehicles": [],
        "weapons": [],
        "crime_types": [],
        "organizations": [],
        "dates": [],
        "case_refs": [],
        "monetary_amounts": [],
    }

    seen = {k: set() for k in result}

    # spaCy NER extraction
    if nlp:
        doc = nlp(text)

        for ent in doc.ents:
            entity_text = ent.text.strip()
            if len(entity_text) < 2:
                continue

            if ent.label_ == "PERSON" and entity_text.lower() not in seen["persons"]:
                seen["persons"].add(entity_text.lower())
                result["persons"].append({
                    "name": entity_text,
                    "type": "person",
                    "confidence": round(0.75 + len(entity_text.split()) * 0.05, 2),
                    "source": "spacy_ner",
                    "details": f"Person entity extracted: {entity_text}"
                })

            elif ent.label_ in ("GPE", "LOC", "FAC") and entity_text.lower() not in seen["locations"]:
                seen["locations"].add(entity_text.lower())
                result["locations"].append({
                    "name": entity_text,
                    "type": "location",
                    "confidence": round(0.70 + len(entity_text.split()) * 0.05, 2),
                    "source": "spacy_ner",
                    "details": f"Location entity: {entity_text}"
                })

            elif ent.label_ == "ORG" and entity_text.lower() not in seen["organizations"]:
                seen["organizations"].add(entity_text.lower())
                result["organizations"].append({
                    "name": entity_text,
                    "type": "organization",
                    "confidence": 0.72,
                    "source": "spacy_ner",
                    "details": f"Organization entity: {entity_text}"
                })

            elif ent.label_ == "DATE" and entity_text.lower() not in seen["dates"]:
                seen["dates"].add(entity_text.lower())
                result["dates"].append({
                    "name": entity_text,
                    "type": "date",
                    "confidence": 0.85,
                    "source": "spacy_ner",
                    "details": f"Date reference: {entity_text}"
                })

            elif ent.label_ == "MONEY" and entity_text.lower() not in seen["monetary_amounts"]:
                seen["monetary_amounts"].add(entity_text.lower())
                result["monetary_amounts"].append({
                    "name": entity_text,
                    "type": "money",
                    "confidence": 0.90,
                    "source": "spacy_ner",
                    "details": f"Financial amount: {entity_text}"
                })

    # Regex: Vehicle plates (Indian format)
    for match in VEHICLE_PATTERN.finditer(text):
        plate = match.group(1).strip()
        if plate.lower() not in seen["vehicles"]:
            seen["vehicles"].add(plate.lower())
            result["vehicles"].append({
                "name": plate,
                "type": "vehicle",
                "confidence": 0.92,
                "source": "regex_pattern",
                "details": f"Vehicle registration plate: {plate}"
            })

    # Keyword: Weapons
    text_lower = text.lower()
    for weapon in WEAPON_KEYWORDS:
        if weapon in text_lower and weapon not in seen["weapons"]:
            seen["weapons"].add(weapon)
            result["weapons"].append({
                "name": weapon.title(),
                "type": "weapon",
                "confidence": 0.88,
                "source": "keyword_match",
                "details": f"Weapon/armament detected: {weapon.title()}"
            })

    # Keyword: Crime types
    for keyword, crime_type in CRIME_TYPE_KEYWORDS.items():
        if keyword in text_lower and crime_type not in seen["crime_types"]:
            seen["crime_types"].add(crime_type)
            result["crime_types"].append({
                "name": crime_type,
                "type": "crime_type",
                "confidence": 0.85,
                "source": "keyword_classification",
                "details": f"Crime category identified: {crime_type}"
            })

    # Regex: FIR/case references
    fir_pattern = re.compile(r'(FIR[\-/\s]?\d{4}[\-/\s]?\d{2,6})', re.IGNORECASE)
    for match in fir_pattern.finditer(text):
        ref = match.group(1).strip()
        if ref.lower() not in seen["case_refs"]:
            seen["case_refs"].add(ref.lower())
            result["case_refs"].append({
                "name": ref,
                "type": "case_ref",
                "confidence": 0.95,
                "source": "regex_pattern",
                "details": f"FIR reference: {ref}"
            })

    # Summary stats
    total_entities = sum(len(v) for v in result.values())
    result["_summary"] = {
        "total_entities": total_entities,
        "persons_count": len(result["persons"]),
        "locations_count": len(result["locations"]),
        "vehicles_count": len(result["vehicles"]),
        "weapons_count": len(result["weapons"]),
        "crime_types_count": len(result["crime_types"]),
    }

    return result


def extract_relationships(entities: dict) -> list[dict]:
    """
    Infer relationships between extracted entities.
    E.g., person + location = "SPOTTED_AT", person + case = "INVOLVED_IN"
    """
    relationships = []

    persons = entities.get("persons", [])
    locations = entities.get("locations", [])
    crime_types = entities.get("crime_types", [])
    case_refs = entities.get("case_refs", [])

    for person in persons:
        # Person <-> Location
        for loc in locations:
            relationships.append({
                "source": person["name"],
                "target": loc["name"],
                "relation": "SPOTTED_AT",
                "confidence": round(min(person["confidence"], loc["confidence"]), 2),
                "reason": f"{person['name']} referenced in context of {loc['name']}"
            })

        # Person <-> Crime
        for crime in crime_types:
            relationships.append({
                "source": person["name"],
                "target": crime["name"],
                "relation": "SUSPECTED_OF",
                "confidence": round(min(person["confidence"], crime["confidence"]), 2),
                "reason": f"{person['name']} linked to {crime['name']} activity"
            })

        # Person <-> Case
        for case in case_refs:
            relationships.append({
                "source": person["name"],
                "target": case["name"],
                "relation": "INVOLVED_IN",
                "confidence": 0.80,
                "reason": f"{person['name']} mentioned in {case['name']}"
            })

    # Person <-> Person (co-occurrence)
    for i, p1 in enumerate(persons):
        for p2 in persons[i + 1:]:
            relationships.append({
                "source": p1["name"],
                "target": p2["name"],
                "relation": "CO_MENTIONED",
                "confidence": 0.65,
                "reason": f"Co-mentioned in same FIR document"
            })

    return relationships
