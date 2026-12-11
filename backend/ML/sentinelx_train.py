import json
from pathlib import Path
import joblib
import pandas as pd

from sklearn.model_selection import train_test_split
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

from xgboost import XGBRegressor

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "ml_models" / "sentinelx_features.csv"
MODEL_PATH = BASE_DIR / "ml_models" / "sentinelx_xgboost_pipeline.joblib"
METADATA_PATH = BASE_DIR / "ml_models" / "model_metadata.json"


def train_pipeline(data_csv_path=None, save_model=True):
    # ============================================
    # 1. LOAD DATA
    # ============================================
    target_data_path = Path(data_csv_path) if data_csv_path else DATA_PATH
    if not target_data_path.exists():
        raise FileNotFoundError(f"Feature dataset not found: {target_data_path}")

    df = pd.read_csv(target_data_path)
    print("Dataset shape:", df.shape)

    # ============================================
    # 2. DEFINE FEATURES AND TARGET
    # ============================================
    X = df.drop(columns=["suspect_id", "risk_score"], errors="ignore")
    y = df["risk_score"]

    print("\nFeatures:", X.columns.tolist())
    print("\nTarget summary:\n", y.describe())

    # ============================================
    # 3. IDENTIFY CATEGORICAL COLUMNS
    # ============================================
    categorical_features = [
        col for col in [
            "primary_crime_type",
            "primary_location",
            "gang_affiliation",
            "primary_relationship_type"
        ] if col in X.columns
    ]

    numerical_features = [
        col for col in X.columns
        if col not in categorical_features
    ]

    # ============================================
    # 4. PREPROCESSING
    # ============================================
    preprocessor = ColumnTransformer(
        transformers=[
            (
                "categorical",
                OneHotEncoder(handle_unknown="ignore"),
                categorical_features
            ),
            (
                "numerical",
                "passthrough",
                numerical_features
            )
        ]
    )

    # ============================================
    # 5. XGBOOST MODEL
    # ============================================
    model = XGBRegressor(
        n_estimators=300,
        max_depth=5,
        learning_rate=0.05,
        subsample=0.8,
        colsample_bytree=0.8,
        objective="reg:squarederror",
        random_state=42
    )

    # ============================================
    # 6. COMPLETE PIPELINE
    # ============================================
    pipeline = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("model", model)
        ]
    )

    # ============================================
    # 7. TRAIN / TEST SPLIT
    # ============================================
    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42
    )

    print("\nTraining samples:", len(X_train))
    print("Testing samples:", len(X_test))

    # ============================================
    # 8. TRAIN
    # ============================================
    print("\nTraining XGBoost pipeline...")
    pipeline.fit(X_train, y_train)
    print("Training complete!")

    # ============================================
    # 9. EVALUATION
    # ============================================
    predictions = pipeline.predict(X_test)
    mae = mean_absolute_error(y_test, predictions)
    mse = mean_squared_error(y_test, predictions)
    rmse = mse ** 0.5
    r2 = r2_score(y_test, predictions)

    print("\n==============================")
    print("       MODEL RESULTS")
    print("==============================")
    print(f"MAE  : {mae:.2f}")
    print(f"RMSE : {rmse:.2f}")
    print(f"R²   : {r2:.4f}")

    # ============================================
    # 10. FEATURE IMPORTANCE
    # ============================================
    reg_model = pipeline.named_steps["model"]
    preprocessor_model = pipeline.named_steps["preprocessor"]
    feature_names = preprocessor_model.get_feature_names_out()

    importance = pd.Series(
        reg_model.feature_importances_,
        index=feature_names
    ).sort_values(ascending=False)

    print("\n==============================")
    print("TOP 15 FEATURE IMPORTANCE")
    print("==============================")
    print(importance.head(15))

    # ============================================
    # 11. SAVE PIPELINE & METADATA
    # ============================================
    if save_model:
        MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(pipeline, MODEL_PATH)
        print(f"\nSaved trained pipeline to: {MODEL_PATH}")

        metadata = {
            "model_type": "XGBoost Regressor Pipeline",
            "mae": round(float(mae), 4),
            "rmse": round(float(rmse), 4),
            "r2_score": round(float(r2), 4),
            "features_input": list(X.columns),
            "categorical_features": categorical_features,
            "numerical_features": numerical_features,
            "top_features": importance.head(15).to_dict()
        }
        with open(METADATA_PATH, "w", encoding="utf-8") as f:
            json.dump(metadata, f, indent=2)
        print(f"Saved metadata to: {METADATA_PATH}")

    return {
        "pipeline": pipeline,
        "mae": mae,
        "rmse": rmse,
        "r2": r2,
        "top_features": importance.head(15).to_dict()
    }


if __name__ == "__main__":
    train_pipeline()