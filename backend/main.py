"""
PregaCare AI — Backend Entry Point
Stage 1: Basic FastAPI app with a health-check endpoint and one test endpoint.

Run this file with:
    uvicorn main:app --reload

This is a STUDENT PROTOTYPE. Nothing in this backend diagnoses disease,
predicts clinical outcomes, or replaces a doctor. All scores/labels are
demonstration outputs only.
"""

import secrets
from datetime import datetime, timezone

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse

if __package__:
    from .simulator.sensor_simulator import generate_reading
    from .ml.maternal_risk_model import model_info, predict_risk
else:
    from simulator.sensor_simulator import generate_reading
    from ml.maternal_risk_model import model_info, predict_risk

# -----------------------------------------------------------------------
# App metadata — this is what shows up on the Swagger docs page (/docs)
# -----------------------------------------------------------------------
app = FastAPI(
    title="PregaCare AI Backend",
    description=(
        "Maternal wellness monitoring & AI assistance platform — "
        "student prototype. Provides synthetic-data-driven wellness "
        "indicators, NOT medical diagnoses."
    ),
    version="0.1.0",
)

# -----------------------------------------------------------------------
# CORS — allows the Flutter frontend (running on a different port/origin)
# to talk to this backend later. Wide open for now during development;
# we will lock this down before anything resembling production.
# -----------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],       # TODO: restrict this later to the Flutter app's origin
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


PATIENTS = [
    {"id": "P001", "name": "Aisha Khan", "week": 18, "risk": "orange", "risk_note": "Low SpO2"},
    {"id": "P002", "name": "Maya Patel", "week": 24},
    {"id": "P003", "name": "Sofia Williams", "week": 29},
    {"id": "P004", "name": "Nora Johnson", "week": 32, "risk": "red", "risk_note": "High fever"},
    {"id": "P005", "name": "Leila Brown", "week": 36, "risk": "yellow", "risk_note": "Elevated stress"},
]

DEMO_USERS = {
    "aisha.khan": {"password": "Bloom18!", "patient_id": "P001"},
    "maya.patel": {"password": "Bloom24!", "patient_id": "P002"},
    "sofia.williams": {"password": "Bloom29!", "patient_id": "P003"},
    "nora.johnson": {"password": "Bloom32!", "patient_id": "P004"},
    "leila.brown": {"password": "Bloom36!", "patient_id": "P005"},
}
ACTIVE_SESSIONS: dict[str, str] = {}


def authenticated_patient_id(authorization: str | None) -> str:
    """Resolve the patient for a demo bearer token."""
    scheme, _, token = (authorization or "").partition(" ")
    patient_id = ACTIVE_SESSIONS.get(token) if scheme.lower() == "bearer" else None
    if patient_id is None:
        raise HTTPException(status_code=401, detail="Please sign in to view readings")
    return patient_id


@app.get("/")
def root():
    """
    Basic landing route — just confirms the API is reachable at all.
    """
    return {
        "message": "PregaCare AI backend is running.",
        "docs": "/docs",
    }


@app.get("/api/readings")
def sensor_reading(
    demo_fall: bool = False,
    authorization: str | None = Header(default=None),
):
    """Return one synthetic sensor reading for the dashboard."""
    patient_id = authenticated_patient_id(authorization)
    return generate_reading(patient_id=patient_id, demo_fall=demo_fall)


@app.post("/api/login")
def login(credentials: dict[str, str]):
    """Sign in to one of the in-memory synthetic demo accounts."""
    username = credentials.get("username", "").strip().lower()
    password = credentials.get("password", "")
    account = DEMO_USERS.get(username)
    if account is None or not secrets.compare_digest(password, account["password"]):
        raise HTTPException(status_code=401, detail="Username or password is incorrect")

    token = secrets.token_urlsafe(32)
    ACTIVE_SESSIONS[token] = account["patient_id"]
    patient = next(item for item in PATIENTS if item["id"] == account["patient_id"])
    return {"token": token, "patient": patient}


@app.post("/api/logout")
def logout(authorization: str | None = Header(default=None)):
    """End the current in-memory demo session."""
    scheme, _, token = (authorization or "").partition(" ")
    if scheme.lower() == "bearer" and token:
        ACTIVE_SESSIONS.pop(token, None)
    return {"status": "signed out"}


@app.get("/api/patients")
def patients():
    """Return the five synthetic patients available in the demo."""
    return PATIENTS


@app.get("/api/patients/{patient_id}/readings")
def patient_reading(
    patient_id: str,
    demo_fall: bool = False,
    authorization: str | None = Header(default=None),
):
    """Return a reading for one selected synthetic patient."""
    authenticated_id = authenticated_patient_id(authorization)
    if patient_id != authenticated_id:
        raise HTTPException(status_code=403, detail="This account cannot view that patient")
    return generate_reading(patient_id=authenticated_id, demo_fall=demo_fall)


@app.get("/api/risk/model")
def risk_model_info():
    """Return the trained model's features, classes, and holdout metrics."""
    return model_info()


@app.post("/api/risk/predict")
def risk_prediction(values: dict[str, float]):
    """Classify maternal risk from the six Kaggle dataset measurements."""
    required = {"Age", "SystolicBP", "DiastolicBP", "BS", "BodyTemp", "HeartRate"}
    missing = sorted(required - values.keys())
    if missing:
        raise HTTPException(status_code=422, detail=f"Missing fields: {', '.join(missing)}")
    try:
        return predict_risk(values)
    except (TypeError, ValueError) as error:
        raise HTTPException(status_code=422, detail=f"Invalid measurement: {error}") from error


@app.get("/dashboard", response_class=HTMLResponse)
def dashboard():
    """Serve the demo sign-in page."""
    return PATIENT_INDEX_HTML


@app.get("/dashboard/{patient_id}", response_class=HTMLResponse)
def patient_dashboard(patient_id: str):
    """Serve the dashboard for one selected patient."""
    patient = next((item for item in PATIENTS if item["id"] == patient_id), None)
    if patient is None:
        raise HTTPException(status_code=404, detail="Patient not found")
    return DASHBOARD_HTML.replace("__PATIENT_ID__", patient["id"]).replace(
        "__PATIENT_NAME__", patient["name"]
    ).replace("__PATIENT_WEEK__", str(patient["week"])).replace(
        "__RISK__", patient.get("risk", "normal")
    ).replace("__RISK_NOTE__", patient.get("risk_note", "No flagged component"))


@app.get("/api/health")
def health_check():
    """
    Health-check endpoint.

    Later, other services (the Flutter app, the simulator, monitoring
    tools) will call this to confirm the backend is alive before trying
    to send data to it.
    """
    return {
        "status": "ok",
        "service": "pregacare-ai-backend",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/api/test")
def test_endpoint():
    """
    A simple test endpoint with no real logic yet.

    This exists purely so we can confirm, in Stage 1, that:
    1. The server starts correctly.
    2. Routing works.
    3. JSON responses are returned in the shape we expect.

    In later stages this will be replaced by real endpoints like
    POST /api/readings, GET /api/analytics, etc.
    """
    return {
        "message": "Test endpoint working correctly.",
        "stage": 1,
        "next_stage": "Synthetic sensor-data generator (sensor_simulator.py)",
    }


DASHBOARD_HTML = """<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>__PATIENT_NAME__ | PregaCare</title>
    <style>
        :root { color-scheme: light; font-family: Inter, ui-sans-serif, system-ui, sans-serif; color: #203b35; background: #f5f8f5; }
        * { box-sizing: border-box; }
        body { margin: 0; }
        .topbar { display: flex; align-items: center; justify-content: space-between; padding: 18px max(24px, calc((100% - 1120px) / 2)); background: #fff; border-bottom: 1px solid #e6ece7; }
        .brand { display: flex; align-items: center; gap: 11px; color: #174e42; font-size: 18px; font-weight: 800; letter-spacing: -.4px; }
        .brand-mark { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 13px; background: #e2f1e8; color: #28785f; font-size: 20px; }
        .top-actions { display: flex; align-items: center; gap: 14px; color: #62756c; font-size: 13px; }
        main { max-width: 1120px; margin: 0 auto; padding: 42px 24px 56px; }
        .eyebrow { color: #438269; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.3px; }
        header { display: flex; align-items: end; justify-content: space-between; gap: 24px; margin-bottom: 26px; }
        h1 { margin: 8px 0; font-size: clamp(30px, 4vw, 42px); letter-spacing: -1.6px; }
        .muted { margin: 0; color: #718078; }
        button { border: 0; border-radius: 11px; padding: 12px 17px; background: #28785f; color: white; cursor: pointer; font: inherit; font-weight: 750; transition: background .2s, transform .2s; }
        button:hover { background: #1d634e; transform: translateY(-1px); }
        button.secondary { background: #eff4f0; color: #496258; }
        button.secondary:hover { background: #e2ebe4; }
        button.active { background: #b7463e; }
        #alert { margin: 0 0 22px; padding: 14px 17px; border: 1px solid #cfe5d6; border-radius: 12px; background: #edf7ef; color: #316b48; font-size: 14px; }
        #alert.fall { border-color: #f0c4bd; background: #fff0ed; color: #963c32; font-weight: 700; }
        .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 15px; }
        .card, #prediction { padding: 21px; border: 1px solid #e5ece6; border-radius: 16px; background: #fff; box-shadow: 0 5px 20px #17333308; }
        .card { min-height: 132px; }
        .card.status-yellow { background: #fff9e8; border-color: #f0dfa4; }
        .card.status-orange { background: #fff3e7; border-color: #efc79e; }
        .card.status-red { background: #fff0ed; border-color: #f0c4bd; }
        .label { color: #718078; font-size: 13px; font-weight: 650; }
        .value { display: block; margin-top: 13px; font-size: 29px; letter-spacing: -.8px; }
        .wide { grid-column: span 3; min-height: 104px; }
        .risk-badge { display: inline-flex; vertical-align: middle; padding: 6px 10px; border-radius: 999px; background: #eff4f0; color: #456255; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: .5px; }
        .risk-orange { background: #fff0df; color: #985519; }
        .risk-red { background: #ffebe8; color: #9c3d34; }
        .risk-yellow { background: #fff7dc; color: #786415; }
        #prediction { margin: 22px 0; }
        #prediction.high-risk { background: #fff0ed; border-color: #f0c4bd; }
        #prediction.mid-risk { background: #fff9e8; border-color: #f0dfa4; }
        #prediction.low-risk { background: #edf7ef; border-color: #cfe5d6; }
        #predictionTitle { margin: 0; font-size: 18px; text-transform: capitalize; }
        #predictionText { margin: 8px 0 0; color: #61736a; line-height: 1.6; }
        .inputs { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 18px; }
        label { display: grid; gap: 6px; color: #62756c; font-size: 12px; font-weight: 700; }
        input { width: 150px; border: 1px solid #dce6de; border-radius: 9px; padding: 10px 11px; color: #203b35; font: inherit; }
        input:focus { outline: 3px solid #d4ecdd; border-color: #5da27c; }
        .footnote { margin-top: 24px; color: #849189; font-size: 12px; line-height: 1.6; }
        @media (max-width: 700px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .wide { grid-column: span 2; } header { align-items: start; flex-direction: column; } main { padding-top: 30px; } }
        @media (max-width: 440px) { .grid { grid-template-columns: 1fr; } .wide { grid-column: span 1; } .top-actions > span { display: none; } }
    </style>
</head>
<body>
    <nav class="topbar"><div class="brand"><span class="brand-mark" aria-hidden="true">+</span>PregaCare</div><div class="top-actions"><span>Private demo dashboard</span><button class="secondary" id="logoutButton" type="button">Sign out</button></div></nav>
    <main>
        <header>
            <div><p class="eyebrow">Your wellness overview · __PATIENT_ID__</p><h1>Good to see you, __PATIENT_NAME__ <span class="risk-badge risk-__RISK__">__RISK__</span></h1><p class="muted">Pregnancy week __PATIENT_WEEK__ · __RISK_NOTE__ · <span id="updated">Connecting to your readings…</span></p></div>
            <button id="fallButton" type="button">Simulate a fall event</button>
        </header>
        <div id="alert" role="status">Connecting to synthetic readings…</div>
        <section class="grid" aria-label="Live simulated wellness readings" aria-live="polite">
            <article class="card" id="heartRateCard"><span class="label">Heart rate</span><strong class="value" id="heartRate">--</strong></article>
            <article class="card" id="spo2Card"><span class="label">Blood oxygen (SpO₂)</span><strong class="value" id="spo2">--</strong></article>
            <article class="card" id="stressCard"><span class="label">Stress level</span><strong class="value" id="stress">--</strong></article>
            <article class="card" id="temperatureCard"><span class="label">Temperature</span><strong class="value" id="temperature">--</strong></article>
            <article class="card" id="bloodPressureCard"><span class="label">Blood pressure</span><strong class="value" id="bloodPressure">--</strong></article>
            <article class="card" id="accelerationCard"><span class="label">Movement</span><strong class="value" id="acceleration">--</strong></article>
        </section>
        <section id="prediction" aria-live="polite">
            <p class="eyebrow">Educational model output</p>
            <h2 id="predictionTitle">Preparing your demo summary…</h2>
            <p id="predictionText">This model output is synthetic and is not medical advice.</p>
            <div class="inputs">
                <label>Age <input id="ageInput" type="number" min="12" max="65" value="28"></label>
                <label>Blood sugar <input id="bloodSugarInput" type="number" min="0" max="30" step="0.1" value="7"></label>
            </div>
        </section>
        <p class="footnote">Demo only: every reading and model output on this page is simulated. This prototype does not diagnose, monitor real health, or replace advice from a qualified healthcare professional.</p>
    </main>
    <script>
        const token = sessionStorage.getItem("pregacareToken");
        const signedInPatient = JSON.parse(sessionStorage.getItem("pregacarePatient") || "null");
        if (!token || !signedInPatient || signedInPatient.id !== "__PATIENT_ID__") {
            window.location.replace("/dashboard");
        }

        const fallButton = document.getElementById("fallButton");
        const alertBox = document.getElementById("alert");
        const predictionBox = document.getElementById("prediction");
        const predictionTitle = document.getElementById("predictionTitle");
        const predictionText = document.getElementById("predictionText");
        const ageInput = document.getElementById("ageInput");
        const bloodSugarInput = document.getElementById("bloodSugarInput");
        let demoFall = false;

        function setStatus(cardId, status) {
            const card = document.getElementById(cardId);
            card.classList.remove("status-yellow", "status-orange", "status-red");
            if (status !== "normal") card.classList.add(`status-${status}`);
        }
        function classify(value, yellowLow, yellowHigh, orangeLow, orangeHigh, redLow, redHigh) {
            if (value <= redLow || value >= redHigh) return "red";
            if (value <= orangeLow || value >= orangeHigh) return "orange";
            if (value <= yellowLow || value >= yellowHigh) return "yellow";
            return "normal";
        }
        function classifyLow(value, yellow, orange, red) {
            if (value <= red) return "red";
            if (value <= orange) return "orange";
            if (value <= yellow) return "yellow";
            return "normal";
        }
        function classifyHigh(value, yellow, orange, red) {
            if (value >= red) return "red";
            if (value >= orange) return "orange";
            if (value >= yellow) return "yellow";
            return "normal";
        }
        function worseStatus(first, second) {
            const levels = ["normal", "yellow", "orange", "red"];
            return levels[Math.max(levels.indexOf(first), levels.indexOf(second))];
        }
        async function updatePrediction(reading) {
            const values = {
                Age: Number(ageInput.value),
                SystolicBP: reading.blood_pressure.systolic_mmhg,
                DiastolicBP: reading.blood_pressure.diastolic_mmhg,
                BS: Number(bloodSugarInput.value),
                BodyTemp: reading.temperature_c,
                HeartRate: reading.heart_rate_bpm
            };
            const response = await fetch("/api/risk/predict", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(values)
            });
            if (!response.ok) {
                predictionTitle.textContent = "Summary unavailable";
                predictionText.textContent = "Check your age and blood sugar values, then try again.";
                return;
            }
            const prediction = await response.json();
            predictionBox.classList.remove("high-risk", "mid-risk", "low-risk");
            predictionBox.classList.add(prediction.risk_level.replace(" ", "-"));
            predictionTitle.textContent = `${prediction.risk_level} · ${Math.round(prediction.risk_probability * 100)}% model confidence`;
            predictionText.textContent = prediction.recommendation;
        }
        async function refresh() {
            const response = await fetch(`/api/readings?demo_fall=${demoFall}`, {
                headers: { "Authorization": `Bearer ${token}` }
            });
            if (response.status === 401) {
                sessionStorage.clear();
                window.location.replace("/dashboard");
                return;
            }
            if (!response.ok) {
                alertBox.textContent = "We couldn’t load your demo readings. Please refresh to try again.";
                return;
            }
            const reading = await response.json();
            document.getElementById("heartRate").textContent = `${reading.heart_rate_bpm} bpm`;
            document.getElementById("spo2").textContent = `${reading.spo2_percent}%`;
            document.getElementById("stress").textContent = `${reading.stress_percent}%`;
            document.getElementById("temperature").textContent = `${reading.temperature_c} °C`;
            document.getElementById("bloodPressure").textContent = `${reading.blood_pressure.systolic_mmhg}/${reading.blood_pressure.diastolic_mmhg} mmHg`;
            document.getElementById("acceleration").textContent = `${reading.acceleration_magnitude_g} g`;
            setStatus("heartRateCard", classify(reading.heart_rate_bpm, 60, 100, 50, 120, 40, 140));
            setStatus("spo2Card", classifyLow(reading.spo2_percent, 94, 92, 90));
            setStatus("stressCard", classifyHigh(reading.stress_percent, 60, 80, 90));
            setStatus("temperatureCard", classify(reading.temperature_c, 36, 37.8, 35.5, 38.5, 35, 39));
            const systolicStatus = classify(reading.blood_pressure.systolic_mmhg, 100, 140, 90, 160, 80, 180);
            const diastolicStatus = classify(reading.blood_pressure.diastolic_mmhg, 60, 90, 50, 100, 40, 120);
            setStatus("bloodPressureCard", worseStatus(systolicStatus, diastolicStatus));
            setStatus("accelerationCard", reading.fall_detected ? "red" : classifyHigh(reading.acceleration_magnitude_g, 1.8, 2.2, 3));
            document.getElementById("updated").textContent = `Updated ${new Date(reading.timestamp).toLocaleTimeString()}`;
            alertBox.textContent = reading.fall_detected ? "Fall event detected in the simulator." : "All simulated sensors are connected.";
            alertBox.classList.toggle("fall", reading.fall_detected);
            await updatePrediction(reading);
        }
        fallButton.addEventListener("click", () => {
            demoFall = !demoFall;
            fallButton.classList.toggle("active", demoFall);
            fallButton.textContent = demoFall ? "Stop fall simulation" : "Simulate a fall event";
            refresh();
        });
        document.getElementById("logoutButton").addEventListener("click", async () => {
            await fetch("/api/logout", { method: "POST", headers: { "Authorization": `Bearer ${token}` } });
            sessionStorage.clear();
            window.location.replace("/dashboard");
        });
        ageInput.addEventListener("change", refresh);
        bloodSugarInput.addEventListener("change", refresh);
        if (token && signedInPatient && signedInPatient.id === "__PATIENT_ID__") {
            refresh();
            setInterval(refresh, 3000);
        }
    </script>
</body>
</html>"""


PATIENT_INDEX_HTML = """<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#f5f8f5">
    <title>Sign in | PregaCare</title>
    <style>
        :root { color-scheme: light; font-family: Inter, ui-sans-serif, system-ui, sans-serif; color: #203b35; background: #f5f8f5; }
        * { box-sizing: border-box; }
        body { min-height: 100vh; margin: 0; background: radial-gradient(ellipse at 82% 18%, #e5f1e6 0, transparent 35%), #f5f8f5; }
        .topbar { display: flex; align-items: center; justify-content: space-between; padding: 18px max(24px, calc((100% - 1120px) / 2)); background: #ffffffc9; border-bottom: 1px solid #e6ece7; }
        .brand { display: flex; align-items: center; gap: 11px; color: #174e42; font-size: 18px; font-weight: 800; letter-spacing: -.4px; }
        .brand-mark { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 13px; background: #e2f1e8; color: #28785f; font-size: 20px; }
        .top-note { color: #718078; font-size: 13px; }
        main { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(360px, .9fr); gap: clamp(40px, 8vw, 100px); align-items: center; max-width: 1120px; min-height: calc(100vh - 76px); margin: 0 auto; padding: 64px 24px; }
        .intro { max-width: 520px; }
        .eyebrow { color: #438269; font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 1.4px; }
        h1 { margin: 17px 0; font-size: clamp(42px, 6vw, 64px); line-height: 1.04; letter-spacing: -3px; }
        .intro-copy { max-width: 470px; color: #66776e; font-size: 17px; line-height: 1.75; }
        .trust { display: flex; align-items: center; gap: 11px; margin-top: 30px; color: #557467; font-size: 13px; }
        .trust-mark { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: #e2f1e8; color: #28785f; font-weight: 800; }
        .login-card { padding: clamp(25px, 4vw, 38px); border: 1px solid #e4ebe4; border-radius: 22px; background: #fff; box-shadow: 0 22px 70px #17333312; }
        .login-card h2 { margin: 0; font-size: 25px; letter-spacing: -.8px; }
        .login-copy { margin: 9px 0 26px; color: #748178; font-size: 14px; line-height: 1.6; }
        label { display: grid; gap: 8px; margin: 17px 0; color: #52665c; font-size: 13px; font-weight: 750; }
        input { width: 100%; border: 1px solid #dce6de; border-radius: 10px; padding: 13px 14px; background: #fcfdfc; color: #203b35; font: inherit; font-size: 15px; }
        input:focus { outline: 3px solid #d4ecdd; border-color: #5da27c; }
        button { width: 100%; margin-top: 7px; border: 0; border-radius: 10px; padding: 14px; background: #28785f; color: white; cursor: pointer; font: inherit; font-weight: 800; transition: background .2s, transform .2s; }
        button:hover { background: #1d634e; transform: translateY(-1px); }
        button:disabled { opacity: .7; cursor: wait; transform: none; }
        #loginError { min-height: 20px; margin: 13px 0 0; color: #a33e35; font-size: 13px; }
        details { margin-top: 23px; border-top: 1px solid #edf1ed; padding-top: 18px; }
        summary { color: #34775b; cursor: pointer; font-size: 13px; font-weight: 800; }
        .demo-note { margin: 12px 0; color: #7d8981; font-size: 12px; line-height: 1.5; }
        .accounts { display: grid; gap: 8px; }
        .account { display: grid; grid-template-columns: 1fr auto; gap: 4px 10px; padding: 11px 12px; border: 1px solid #edf1ed; border-radius: 10px; background: #fbfcfb; font-size: 12px; }
        .account strong { color: #3a5549; }
        .account code { color: #65756c; font-family: ui-monospace, monospace; }
        .use-account { grid-row: span 2; align-self: center; width: auto; margin: 0; padding: 7px 9px; border-radius: 7px; background: #eaf3ec; color: #34775b; font-size: 11px; }
        .use-account:hover { background: #dcebe0; }
        .disclaimer { max-width: 460px; margin-top: 24px; color: #8a958d; font-size: 11px; line-height: 1.6; }
        @media (max-width: 760px) { main { grid-template-columns: 1fr; gap: 34px; max-width: 560px; padding-top: 44px; } .intro { text-align: center; margin: auto; } h1 { font-size: 46px; } .intro-copy { font-size: 15px; } .trust { justify-content: center; } .top-note { display: none; } }
    </style>
</head>
<body>
    <nav class="topbar"><div class="brand"><span class="brand-mark" aria-hidden="true">+</span>PregaCare</div><span class="top-note">A calmer way to follow your wellness</span></nav>
    <main>
        <section class="intro">
            <p class="eyebrow">Your pregnancy wellness companion</p>
            <h1>Care that keeps you in the picture.</h1>
            <p class="intro-copy">Sign in to your personal demo dashboard and explore live, simulated wellness readings designed for this prototype.</p>
            <div class="trust"><span class="trust-mark" aria-hidden="true">✓</span><span>Private demo account · No real health data</span></div>
            <p class="disclaimer">PregaCare is a student prototype. Simulated readings and model outputs are for demonstration only and are not medical advice, diagnosis, or a replacement for a healthcare professional.</p>
        </section>
        <section class="login-card" aria-labelledby="loginTitle">
            <p class="eyebrow">Welcome back</p>
            <h2 id="loginTitle">Sign in to PregaCare</h2>
            <p class="login-copy">Use the demo account created for you to view your own simulated readings.</p>
            <form id="loginForm">
                <label for="username">Username<input id="username" name="username" autocomplete="username" placeholder="e.g. aisha.khan" required></label>
                <label for="password">Password<input id="password" name="password" type="password" autocomplete="current-password" placeholder="Enter your demo password" required></label>
                <button id="signInButton" type="submit">Sign in securely</button>
                <p id="loginError" role="alert"></p>
            </form>
            <details>
                <summary>View demo accounts</summary>
                <p class="demo-note">These fictional accounts are for local demonstration only. Select an account to fill the sign-in form.</p>
                <div class="accounts">
                    <div class="account"><strong>Aisha Khan · Week 18</strong><code>aisha.khan</code><code>Bloom18!</code><button class="use-account" type="button" data-username="aisha.khan" data-password="Bloom18!">Use account</button></div>
                    <div class="account"><strong>Maya Patel · Week 24</strong><code>maya.patel</code><code>Bloom24!</code><button class="use-account" type="button" data-username="maya.patel" data-password="Bloom24!">Use account</button></div>
                    <div class="account"><strong>Sofia Williams · Week 29</strong><code>sofia.williams</code><code>Bloom29!</code><button class="use-account" type="button" data-username="sofia.williams" data-password="Bloom29!">Use account</button></div>
                    <div class="account"><strong>Nora Johnson · Week 32</strong><code>nora.johnson</code><code>Bloom32!</code><button class="use-account" type="button" data-username="nora.johnson" data-password="Bloom32!">Use account</button></div>
                    <div class="account"><strong>Leila Brown · Week 36</strong><code>leila.brown</code><code>Bloom36!</code><button class="use-account" type="button" data-username="leila.brown" data-password="Bloom36!">Use account</button></div>
                </div>
            </details>
        </section>
    </main>
    <script>
        const form = document.getElementById("loginForm");
        const errorMessage = document.getElementById("loginError");
        const signInButton = document.getElementById("signInButton");
        document.querySelectorAll(".use-account").forEach((button) => {
            button.addEventListener("click", () => {
                document.getElementById("username").value = button.dataset.username;
                document.getElementById("password").value = button.dataset.password;
                document.getElementById("password").focus();
            });
        });
        form.addEventListener("submit", async (event) => {
            event.preventDefault();
            errorMessage.textContent = "";
            signInButton.disabled = true;
            signInButton.textContent = "Signing in…";
            try {
                const response = await fetch("/api/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        username: document.getElementById("username").value,
                        password: document.getElementById("password").value
                    })
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.detail || "Unable to sign in.");
                sessionStorage.setItem("pregacareToken", result.token);
                sessionStorage.setItem("pregacarePatient", JSON.stringify(result.patient));
                window.location.assign(`/dashboard/${result.patient.id}`);
            } catch (error) {
                errorMessage.textContent = error.message || "Unable to sign in. Please try again.";
                signInButton.disabled = false;
                signInButton.textContent = "Sign in securely";
            }
        });
    </script>
</body>
</html>"""
