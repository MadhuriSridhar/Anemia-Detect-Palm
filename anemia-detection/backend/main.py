from io import BytesIO
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError

try:
    # When running from project root (e.g., `uvicorn backend.main:app --reload`)
    from .tflite_runner import AnemiaTFLiteRunner
    from .utils import risk_from_probability
except ImportError:  # pragma: no cover
    # When running from within `backend/` (e.g., `uvicorn main:app --reload`)
    from tflite_runner import AnemiaTFLiteRunner
    from utils import risk_from_probability

MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB

app = FastAPI(
    title="Non-Invasive AI-Based Anemia Risk Detection System",
    description=(
        "Backend service for non-invasive anemia risk estimation using "
        "a single palm image. Inference runs using a TensorFlow Lite model "
        "via the lightweight tflite-runtime."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {
        "status": "API Running",
        "message": "Anemia Detection Backend is Active",
    }


def _load_runner() -> AnemiaTFLiteRunner:
    model_path = Path(__file__).resolve().parent / "model" / "anemia_model.tflite"
    return AnemiaTFLiteRunner(model_path)


try:
    RUNNER = _load_runner()
except Exception:
    RUNNER = None


def _validate_upload_file(file: UploadFile, field_name: str) -> None:
    if file is None:
        raise HTTPException(
            status_code=400,
            detail={field_name: "File is required."},
        )

    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail={field_name: "File must be an image."},
        )


async def _read_and_preprocess_image(file: UploadFile, field_name: str) -> Image.Image:
    try:
        raw_bytes = await file.read()
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail={field_name: "Unable to read uploaded file."},
        ) from exc

    if not raw_bytes:
        raise HTTPException(
            status_code=400,
            detail={field_name: "Uploaded file is empty."},
        )

    if len(raw_bytes) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail={field_name: "File exceeds 5MB size limit."},
        )

    try:
        image = Image.open(BytesIO(raw_bytes))
        image = image.convert("RGB")
    except UnidentifiedImageError as exc:
        raise HTTPException(
            status_code=400,
            detail={field_name: "Uploaded file is not a valid image."},
        ) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail={field_name: "Unable to process uploaded image."},
        ) from exc

    return image


@app.post("/predict")
async def predict(
    palm_image: UploadFile = File(...),
):
    _validate_upload_file(palm_image, "palm_image")

    try:
        if RUNNER is None:
            raise HTTPException(
                status_code=500,
                detail=(
                    "Model is not loaded. Place `anemia_model.tflite` in `backend/model/` "
                    "and restart the backend."
                ),
            )

        palm_pil = await _read_and_preprocess_image(palm_image, "palm_image")
        input_tensor = RUNNER.preprocess(palm_pil)
        probability = RUNNER.predict_probability(input_tensor)
        if not (0.0 <= probability <= 1.0):
            raise HTTPException(
                status_code=500,
                detail="Internal prediction error: probability out of range.",
            )

        risk = risk_from_probability(probability)
        return {
            "probability": float(round(float(probability), 6)),
            "risk": risk,
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while generating prediction.",
        ) from exc

