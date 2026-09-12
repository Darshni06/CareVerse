// CareVerse — Phase 6 Alert Lambda
// Triggered by an EventBridge rule matching source "careverse.telemetry",
// detail-type "AbnormalReading" (see the ingest Lambda). Not triggered by
// API Gateway or SQS — this only reacts to events on the bus.

import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";

const sns = new SNSClient({});
const TOPIC_ARN = process.env.ALERT_TOPIC_ARN;

export const handler = async (event) => {
  // EventBridge wraps our PutEvents "Detail" payload inside event.detail
  const reading = event.detail;
  const { patientId, heartRate, spo2, temperature, timestamp, risk } = reading;

  const message =
    `CareVerse Alert — ${risk} risk reading for patient ${patientId}\n\n` +
    `Heart rate: ${heartRate} bpm\n` +
    `SpO2: ${spo2}%\n` +
    `Temperature: ${temperature}°C\n` +
    `Time: ${timestamp}\n\n` +
    `This is a simulated alert from an educational prototype, not a real clinical system.`;

  await sns.send(
    new PublishCommand({
      TopicArn: TOPIC_ARN,
      Subject: `CareVerse: ${risk} risk alert — patient ${patientId}`,
      Message: message,
    })
  );

  console.log(`Alert sent for ${patientId} (${risk})`);
  return { statusCode: 200 };
};
