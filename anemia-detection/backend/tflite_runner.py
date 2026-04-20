"""
TensorFlow Lite model runner (backend-only).

Loads a .tflite model once and provides a small, reliable inference helper.
This module intentionally uses tflite-runtime (not full TensorFlow) to keep
deployment lightweight for low-resource environments.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Tuple

import numpy as np
from PIL import Image

try:
    from tflite_runtime.interpreter import Interpreter  # type: ignore
except Exception:  # pragma: no cover
    # Windows-friendly fallback: TensorFlow bundles a TFLite interpreter.
    try:
        from tensorflow.lite.python.interpreter import Interpreter  # type: ignore
    except Exception as exc:
        raise RuntimeError(
            "No TensorFlow Lite interpreter available. Install either:\n"
            "- tensorflow (recommended on Windows)\n"
            "- or tflite-runtime (common on Linux)\n"
        ) from exc


@dataclass(frozen=True)
class TFLiteModelInfo:
    input_height: int
    input_width: int
    input_channels: int


class AnemiaTFLiteRunner:
    def __init__(self, model_path: Path):
        self._model_path = Path(model_path)
        if not self._model_path.exists():
            raise FileNotFoundError(
                f"Model file not found at: {self._model_path}. "
                "Place anemia_model.tflite in backend/model/."
            )

        self._interpreter = Interpreter(model_path=str(self._model_path))
        self._interpreter.allocate_tensors()

        self._input_details = self._interpreter.get_input_details()
        self._output_details = self._interpreter.get_output_details()

        if not self._input_details:
            raise RuntimeError("Model has no inputs.")
        if not self._output_details:
            raise RuntimeError("Model has no outputs.")

        self._input_index = int(self._input_details[0]["index"])
        self._output_index = int(self._output_details[0]["index"])

        self._info = self._infer_model_info()

    def _infer_model_info(self) -> TFLiteModelInfo:
        shape = tuple(int(x) for x in self._input_details[0]["shape"])
        # Expected: [1, H, W, C]
        if len(shape) != 4 or shape[0] != 1:
            raise RuntimeError(f"Unexpected input shape: {shape}. Expected [1,H,W,C].")
        h, w, c = shape[1], shape[2], shape[3]
        if c not in (1, 3):
            raise RuntimeError(f"Unexpected channel count: {c}. Expected 1 or 3.")
        return TFLiteModelInfo(input_height=h, input_width=w, input_channels=c)

    @property
    def model_info(self) -> TFLiteModelInfo:
        return self._info

    def preprocess(self, palm_image: Image.Image) -> np.ndarray:
        img = palm_image.convert("RGB")
        img = img.resize((self._info.input_width, self._info.input_height))

        arr = np.asarray(img, dtype=np.float32)  # [H,W,3], 0..255
        arr = arr / 255.0  # normalize to 0..1

        if self._info.input_channels == 1:
            # Convert RGB to grayscale by averaging channels (simple + fast).
            arr = arr.mean(axis=2, keepdims=True)

        arr = np.expand_dims(arr, axis=0)  # [1,H,W,C]
        return arr.astype(np.float32, copy=False)

    def predict_probability(self, input_tensor: np.ndarray) -> float:
        # Ensure input is float32 and correct shape.
        if input_tensor.dtype != np.float32:
            input_tensor = input_tensor.astype(np.float32)

        self._interpreter.set_tensor(self._input_index, input_tensor)
        self._interpreter.invoke()

        output = self._interpreter.get_tensor(self._output_index)
        # Expected output: [[prob]] or [prob]
        prob = float(np.ravel(output)[0])
        return prob

