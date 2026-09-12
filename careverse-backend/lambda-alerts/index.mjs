// CareVerse — Phase 7 update to the Phase 6 "careverse-alerts" Lambda
// Replace the contents of your existing careverse-alerts function with this file.
//
// New in this phase: besides publishing to SNS, it now writes an ALERT#
// item to DynamoDB — an audit trail of every alert ever sent for a patient,
// which the /summary route (see lambda-api) surfaces as "recentAlerts".

import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

const sns = new SNSClient({});
const ddbClient = new DynamoDBClient({});
const ddb = DynamoDBDocumentClient.from(ddbClient);

const TOPIC_ARN = process.env.ALERT_TOPIC_ARN;
const TABLE_NAME = process.env.TABLE_NAME || "CareVerseTable";

export const handler = async (event) => {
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

  await ddb.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: {
        PK: `PATIENT#${patientId}`,
        SK: `ALERT#${timestamp}`,
        patientId,
        risk,
        heartRate,
        spo2,
        temperature,
        notifiedAt: new Date().toISOString(),
      },
    })
  );

  console.log(`Alert sent and logged for ${patientId} (${risk})`);
  return { statusCode: 200 };
};
