from __future__ import annotations

from collections import Counter
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
import logging
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, precision_recall_fscore_support
from sklearn.model_selection import train_test_split

from app.ai.dataset import DATASET_DISCLAIMER, SYNTHETIC_TRAINING_DATA, LabelledExample

logger = logging.getLogger(__name__)

MODEL_VERSION = "tfidf-logreg-v1.0.0"
DEFAULT_ARTIFACT_PATH = (
    Path(__file__).resolve().parents[2] / "artifacts" / "ticket_classifier_v1.joblib"
)


@dataclass
class TermContribution:
    term: str
    weight: float
    direction: str


@dataclass
class ClassificationResult:
    predicted_category: str
    confidence: float
    calibrated: bool
    low_confidence: bool
    uncertainty_reason: str | None
    top_terms: list[TermContribution]
    explanation: str
    class_probabilities: dict[str, float]
    model_version: str


class TicketClassifierService:
    """TF-IDF + LogisticRegression ticket classifier with coefficient-based explainability."""

    def __init__(self, artifact_path: Path = DEFAULT_ARTIFACT_PATH) -> None:
        self.artifact_path = artifact_path
        self.vectorizer: TfidfVectorizer | None = None
        self.base_model: LogisticRegression | None = None
        self.calibrated_model: CalibratedClassifierCV | None = None
        self.calibrated: bool = False
        self.classes: list[str] = []
        self.metrics: dict[str, Any] = {}
        self.trained_at: str = ""
        self.model_version: str = MODEL_VERSION

    def load_or_train(self) -> None:
        if self.artifact_path.exists():
            try:
                bundle = joblib.load(self.artifact_path)
                if bundle.get("model_version") == MODEL_VERSION:
                    self._apply_bundle(bundle)
                    logger.info("Loaded ticket classifier artifact %s", self.artifact_path)
                    return
            except Exception as exc:
                logger.warning("Failed to load classifier artifact (%s); retraining.", exc)
        self.train_and_save(SYNTHETIC_TRAINING_DATA)

    def _apply_bundle(self, bundle: dict[str, Any]) -> None:
        self.vectorizer = bundle["vectorizer"]
        self.base_model = bundle["base_model"]
        self.calibrated_model = bundle["calibrated_model"]
        self.calibrated = bool(bundle["calibrated"])
        self.classes = list(bundle["classes"])
        self.metrics = dict(bundle["metrics"])
        self.trained_at = str(bundle["trained_at"])
        self.model_version = str(bundle["model_version"])

    def train_and_save(
        self,
        examples: list[LabelledExample],
        test_size: float = 0.25,
        random_state: int = 42,
    ) -> dict[str, Any]:
        if len(examples) < 4:
            raise ValueError("At least 4 labelled examples are required to train and evaluate.")

        texts = [e.text for e in examples]
        labels = [e.category for e in examples]
        counts = Counter(labels)
        min_class_count = min(counts.values())

        # Safely handle insufficient class examples for stratified splitting
        can_stratify = min_class_count >= 2 and int(len(examples) * test_size) >= len(counts)
        X_train, X_test, y_train, y_test = train_test_split(
            texts,
            labels,
            test_size=test_size,
            random_state=random_state,
            stratify=labels if can_stratify else None,
        )

        vectorizer = TfidfVectorizer(
            ngram_range=(1, 2),
            stop_words="english",
            sublinear_tf=True,
            max_features=3000,
        )
        X_train_vec = vectorizer.fit_transform(X_train)
        X_test_vec = vectorizer.transform(X_test)

        base_model = LogisticRegression(max_iter=1000, C=2.0, random_state=random_state)
        base_model.fit(X_train_vec, y_train)

        # Calibrate only when every training class has >= 3 examples for 3-fold CV
        train_counts = Counter(y_train)
        can_calibrate = len(train_counts) >= 2 and min(train_counts.values()) >= 3
        calibrated_model: CalibratedClassifierCV | None = None
        if can_calibrate:
            calibrated_model = CalibratedClassifierCV(
                estimator=LogisticRegression(max_iter=1000, C=2.0, random_state=random_state),
                cv=3,
                method="sigmoid",
            )
            calibrated_model.fit(X_train_vec, y_train)

        eval_model = calibrated_model if calibrated_model is not None else base_model
        y_pred = eval_model.predict(X_test_vec)
        class_labels = list(base_model.classes_)
        eval_labels = sorted(set(class_labels) | set(y_test) | set(y_pred))

        precision, recall, f1, support = precision_recall_fscore_support(
            y_test, y_pred, labels=eval_labels, zero_division=0
        )
        macro_p, macro_r, macro_f1, _ = precision_recall_fscore_support(
            y_test, y_pred, average="macro", zero_division=0
        )
        cm = confusion_matrix(y_test, y_pred, labels=eval_labels).tolist()

        per_class = {
            lbl: {
                "precision": round(float(precision[i]), 4),
                "recall": round(float(recall[i]), 4),
                "f1": round(float(f1[i]), 4),
                "support": int(support[i]),
            }
            for i, lbl in enumerate(eval_labels)
        }

        metrics: dict[str, Any] = {
            "evaluation_type": "held-out synthetic test split (no train/eval overlap)",
            "dataset_disclaimer": DATASET_DISCLAIMER,
            "total_examples": len(examples),
            "train_size": len(X_train),
            "test_size": len(X_test),
            "stratified": can_stratify,
            "calibrated": can_calibrate,
            "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
            "precision_macro": round(float(macro_p), 4),
            "recall_macro": round(float(macro_r), 4),
            "f1_macro": round(float(macro_f1), 4),
            "labels": eval_labels,
            "confusion_matrix": cm,
            "per_class": per_class,
        }

        trained_at = datetime.now(timezone.utc).isoformat()
        bundle = {
            "model_version": MODEL_VERSION,
            "trained_at": trained_at,
            "vectorizer": vectorizer,
            "base_model": base_model,
            "calibrated_model": calibrated_model,
            "calibrated": can_calibrate,
            "classes": class_labels,
            "metrics": metrics,
        }

        self.artifact_path.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(bundle, self.artifact_path)
        self._apply_bundle(bundle)
        logger.info(
            "Trained %s (accuracy=%.3f, f1_macro=%.3f, calibrated=%s)",
            MODEL_VERSION,
            metrics["accuracy"],
            metrics["f1_macro"],
            can_calibrate,
        )
        return metrics

    def classify(self, text: str) -> ClassificationResult:
        if self.vectorizer is None or self.base_model is None:
            self.load_or_train()

        assert self.vectorizer is not None
        assert self.base_model is not None

        cleaned = text.strip()
        X_vec = self.vectorizer.transform([cleaned])
        prob_model = self.calibrated_model if self.calibrated_model is not None else self.base_model
        probs = prob_model.predict_proba(X_vec)[0]
        model_classes = list(prob_model.classes_)

        sorted_idx = np.argsort(probs)[::-1]
        best_idx = int(sorted_idx[0])
        second_idx = int(sorted_idx[1]) if len(sorted_idx) > 1 else best_idx

        predicted_category = model_classes[best_idx]
        confidence = float(probs[best_idx])
        second_conf = float(probs[second_idx]) if len(sorted_idx) > 1 else 0.0
        margin = confidence - second_conf

        # Compute exact LogisticRegression feature contributions for the predicted class
        base_class_idx = list(self.base_model.classes_).index(predicted_category)
        coef_row = self.base_model.coef_[base_class_idx]
        feature_names = self.vectorizer.get_feature_names_out()

        row_dense = X_vec.toarray()[0]
        nonzero_indices = np.where(row_dense > 0)[0]

        contributions: list[TermContribution] = []
        for idx in nonzero_indices:
            weight = float(row_dense[idx] * coef_row[idx])
            if abs(weight) > 1e-6:
                contributions.append(
                    TermContribution(
                        term=str(feature_names[idx]),
                        weight=round(weight, 4),
                        direction="supporting" if weight >= 0 else "opposing",
                    )
                )

        contributions.sort(key=lambda c: abs(c.weight), reverse=True)
        top_terms = contributions[:6]

        low_confidence = False
        uncertainty_reason: str | None = None
        if len(nonzero_indices) == 0:
            low_confidence = True
            uncertainty_reason = (
                "Input contains no vocabulary terms learned by the TF-IDF model; prediction reflects prior class balance."
            )
        elif confidence < 0.55:
            low_confidence = True
            uncertainty_reason = (
                f"Top class probability ({confidence:.0%}) is below the 55% confidence threshold."
            )
        elif margin < 0.15:
            low_confidence = True
            uncertainty_reason = (
                f"Ambiguous input: '{predicted_category}' ({confidence:.0%}) is close to "
                f"'{model_classes[second_idx]}' ({second_conf:.0%})."
            )

        supporting_terms = [c.term for c in top_terms if c.direction == "supporting"][:4]
        if supporting_terms:
            explanation = (
                f"TF-IDF + LogisticRegression classified this request as '{predicted_category}' "
                f"({confidence:.0%} {'calibrated ' if self.calibrated else ''}probability) driven by "
                f"weighted terms: {', '.join(supporting_terms)}."
            )
        else:
            explanation = (
                f"Classified as '{predicted_category}' ({confidence:.0%}), but no strong positive "
                f"vocabulary terms matched; human review is advised."
            )

        prob_map = {
            cls: round(float(probs[i]), 4) for i, cls in enumerate(model_classes)
        }

        return ClassificationResult(
            predicted_category=predicted_category,
            confidence=round(confidence, 4),
            calibrated=self.calibrated,
            low_confidence=low_confidence,
            uncertainty_reason=uncertainty_reason,
            top_terms=top_terms,
            explanation=explanation,
            class_probabilities=prob_map,
            model_version=self.model_version,
        )

    def get_model_info(self) -> dict[str, Any]:
        if not self.metrics:
            self.load_or_train()
        return {
            "model_version": self.model_version,
            "algorithm": "TfidfVectorizer (1-2 ngrams) + LogisticRegression"
            + (" + CalibratedClassifierCV(sigmoid)" if self.calibrated else ""),
            "trained_at": self.trained_at,
            "artifact_path": str(self.artifact_path.name),
            "metrics": self.metrics,
        }


classifier_service = TicketClassifierService()
