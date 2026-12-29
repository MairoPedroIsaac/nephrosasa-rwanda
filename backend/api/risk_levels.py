"""The one place that turns the model's probability into a risk level. Also used by nephrosasa-ai/."""
MEDIUM_FROM = 0.45
HIGH_FROM = 0.70


def get_risk_label(probability):
    if probability < MEDIUM_FROM:
        return 'LOW'
    if probability < HIGH_FROM:
        return 'MEDIUM'
    return 'HIGH'
