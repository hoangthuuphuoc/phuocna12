import argparse
import csv
import math
import random
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

import pandas as pd


DATA_FILE = Path("datasets/china.csv")
OUTPUT_CHART_DIR = Path("output_charts")
OUTPUT_REPORT_DIR = Path("output_reports")

NUMERIC_FEATURES = ["function_points", "loc", "requirements"]
CATEGORICAL_FEATURES = ["complexity"]
FEATURE_COLUMNS = NUMERIC_FEATURES + CATEGORICAL_FEATURES

TARGET_COLUMNS = {
    "test_cases": "actual_test_cases",
    "effort_person_days": "actual_effort_person_days",
    "duration_days": "actual_duration_days",
}

REQUIRED_COLUMNS = FEATURE_COLUMNS + list(TARGET_COLUMNS.values())
ALLOWED_COMPLEXITIES = ["Low", "Medium", "High"]
COMPLEXITY_FACTORS = {"Low": 0.85, "Medium": 1.0, "High": 1.2}
COMPLEXITY_ORDER = {"Low": 0.0, "Medium": 1.0, "High": 2.0}


class DataValidationError(ValueError):
    """Raised when the mock historical data cannot be used safely."""


class HistoricalKNNRegressor:
    """
    Small dependency-free regression fallback.

    The project should use scikit-learn RandomForest when installed. This
    fallback keeps the demo runnable on machines that have pandas/openpyxl but
    have not installed the full requirements yet.
    """

    def __init__(self, target_column: str, k: int = 5):
        self.target_column = target_column
        self.k = k
        self.training_rows: List[dict] = []
        self.ranges: Dict[str, float] = {}

    def fit(self, df: pd.DataFrame):
        self.training_rows = df[FEATURE_COLUMNS + [self.target_column]].to_dict("records")
        for column in NUMERIC_FEATURES:
            column_range = float(df[column].max() - df[column].min())
            self.ranges[column] = column_range if column_range > 0 else 1.0
        return self

    def predict(self, input_df: pd.DataFrame) -> List[float]:
        return [self._predict_one(row) for row in input_df.to_dict("records")]

    def _predict_one(self, project_row: dict) -> float:
        distances = []
        for historical_row in self.training_rows:
            distance = self._distance(project_row, historical_row)
            distances.append((distance, float(historical_row[self.target_column])))

        nearest = sorted(distances, key=lambda item: item[0])[: self.k]
        if nearest and nearest[0][0] == 0:
            return nearest[0][1]

        weighted_sum = 0.0
        weight_total = 0.0
        for distance, value in nearest:
            weight = 1.0 / (distance + 1e-6)
            weighted_sum += value * weight
            weight_total += weight

        return weighted_sum / weight_total if weight_total else 0.0

    def _distance(self, left: dict, right: dict) -> float:
        total = 0.0
        for column in NUMERIC_FEATURES:
            normalized_delta = (float(left[column]) - float(right[column])) / self.ranges[column]
            total += normalized_delta * normalized_delta

        left_complexity = COMPLEXITY_ORDER.get(str(left["complexity"]), 1.0)
        right_complexity = COMPLEXITY_ORDER.get(str(right["complexity"]), 1.0)
        complexity_delta = (left_complexity - right_complexity) / 2.0
        total += complexity_delta * complexity_delta
        return math.sqrt(total)


def load_data(path: Path | str = DATA_FILE) -> pd.DataFrame:
    data_path = Path(path)
    if not data_path.exists():
        raise FileNotFoundError(
            f"Data file not found: {data_path}. Put the Excel mock data in the "
            "project folder or pass another path with --data."
        )

    suffix = data_path.suffix.lower()
    if suffix == ".xlsx":
        return pd.read_excel(data_path, engine="openpyxl")
    if suffix == ".xls":
        return pd.read_excel(data_path)
    if suffix == ".csv":
        # Dùng engine python với sep=None để tự động nhận diện dấu phẩy (,) hoặc chấm phẩy (;)
        return pd.read_csv(data_path, sep=None, engine="python")

    raise ValueError("Unsupported data file. Use .xlsx, .xls, or .csv.")


def validate_data(df: pd.DataFrame) -> pd.DataFrame:
    if df.empty:
        raise DataValidationError("Data file is empty. Add historical test data rows.")

    missing_columns = [column for column in REQUIRED_COLUMNS if column not in df.columns]
    if missing_columns:
        raise DataValidationError(
            "Missing required columns: " + ", ".join(missing_columns)
        )

    clean_df = df.copy()
    numeric_columns = NUMERIC_FEATURES + list(TARGET_COLUMNS.values())
    for column in numeric_columns:
        converted = pd.to_numeric(clean_df[column], errors="coerce")
        invalid_values = clean_df.loc[converted.isna(), column].head(3).tolist()
        if invalid_values:
            raise DataValidationError(
                f"Column '{column}' must contain numeric values. "
                f"Invalid examples: {invalid_values}"
            )
        if (converted < 0).any():
            raise DataValidationError(f"Column '{column}' must not contain negative values.")
        clean_df[column] = converted

    complexity_values = clean_df["complexity"].astype(str).str.strip()
    if complexity_values.eq("").any():
        raise DataValidationError("Column 'complexity' must not contain empty values.")

    unknown_complexities = sorted(set(complexity_values) - set(ALLOWED_COMPLEXITIES))
    if unknown_complexities:
        raise DataValidationError(
            "Column 'complexity' only accepts Low, Medium, High. "
            f"Invalid values: {unknown_complexities}"
        )

    clean_df["complexity"] = complexity_values
    return clean_df


def validate_project_input(
    function_points: float,
    loc: float,
    requirements: float,
    complexity: str,
    planned_duration_days: Optional[float] = None,
) -> None:
    numeric_inputs = {
        "function_points": function_points,
        "loc": loc,
        "requirements": requirements,
    }
    for name, value in numeric_inputs.items():
        if value is None or float(value) < 0:
            raise ValueError(f"Input '{name}' must be a non-negative number.")

    if complexity not in ALLOWED_COMPLEXITIES:
        raise ValueError("Input 'complexity' must be Low, Medium, or High.")

    if planned_duration_days is not None and planned_duration_days <= 0:
        raise ValueError("Input 'planned_duration_days' must be greater than 0.")


def build_model():
    from sklearn.compose import ColumnTransformer
    from sklearn.ensemble import RandomForestRegressor
    from sklearn.pipeline import Pipeline
    from sklearn.preprocessing import OneHotEncoder

    preprocessor = ColumnTransformer(
        transformers=[
            ("num", "passthrough", NUMERIC_FEATURES),
            ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL_FEATURES),
        ]
    )

    model = RandomForestRegressor(
        n_estimators=250,
        random_state=42,
        max_depth=8,
    )

    return Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("model", model),
        ]
    )


def _has_sklearn() -> bool:
    try:
        import sklearn  # noqa: F401
        return True
    except ImportError:
        return False


def _train_test_split_indices(row_count: int, test_size: float = 0.2) -> Tuple[List[int], List[int]]:
    if row_count < 2:
        raise DataValidationError("At least 2 data rows are required to train and test.")

    indices = list(range(row_count))
    random.Random(42).shuffle(indices)
    test_count = max(1, int(round(row_count * test_size)))
    test_count = min(test_count, row_count - 1)
    return indices[test_count:], indices[:test_count]


def _mean_absolute_error(actual: Sequence[float], predicted: Sequence[float]) -> float:
    return sum(abs(float(a) - float(p)) for a, p in zip(actual, predicted)) / len(actual)


def _r2_score(actual: Sequence[float], predicted: Sequence[float]) -> float:
    actual_values = [float(value) for value in actual]
    predicted_values = [float(value) for value in predicted]
    mean_actual = sum(actual_values) / len(actual_values)
    total_sum = sum((value - mean_actual) ** 2 for value in actual_values)
    residual_sum = sum(
        (actual_value - predicted_value) ** 2
        for actual_value, predicted_value in zip(actual_values, predicted_values)
    )
    return 0.0 if total_sum == 0 else 1 - residual_sum / total_sum


def train_and_evaluate(df: pd.DataFrame):
    train_indices, test_indices = _train_test_split_indices(len(df))
    train_df = df.iloc[train_indices].reset_index(drop=True)
    test_df = df.iloc[test_indices].reset_index(drop=True)

    use_sklearn = _has_sklearn()
    models = {}
    metrics = {"model_type": "RandomForestRegressor" if use_sklearn else "HistoricalKNNRegressor"}
    test_results = {}

    for target_name, target_column in TARGET_COLUMNS.items():
        if use_sklearn:
            model = build_model()
            model.fit(train_df[FEATURE_COLUMNS], train_df[target_column])
        else:
            model = HistoricalKNNRegressor(target_column=target_column)
            model.fit(train_df)

        actual_values = test_df[target_column].tolist()
        predicted_values = model.predict(test_df[FEATURE_COLUMNS])
        predicted_values = [float(value) for value in predicted_values]

        models[target_name] = model
        metrics[f"{target_name}_mae"] = round(_mean_absolute_error(actual_values, predicted_values), 2)
        metrics[f"{target_name}_r2"] = round(_r2_score(actual_values, predicted_values), 2)
        test_results[f"actual_{target_name}"] = actual_values
        test_results[f"pred_{target_name}"] = predicted_values

    return models, metrics, test_results


def calculate_test_case_point(
    function_points: float,
    loc: float,
    requirements: float,
    complexity: str,
) -> float:
    complexity_factor = COMPLEXITY_FACTORS[complexity]
    loc_ksloc = loc / 1000.0
    test_case_point = (
        function_points * 0.18
        + loc_ksloc * 0.35
        + requirements * 0.65
    ) * complexity_factor
    return round(max(1.0, test_case_point), 2)


def calculate_effort_formula(test_case_point: float, complexity: str) -> float:
    productivity_by_complexity = {
        "Low": 3.2,
        "Medium": 2.7,
        "High": 2.2,
    }
    productivity = productivity_by_complexity[complexity]
    return round(test_case_point / productivity, 1)


def estimate_project(
    models,
    function_points: float,
    loc: float,
    requirements: float,
    complexity: str,
    planned_duration_days: Optional[float] = None,
):
    validate_project_input(
        function_points=function_points,
        loc=loc,
        requirements=requirements,
        complexity=complexity,
        planned_duration_days=planned_duration_days,
    )

    new_project = pd.DataFrame(
        [
            {
                "function_points": float(function_points),
                "loc": float(loc),
                "requirements": float(requirements),
                "complexity": complexity,
            }
        ]
    )

    estimated_cases = max(1, int(round(float(models["test_cases"].predict(new_project)[0]))))
    estimated_effort = round(max(0.1, float(models["effort_person_days"].predict(new_project)[0])), 1)
    predicted_duration = max(1, int(round(float(models["duration_days"].predict(new_project)[0]))))

    if planned_duration_days:
        estimated_duration = int(math.ceil(planned_duration_days))
        duration_source = "planned input"
    else:
        estimated_duration = predicted_duration
        duration_source = "duration model"

    recommended_team_size = max(1, math.ceil(estimated_effort / estimated_duration))
    baseline_tcp = calculate_test_case_point(function_points, loc, requirements, complexity)
    baseline_effort = calculate_effort_formula(baseline_tcp, complexity)

    return {
        "estimated_test_cases": estimated_cases,
        "estimated_effort_person_days": estimated_effort,
        "predicted_duration_days": predicted_duration,
        "estimated_duration_days": estimated_duration,
        "duration_source": duration_source,
        "recommended_team_size": recommended_team_size,
        "baseline_test_case_point": baseline_tcp,
        "baseline_effort_person_days": baseline_effort,
    }


def generate_report(project_input, prediction, metrics):
    return f"""
===== AI-assisted Test Effort Estimation Report =====

Input project:
- Function Points: {project_input["function_points"]}
- LOC: {project_input["loc"]}
- Requirements: {project_input["requirements"]}
- Complexity: {project_input["complexity"]}
- Planned duration: {project_input.get("planned_duration_days") or "not provided"}

Model:
- Model type: {metrics["model_type"]}
- Test case MAE/R2: {metrics["test_cases_mae"]} / {metrics["test_cases_r2"]}
- Effort MAE/R2: {metrics["effort_person_days_mae"]} / {metrics["effort_person_days_r2"]}
- Duration MAE/R2: {metrics["duration_days_mae"]} / {metrics["duration_days_r2"]}

Formula baseline:
- Test Case Point: {prediction["baseline_test_case_point"]}
- Formula effort: {prediction["baseline_effort_person_days"]} person-days

Estimation output:
- Estimated required test cases: {prediction["estimated_test_cases"]}
- Estimated test effort: {prediction["estimated_effort_person_days"]} person-days
- Predicted test duration: {prediction["predicted_duration_days"]} days
- Estimated schedule duration: {prediction["estimated_duration_days"]} days ({prediction["duration_source"]})
- Recommended team size: {prediction["recommended_team_size"]} tester(s)

====================================================
""".strip()


def save_report(report: str, prediction: dict, output_dir: Path | str = OUTPUT_REPORT_DIR):
    report_dir = Path(output_dir)
    report_dir.mkdir(exist_ok=True)

    text_path = report_dir / "estimation_report.txt"
    csv_path = report_dir / "estimation_result.csv"

    text_path.write_text(report + "\n", encoding="utf-8")
    with csv_path.open("w", newline="", encoding="utf-8") as output_file:
        writer = csv.DictWriter(output_file, fieldnames=list(prediction.keys()))
        writer.writeheader()
        writer.writerow(prediction)

    return text_path, csv_path


def plot_actual_vs_predicted(ax, actual, predicted, title, x_label, y_label):
    ax.scatter(actual, predicted, alpha=0.75, s=70)

    min_value = min(min(actual), min(predicted))
    max_value = max(max(actual), max(predicted))

    ax.plot(
        [min_value, max_value],
        [min_value, max_value],
        linestyle="--",
        linewidth=2,
        label="Ideal prediction",
    )

    ax.set_title(title, fontsize=13, fontweight="bold")
    ax.set_xlabel(x_label)
    ax.set_ylabel(y_label)
    ax.grid(True, alpha=0.3)
    ax.legend()


def plot_estimation_summary(ax, prediction):
    labels = [
        "Test cases",
        "Effort\nperson-days",
        "Duration\ndays",
        "Team size",
    ]

    values = [
        prediction["estimated_test_cases"],
        prediction["estimated_effort_person_days"],
        prediction["estimated_duration_days"],
        prediction["recommended_team_size"],
    ]

    bars = ax.bar(labels, values)
    for bar, value in zip(bars, values):
        ax.text(
            bar.get_x() + bar.get_width() / 2,
            bar.get_height(),
            str(value),
            ha="center",
            va="bottom",
            fontsize=10,
            fontweight="bold",
        )

    ax.set_title("Testing Estimation Summary", fontsize=13, fontweight="bold")
    ax.set_ylabel("Estimated value")
    ax.grid(True, axis="y", alpha=0.3)


def show_all_charts_together(
    test_results,
    prediction,
    save_image: bool = True,
    show_window: bool = False,
    output_dir: Path | str = OUTPUT_CHART_DIR,
):
    try:
        if not show_window:
            import matplotlib

            matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except ImportError:
        print("Chart skipped: matplotlib is not installed. Run: pip install -r requirements.txt")
        return None

    chart_dir = Path(output_dir)
    chart_dir.mkdir(exist_ok=True)

    fig, axes = plt.subplots(2, 2, figsize=(16, 10))
    fig.suptitle(
        "AI-assisted Test Effort Estimation Dashboard",
        fontsize=18,
        fontweight="bold",
    )

    plot_actual_vs_predicted(
        ax=axes[0, 0],
        actual=test_results["actual_test_cases"],
        predicted=test_results["pred_test_cases"],
        title="Actual vs Predicted Test Cases",
        x_label="Actual test cases",
        y_label="Predicted test cases",
    )

    plot_actual_vs_predicted(
        ax=axes[0, 1],
        actual=test_results["actual_effort_person_days"],
        predicted=test_results["pred_effort_person_days"],
        title="Actual vs Predicted Test Effort",
        x_label="Actual effort, person-days",
        y_label="Predicted effort, person-days",
    )

    plot_actual_vs_predicted(
        ax=axes[1, 0],
        actual=test_results["actual_duration_days"],
        predicted=test_results["pred_duration_days"],
        title="Actual vs Predicted Test Duration",
        x_label="Actual duration, days",
        y_label="Predicted duration, days",
    )

    plot_estimation_summary(
        ax=axes[1, 1],
        prediction=prediction,
    )

    plt.tight_layout(rect=[0, 0, 1, 0.95])

    image_path = chart_dir / "test_effort_estimation_dashboard.png"
    if save_image:
        plt.savefig(image_path, dpi=180)
    if show_window:
        plt.show()
    plt.close(fig)
    return image_path


def _prompt_float(label: str, default: float) -> float:
    raw_value = input(f"{label} [{default}]: ").strip()
    return default if raw_value == "" else float(raw_value)


def _prompt_optional_float(label: str, default: Optional[float]) -> Optional[float]:
    default_label = "blank" if default is None else str(default)
    raw_value = input(f"{label} [{default_label}]: ").strip()
    if raw_value == "":
        return default
    return float(raw_value)


def _prompt_complexity(default: str) -> str:
    raw_value = input(f"Complexity Low/Medium/High [{default}]: ").strip()
    return default if raw_value == "" else raw_value


def collect_project_input(args):
    if not args.interactive:
        return {
            "function_points": args.function_points,
            "loc": args.loc,
            "requirements": args.requirements,
            "complexity": args.complexity,
            "planned_duration_days": args.planned_duration,
        }

    return {
        "function_points": _prompt_float("Function Points", args.function_points),
        "loc": _prompt_float("LOC", args.loc),
        "requirements": _prompt_float("Number of requirements", args.requirements),
        "complexity": _prompt_complexity(args.complexity),
        "planned_duration_days": _prompt_optional_float(
            "Planned duration days, leave blank to use model prediction",
            args.planned_duration,
        ),
    }


def parse_args():
    parser = argparse.ArgumentParser(
        description="AI-assisted Test Effort Estimation Tool for project P10."
    )
    parser.add_argument("--data", default=str(DATA_FILE), help="Path to mock historical data file.")
    parser.add_argument("--function-points", type=float, default=320)
    parser.add_argument("--loc", type=float, default=18500)
    parser.add_argument("--requirements", type=float, default=75)
    parser.add_argument("--complexity", choices=ALLOWED_COMPLEXITIES, default="Medium")
    parser.add_argument(
        "--planned-duration",
        type=float,
        default=None,
        help="Optional planned duration. If omitted, the duration model is used.",
    )
    parser.add_argument("--interactive", action="store_true", help="Enter input values from keyboard.")
    parser.add_argument("--no-charts", action="store_true", help="Skip dashboard image generation.")
    parser.add_argument("--show-charts", action="store_true", help="Open chart window if matplotlib is available.")
    parser.add_argument("--report-dir", default=str(OUTPUT_REPORT_DIR))
    parser.add_argument("--chart-dir", default=str(OUTPUT_CHART_DIR))
    return parser.parse_args()


def main():
    args = parse_args()

    try:
        df = validate_data(load_data(args.data))
        models, metrics, test_results = train_and_evaluate(df)
        project_input = collect_project_input(args)
        prediction = estimate_project(models=models, **project_input)

        report = generate_report(project_input, prediction, metrics)
        text_path, csv_path = save_report(report, prediction, args.report_dir)

        print(report)
        print()
        print(f"Report saved: {text_path}")
        print(f"Result CSV saved: {csv_path}")

        if not args.no_charts:
            chart_path = show_all_charts_together(
                test_results=test_results,
                prediction=prediction,
                save_image=True,
                show_window=args.show_charts,
                output_dir=args.chart_dir,
            )
            if chart_path:
                print(f"Dashboard saved: {chart_path}")

        if metrics["model_type"] != "RandomForestRegressor":
            print()
            print("Note: scikit-learn is not installed, so the demo used HistoricalKNNRegressor.")
            print("Install requirements.txt to run the RandomForest ML model.")

        return 0
    except (FileNotFoundError, ValueError, DataValidationError) as error:
        print(f"ERROR: {error}")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
