# predict.py
# NephroSasa Rwanda - Prediction Module
# Uses the same 10 columns as the trained model

import sys
from pathlib import Path

import joblib
import pandas as pd

# The app and this module share the same risk cut-offs
sys.path.append(str(Path(__file__).resolve().parent.parent / 'backend' / 'api'))
import risk_levels

# Load the trained model and scaler
model = joblib.load('models/nephrosasa_model.pkl')
scaler = joblib.load('models/nephrosasa_scaler.pkl')

def get_risk_label(probability):
    """
    Convert model probability (0 to 1) into risk level.
    """
    return risk_levels.get_risk_label(probability).lower(), probability

def predict_kidney_risk(patient_data):
    """
    Predict kidney risk level from patient vital readings.
    
    Args:
        patient_data (dict): Expected to contain 10 specific keys (SystolicBP, DiastolicBP, 
            FastingBloodSugar, HbA1c, SerumCreatinine, GFR, BUNLevels, Age, Smoking, 
            FamilyHistoryKidneyDisease). The DataFrame built from this will have shape (1, 10).
            
    Returns:
        dict: Contains 'risk_level' ('low', 'medium', 'high'), 'confidence' percentage, 
            raw 'probability', and a descriptive 'message'.
            
    Processing steps:
        - Converts the dictionary to a pandas DataFrame (shape 1x10).
        - Reorders columns to strictly match training data expectations.
        - Scales the data using the pre-fitted joblib StandardScaler.
        - Predicts using the RandomForest model and assigns a risk category.
    """
    # Convert to DataFrame
    patient_df = pd.DataFrame([patient_data])
    
    # Match exact column order from training
    expected_columns = [
        'SystolicBP', 'DiastolicBP', 'FastingBloodSugar', 'HbA1c',
        'SerumCreatinine', 'GFR', 'BUNLevels', 'Age', 'Smoking',
        'FamilyHistoryKidneyDisease'
    ]
    patient_df = patient_df[expected_columns]
    
    # Scale the input
    patient_scaled = scaler.transform(patient_df)
    
    # Get probability of CKD
    probability = model.predict_proba(patient_scaled)[0][1]
    
    # Convert to risk level
    risk_level, prob_value = get_risk_label(probability)
    
    return {
        "risk_level": risk_level,
        "confidence": round(prob_value * 100, 2),
        "probability": round(prob_value, 4),
        "message": f"Kidney risk level is {risk_level.upper()} with {round(prob_value * 100, 2)}% confidence"
    }

# Test the function
if __name__ == "__main__":
    sample_patient = {
        'SystolicBP': 130.0,
        'DiastolicBP': 85.0,
        'FastingBloodSugar': 6.1,
        'HbA1c': 5.8,
        'SerumCreatinine': 1.1,
        'GFR': 95.0,
        'BUNLevels': 15.0,
        'Age': 45.0,
        'Smoking': 0,
        'FamilyHistoryKidneyDisease': 1
    }
    
    result = predict_kidney_risk(sample_patient)
    print(f"Risk Level: {result['risk_level'].upper()}")
    print(f"Confidence: {result['confidence']}%")
    print(f"Message: {result['message']}")