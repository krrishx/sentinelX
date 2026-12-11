"""
Phase 3: Local LLM Service via Ollama
Connects to Ollama's local HTTP API (localhost:11434) for:
- Suspect intelligence report generation
- Natural language graph queries
- Investigation narrative synthesis

Falls back to a sophisticated template engine when Ollama is unavailable.
"""
import logging
from typing import Optional

import httpx

logger = logging.getLogger("sentinelx.ai.llm_service")

OLLAMA_BASE_URL = "http://localhost:11434"
DEFAULT_MODEL = "llama3.1:8b"
TIMEOUT = 120.0  # LLM inference can be slow on CPU

_ollama_available: Optional[bool] = None


async def _check_ollama() -> bool:
    """Check if Ollama is running locally."""
    global _ollama_available
    if _ollama_available is not None:
        return _ollama_available

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            if response.status_code == 200:
                data = response.json()
                models = [m.get("name", "") for m in data.get("models", [])]
                _ollama_available = True
                logger.info(f"Ollama available. Models: {models}")
                return True
    except Exception as e:
        logger.info(f"Ollama not available ({e}). Using template fallback.")

    _ollama_available = False
    return False


async def generate_text(prompt: str, system_prompt: str = "", model: str = DEFAULT_MODEL) -> str:
    """Generate text using Ollama LLM or fallback."""
    if await _check_ollama():
        try:
            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})

            async with httpx.AsyncClient(timeout=TIMEOUT) as client:
                response = await client.post(
                    f"{OLLAMA_BASE_URL}/api/chat",
                    json={
                        "model": model,
                        "messages": messages,
                        "stream": False,
                        "options": {
                            "temperature": 0.7,
                            "top_p": 0.9,
                            "num_predict": 1024,
                        }
                    }
                )

                if response.status_code == 200:
                    data = response.json()
                    content = data.get("message", {}).get("content", "")
                    if content:
                        return content.strip()

        except Exception as e:
            logger.warning(f"Ollama generation failed: {e}")

    # Fallback: return empty to signal caller to use template
    return ""


async def generate_suspect_report(
    name: str,
    risk_score: float,
    degree_centrality: float,
    betweenness_centrality: float,
    connected_cases: int,
    known_associates: int,
    community: str = "Unknown",
    crimes: list[str] = None,
    locations: list[str] = None,
) -> str:
    """Generate an AI-powered suspect intelligence report."""

    system_prompt = """You are SentinelX AI, an advanced criminal intelligence analysis system used by Indian law enforcement agencies. 
You generate precise, professional intelligence briefs about criminal suspects based on network analysis data.
Your reports must be factual, data-driven, and actionable. Use formal intelligence report language.
Keep responses under 250 words. Do not use markdown formatting."""

    crimes_str = ", ".join(crimes) if crimes else "Under Investigation"
    locations_str = ", ".join(locations) if locations else "Multiple Jurisdictions"

    prompt = f"""Generate a suspect intelligence brief for the following profile:

SUSPECT: {name}
RISK SCORE: {risk_score}/100
NETWORK METRICS:
- Degree Centrality: {degree_centrality:.4f} (measures direct connections)
- Betweenness Centrality: {betweenness_centrality:.4f} (measures bridge influence)
LINKED CASES: {connected_cases}
CONFIRMED ASSOCIATES: {known_associates}
SYNDICATE/COMMUNITY: {community}
CRIME CATEGORIES: {crimes_str}
OPERATING TERRITORY: {locations_str}

Based on the network analysis data, generate an intelligence assessment covering:
1. Threat Assessment (based on risk score and centrality metrics)
2. Network Role (based on centrality — is this person a leader, bridge, peripheral member?)
3. Operational Pattern (inferred from connected cases and associates)
4. Recommended Surveillance Actions"""

    llm_response = await generate_text(prompt, system_prompt)

    if llm_response:
        return llm_response

    # Template fallback (used when Ollama is not running)
    if risk_score >= 80:
        threat = "CRITICAL threat level"
        action = "Immediate coordinated interception and 24/7 surveillance recommended"
    elif risk_score >= 60:
        threat = "HIGH threat level"
        action = "Active intelligence gathering and periodic surveillance warranted"
    elif risk_score >= 40:
        threat = "ELEVATED threat level"
        action = "Regular monitoring and background verification advised"
    else:
        threat = "MODERATE threat level"
        action = "Standard watch-list protocol with periodic reviews"

    if betweenness_centrality >= 0.5:
        role = "serves as a critical bridge node connecting distinct criminal clusters"
    elif degree_centrality >= 0.5:
        role = "maintains an extensive direct network of criminal contacts"
    else:
        role = "operates in a relatively contained segment of the criminal network"

    return (
        f"INTELLIGENCE ASSESSMENT — {name}\n\n"
        f"THREAT LEVEL: {threat}. Subject carries a computed risk score of {risk_score}/100 "
        f"based on network topology analysis and criminal history profiling.\n\n"
        f"NETWORK ROLE: Subject {role}. Degree centrality of {degree_centrality:.4f} indicates "
        f"{'significant' if degree_centrality > 0.4 else 'limited'} direct network reach, while "
        f"betweenness centrality of {betweenness_centrality:.4f} suggests "
        f"{'high strategic positioning' if betweenness_centrality > 0.4 else 'constrained intermediary influence'}.\n\n"
        f"OPERATIONAL SCOPE: Currently linked to {connected_cases} active case(s) with "
        f"{known_associates} confirmed criminal associate(s). "
        f"Affiliated with {community} syndicate cluster. "
        f"Primary criminal activities: {crimes_str}. Operating territory: {locations_str}.\n\n"
        f"RECOMMENDED ACTION: {action}."
    )


async def generate_investigation_report(
    case_id: str,
    suspects: list[dict],
    relationships: list[dict],
    communities: list[dict],
) -> dict:
    """Generate a complete AI investigation report for a case."""

    suspects_text = "\n".join([
        f"- {s.get('name', 'Unknown')} (Risk: {s.get('risk_score', 0)}/100, "
        f"Centrality: {s.get('degree_centrality', 0):.3f})"
        for s in suspects[:10]
    ])

    rels_text = "\n".join([
        f"- {r.get('source', '?')} → {r.get('target', '?')} ({r.get('relation', 'connected')})"
        for r in relationships[:15]
    ])

    system_prompt = """You are SentinelX AI generating a formal investigation report. 
Structure your response with sections: Executive Summary, Key Findings, Suspect Analysis, 
Network Patterns, and Recommended Actions. Be precise and actionable."""

    prompt = f"""Generate an investigation intelligence report for Case {case_id}.

TOP SUSPECTS:
{suspects_text}

KEY RELATIONSHIPS:
{rels_text}

COMMUNITY CLUSTERS DETECTED: {len(communities)}

Provide a structured intelligence report with tactical recommendations."""

    llm_response = await generate_text(prompt, system_prompt)

    if llm_response:
        return {
            "case_ref": case_id,
            "generated_by": "sentinelx_ai_llm",
            "model": DEFAULT_MODEL,
            "report_text": llm_response,
            "source": "ollama_llm"
        }

    # Template fallback
    top_suspect = suspects[0] if suspects else {"name": "Unknown", "risk_score": 0}
    return {
        "case_ref": case_id,
        "generated_by": "sentinelx_ai_template",
        "model": "template_engine",
        "report_text": (
            f"INVESTIGATION REPORT — {case_id}\n\n"
            f"EXECUTIVE SUMMARY: Analysis of the criminal network surrounding {case_id} reveals "
            f"{len(suspects)} persons of interest across {len(communities)} syndicate clusters. "
            f"The primary suspect, {top_suspect.get('name', 'Unknown')}, carries a risk score of "
            f"{top_suspect.get('risk_score', 0)}/100.\n\n"
            f"KEY FINDINGS: {len(relationships)} criminal relationships have been mapped. "
            f"Network topology analysis indicates {'complex multi-layered' if len(relationships) > 10 else 'emerging'} "
            f"syndicate structure.\n\n"
            f"RECOMMENDED ACTIONS: Coordinate inter-agency intelligence sharing. "
            f"Prioritize surveillance on top-ranked suspects. Deploy electronic monitoring "
            f"on identified communication channels."
        ),
        "source": "template_fallback"
    }


async def natural_language_query(
    question: str,
    graph_context: dict,
) -> str:
    """
    Phase 4: Natural Language Querying
    Translates user questions into graph-aware answers.
    """

    nodes_summary = []
    for n in graph_context.get("nodes", [])[:20]:
        props = n.get("properties", {})
        nodes_summary.append(
            f"  - {n.get('id')}: {n.get('label')} (Type: {n.get('type')}, "
            f"Risk: {props.get('risk_score', 'N/A')})"
        )

    edges_summary = []
    for e in graph_context.get("edges", [])[:20]:
        edges_summary.append(
            f"  - {e.get('source')} → {e.get('target')} ({e.get('relation')}, weight: {e.get('weight', 1.0)})"
        )

    system_prompt = """You are SentinelX AI, a criminal intelligence query assistant.
You have access to a criminal network graph. Answer questions about suspects, relationships,
cases, and communities based ONLY on the provided data. Be concise and factual.
If you cannot answer from the data, say so clearly."""

    prompt = f"""CRIMINAL NETWORK DATA:

NODES (Suspects & Cases):
{chr(10).join(nodes_summary)}

EDGES (Relationships):
{chr(10).join(edges_summary)}

USER QUESTION: {question}

Answer the question using ONLY the network data above."""

    llm_response = await generate_text(prompt, system_prompt)

    if llm_response:
        return llm_response

    # Template fallback for common queries
    q_lower = question.lower()
    nodes = graph_context.get("nodes", [])
    edges = graph_context.get("edges", [])

    if "connected to" in q_lower or "linked to" in q_lower:
        # Find the person mentioned
        for node in nodes:
            name = node.get("label", "").lower()
            if any(part in q_lower for part in name.split()):
                node_id = node.get("id")
                connections = [
                    e for e in edges
                    if e.get("source") == node_id or e.get("target") == node_id
                ]
                connected_names = []
                for c in connections:
                    other_id = c["target"] if c["source"] == node_id else c["source"]
                    other_node = next((n for n in nodes if n["id"] == other_id), None)
                    if other_node:
                        connected_names.append(f"{other_node['label']} ({c.get('relation', 'connected')})")
                if connected_names:
                    return f"{node['label']} is connected to: {', '.join(connected_names)}"

    if "highest risk" in q_lower or "most dangerous" in q_lower:
        person_nodes = [n for n in nodes if n.get("type") == "Person"]
        if person_nodes:
            top = max(person_nodes, key=lambda n: n.get("properties", {}).get("risk_score", 0))
            return f"The highest risk suspect is {top['label']} with risk score {top['properties'].get('risk_score', 'N/A')}/100."

    if "how many" in q_lower:
        if "suspect" in q_lower or "person" in q_lower:
            count = sum(1 for n in nodes if n.get("type") == "Person")
            return f"There are {count} suspects/persons in the current intelligence network."
        if "case" in q_lower:
            count = sum(1 for n in nodes if n.get("type") == "Case")
            return f"There are {count} cases in the current intelligence network."

    return (
        f"Based on the current network data: the graph contains {len(nodes)} entities "
        f"and {len(edges)} relationships. Please refine your question for a more specific answer."
    )


async def get_ollama_status() -> dict:
    """Check Ollama availability and list models."""
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
            if response.status_code == 200:
                data = response.json()
                models = [m.get("name", "") for m in data.get("models", [])]
                return {
                    "status": "online",
                    "models": models,
                    "default_model": DEFAULT_MODEL,
                    "url": OLLAMA_BASE_URL
                }
    except Exception:
        pass

    return {
        "status": "offline",
        "models": [],
        "default_model": DEFAULT_MODEL,
        "url": OLLAMA_BASE_URL,
        "fallback": "template_engine",
        "instructions": "Install Ollama from https://ollama.com then run: ollama pull llama3.1:8b"
    }
