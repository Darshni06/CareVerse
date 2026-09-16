// CareVerse — UI/data-quality fix to careverse-ingest
// Replace the contents of your existing careverse-ingest function with this file.
//
// FIX: previously this fired an EventBridge event (-> SNS email, -> a new
// ALERT# item) on every single HIGH reading. While a patient stayed HIGH
// for a minute at 5-second intervals, that produced a dozen near-identical
// alerts seconds apart — spammy for the doctor's inbox and made the
// Doctor view's alert list useless (all near-duplicate entries).
//
// Now: fetches the previous TWIN#LATEST risk before overwriting it, and
// only raises an event when risk transitions from something-other-than-HIGH
// INTO HIGH ("edge-triggered"), or when a patient has stayed HIGH for more
// than 5 minutes without a fresh alert (so a sustained emergency still
// re-notifies periodically, it just isn't spammed every 5 seconds).

import crypto from "node:crypto";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, GetCommand } from "@aws-sdk/lib-dynamodb";
import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";
import { SecretsManagerClient, GetSecretValueCommand } from "@aws-sdk/client-secrets-manager";

const ddbClient = new DynamoDBClient({});
const ddb = DynamoDBDocumentClient.from(ddbClient);
const eventBridge = new EventBridgeClient({});
const secretsManager = new SecretsManagerClient({});

const TABLE_NAME = process.env.TABLE_NAME || "CareVerseTable";
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || "default";
const SECRET_NAME = process.env.HMAC_SECRET_NAME || "CareVerseTelemetryHMACSecret";
const RE_ALERT_COOLDOWN_MS = 5 * 60 * 1000; // re-notify at most every 5 minutes while sustained HIGH

let cachedSecret = null;

async function getHmacSecret() {
  if (cachedSecret) return cachedSecret;
  const result = await secretsManager.send(new GetSecretValueCommand({ SecretId: SECRET_NAME }));
  cachedSecret = JSON.parse(result.SecretString).hmacKey;
  return cachedSecret;
}

function verifySignature(reading, secret) {
  const { patientId, heartRate, spo2, temperature, timestamp, signature } = reading;
  const canonical = `${patientId}|${heartRate}|${spo2}|${temperature}|${timestamp}`;
  const expected = crypto.createHmac("sha256", secret).update(canonical).digest("hex");
  return (
    expected.length === signature?.length &&
    crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature))
  );
}

export const handler = async (event) => {
  const secret = await getHmacSecret();
  const results = await Promise.allSettled(event.Records.map((r) => processRecord(r, secret)));

  const failed = results
    .map((r, i) => ({ r, id: event.Records[i].messageId }))
    .filter((x) => x.r.status === "rejected");

  if (failed.length > 0) {
    failed.forEach((f) => console.error(`Failed message ${f.id}:`, f.r.reason));
    return { batchItemFailures: failed.map((f) => ({ itemIdentifier: f.id })) };
  }
  return { batchItemFailures: [] };
};

async function processRecord(record, secret) {
  const reading = JSON.parse(record.body);
  const { patientId, heartRate, spo2, temperature, timestamp } = reading;

  if (!patientId) throw new Error("Message missing patientId, dropping");
  if (!verifySignature(reading, secret)) {
    console.warn(`Rejected reading for ${patientId}: invalid signature`);
    return;
  }

  const risk = assessRisk(heartRate, spo2);

  // Fetch the previous state BEFORE overwriting it, so we can detect the transition.
  const previous = await ddb.send(
    new GetCommand({ TableName: TABLE_NAME, Key: { PK: `PATIENT#${patientId}`, SK: "TWIN#LATEST" } })
  );
  const previousRisk = previous.Item?.risk;
  const previousAlertAt = previous.Item?.lastAlertAt ? new Date(previous.Item.lastAlertAt).getTime() : 0;

  const enteringHigh = risk === "HIGH" && previousRisk !== "HIGH";
  const sustainedHighNeedsReAlert =
    risk === "HIGH" && previousRisk === "HIGH" && Date.now() - previousAlertAt > RE_ALERT_COOLDOWN_MS;
  const shouldAlert = enteringHigh || sustainedHighNeedsReAlert;

  await ddb.send(new PutCommand({
    TableName: TABLE_NAME,
    Item: {
      PK: `PATIENT#${patientId}`, SK: "TWIN#LATEST", patientId,
      heartRate, spo2, temperature, risk, lastUpdated: timestamp,
      lastAlertAt: shouldAlert ? timestamp : (previous.Item?.lastAlertAt || null),
    },
  }));

  await ddb.send(new PutCommand({
    TableName: TABLE_NAME,
    Item: { PK: `PATIENT#${patientId}`, SK: `TIMESTAMP#${timestamp}`, patientId, heartRate, spo2, temperature, risk },
  }));

  console.log(`Ingested reading for ${patientId} at ${timestamp} (risk=${risk}, alerting=${shouldAlert})`);

  if (shouldAlert) {
    await eventBridge.send(new PutEventsCommand({
      Entries: [{
        EventBusName: EVENT_BUS_NAME,
        Source: "careverse.telemetry",
        DetailType: "AbnormalReading",
        Detail: JSON.stringify({ patientId, heartRate, spo2, temperature, timestamp, risk }),
      }],
    }));
    console.log(`Published AbnormalReading event for ${patientId} (${enteringHigh ? "new escalation" : "sustained re-alert"})`);
  }
}

function assessRisk(heartRate, spo2) {
  if (heartRate > 100 || heartRate < 55 || spo2 < 94) return "HIGH";
  if (heartRate > 95 || spo2 < 96) return "MEDIUM";
  return "LOW";
}
