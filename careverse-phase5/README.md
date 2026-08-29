# CareVerse — Phase 5: AWS IoT Core + SQS

Region: ap-south-1 (Mumbai)

## Contents
- simulator/wearable_simulator.py  -> run on your own machine (needs certs, see chat instructions)
- simulator/requirements.txt
- lambda-ingest/index.mjs          -> paste into a new Lambda function, triggered by SQS
- iot-policy.json                  -> attach to the IoT certificate
- lambda-ingest-iam-policy.json    -> attach to the ingest Lambda's execution role

Full console steps and verification checklist are in the chat.
