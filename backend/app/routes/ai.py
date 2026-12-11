"""
FastAPI Route for AI & Machine Learning Services:
- XGBoost Risk Prediction
- Model Performance Metrics & Feature Importance
- Retraining triggers
"""
from typing import Any, Dict, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.ai_risk_predictor import predict_risk, get_model_info

router = APIRouter(prefix="/api/ai", tags=["AI & Machine Learning"])


class SuspectRiskPredictionRequest(BaseModel):
    suspect_id: Optional[str] = "S0001"
    age: Optional[float] = 35.0
    degree_centrality: Optional[float] = 0.05
    betweenness_centrality: Optional[float] = 0.02
    closeness_centrality: Optional[float] = 0.15
    eigenvector_centrality: Optional[float] = 0.04
    pagerank: Optional[float] = 0.003
    connected_cases: Optional[float] = 3.0
    known_associates: Optional[float] = 5.0
    previous_convictions: Optional[float] = 1.0
    years_active: Optional[float] = 6.0
    states_active_in: Optional[float] = 2.0
    encrypted_comms_detected: Optional[float] = 5.0
    burner_phones_count: Optional[float] = 2.0
    suspicious_transactions: Optional[float] = 3.0
    estimated_illegal_wealth_lakhs: Optional[float] = 45.0
    community_size: Optional[float] = 12.0
    community_avg_risk: Optional[float] = 65.0
    is_community_leader: Optional[float] = 0.0
    has_international_links: Optional[float] = 0.0
    has_political_connections: Optional[float] = 0.0
    is_repeat_offender: Optional[float] = 0.0
    has_pending_warrants: Optional[float] = 1.0
    is_absconding: Optional[float] = 0.0
    primary_crime_type: Optional[str] = "Extortion"
    crime_severity: Optional[float] = 6.0
    primary_location: Optional[str] = "Delhi"
    gang_affiliation: Optional[str] = "Independent"
    primary_relationship_type: Optional[str] = "OPERATES_WITH"


@router.post("/predict-risk")
def predict_suspect_risk(payload: SuspectRiskPredictionRequest):
    """Run real-time XGBoost ML inference to predict risk score, threat level, and drivers."""
    try:
        data = payload.model_dump()
        result = predict_risk(data)
        result["suspect_id"] = payload.suspect_id
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Risk prediction error: {str(e)}")


@router.get("/model-info")
def get_ml_model_info():
    """Get active XGBoost model performance metrics (MAE, RMSE, R²) and top feature importance."""
    try:
        return get_model_info()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to retrieve model info: {str(e)}")


@router.post("/retrain")
def retrain_model():
    """Trigger background retraining of the XGBoost pipeline."""
    try:
        from ML.sentinelx_train import train_pipeline
        metrics = train_pipeline(save_model=True)
        return {
            "status": "success",
            "message": "XGBoost pipeline successfully retrained and updated in-memory.",
            "metrics": {
                "mae": round(float(metrics["mae"]), 4),
                "rmse": round(float(metrics["rmse"]), 4),
                "r2_score": round(float(metrics["r2"]), 4),
                "top_features": metrics["top_features"]
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Retraining failed: {str(e)}")
