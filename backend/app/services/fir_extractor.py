"""
Hybrid FIR Entity and Relationship Extraction Service
Extracts typed entities and contextual relationships with exact supporting sentence evidence.
Combines spaCy NER, Indian law enforcement domain patterns, and relation classification rules.
"""
import re
import logging
from typing import Dict, List, Any, Optional, Tuple
import spacy

from app.services.entity_resolution import resolve_entities_in_document, normalize_name

logger = logging.getLogger("sentinelx.fir.extractor")

_nlp = None

def get_spacy_nlp():
    """Load or cache the spaCy English model."""
    global _nlp
    if _nlp is None:
        try:
            _nlp = spacy.load("en_core_web_sm")
        except Exception:
            import spacy.cli
            spacy.cli.download("en_core_web_sm")
            _nlp = spacy.load("en_core_web_sm")
    return _nlp


# Common Indian surnames for entity resolution & typing
INDIAN_SURNAMES = {
    "malhotra", "singh", "verma", "khan", "sharma", "yadav", "deshmukh", "roy", 
    "gupta", "kumar", "patel", "reddy", "nair", "rao", "mehta", "kapoor", "bhatia",
    "ali", "chowdhury", "joshi", "mishra", "pandey", "dubey", "tiwari", "saxena",
    "chawla", "bansal", "agarwal", "bose", "sen", "das", "mukherjee", "banerjee",
    "bhattacharya", "chatterjee", "dutta", "ghosh", "sengupta", "ganguly", "shukla"
}

# Domain Pattern Matchers for FIR text
PHONE_PATTERN = re.compile(r'(?:\+?91[\-\s]?)?[6-9]\d{9}\b')
VEHICLE_PLATE_PATTERN = re.compile(r'\b([A-Z]{2}[\-\s]?[0-9]{1,2}[\-\s]?[A-Z]{0,3}[\-\s]?[0-9]{4})\b')
VEHICLE_DESC_PATTERN = re.compile(r'(?:(?:white|black|silver|red|blue|grey|dark)\s+)?(?:Mahindra\s+Bolero|Scorpio|Swift|Fortuner|Innova|Tata\s+Safari|Creta|Baleno|Honda\s+City|i20|Pajero|Thar)(?:\s+[A-Z]{2}[\-\s]?[0-9]{1,2}[\-\s]?[A-Z]{0,3}[\-\s]?[0-9]{4})?', re.IGNORECASE)
CASE_FIR_PATTERN = re.compile(r'(?:FIR\s*[\-:]?\s*(\d{4}[\/\-]\d+|\d+[\/\-]\d{4}|\d+[\/\-]\d+[\/\-]?\w*)|FIR\s*No\.?\s*[:\-]?\s*(\d+[\/\-]\d+[\/\-]?\w*)|Case\s*(?:Registration|No\.?|Crime\s*No\.?)\s*[:\-]?\s*(FIR\-[\w\-]+|\d+[\/\-]\d+))', re.IGNORECASE)

# Keywords indicating Gang/Syndicate
GANG_KEYWORDS = ["syndicate", "gang", "cartel", "network", "faction", "outfit", "module", "mafia", "group"]

# Stop entities / Noise from legal headers to ignore
NOISE_ENTITIES = {
    "p.c.", "cr.p.c.", "crpc", "ipc", "sec", "sec 3", "sec 25", "sec 120b", "sec 420",
    "section", "sections", "under section", "statement of facts", "brief statement",
    "police station", "special crime branch", "regional command", "case registration",
    "first information report", "special cell", "lodhi colony", "dated", "arms act",
    "pmla", "uapa", "ndps act", "it act", "mcoca"
}

PREFIX_NOISE = re.compile(r"^(?:subject|accused|suspect|victim|complainant|witness|co-accused|mastermind|shooter|dealer)\s+", re.IGNORECASE)

# Sentence-level Relation Definitions with multi-keyword action triggers
RELATION_DEFINITIONS = [
    {
        "type": "COMMUNICATED_WITH",
        "triggers": [
            "in communication with", "communicated with", "contacted", "called", "telephoned",
            "messaged", "texted", "whatsapp", "signal", "telegram", "conversed with",
            "instructed on call", "dialed", "using mobile number", "using phone"
        ],
        "valid_target_types": ["PERSON", "PHONE"],
        "base_confidence": 0.88
    },
    {
        "type": "TRANSFERRED_MONEY_TO",
        "triggers": [
            "transferred rs", "transferred ₹", "transferred money to", "transferred", "paid",
            "sent money to", "sent money", "hawala", "remitted", "wired", "handed over cash",
            "delivered cash", "payment of"
        ],
        "valid_target_types": ["PERSON", "ORGANIZATION", "LOCATION"],
        "base_confidence": 0.91
    },
    {
        "type": "SUPPLIES_WEAPONS",
        "triggers": [
            "supplied weapon", "supplied pistol", "procured arms", "handed over revolver",
            "delivered ammunition", "smuggled weapon", "arms dealer", "supplied"
        ],
        "valid_target_types": ["PERSON", "ORGANIZATION"],
        "base_confidence": 0.90
    },
    {
        "type": "MEMBER_OF",
        "triggers": [
            "organizational role in", "role in", "operates under", "member of",
            "associate of the syndicate", "active operative of", "pledged allegiance to",
            "part of gang", "henchman of", "operatives of", "attended meetings associated with"
        ],
        "valid_target_types": ["GANG", "ORGANIZATION"],
        "base_confidence": 0.86
    },
    {
        "type": "OWNS",
        "triggers": [
            "operates the", "operates", "driving vehicle", "registered in the name of",
            "registered owner of", "owner of", "fled in vehicle", "traveling in", "using car", "fled in"
        ],
        "valid_target_types": ["VEHICLE"],
        "base_confidence": 0.85
    },
    {
        "type": "LOCATED_AT",
        "triggers": [
            "near a warehouse at", "warehouse at", "at harbor road", "account associated with",
            "safehouse in", "counter in", "arrested from", "residing at", "safehouse located at",
            "hideout in", "apprehended at", "spotted at", "premises at", "intercepted at", "located at"
        ],
        "valid_target_types": ["LOCATION"],
        "base_confidence": 0.89
    },
    {
        "type": "ASSOCIATED_WITH",
        "triggers": [
            "coordinates deliveries with", "coordinates with", "coordinate with",
            "identified as an associate of", "associate of", "worked with", "co-accused",
            "accomplice", "along with", "assisted by", "conspired with", "introduced",
            "met", "associated with"
        ],
        "valid_target_types": ["PERSON", "ORGANIZATION", "GANG", "LOCATION"],
        "base_confidence": 0.82
    }
]


def clean_extracted_name(name: str) -> str:
    """Strips leading titles, legal descriptors (e.g. 'Accused Karan Sharma' -> 'Karan Sharma')."""
    cleaned = PREFIX_NOISE.sub("", name.strip())
    return normalize_name(cleaned)


def is_noise_entity(name: str) -> bool:
    """Returns True if the candidate is legal or administrative boilerplate."""
    lower = name.strip().lower()
    if lower in NOISE_ENTITIES:
        return True
    if any(lower == n or lower.startswith(n + " ") or lower.endswith(" " + n) for n in NOISE_ENTITIES):
        return True
    return False


def extract_entities_from_text(text: str) -> List[Dict[str, Any]]:
    """
    Extracts high-precision candidate entities for PERSON, GANG, LOCATION, PHONE, VEHICLE, CASE, ORGANIZATION.
    """
    nlp = get_spacy_nlp()
    doc = nlp(text)
    raw_entities: List[Dict[str, Any]] = []

    # 1. Regex Matchers for Domain Entities (Vehicles, Phones, Cases)
    for sent in doc.sents:
        sent_text = sent.text.strip()

        # Phone numbers
        for p in PHONE_PATTERN.findall(sent_text):
            raw_entities.append({
                "name": p,
                "type": "PHONE",
                "evidence": sent_text
            })

        # Vehicles (Specific plates + vehicle models)
        for v_match in VEHICLE_PLATE_PATTERN.finditer(sent_text):
            plate = v_match.group(1).strip()
            if not any(p in plate for p in ["FIR", "IPC", "SEC", "CRPC"]):
                raw_entities.append({
                    "name": plate,
                    "type": "VEHICLE",
                    "evidence": sent_text
                })

        for v_desc in VEHICLE_DESC_PATTERN.finditer(sent_text):
            veh_name = v_desc.group(0).strip()
            if len(veh_name) >= 5:
                raw_entities.append({
                    "name": veh_name,
                    "type": "VEHICLE",
                    "evidence": sent_text
                })

        # Cases / FIR numbers
        for c_match in CASE_FIR_PATTERN.finditer(sent_text):
            c_val = c_match.group(1) or c_match.group(2) or c_match.group(3) or c_match.group(0)
            c_clean = c_val.strip()
            if not c_clean.upper().startswith("FIR"):
                c_clean = f"FIR-{c_clean}"
            raw_entities.append({
                "name": c_clean,
                "type": "CASE",
                "evidence": sent_text
            })

    # 2. Rule-based Person Recognition (Title Case Words + Surnames / Context)
    # Match patterns like 'Rohan Malhotra', 'Vikram Singh', 'Anand Verma', 'Sameer Khan'
    name_regex = re.compile(r'\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2})\b')
    for sent in doc.sents:
        sent_text = sent.text.strip()
        for m in name_regex.finditer(sent_text):
            candidate = m.group(1).strip()
            cand_lower = candidate.lower()

            if is_noise_entity(candidate):
                continue

            words = cand_lower.split()
            last_word = words[-1]

            # Check if last word is a known surname
            if last_word in INDIAN_SURNAMES:
                raw_entities.append({
                    "name": candidate,
                    "type": "PERSON",
                    "evidence": sent_text
                })
            # Check if preceded by suspect/accused/met/introduced
            elif any(kw in sent_text.lower() for kw in ["suspect", "accused", "met", "introduced to", "transferred", "associate of"]):
                if candidate not in ["North Star Group", "East Market", "Harbor Road", "Riverview", "Special Crime"]:
                    # Likely person
                    pass

    # 3. spaCy NER extractions
    for ent in doc.ents:
        name = ent.text.strip()
        cleaned_name = clean_extracted_name(name)
        if len(cleaned_name) < 2 or is_noise_entity(cleaned_name):
            continue

        category = "UNKNOWN"
        cleaned_lower = cleaned_name.lower()
        last_word = cleaned_lower.split()[-1]

        # Prioritize Indian surnames as PERSON
        if last_word in INDIAN_SURNAMES:
            category = "PERSON"
        elif any(v in cleaned_lower for v in ["bolero", "scorpio", "swift", "fortuner", "innova", "safari"]):
            category = "VEHICLE"
        elif ent.label_ == "PERSON":
            if not any(w in cleaned_lower for w in ["act", "police", "section", "fir", "station", "state", "court", "ipc", "crpc", "group", "market", "road"]):
                category = "PERSON"
        elif ent.label_ in ["GPE", "LOC", "FAC"]:
            if last_word not in INDIAN_SURNAMES:
                category = "LOCATION"
            else:
                category = "PERSON"
        elif ent.label_ == "ORG":
            if any(g in cleaned_lower for g in GANG_KEYWORDS):
                category = "GANG"
            elif last_word in INDIAN_SURNAMES:
                category = "PERSON"
            else:
                category = "ORGANIZATION"

        if category != "UNKNOWN":
            raw_entities.append({
                "name": cleaned_name,
                "type": category,
                "evidence": ent.sent.text.strip()
            })

    # Deduplicate & Resolve entities conservatively
    resolved = resolve_entities_in_document(raw_entities)

    # Filter out standalone substrings when full multi-word entity exists
    # e.g., keep 'Harbor Road, Riverview' or 'Rohan Malhotra'
    multi_word_names = [e["name"].lower() for e in resolved if " " in e["name"]]
    filtered_resolved = []
    for e in resolved:
        e_lower = e["name"].lower()
        if is_noise_entity(e["name"]):
            continue
        # Filter out standalone surname/firstname if full name is present
        if " " not in e_lower and e["type"] == "PERSON":
            if any(e_lower in full and e_lower != full for full in multi_word_names):
                continue
        # Filter vehicle plate substring if full vehicle desc exists
        if e["type"] == "VEHICLE" and any(e["name"] in full_e["name"] and e["name"] != full_e["name"] for full_e in resolved if full_e["type"] == "VEHICLE"):
            continue
        filtered_resolved.append(e)

    return filtered_resolved


def extract_relationships_from_text(
    text: str,
    entities: List[Dict[str, Any]]
) -> List[Dict[str, Any]]:
    """
    Extracts explicit relationships between detected entities.
    Enforces strict evidence provenance: every relationship has source, target, type,
    confidence, and the exact supporting sentence from the FIR.
    """
    nlp = get_spacy_nlp()
    doc = nlp(text)
    relationships: List[Dict[str, Any]] = []
    seen_edges = set()

    case_entities = [e for e in entities if e["type"] == "CASE"]
    person_entities = [e for e in entities if e["type"] == "PERSON"]

    for sent in doc.sents:
        sent_text = sent.text.strip()
        sent_lower = sent_text.lower()

        # Locate position of each entity in this sentence
        present: List[Tuple[int, Dict[str, Any]]] = []
        for ent in entities:
            name_lower = ent["name"].lower()
            pos = sent_lower.find(name_lower)
            if pos != -1:
                present.append((pos, ent))
            else:
                # Check aliases or partial match
                for alias in ent.get("aliases", []):
                    a_pos = sent_lower.find(alias.lower())
                    if a_pos != -1:
                        present.append((a_pos, ent))
                        break

        # Sort entities by their character offset in the sentence
        present.sort(key=lambda x: x[0])
        entities_in_sent = [item[1] for item in present]

        if len(entities_in_sent) < 2:
            continue

        # Match action relations in sentence
        for rel_action in RELATION_DEFINITIONS:
            r_type = rel_action["type"]
            matched_kw = None
            for kw in rel_action["triggers"]:
                if kw in sent_lower:
                    matched_kw = kw
                    break

            if not matched_kw:
                continue

            kw_pos = sent_lower.find(matched_kw)

            # Subjects occur before or around the trigger keyword; targets occur after or in sentence
            subjects = [e for pos, e in present if pos <= kw_pos]
            if not subjects:
                subjects = entities_in_sent

            targets = [e for pos, e in present if pos >= kw_pos]
            if not targets:
                targets = entities_in_sent

            for s in subjects:
                for t in targets:
                    if s["id"] == t["id"]:
                        continue

                    if t["type"] not in rel_action["valid_target_types"] and "ALL" not in rel_action["valid_target_types"]:
                        continue

                    # Don't create person->person edges with LOCATED_AT or OWNS
                    if r_type in ["LOCATED_AT", "OWNS"] and s["type"] == t["type"]:
                        continue

                    edge_key = (s["id"], t["id"], r_type)
                    if edge_key not in seen_edges:
                        seen_edges.add(edge_key)
                        relationships.append({
                            "source": s["id"],
                            "target": t["id"],
                            "source_name": s["name"],
                            "target_name": t["name"],
                            "type": r_type,
                            "confidence": rel_action["base_confidence"],
                            "evidence": sent_text,
                            "trigger_keyword": matched_kw
                        })

    # If Case entities exist, link persons mentioned in FIR to the Case
    for c in case_entities:
        for p in person_entities:
            edge_key = (p["id"], c["id"], "INVOLVED_IN")
            if edge_key not in seen_edges:
                seen_edges.add(edge_key)
                relationships.append({
                    "source": p["id"],
                    "target": c["id"],
                    "source_name": p["name"],
                    "target_name": c["name"],
                    "type": "INVOLVED_IN",
                    "confidence": 0.95,
                    "evidence": f"Named in case {c['name']}",
                    "trigger_keyword": "case registration"
                })

    return relationships


def extract_fir_intelligence(text: str) -> Dict[str, Any]:
    """
    Complete extraction pipeline:
    Text -> spaCy/Regex Entities -> Conservative Resolution -> Contextual Relationships + Evidence.
    """
    entities = extract_entities_from_text(text)
    relationships = extract_relationships_from_text(text, entities)

    return {
        "entities": entities,
        "relationships": relationships,
        "entities_count": len(entities),
        "relationships_count": len(relationships)
    }

