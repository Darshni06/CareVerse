// CareVerse — Phase 5 Ingest Lambda
// Triggered by an SQS event source mapping (not API Gateway — this function
// has no HTTP route, it only reacts to messages arriving in the queue).
//
// Each SQS message is one telemetry reading, originally published by the
// wearable simulator over MQTT and routed here by an IoT Rule.
//
// Writes two things per reading:
//   1. TWIN#LATEST   — overwritten each time, this is what the dashboard reads
//   2. TIMESTAMP#... — a permanent history record for future trend charts

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const ddb = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME || "CareVerseTable";

export const handler = async (event) => {
  const results = await Promise.allSettled(event.Records.map(processRecord));

  const failed = results
    .map((r, i) => ({ r, id: event.Records[i].messageId }))
    .filter((x) => x.r.status === "rejected");

  if (failed.length > 0) {
    failed.forEach((f) => console.error(`Failed message ${f.id}:`, f.r.reason));
    // Returning batchItemFailures tells SQS to only retry the failed messages,
    // not redeliver ones that already succeeded.
    return { batchItemFailures: failed.map((f) => ({ itemIdentifier: f.id })) };
  }

  return { batchItemFailures: [] };
};

async function processRecord(record) {
  const reading = JSON.parse(record.body);
  const { patientId, heartRate, spo2, temperature, timestamp } = reading;

  if (!patientId) throw new Error("Message missing patientId, dropping");

  const risk = assessRisk(heartRate, spo2);

  await ddb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        PK: `PATIENT#${patientId}`,
        SK: "TWIN#LATEST",
        patientId,
        heartRate,
        spo2,
        temperature,
        risk,
        lastUpdated: timestamp,
      },
    })
  );

  await ddb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        PK: `PATIENT#${patientId}`,
        SK: `TIMESTAMP#${timestamp}`,
        patientId,
        heartRate,
        spo2,
        temperature,
        risk,
      },
    })
  );

  console.log(`Ingested reading for ${patientId} at ${timestamp} (risk=${risk})`);
}

// Simple threshold check — Phase 6 (EventBridge + SNS) will act on this,
// this function just labels the reading.
function assessRisk(heartRate, spo2) {
  if (heartRate > 100 || heartRate < 55 || spo2 < 94) return "HIGH";
  if (heartRate > 95 || spo2 < 96) return "MEDIUM";
  return "LOW";
}
