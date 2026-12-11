"""
Integration test for FastAPI FIR endpoints and SHAP explainability.
"""
import json
import sys
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

fir_text = """
FIRST INFORMATION REPORT
PS Special Cell, New Delhi. FIR No. 104/2026.
Accused Vikram "Viper" Singh instructed Rajesh Malhotra on phone 9811223344.
Rajesh Malhotra transferred money to Anand Roy through hawala counter in Mumbai.
Deepak Sharma supplied weapon country-made pistol to accused shooter Karan Sharma.
Accused Karan Sharma fled in vehicle DL-01-AB-4921 registered to Pooja Deshmukh.
"""

def test_api():
    print("Testing POST /api/fir/upload endpoint...")
    r = client.post('/api/fir/upload', data={'raw_text': fir_text, 'document_title': 'FIR 104/2026'})
    assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
    data = r.json()

    print(f" [+] Document ID: {data.get('document_id')}")
    print(f" [+] Entities count: {data.get('entities_count')}")
    print(f" [+] Relationships count: {data.get('relationships_count')}")
    print(f" [+] Nodes count in graph: {len(data.get('graph', {}).get('nodes', []))}")
    print(f" [+] Edges count in graph: {len(data.get('graph', {}).get('edges', []))}")

    person_nodes = [n for n in data.get('graph', {}).get('nodes', []) if n.get('type') == 'person']
    assert len(person_nodes) > 0, "Expected person nodes in graph"

    p0 = person_nodes[0]
    print("\nSample Person Node Analysis:")
    print(f"  Label                   : {p0.get('label')}")
    print(f"  Analytical Risk Estimate: {p0.get('risk_score')} / 100")
    print(f"  Risk Tier               : {p0.get('risk_tier')}")
    print(f"  SHAP Status             : {p0.get('shap_explanation', {}).get('status')}")
    print("  Top SHAP features       :")
    for f in p0.get('shap_explanation', {}).get('features', [])[:4]:
        print(f"    * {f.get('feature')}: {f.get('shap_value'):+.3f} ({f.get('direction')})")

    # Test edge evidence
    for edge in data.get('graph', {}).get('edges', [])[:3]:
        print(f"\nEdge: {edge.get('source')} --[{edge.get('type')}]--> {edge.get('target')}")
        print(f"  Evidence: \"{edge.get('evidence')}\"")
        print(f"  Confidence: {edge.get('confidence')}")

    print("\n" + "=" * 60)
    print(" [+] ALL API INTEGRATION TESTS PASSED!")
    print("=" * 60)

if __name__ == "__main__":
    test_api()
