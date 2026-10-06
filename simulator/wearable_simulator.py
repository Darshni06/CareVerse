"""
CareVerse — Demo-ready wearable simulator

Same JSON schema and HMAC signing as before — the ingest Lambda needs no
changes. What's new: instead of relying on pure random drift to maybe hit
a HIGH reading during your demo window, you can trigger one on command.

While this script runs, type "s" and press Enter at any time to start a
spike scenario: heart rate and SpO2 ramp smoothly into HIGH range over
~30 seconds, hold there briefly, then recover back to normal over another
~40 seconds — long enough to narrate live, short enough to fit a 5-minute
demo without padding.

Usage:
    pip install paho-mqtt
    python wearable_simulator.py
    (then, while it's running, type: s <Enter>  to trigger a spike)
"""

import hashlib
import hmac
import json
import random
import ssl
import sys
import threading
import time
from datetime import datetime, timezone

import paho.mqtt.client as mqtt

IOT_ENDPOINT = "a3cu3ekfflvokg-ats.iot.ap-south-1.amazonaws.com"
PATIENT_ID = "P1024"
TOPIC = f"careverse/telemetry/{PATIENT_ID}"

CERT_PATH = "certs/device-certificate.pem.crt"
KEY_PATH = "certs/private.pem.key"
CA_PATH = "certs/AmazonRootCA1.pem"

HMAC_SECRET = "5dc0ba34a0bd9b5b4bd7591903f8357a45610906b0abe54c1ea4928e9f5b2baa"

PUBLISH_INTERVAL_SECONDS = 5

# ---------------- Scenario state machine ----------------
# NORMAL: gentle random walk around healthy baseline
# RISING: smoothly interpolates toward spike target over RISE_TICKS readings
# HIGH:   holds near spike target (with small jitter) for HOLD_TICKS readings
# RECOVERING: smoothly interpolates back toward baseline over RECOVER_TICKS

RISE_TICKS = 3      # ~15s at 5s interval
HOLD_TICKS = 4       # ~20s
RECOVER_TICKS = 8    # ~40s

BASELINE = {"hr": 82.0, "spo2": 97.0, "temp": 36.7}
SPIKE_TARGET = {"hr": 112.0, "spo2": 91.0, "temp": 38.6}

state = {
    "phase": "NORMAL",
    "tick_in_phase": 0,
    "hr": BASELINE["hr"],
    "spo2": BASELINE["spo2"],
    "temp": BASELINE["temp"],
}
state_lock = threading.Lock()


def clamp(value, low, high):
    return max(low, min(high, value))


def lerp(a, b, t):
    return a + (b - a) * t


def listen_for_trigger():
    """Runs in a background thread; typing 's' + Enter starts a spike scenario."""
    while True:
        try:
            cmd = input().strip().lower()
        except EOFError:
            return
        if cmd == "s":
            with state_lock:
                if state["phase"] == "NORMAL":
                    state["phase"] = "RISING"
                    state["tick_in_phase"] = 0
                    print("\n>>> Spike scenario triggered — ramping up over ~30s <<<\n")
                else:
                    print("\n>>> Scenario already in progress, ignoring <<<\n")


def advance_scenario():
    """Called once per publish tick. Updates state['hr'/'spo2'/'temp'] and
    advances the phase machine. Returns nothing; mutates `state` in place."""
    with state_lock:
        phase = state["phase"]
        tick = state["tick_in_phase"]

        if phase == "NORMAL":
            state["hr"] = clamp(state["hr"] + random.uniform(-1.5, 1.5), 76, 90)
            state["spo2"] = clamp(state["spo2"] + random.uniform(-0.3, 0.3), 96, 99)
            state["temp"] = clamp(state["temp"] + random.uniform(-0.05, 0.05), 36.4, 37.0)

        elif phase == "RISING":
            t = (tick + 1) / RISE_TICKS
            state["hr"] = lerp(BASELINE["hr"], SPIKE_TARGET["hr"], t) + random.uniform(-1, 1)
            state["spo2"] = lerp(BASELINE["spo2"], SPIKE_TARGET["spo2"], t) + random.uniform(-0.3, 0.3)
            state["temp"] = lerp(BASELINE["temp"], SPIKE_TARGET["temp"], t) + random.uniform(-0.05, 0.05)
            state["tick_in_phase"] += 1
            if state["tick_in_phase"] >= RISE_TICKS:
                state["phase"] = "HIGH"
                state["tick_in_phase"] = 0
                print("\n>>> Now holding at HIGH risk — this is where the alert fires <<<\n")

        elif phase == "HIGH":
            state["hr"] = SPIKE_TARGET["hr"] + random.uniform(-2, 2)
            state["spo2"] = SPIKE_TARGET["spo2"] + random.uniform(-0.5, 0.5)
            state["temp"] = SPIKE_TARGET["temp"] + random.uniform(-0.1, 0.1)
            state["tick_in_phase"] += 1
            if state["tick_in_phase"] >= HOLD_TICKS:
                state["phase"] = "RECOVERING"
                state["tick_in_phase"] = 0
                print("\n>>> Recovering — easing back to baseline over ~40s <<<\n")

        elif phase == "RECOVERING":
            t = (tick + 1) / RECOVER_TICKS
            state["hr"] = lerp(SPIKE_TARGET["hr"], BASELINE["hr"], t) + random.uniform(-1, 1)
            state["spo2"] = lerp(SPIKE_TARGET["spo2"], BASELINE["spo2"], t) + random.uniform(-0.3, 0.3)
            state["temp"] = lerp(SPIKE_TARGET["temp"], BASELINE["temp"], t) + random.uniform(-0.05, 0.05)
            state["tick_in_phase"] += 1
            if state["tick_in_phase"] >= RECOVER_TICKS:
                state["phase"] = "NORMAL"
                state["tick_in_phase"] = 0
                print("\n>>> Back to normal baseline <<<\n")


def sign(patient_id, heart_rate, spo2, temperature, timestamp):
    canonical = f"{patient_id}|{heart_rate}|{spo2}|{temperature}|{timestamp}"
    return hmac.new(HMAC_SECRET.encode(), canonical.encode(), hashlib.sha256).hexdigest()


def next_reading():
    advance_scenario()
    with state_lock:
        heart_rate = round(state["hr"], 1)
        spo2 = round(state["spo2"], 1)
        temperature = round(state["temp"], 1)
        phase = state["phase"]

    timestamp = datetime.now(timezone.utc).isoformat()
    return {
        "patientId": PATIENT_ID,
        "heartRate": heart_rate,
        "spo2": spo2,
        "temperature": temperature,
        "timestamp": timestamp,
        "signature": sign(PATIENT_ID, heart_rate, spo2, temperature, timestamp),
    }, phase


def status_line(reading, phase):
    risk = "HIGH" if (reading["heartRate"] > 100 or reading["spo2"] < 94) else (
        "MEDIUM" if (reading["heartRate"] > 95 or reading["spo2"] < 96) else "LOW"
    )
    line = (
        f"\rHR {reading['heartRate']:>5.1f} bpm | SpO2 {reading['spo2']:>5.1f}% | "
        f"Temp {reading['temperature']:>4.1f}C | risk={risk:<6} | phase={phase:<10} | published"
    )
    sys.stdout.write(line.ljust(100))
    sys.stdout.flush()


def on_connect(client, userdata, flags, reason_code, properties=None):
    print(f"Connected to {IOT_ENDPOINT}" if reason_code == 0 else f"Connection failed: {reason_code}")
    print("Type 's' then Enter at any time to trigger a demo spike scenario.\n")


def main():
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"careverse-wearable-{PATIENT_ID}")
    client.tls_set(ca_certs=CA_PATH, certfile=CERT_PATH, keyfile=KEY_PATH, tls_version=ssl.PROTOCOL_TLSv1_2)
    client.on_connect = on_connect

    client.connect(IOT_ENDPOINT, 8883, keepalive=60)
    client.loop_start()

    trigger_thread = threading.Thread(target=listen_for_trigger, daemon=True)
    trigger_thread.start()

    try:
        while True:
            reading, phase = next_reading()
            client.publish(TOPIC, json.dumps(reading), qos=1)
            status_line(reading, phase)
            time.sleep(PUBLISH_INTERVAL_SECONDS)
    except KeyboardInterrupt:
        print("\nStopping simulator.")
    finally:
        client.loop_stop()
        client.disconnect()


if __name__ == "__main__":
    main()