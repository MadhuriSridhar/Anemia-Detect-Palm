# Non-Invasive AI-Based Anemia Risk Detection System

## Project Overview

This project is a **mobile-first lightweight healthcare application** for **non-invasive anemia risk screening** using a **single palm image**.
The prediction runs using a **TensorFlow Lite (`.tflite`) model inside the Python backend** (via lightweight `tflite-runtime`), designed to be fast and deployable on low-resource machines.

> **Important:** You must provide the file `backend/model/anemia_model.tflite`.  
> The frontend calls the backend for prediction; the backend runs TFLite inference.

## Project Structure

```text
anemia-detection/
├── backend/
│   ├── main.py
│   ├── utils.py
│   ├── tflite_runner.py
│   ├── requirements.txt
│   └── model/
│       └── README.md
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   ├── service-worker.js
│   ├── manifest.webmanifest
└── README.md
```

## Backend Setup

### 1. Create and activate a virtual environment (recommended)

From the `anemia-detection/backend` directory:

```bash
cd anemia-detection/backend

# On Windows (PowerShell)
python -m venv .venv
.venv\Scripts\activate
```

### 2. Install dependencies

Install the required Python packages:

```bash
pip install -r requirements.txt
```

### 3. Place your downloaded model file (IMPORTANT)

Copy your TensorFlow Lite model here:

- `anemia-detection/backend/model/anemia_model.tflite`

Do **not** rename the file. The backend loads this exact path on startup.

### 4. Run the backend server

Start the FastAPI application using Uvicorn:

```bash
cd anemia-detection/backend
uvicorn main:app --reload
```

The backend runs the TFLite inference and serves the API at `http://localhost:8000`.

For testing from mobile on same Wi-Fi, run:

```bash
cd anemia-detection/backend
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

#### API contract (final)

- `POST /predict`
  - form-data: `palm_image` (image file)
  - response:
    - `probability`: float (0..1)
    - `risk`: `"Low Risk" | "Moderate Risk" | "High Risk"`

## Frontend Usage

### 1. Start frontend via HTTP server (required)

Do not open using `file://`. Serve `frontend/` on HTTP:

```bash
cd anemia-detection/frontend
python -m http.server 5500 --bind 0.0.0.0
```

Then open:

- Laptop: `http://localhost:5500`
- Mobile (same Wi-Fi): `http://<LAPTOP_IP>:5500`

### 2. Using the application

1. Read the on-screen instructions for capturing a palm image.
2. Upload one clear **palm** image (camera capture or gallery photo).
3. The app validates image type, size (≤ 5MB), and palm-like quality.  
   Non-palm/unclear images show an error and are blocked.
4. Once valid, **Analyze Anemia Risk** becomes enabled.
5. Click **Analyze Anemia Risk** to send the image to the backend for TFLite inference.
6. View:
   - Estimated probability (percentage).
   - Color-coded risk level (Low / Moderate / High).
   - Summary description and recommendations.
7. Optionally:
   - Click **Download Text Report** to save a `.txt` report.
   - Review the **Recent Screenings** history (last 5 results stored in `localStorage` on your device).

The UI includes:

- English / Hindi language toggle.
- Voice guidance using the browser’s speech synthesis (if supported).
- Responsive, medical-themed interface with clean card-based layout.

## Troubleshooting

- **App shows server error**
  - Confirm the backend is running: `uvicorn main:app --reload`
  - Confirm the model file exists:
    - `backend/model/anemia_model.tflite`
  - Restart the backend after adding the model file.

- **Mobile testing**
  - Start backend with:
    - `uvicorn main:app --host 0.0.0.0 --port 8000 --reload`
  - Start frontend with:
    - `python -m http.server 5500 --bind 0.0.0.0`
  - Find your PC/Laptop IP (example `192.168.1.20`)
  - Open on phone:
    - `http://192.168.1.20:5500`
  - API URL auto-resolves to the same host (`http://<same-host>:8000/predict`) so no code editing is required.

- **Offline behavior**
  - The UI can be cached by the service worker after the first load.
  - Prediction requires backend connectivity unless you deploy inference into a true mobile app (Android TFLite).

- **History not persisting**
  - The last five results are stored in `localStorage` under the key `anemiaHistory`.
  - If your browser is in private/incognito mode or has storage disabled, history may not be saved.

- **Voice guidance not working**
  - Some browsers or devices do not support `SpeechSynthesisUtterance`.
  - In that case, the app will display a message indicating that voice guidance is not supported.

## Model + Decision Mapping

- **Input**: single RGB palm image resized to `224x224` (change to `150x150` in `frontend/script.js` if your model expects 150).
- **Preprocessing**: float32, normalized to \([0,1]\), shape \([1,h,w,3]\).
- **Output**: sigmoid probability between 0 and 1.
- **Risk mapping**:
  - `< 0.4` → Low Risk
  - `0.4 – 0.7` → Moderate Risk
  - `>= 0.7` → High Risk

