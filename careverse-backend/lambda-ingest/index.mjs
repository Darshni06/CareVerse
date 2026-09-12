// CareVerse — Phase 6 update to the Phase 5 ingest Lambda
// Replace the contents of your existing "careverse-ingest" function with this file.
//
// New in this phase: when a reading is assessed as HIGH risk, this function
// publishes a custom event to EventBridge instead of only logging it. That
// event is what triggers the alert Lambda -> SNS -> doctor notification.
// This keeps the "detect abnormality" logic here (it already computes risk)
// while EventBridge decides what happens next — decoupling ingestion from
// alerting, which is the actual point of event-driven architecture.

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";
import { EventBridgeClient, PutEventsCommand } from "@aws-sdk/client-eventbridge";

const ddbClient = new DynamoDBClient({});
const ddb = DynamoDBDocumentClient.from(ddbClient);
const eventBridge = new EventBridgeClient({});

const TABLE_NAME = process.env.TABLE_NAME || "CareVerseTable";
const EVENT_BUS_NAME = process.env.EVENT_BUS_NAME || "default";

export const handler = async (event) => {
  const results = await Promise.allSettled(event.Records.map(processRecord));

  const failed = results
    .map((r, i) => ({ r, id: event.Records[i].messageId }))
    .filter((x) => x.r.status === "rejected");

  if (failed.length > 0) {
    failed.forEach((f) => console.error(`Failed message ${f.id}:`, f.r.reason));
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

  if (risk === "HIGH") {
    await publishAbnormalEvent({ patientId, heartRate, spo2, temperature, timestamp, risk });
  }
}

async function publishAbnormalEvent(reading) {
  await eventBridge.send(
    new PutEventsCommand({
      Entries: [
        {
          EventBusName: EVENT_BUS_NAME,
          Source: "careverse.telemetry",
          DetailType: "AbnormalReading",
          Detail: JSON.stringify(reading),
        },
      ],
    })
  );
  console.log(`Published AbnormalReading event for ${reading.patientId}`);
}

function assessRisk(heartRate, spo2) {
  if (heartRate > 100 || heartRate < 55 || spo2 < 94) return "HIGH";
  if (heartRate > 95 || spo2 < 96) return "MEDIUM";
  return "LOW";
}
