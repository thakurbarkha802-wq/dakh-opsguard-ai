from __future__ import annotations

from dataclasses import dataclass
import re


@dataclass(frozen=True)
class PriorityFeature:
    feature: str
    points: int
    reason: str


@dataclass
class PriorityResult:
    recommended_priority: str
    score: int
    contributing_features: list[PriorityFeature]
    reasons: list[str]
    warnings: list[str]


HIGH_URGENCY_PATTERNS: list[tuple[str, str, int, str]] = [
    (r"\b(502|503|504|outage|unavailable|down)\b", "service_outage", 35, "Explicit service outage or 5xx error indicator"),
    (r"\b(locked out|cannot sign in|unable to authenticate|mfa|lockout)\b", "access_lockout", 30, "Account or assessment access lockout detected"),
    (r"\b(deadline|exam|assessment)\b", "deadline_or_exam", 25, "Hard deadline or active assessment impact mentioned"),
    (r"\b(cohort|classmates|multiple students|\d+\s+students)\b", "cohort_impact", 25, "Multi-student or cohort-wide blast radius"),
    (r"\b(overdue|breach|urgent|immediately|blocker|blocked)\b", "escalation_urgency", 20, "Explicit urgency or SLA breach indicator"),
    (r"\b(double-booked|conflict|overlaps)\b", "schedule_collision", 15, "Live session scheduling conflict"),
]

TIME_SENSITIVITY_PATTERNS: list[tuple[str, str, int, str]] = [
    (r"\b(today|now|within\s+\d+\s*(h|hr|hrs|hour|hours)|<\s*\d+h|\d+\s*minutes)\b", "imminent_window", 20, "Imminent time window (hours/minutes)"),
    (r"\b(\d+\s*days?\s+ago|\d+h\s+overdue)\b", "elapsed_sla", 15, "Extended wait time or overdue SLA"),
]

CATEGORY_RISK_WEIGHTS: dict[str, tuple[int, str]] = {
    "Platform Access": (20, "Platform Access issues can block cohort submissions"),
    "Identity & SSO": (20, "Identity & SSO lockouts block authenticated portal access"),
    "Evaluation": (12, "Evaluation delays affect student progression milestones"),
    "Mentorship": (10, "Mentorship conflicts impact scheduled live reviews"),
    "Credentials": (4, "Credential amendments are typically non-blocking"),
    "LMS Content": (4, "LMS content issues are usually single-user or non-urgent"),
}


def recommend_priority(text: str, category: str | None = None) -> PriorityResult:
    cleaned = text.strip()
    lowered = cleaned.lower()
    features: list[PriorityFeature] = []
    warnings: list[str] = []

    if len(cleaned) < 20:
        warnings.append(
            "Insufficient information: ticket text is under 20 characters; priority estimate has high uncertainty."
        )

    for pattern, name, pts, reason in HIGH_URGENCY_PATTERNS:
        if re.search(pattern, lowered):
            features.append(PriorityFeature(feature=name, points=pts, reason=reason))

    for pattern, name, pts, reason in TIME_SENSITIVITY_PATTERNS:
        if re.search(pattern, lowered):
            features.append(PriorityFeature(feature=name, points=pts, reason=reason))

    if category and category in CATEGORY_RISK_WEIGHTS:
        pts, reason = CATEGORY_RISK_WEIGHTS[category]
        features.append(PriorityFeature(feature=f"category:{category}", points=pts, reason=reason))

    if not any(f.feature in {"imminent_window", "elapsed_sla", "deadline_or_exam"} for f in features):
        warnings.append(
            "No explicit deadline or time-sensitivity window found in text; verify SLA urgency manually."
        )

    total_score = sum(f.points for f in features)
    if total_score >= 70:
        priority = "Critical"
    elif total_score >= 40:
        priority = "High"
    elif total_score >= 15:
        priority = "Medium"
    else:
        priority = "Low"

    reasons = [f.reason for f in features] if features else [
        "No urgency, outage, or deadline indicators detected; defaulted to Low priority."
    ]

    return PriorityResult(
        recommended_priority=priority,
        score=total_score,
        contributing_features=features,
        reasons=reasons,
        warnings=warnings,
    )
