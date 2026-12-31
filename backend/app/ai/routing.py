from __future__ import annotations

from dataclasses import dataclass

CATEGORY_DEPARTMENT_MAP: dict[str, dict[str, str]] = {
    "Platform Access": {
        "department": "Infrastructure Ops",
        "rationale": "Platform outages, gateway timeouts, and upload endpoint errors are owned by Infrastructure Ops.",
    },
    "Identity & SSO": {
        "department": "Identity & Access",
        "rationale": "MFA lockouts, SAML/OAuth errors, and account authentication resets route to Identity & Access.",
    },
    "Evaluation": {
        "department": "Academic Review",
        "rationale": "Capstone grading, rubric feedback, and overdue evaluations route to Academic Review.",
    },
    "Mentorship": {
        "department": "Mentor Operations",
        "rationale": "Mentor scheduling collisions and pod review bookings are managed by Mentor Operations.",
    },
    "Credentials": {
        "department": "Registrar & Records",
        "rationale": "Certificates, transcripts, and legal name amendments are handled by Registrar & Records.",
    },
    "LMS Content": {
        "department": "Curriculum Support",
        "rationale": "Course datasets, module entitlements, and lesson media issues route to Curriculum Support.",
    },
}


@dataclass
class RoutingRecommendation:
    recommended_department: str
    rationale: str
    alternative_department: str | None
    requires_operator_approval: bool = True


def route_by_category(
    predicted_category: str,
    class_probabilities: dict[str, float] | None = None,
    confidence: float = 1.0,
) -> RoutingRecommendation:
    primary = CATEGORY_DEPARTMENT_MAP.get(
        predicted_category,
        {
            "department": "Infrastructure Ops",
            "rationale": f"Fallback routing for unmapped category '{predicted_category}'.",
        },
    )

    alt_department: str | None = None
    if class_probabilities and confidence < 0.75:
        ranked = sorted(class_probabilities.items(), key=lambda kv: kv[1], reverse=True)
        for cat, prob in ranked:
            if cat != predicted_category and prob >= 0.12:
                candidate = CATEGORY_DEPARTMENT_MAP.get(cat, {}).get("department")
                if candidate and candidate != primary["department"]:
                    alt_department = candidate
                    break

    return RoutingRecommendation(
        recommended_department=primary["department"],
        rationale=primary["rationale"],
        alternative_department=alt_department,
        requires_operator_approval=True,
    )
