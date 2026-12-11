"""
Conservative Entity Resolution Service for SentinelX
Normalizes entity names, extracts nicknames/aliases, and prevents aggressive false merging.
Matches against existing database suspects conservatively.
"""
import re
from typing import List, Dict, Any, Optional, Tuple

def normalize_name(name: str) -> str:
    """Cleans punctuation, titles, and whitespace from personal names."""
    if not name:
        return ""
    # Remove titles
    cleaned = re.sub(r"^(Shri|Smt|Mr\.|Mrs\.|Ms\.|Dr\.|Adv\.|Inspector|SI|Constable)\s+", "", name, flags=re.IGNORECASE)
    cleaned = re.sub(r"[^\w\s\-\.\'\"]", "", cleaned)
    return " ".join(cleaned.split()).strip()

def extract_alias_from_name(raw_name: str) -> Tuple[str, List[str]]:
    """
    Extracts alias/nickname if formatted like 'Vikram "Viper" Singh' or 'Rajesh @ Shadow'.
    Returns (canonical_name, [aliases]).
    """
    aliases = []
    # Match quoted alias: Vikram "Viper" Singh
    quote_match = re.search(r'[\"\'\“]([^\s\"\'\”]+)[\"\'\”]', raw_name)
    if quote_match:
        aliases.append(quote_match.group(1))
        canonical = re.sub(r'[\"\'\“][^\s\"\'\”]+[\"\'\”]', '', raw_name)
        canonical = " ".join(canonical.split()).strip()
        return canonical, aliases

    # Match @ or alias keyword: Rajesh @ Shadow or Rajesh alias Shadow
    alias_match = re.search(r'\s+(?:@|alias|a\.k\.a\.|aka)\s+([\w\s]+)', raw_name, flags=re.IGNORECASE)
    if alias_match:
        aliases.append(alias_match.group(1).strip())
        canonical = raw_name[:alias_match.start()].strip()
        return canonical, aliases

    return normalize_name(raw_name), []

def are_entities_same(name1: str, name2: str) -> bool:
    """
    Conservative matching:
    - Exact match (case-insensitive)
    - Full surname + first name match
    Does NOT merge 'Raj Kumar' with 'R. Kumar' automatically without additional corroboration.
    """
    n1 = normalize_name(name1).lower()
    n2 = normalize_name(name2).lower()

    if not n1 or not n2:
        return False

    if n1 == n2:
        return True

    # Check if one is an exact alias of the other
    c1, a1 = extract_alias_from_name(name1)
    c2, a2 = extract_alias_from_name(name2)
    if c1.lower() == c2.lower() and c1:
        return True

    for a in a1:
        if a.lower() == n2 or a.lower() in [x.lower() for x in a2]:
            return True

    return False

def resolve_entities_in_document(raw_entities: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Deduplicates entities within a single document conservatively.
    Assigns stable IDs: E001, E002, etc.
    """
    resolved: List[Dict[str, Any]] = []
    name_to_resolved_idx: Dict[str, int] = {}

    for ent in raw_entities:
        raw_name = ent.get("name", "").strip()
        if not raw_name or len(raw_name) < 2:
            continue

        ent_type = ent.get("type", "UNKNOWN").upper()
        canonical_name, aliases = extract_alias_from_name(raw_name)
        norm_key = (canonical_name.lower(), ent_type)

        matched_idx = None
        # Check exact key first
        if norm_key in name_to_resolved_idx:
            matched_idx = name_to_resolved_idx[norm_key]
        else:
            # Check conservative match against existing resolved entities of same type
            for idx, existing in enumerate(resolved):
                if existing["type"] == ent_type and are_entities_same(existing["name"], canonical_name):
                    matched_idx = idx
                    break

        if matched_idx is not None:
            # Merge aliases and mentions
            existing_ent = resolved[matched_idx]
            for a in aliases:
                if a not in existing_ent["aliases"]:
                    existing_ent["aliases"].append(a)
            existing_ent["mentions_count"] = existing_ent.get("mentions_count", 1) + 1
            if ent.get("evidence") and ent["evidence"] not in existing_ent["evidence_snippets"]:
                existing_ent["evidence_snippets"].append(ent["evidence"])
        else:
            # Create new resolved entity
            new_id = f"E{len(resolved) + 1:03d}"
            new_entry = {
                "id": new_id,
                "name": canonical_name,
                "type": ent_type,
                "aliases": aliases,
                "mentions_count": 1,
                "evidence_snippets": [ent.get("evidence")] if ent.get("evidence") else [],
                "attributes": ent.get("attributes", {})
            }
            name_to_resolved_idx[norm_key] = len(resolved)
            resolved.append(new_entry)

    return resolved
