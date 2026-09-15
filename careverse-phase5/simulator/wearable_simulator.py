"""
CareVerse — Phase 5 Wearable Simulator

Publishes simulated vitals over MQTT to AWS IoT Core every few seconds.
This replaces the browser's client-side "simulated fallback" — from this
point on, real device telemetry is what drives the digital twin.

Usage:
    pip install paho-mqtt
    python wearable_simulator.py

Requires three files downloaded from the IoT Core console (see README):
    certs/device-certificate.pem.crt
    certs/private.pem.key
    certs/AmazonRootCA1.pem
"""

import json
import random
import ssl
import time
from datetime import datetime, timezone

import paho.mqtt.client as mqtt

# ---- Fill these in from the AWS console (see README) ----
IOT_ENDPOINT = "a3cu3ekfflvokg-ats.iot.ap-south-1.amazonaws.com"  # IoT Core -> Settings -> Device data endpoint
PATIENT_ID = "P1024"
TOPIC = f"careverse/telemetry/{PATIENT_ID}"

CERT_PATH = "certs/device-certificate.pem.crt"
KEY_PATH = "certs/private.pem.key"
CA_PATH = "certs/AmazonRootCA1.pem"
# -----------------------------------------------------------

PUBLISH_INTERVAL_SECONDS = 5

# Simple random-walk state so readings drift realistically instead of
# jumping around independently each tick.

state = {"hr": 82.0, "spo2": 97.0, "temp": 36.7}

def clamp(value, low, high):
    return max(low, min(high, value))


def next_reading():
    state["hr"] = clamp(state["hr"] + random.uniform(-2, 2), 60, 110)
    state["spo2"] = clamp(state["spo2"] + random.uniform(-0.4, 0.4), 92, 100)
    state["temp"] = clamp(state["temp"] + random.uniform(-0.08, 0.08), 35.8, 38.5)

    return {
        "patientId": PATIENT_ID,
        "heartRate": round(state["hr"], 1),
        "spo2": round(state["spo2"], 1),
        "temperature": round(state["temp"], 1),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


def on_connect(client, userdata, flags, reason_code, properties=None):
    if reason_code == 0:
        print(f"Connected to {IOT_ENDPOINT}")
    else:
        print(f"Connection failed: {reason_code}")


def on_publish(client, userdata, mid, reason_code=None, properties=None):
    print(f"  published (mid={mid})")


def main():
    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=f"careverse-wearable-{PATIENT_ID}")
    client.tls_set(
        ca_certs=CA_PATH,
        certfile=CERT_PATH,
        keyfile=KEY_PATH,
        tls_version=ssl.PROTOCOL_TLSv1_2,
    )
    client.on_connect = on_connect
    client.on_publish = on_publish

    client.connect(IOT_ENDPOINT, 8883, keepalive=60)
    client.loop_start()

    try:
        while True:
            reading = next_reading()
            payload = json.dumps(reading)
            print(f"Publishing to {TOPIC}: {payload}")
            client.publish(TOPIC, payload, qos=1)
            time.sleep(PUBLISH_INTERVAL_SECONDS)
    except KeyboardInterrupt:
        print("Stopping simulator.")
    finally:
        client.loop_stop()
        client.disconnect()


if __name__ == "__main__":
    main()
