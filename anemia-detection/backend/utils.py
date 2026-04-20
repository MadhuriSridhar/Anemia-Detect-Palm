def risk_from_probability(probability: float) -> str:
    """
    Map sigmoid probability (0..1) into a discrete risk label.

    Thresholds:
    - < 0.4: Low Risk
    - 0.4 to < 0.7: Moderate Risk
    - >= 0.7: High Risk
    """
    if probability < 0.4:
        return "Low Risk"
    if probability < 0.7:
        return "Moderate Risk"
    return "High Risk"

