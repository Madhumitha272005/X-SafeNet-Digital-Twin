
/* ==========================================
   X-SAFENET - LIVE DRIVING VOICE ALERTS
   Reads actual values from script.js
========================================== */

const VOICE_CONFIG = {
    highSpeed: 60,
    veryHighSpeed: 80,
    hazardWarningDistance: 45,
    repeatInterval: 20000,
    checkInterval: 1000
};

let voiceEnabled = false;
let lastAlertKey = "";
let lastAlertTime = 0;

const voiceToggle = document.getElementById("enableVoiceAlerts");
const voiceStatus = document.getElementById("voiceStatus");
const testVoiceButton = document.getElementById("testVoiceBtn");

function speakAlert(message) {
    if (!("speechSynthesis" in window)) {
        console.warn("Speech synthesis is not supported.");
        return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-IN";
    speech.rate = 0.92;
    speech.pitch = 1;
    speech.volume = 1;

    window.speechSynthesis.speak(speech);

    console.log("XSafeNet Voice Alert:", message);
}

function setVoiceStatus(enabled) {
    if (voiceToggle) {
        voiceToggle.textContent = enabled
            ? "DISABLE VOICE ALERTS"
            : "ENABLE VOICE ALERTS";
    }

    if (voiceStatus) {
        voiceStatus.textContent = enabled
            ? "VOICE ALERTS: ON"
            : "VOICE ALERTS: OFF";
    }
}

// Enable/disable voice alerts through a user click.
if (voiceToggle) {
    voiceToggle.addEventListener("click", () => {
        voiceEnabled = !voiceEnabled;

        if (voiceEnabled) {
            window.speechSynthesis?.resume();
            speakAlert("X SafeNet voice alerts are now active.");
        } else {
            window.speechSynthesis?.cancel();
        }

        lastAlertKey = "";
        lastAlertTime = 0;

        setVoiceStatus(voiceEnabled);
        console.log("Voice alerts:", voiceEnabled ? "ON" : "OFF");
    });
}

// Read the live values published by script.js.
function monitorDrivingRisk() {
    const state = window.XSafeNetDrivingState;

    if (!state) {
        console.warn("Waiting for XSafeNet driving data...");
        return;
    }

    console.log("LIVE VOICE MONITOR:", {
        driving: state.running,
        speed: state.speed,
        weather: state.weather,
        road: state.environment,
        potholesAhead: state.potholesAhead,
        cracksAhead: state.cracksAhead,
        nearestHazard: state.nearestHazardDistance
    });

    if (!voiceEnabled || !state.running) {
        return;
    }

    const speed = Number(state.speed) || 0;
    const weather = String(state.weather || "clear").toLowerCase();
    const road = String(state.environment || "city").toLowerCase();

    const potholes = Number(state.potholesAhead) || 0;
    const cracks = Number(state.cracksAhead) || 0;

    const hazardDistance = state.nearestHazardDistance;
    const potholeDistance = state.nearestPotholeDistance;

    const badWeather = ["rain", "fog"].includes(weather);
    const highSpeed = speed > VOICE_CONFIG.highSpeed;
    const veryHighSpeed = speed > VOICE_CONFIG.veryHighSpeed;

    const potholeClose =
        potholes > 0 &&
        potholeDistance !== null &&
        potholeDistance <= VOICE_CONFIG.hazardWarningDistance;

    const hazardClose =
        hazardDistance !== null &&
        hazardDistance <= VOICE_CONFIG.hazardWarningDistance;

    let alertKey = "";
    let message = "";

    // CRITICAL: high speed combined with poor weather and road hazards.
    if (veryHighSpeed && badWeather && (potholes > 0 || cracks > 0)) {
        alertKey = "CRITICAL_COMBINED";

        message =
            "Critical road safety warning. You are driving too fast " +
            "in " + weather + " conditions with road damage ahead. " +
            "Reduce your speed immediately and maintain a safe distance.";
    }

    // HIGH: high speed and potholes ahead.
    else if (highSpeed && potholes > 0) {
        alertKey = "HIGH_SPEED_POTHOLES";

        message =
            "Warning. Potholes are ahead and your speed is " +
            speed + " kilometres per hour. " +
            "Slow down now and avoid sudden steering.";
    }

    // HIGH: high speed and poor weather.
    else if (highSpeed && badWeather) {
        alertKey = "HIGH_SPEED_WEATHER";

        message =
            "Warning. Your speed is " + speed +
            " kilometres per hour in " + weather +
            " conditions. Reduce speed and increase your following distance.";
    }

    // CAUTION: pothole is approaching.
    else if (potholeClose) {
        alertKey = "POTHOLE_APPROACHING";

        message =
            "Caution. Pothole ahead, approximately " +
            Math.round(potholeDistance) +
            " metres away. Reduce speed and avoid sudden braking.";
    }

    // CAUTION: another road hazard is approaching.
    else if (hazardClose && state.nearestHazardType === "crack") {
        alertKey = "CRACK_APPROACHING";

        message =
            "Caution. Damaged road surface ahead, approximately " +
            Math.round(hazardDistance) +
            " metres away. Drive carefully.";
    }

    // CAUTION: high speed alone.
    else if (highSpeed) {
        alertKey = "HIGH_SPEED";

        message =
            "Speed warning. You are travelling at " +
            speed + " kilometres per hour. " +
            "Please reduce your speed and drive safely.";
    }

    // CAUTION: poor weather alone.
    else if (badWeather) {
        alertKey = "BAD_WEATHER";

        message =
            weather === "fog"
                ? "Low visibility ahead. Reduce speed, use appropriate lights " +
                  "and maintain a safe following distance."
                : "Rain detected. The road may be slippery. " +
                  "Reduce speed and avoid sudden braking.";
    }

    // No current warning condition.
    if (!alertKey) {
        lastAlertKey = "";
        return;
    }

    const now = Date.now();
    const conditionChanged = alertKey !== lastAlertKey;
    const repeatDue = now - lastAlertTime >= VOICE_CONFIG.repeatInterval;

    if (conditionChanged || repeatDue) {
        speakAlert(message);

        lastAlertKey = alertKey;
        lastAlertTime = now;
    }
}

// Manual voice test.
if (testVoiceButton) {
    testVoiceButton.addEventListener("click", () => {
        speakAlert(
            "X SafeNet voice test successful. " +
            "The driving voice alert system is ready."
        );
    });
}

setVoiceStatus(false);

window.setInterval(
    monitorDrivingRisk,
    VOICE_CONFIG.checkInterval
);

console.log("XSafeNet live driving voice alert system loaded.");
