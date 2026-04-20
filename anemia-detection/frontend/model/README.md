# Model placement

Place your TensorFlow Lite model file here:

- `anemia_model.tflite`

This project runs inference **fully on-device** in the browser using TensorFlow Lite (via `@tensorflow/tfjs-tflite`).

Notes:
- Keep the model input size exactly as exported (commonly `224x224` or `150x150`).
- The app expects a **single sigmoid output** (probability between 0 and 1).

