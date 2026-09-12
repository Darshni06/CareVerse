# CareVerse — Phase 6: EventBridge + SNS

Region: ap-south-1 (Mumbai)

## Contents
- lambda-ingest/index.mjs        -> REPLACES your Phase 5 careverse-ingest function code
- lambda-alerts/index.mjs        -> NEW function, careverse-alerts
- lambda-ingest-iam-policy.json  -> REPLACES the ingest Lambda's inline policy (adds EventBridge permission)
- lambda-alerts-iam-policy.json  -> attach to the new alert Lambda's role

Full console steps and verification checklist are in the chat.
