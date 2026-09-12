// CareVerse — Phase 7 update to the Phase 2 "careverse-api" Lambda
// Replace the contents of your existing careverse-api function with this file.
//
// New in this phase:
//   - POST /seed now also writes a PROFILE item and two MEDICATION# items,
//     not just TWIN#LATEST — so there's a real single-table item set to query.
//   - New route: GET /patients/{patientId}/summary
//     This is the actual "digital twin" query: ONE DynamoDB Query call using
//     just the partition key (PK = PATIENT#<id>) returns every item type —
//     profile, latest vitals, recent history, medication log, alert log —
//     because they all share the same PK and differ only by SK prefix.
//     That's the single-table design principle: model around the queries
//     you need, not around separate relational tables.

import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand, GetCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";

const client = new DynamoDBClient({});
const ddb = DynamoDBDocumentClient.from(client);
const TABLE_NAME = process.env.TABLE_NAME || "CareVerseTable";

export const handler = async (event) => {
  const routeKey = event.routeKey;

  try {
    if (routeKey === "POST /seed") return await seedPatient();
    if (routeKey === "GET /patients/{patientId}/twin") {
      return await getTwin(event.pathParameters.patientId);
    }
    if (routeKey === "GET /patients/{patientId}/summary") {
      return await getSummary(event.pathParameters.patientId);
    }
    return response(404, { message: `Route not found: ${routeKey}` });
  } catch (err) {
    console.error(err);
    return response(500, { message: "Internal error", error: err.message });
  }
};

async function seedPatient() {
  const patientId = "P1024";
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  const items = [
    {
      PK: `PATIENT#${patientId}`,
      SK: "PROFILE",
      patientId,
      name: "Sarah Thomas",
      condition: "Post-viral recovery",
      admissionDate: "2026-08-10",
    },
    {
      PK: `PATIENT#${patientId}`,
      SK: "TWIN#LATEST",
      patientId,
      heartRate: 82,
      spo2: 97,
      temperature: 36.7,
      risk: "LOW",
      lastUpdated: now,
    },
    {
      PK: `PATIENT#${patientId}`,
      SK: `MEDICATION#${today}`,
      patientId,
      date: today,
      taken: true,
      medication: "Paracetamol 500mg, twice daily",
    },
  ];

  await Promise.all(items.map((Item) => ddb.send(new PutCommand({ TableName: TABLE_NAME, Item }))));
  return response(201, { message: "Seeded", items });
}

async function getTwin(patientId) {
  const result = await ddb.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: { PK: `PATIENT#${patientId}`, SK: "TWIN#LATEST" },
    })
  );
  if (!result.Item) return response(404, { message: "No digital twin found for this patient" });
  return response(200, result.Item);
}

async function getSummary(patientId) {
  const result = await ddb.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: "PK = :pk",
      ExpressionAttributeValues: { ":pk": `PATIENT#${patientId}` },
    })
  );

  const items = result.Items || [];
  if (items.length === 0) return response(404, { message: "No data for this patient" });

  const profile = items.find((i) => i.SK === "PROFILE") || null;
  const twin = items.find((i) => i.SK === "TWIN#LATEST") || null;
  const history = items
    .filter((i) => i.SK.startsWith("TIMESTAMP#"))
    .sort((a, b) => (a.SK < b.SK ? 1 : -1)) // newest first
    .slice(0, 10);
  const medications = items
    .filter((i) => i.SK.startsWith("MEDICATION#"))
    .sort((a, b) => (a.SK < b.SK ? 1 : -1));
  const alerts = items
    .filter((i) => i.SK.startsWith("ALERT#"))
    .sort((a, b) => (a.SK < b.SK ? 1 : -1));

  return response(200, {
    profile,
    twin,
    trend: computeTrend(history),
    recoveryDay: computeRecoveryDay(profile),
    medications,
    recentAlerts: alerts.slice(0, 5),
  });
}

// Compares the average heart rate of the most recent readings against the
// previous batch to say whether things are trending toward or away from
// the normal 60-100bpm range. Needs at least 4 history points to be meaningful.
function computeTrend(history) {
  if (history.length < 4) return "insufficient-data";

  const mid = Math.floor(history.length / 2);
  const recent = history.slice(0, mid);
  const older = history.slice(mid);

  const avg = (arr) => arr.reduce((sum, r) => sum + r.heartRate, 0) / arr.length;
  const distanceFromNormal = (hr) => Math.max(0, hr - 100) + Math.max(0, 60 - hr);

  const recentDistance = distanceFromNormal(avg(recent));
  const olderDistance = distanceFromNormal(avg(older));

  if (recentDistance < olderDistance - 1) return "improving";
  if (recentDistance > olderDistance + 1) return "worsening";
  return "stable";
}

function computeRecoveryDay(profile) {
  if (!profile?.admissionDate) return null;
  const admitted = new Date(profile.admissionDate);
  const diffMs = Date.now() - admitted.getTime();
  return Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1);
}

function response(statusCode, body) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}
