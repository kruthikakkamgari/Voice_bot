# Kapture Finance: Maya Collections Voicebot HLD

See the generated `Kapture\_Maya\_HLD.pdf` / `.docx` supplied with this project for the complete HLD.

Core design:

* Customer → Telephony → Vapi → Deepgram STT → LLM → TTS
* Mock Webhook API for verification, PTP, payment-link, escalation and disposition tools
* Authentication is state-enforced
* No debt disclosure before `verify\_customer` returns `verified=true`
* Every terminal call records a disposition

