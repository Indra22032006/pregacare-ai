# PregaCare AI

Maternal wellness monitoring & AI assistance platform — 3rd-year EXTC student
prototype.

⚠️ **This system does not diagnose disease, predict medical complications,
or replace a doctor.** All scores and labels (e.g. "AI Monitoring Score",
"Unusual Pattern") are demonstration outputs from synthetic data.

## Project structure (Stage 1)

```
pregacare-ai/
├── backend/
│   ├── main.py            ← FastAPI app (Stage 1)
│   ├── api/                ← route modules (added later)
│   ├── models/              ← Pydantic models (added later)
│   ├── services/           ← business logic (added later)
│   ├── ml/                  ← maternal-health Random Forest classifier
│   ├── rag/                 ← RAG / embeddings / vector DB (later)
│   ├── simulator/            ← synthetic sensor readings
│   ├── database/             ← DB models & connection (later)
│   ├── config/               ← settings/config loading (later)
│   └── requirements.txt
├── web/                    ← React/Vite pregnancy-care website
│   ├── src/                ← screens, local demo state, and model UI
│   └── package.json
├── data/
│   ├── maternal_health/      ← risk-classifier training dataset
│   ├── synthetic_data/       ← generated demo data (later)
│   └── knowledge_base/       ← RAG source documents (later)
├── .env.example
└── README.md
```

## Stage 1 — what is here

The backend provides:
- `main.py` — FastAPI app with health, patient, readings, risk, and dashboard routes
- `simulator/sensor_simulator.py` — bounded synthetic wellness readings and fall detection
- `ml/maternal_risk_model.py` — Random Forest classifier trained from the supplied maternal-health CSV when the module loads
- `data/maternal_health/` — dataset and source notes used by the classifier

The React/Vite web application is in `web/`. It includes onboarding, a pregnancy
journey, monitoring screens, wellness tools, reminders, reports, caregiver
settings, an emergency-help page, and a PregaAI-style chat interface.

Frontend profile and consent data are stored in browser local storage. The
demonstration-monitoring charts use deterministic synthetic readings; switching
to the hardware mode does not connect a real device in this prototype. The
Monitor → Intelligence screen calls the FastAPI maternal-risk classifier with
manually entered inputs. PregaAI uses an optional configured education backend
when `VITE_AI_API_URL` is set, otherwise it uses scripted demo replies.

There is no database, LLM, or RAG pipeline yet. The classifier estimates
dataset risk categories from six measurements; it does not predict future
clinical outcomes.

## Maternal risk prediction

The backend now trains a Random Forest from the Maternal Health Risk Data
referenced by the Kaggle notebook:
`https://www.kaggle.com/code/yasserhessein/classification-maternal-health-5-algorithms-ml`

The model uses `Age`, `SystolicBP`, `DiastolicBP`, `BS`, `BodyTemp`, and
`HeartRate` to classify `low risk`, `mid risk`, or `high risk`. Use:

```powershell
curl -X POST http://127.0.0.1:8000/api/risk/predict `
	-H "Content-Type: application/json" `
	-d '{"Age":25,"SystolicBP":130,"DiastolicBP":80,"BS":15,"BodyTemp":98,"HeartRate":86}'
```

`high risk` maps to `requires_medical_attention: true`; `mid risk` maps to
`could_require_medical_attention: true`. See `/api/risk/model` for features
and holdout metrics. This is a research prototype, not a diagnosis or a
replacement for a qualified healthcare professional or emergency care.

## Setup

### 1. Create and activate a virtual environment

**macOS / Linux:**
```bash
cd pregacare-ai/backend
python3 -m venv venv
source venv/bin/activate
```

**Windows (PowerShell):**
```powershell
cd pregacare-ai/backend
python -m venv venv
venv\Scripts\Activate.ps1
```

You'll know it worked because your terminal prompt will show `(venv)` at
the start of the line.

### 2. Install dependencies

```powershell
python -m pip install -r requirements.txt
```

### 3. Copy the environment file

```bash
cd ..
cp .env.example .env
```
(On Windows: `copy .env.example .env`)

The environment file is reserved for future configuration. The current
Random Forest backend and the React demo do not require any secret key.

Optional frontend overrides can be set in `web/.env.local`:

```text
VITE_API_URL=http://127.0.0.1:8124
VITE_AI_API_URL=
```

`VITE_AI_API_URL` is only needed for a separately configured chat backend.
The FastAPI service in this repository does not implement `/api/ai/chat`.

## Running the backend

From inside `backend/`, with the venv active:

```powershell
python -m uvicorn main:app --reload
```

If you are running from the project root instead, use:

```powershell
python -m uvicorn backend.main:app --reload
```

You should see something like:

```
INFO:     Uvicorn running on http://127.0.0.1:8000 (Press CTRL+C to quit)
INFO:     Started reloader process
INFO:     Application startup complete.
```

`--reload` means the server restarts automatically whenever you save a
code change — very useful while developing.

### STARTING GUIDE FOR THE PROTOTYPE, STEPS:

Use these commands when your terminal is currently in the `pregacare-ai`
project folder:

```powershell
python -m pip install -r .\backend\requirements.txt
python -m uvicorn backend.main:app --reload
```

If `python` is not available on your PATH, use the Python executable
directly:

```powershell
& C:\Users\Indraneel\AppData\Local\Python\pythoncore-3.14-64\python.exe -m pip install -r .\backend\requirements.txt
& C:\Users\Indraneel\AppData\Local\Python\pythoncore-3.14-64\python.exe -m uvicorn backend.main:app --reload
```

## Run the React website

The multi-page pregnancy-care website in `web/` is the primary
frontend. Start the FastAPI model service in one terminal:

```powershell
python -m uvicorn backend.main:app --reload --port 8124
```

In a second terminal, start the frontend:

```powershell
cd .\web
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. Vite forwards `/api` requests to the FastAPI
service on port 8124. The maternal-risk classifier is in Monitor → Intelligence.
PregaAI remains in demonstration mode unless `VITE_AI_API_URL` is configured.
To let a friend on the same trusted Wi-Fi view the development page, use your
computer's Wi-Fi IPv4 address instead of `127.0.0.1`, for example
`http://192.168.1.20:5173`. Keep this limited to a private network.

The frontend's demo signup is stored only in the browser. The older standalone
FastAPI dashboard remains at `http://127.0.0.1:8000/dashboard`; its fictional
credentials are listed below.

| Demo user | Username | Password |
|---|---|---|
| Aisha Khan | `aisha.khan` | `Bloom18!` |
| Maya Patel | `maya.patel` | `Bloom24!` |
| Sofia Williams | `sofia.williams` | `Bloom29!` |
| Nora Johnson | `nora.johnson` | `Bloom32!` |
| Leila Brown | `leila.brown` | `Bloom36!` |

These are hard-coded, in-memory demo credentials—not real user accounts.
Sessions are lost when the server restarts. Do not use this prototype or
these credentials for real health information.

## Testing it

### Frontend build

From the project root:

```powershell
cd .\web
npm ci
npm run build
```

The production files are written to `web/dist/`.

### Option A — Swagger UI (recommended)

Open your browser to:

```
http://127.0.0.1:8000/docs
```

This is auto-generated by FastAPI. Try the health, patient, readings, and
risk endpoints directly from the browser.

### Option B — Sign in to the wellness dashboard

Open:

```
http://127.0.0.1:8000/dashboard
```

Sign in using a demo account from the table above. The dashboard refreshes
synthetic heart rate, SpO2, stress, temperature, blood pressure, and
accelerometer values every three seconds. Use **Simulate a fall event** to
create an accelerometer spike and verify the fall alert.

The JSON endpoint is also available at `/api/readings` and requires the
Bearer token returned by `/api/login`. Add `?demo_fall=true` to force a fall
event.

### Option C — curl

```bash
curl http://127.0.0.1:8000/api/health
```

Expected output:
```json
{"status":"ok","service":"pregacare-ai-backend","timestamp":"2026-09-07T..."}
```

```bash
curl http://127.0.0.1:8000/api/test
```

Expected output:
```json
{"message":"Test endpoint working correctly.","stage":1,"next_stage":"Synthetic sensor-data generator (sensor_simulator.py)"}
```

## Common errors & fixes

| Error | Cause | Fix |
|---|---|---|
| `command not found: uvicorn` | Virtual env not activated, or deps not installed | Re-run `source venv/bin/activate` then `pip install -r requirements.txt` |
| `Address already in use` | Port 8000 already taken by another process | Run `uvicorn main:app --reload --port 8001` and use that port instead |
| `ModuleNotFoundError: No module named 'fastapi'` | Installed packages into the wrong Python / venv not active | Confirm `(venv)` is showing in your prompt, then reinstall |
| Browser shows "This site can't be reached" | Server isn't running, or wrong URL | Check the terminal for errors; confirm you used `http://127.0.0.1:8000` not `https://` |

## What's next

Future stages can add persistent reading history, richer synthetic
time-series data, real sensor input, and validated monitoring workflows.

Say **"NEXT"** when you're ready.
