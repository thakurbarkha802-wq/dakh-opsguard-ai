"""Synthetic labelled dataset for training and evaluating the baseline ticket classifier.

DISCLAIMER: All records below are synthetic demonstration examples created for
reproducible baseline training and evaluation. They do NOT represent real DAKH
company tickets, volumes, or operational distributions.
"""

from dataclasses import dataclass

DATASET_DISCLAIMER = (
    "Synthetic demonstration dataset (60 labelled examples across 6 operational categories). "
    "Does not represent real DAKH operational behaviour."
)


@dataclass(frozen=True)
class LabelledExample:
    text: str
    category: str


SYNTHETIC_TRAINING_DATA: list[LabelledExample] = [
    # Platform Access (10)
    LabelledExample("Internship submission portal returning 502 Bad Gateway on final PDF upload before deadline", "Platform Access"),
    LabelledExample("Upload endpoint timing out with HTTP 504 gateway error for cohort assignment portal", "Platform Access"),
    LabelledExample("Dashboard page crashes with 500 internal server error when submitting project zip", "Platform Access"),
    LabelledExample("Portal unavailable for 34 students trying to upload capstone deliverables", "Platform Access"),
    LabelledExample("Web portal file upload fails at 90 percent with network connection reset", "Platform Access"),
    LabelledExample("Submission gateway down ahead of 11:00 UTC cohort deadline", "Platform Access"),
    LabelledExample("Cannot reach internship placement portal; browser shows 502 proxy timeout", "Platform Access"),
    LabelledExample("Staging and production submission endpoint returning service unavailable 503", "Platform Access"),
    LabelledExample("PDF upload button unresponsive on student submission portal", "Platform Access"),
    LabelledExample("Cohort-wide portal outage blocking final project submission uploads", "Platform Access"),

    # Identity & SSO (10)
    LabelledExample("Hardware MFA token expired and locked out of SSO and student account", "Identity & SSO"),
    LabelledExample("Cannot sign in to assessment portal because two-factor authenticator code is rejected", "Identity & SSO"),
    LabelledExample("SSO SAML login loop redirecting back to sign-in page repeatedly", "Identity & SSO"),
    LabelledExample("Student account locked after multiple failed password attempts before exam", "Identity & SSO"),
    LabelledExample("Need temporary MFA bypass code after losing phone authenticator", "Identity & SSO"),
    LabelledExample("Password reset link expired immediately and account access is blocked", "Identity & SSO"),
    LabelledExample("OAuth single sign-on token invalid error when logging into student portal", "Identity & SSO"),
    LabelledExample("Account deactivated prematurely; unable to authenticate via campus SSO", "Identity & SSO"),
    LabelledExample("Hardware security key desynchronised during exam week login", "Identity & SSO"),
    LabelledExample("Identity verification needed to unlock suspended student login", "Identity & SSO"),

    # Evaluation (10)
    LabelledExample("Capstone project evaluation overdue by 36 hours and still awaiting reviewer assignment", "Evaluation"),
    LabelledExample("Submitted final project 3 days ago and grading rubric status has not updated", "Evaluation"),
    LabelledExample("Sprint assessment score missing from gradebook after evaluator review", "Evaluation"),
    LabelledExample("Project review pending beyond 48 hour SLA blocking cohort progression", "Evaluation"),
    LabelledExample("Need backup evaluator assigned for overdue capstone grading", "Evaluation"),
    LabelledExample("Rubric feedback comments not visible on evaluated assignment", "Evaluation"),
    LabelledExample("Re-evaluation appeal submitted for Module 4 practical assessment", "Evaluation"),
    LabelledExample("Peer review score calculation mismatch on final project evaluation", "Evaluation"),
    LabelledExample("Evaluator feedback incomplete for submitted architecture project", "Evaluation"),
    LabelledExample("Grading deadline passed and project evaluation remains unassigned", "Evaluation"),

    # Mentorship (10)
    LabelledExample("Mentor scheduling conflict double-booked sprint review session for two pods", "Mentorship"),
    LabelledExample("Pod calendar invite overlaps with another cohort mentorship session", "Mentorship"),
    LabelledExample("Assigned mentor did not join scheduled 1-on-1 coaching call", "Mentorship"),
    LabelledExample("Need to reschedule weekly mentor office hours due to timezone DST shift", "Mentorship"),
    LabelledExample("Backup mentor needed for Thursday sprint review check-in", "Mentorship"),
    LabelledExample("Mentor booking link shows no available slots for the next two weeks", "Mentorship"),
    LabelledExample("Double-booked mentor calendar invite for Cohort 2026-B pod review", "Mentorship"),
    LabelledExample("Requesting mentor reassignment after schedule incompatibility", "Mentorship"),
    LabelledExample("Sprint review session missing Zoom link in mentor calendar invite", "Mentorship"),
    LabelledExample("Mentor office hours cancelled last minute without replacement slot", "Mentorship"),

    # Credentials (10)
    LabelledExample("Legal name spelling mismatch on issued completion certificate PDF", "Credentials"),
    LabelledExample("Middle name spelled incorrectly on graduation certificate compared to passport", "Credentials"),
    LabelledExample("Need updated digital badge and certificate reissue after legal name change", "Credentials"),
    LabelledExample("Official transcript PDF missing completed elective credit hours", "Credentials"),
    LabelledExample("Certificate serial number verification link returning not found", "Credentials"),
    LabelledExample("Requesting signed enrollment verification letter for employer background check", "Credentials"),
    LabelledExample("Registrar records show old surname on diploma PDF", "Credentials"),
    LabelledExample("Transcript module weight inquiry and credit summary PDF request", "Credentials"),
    LabelledExample("Graduation credential PDF download missing registrar seal", "Credentials"),
    LabelledExample("Amendment needed for student ID and legal name on completion certificate", "Credentials"),

    # LMS Content (10)
    LabelledExample("Cannot open Week 6 lab dataset repository in learning workspace", "LMS Content"),
    LabelledExample("Module 3 video lecture playback stuck buffering in LMS", "LMS Content"),
    LabelledExample("Lab dataset entitlement missing for newly enrolled cohort student", "LMS Content"),
    LabelledExample("Broken download link for Week 5 starter notebook in curriculum portal", "LMS Content"),
    LabelledExample("Jupyter lab environment fails to launch from Week 4 lesson page", "LMS Content"),
    LabelledExample("Course reading PDF in Module 2 returns 404 resource not found", "LMS Content"),
    LabelledExample("Missing access to Week 6 learning resource and dataset files", "LMS Content"),
    LabelledExample("LMS module unlock schedule did not release Week 7 quiz", "LMS Content"),
    LabelledExample("Slide deck and lab instructions outdated in curriculum repository", "LMS Content"),
    LabelledExample("Entitlement sync needed for student to view optional track lessons", "LMS Content"),
]
