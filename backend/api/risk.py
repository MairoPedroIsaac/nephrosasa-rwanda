"""The kidney risk model. Its score is saved but hidden until a clinician has reviewed it."""
import logging

import joblib
import pandas as pd
from django.conf import settings

logger = logging.getLogger(__name__)

MODELS = settings.BASE_DIR / 'api' / 'ml_models'
try:
    model = joblib.load(MODELS / 'nephrosasa_model.pkl')
    scaler = joblib.load(MODELS / 'nephrosasa_scaler.pkl')
except Exception as error:
    logger.warning('Risk model not loaded: %s', error)
    model = scaler = None


def get_risk_label(probability):
    if probability < 0.45:
        return 'LOW'
    if probability < 0.70:
        return 'MEDIUM'
    return 'HIGH'


def score(log):
    """Return (label, percentage) for a reading, or (None, None) without a model."""
    if model is None or scaler is None:
        return None, None

    def value(field, default):
        return float(field) if field is not None else default

    # Values the app does not collect use the same fixed defaults as before
    features = pd.DataFrame([{
        'SystolicBP': float(log.systolic_bp),
        'DiastolicBP': float(log.diastolic_bp),
        'FastingBloodSugar': float(log.blood_sugar),
        'HbA1c': value(log.hba1c, 5.5),
        'SerumCreatinine': value(log.creatinine, 1.0),
        'GFR': value(log.gfr, 90.0),
        'BUNLevels': value(log.bun, 15.0),
        'Age': 45.0,
        'Smoking': 0,
        'FamilyHistoryKidneyDisease': 0,
    }])
    probability = float(model.predict_proba(scaler.transform(features))[0][1])
    return get_risk_label(probability), round(probability * 100, 2)
