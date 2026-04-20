# TensorFlow Lite model placement

Place your downloaded TensorFlow Lite model file here:

- `anemia_model.tflite`

This backend will load the model and run inference using **tflite-runtime** (lightweight) and **NumPy**.

Notes:
- The API expects a **single palm image**.
- Input preprocessing: resize to the model’s expected size, convert to float32, normalize to \([0,1]\), shape \([1,h,w,3]\).
- Output must be a **single sigmoid probability** (0..1).

