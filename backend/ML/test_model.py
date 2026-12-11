"""
SentinelX ML Diagnostic & Test Suite
"""
import warnings
from pathlib import Path
import sys

warnings.filterwarnings("ignore", category=UserWarning, module="sklearn")

# Add backend directory to sys.path
backend_dir = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(backend_dir))

from app.services.ai_risk_predictor import predict_risk, get_model_info


def main():
    print("=" * 60)
    print(" SentinelX ML Diagnostic")
    print("=" * 60)

    # 1. Model Status & Performance
    info = get_model_info()
    print(f"\nModel Status : {info['status'].upper()}")
    print("Model        : XGBoost Regressor")
    print("Dataset      : 1,800 subjects")

    print("\nPerformance")
    print("------------")
    print(f"R2           : {info['metrics']['r2_score']}")
    print(f"MAE          : {info['metrics']['mae']}")
    print(f"RMSE         : {info['metrics']['rmse']}")

    print("\nTop Features")
    print("------------")
    for idx, (feat, imp) in enumerate(list(info['top_features'].items())[:5], 1):
        clean_feat = feat.replace("numerical__", "").replace("categorical__", "")
        print(f"{idx}. {clean_feat:<26} {imp * 100:.2f}%")

    # 2. Test Subjects (Full 28-feature specifications)
    test_suspects = [
        {
            "title": "High-Risk Syndicate Kingpin",
            "data": {
                "suspect_id": "S0001",
                "age": 48,
                "degree_centrality": 0.42,
                "betweenness_centrality": 0.35,
                "closeness_centrality": 0.38,
                "eigenvector_centrality": 0.45,
                "pagerank": 0.045,
                "connected_cases": 9,
                "known_associates": 18,
                "previous_convictions": 5,
                "years_active": 16,
                "states_active_in": 6,
                "encrypted_comms_detected": 42,
                "burner_phones_count": 8,
                "suspicious_transactions": 25,
                "estimated_illegal_wealth_lakhs": 450.0,
                "community_size": 18,
                "community_avg_risk": 82.5,
                "is_community_leader": 1,
                "has_international_links": 1,
                "has_political_connections": 1,
                "is_repeat_offender": 1,
                "has_pending_warrants": 1,
                "is_absconding": 1,
                "primary_crime_type": "Extortion",
                "crime_severity": 10,
                "primary_location": "Delhi",
                "gang_affiliation": "D-Company Syndicate",
                "primary_relationship_type": "COMMANDS"
            }
        },
        {
            "title": "Low-Risk First-Time Offender",
            "data": {
                "suspect_id": "S1240",
                "age": 21,
                "degree_centrality": 0.01,
                "betweenness_centrality": 0.00,
                "closeness_centrality": 0.05,
                "eigenvector_centrality": 0.01,
                "pagerank": 0.001,
                "connected_cases": 1,
                "known_associates": 2,
                "previous_convictions": 0,
                "years_active": 1,
                "states_active_in": 1,
                "encrypted_comms_detected": 0,
                "burner_phones_count": 0,
                "suspicious_transactions": 0,
                "estimated_illegal_wealth_lakhs": 0.0,
                "community_size": 4,
                "community_avg_risk": 35.0,
                "is_community_leader": 0,
                "has_international_links": 0,
                "has_political_connections": 0,
                "is_repeat_offender": 0,
                "has_pending_warrants": 0,
                "is_absconding": 0,
                "primary_crime_type": "Vehicle Theft",
                "crime_severity": 4,
                "primary_location": "Noida",
                "gang_affiliation": "Independent",
                "primary_relationship_type": "OPERATES_WITH"
            }
        }
    ]

    print("\n" + "-" * 60)
    print("Sample Inference")
    print("-" * 60)

    for case in test_suspects:
        s_id = case['data']['suspect_id']
        res = predict_risk(case['data'])
        print(f"\nSubject: {s_id} ({case['title']})")
        print(f"\nPredicted Risk Score: {res['predicted_risk_score']} / 100")
        print(f"Risk Tier: {res['risk_tier'].title()}")
        print("\nKey contributing features:")
        for d in res['key_risk_drivers']:
            print(f"  * {d}")

    print("\n" + "=" * 60)


if __name__ == "__main__":
    main()
