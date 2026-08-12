# Kapture Finance :  Maya Collections Voicebot

## 1. Overview

Maya is a mock outbound collections voicebot for the Kapture Finance take-home assignment.

**Demo context**
- Customer: Rahul Sharma
- Account: ACC-88392
- Overdue EMI: INR 8,499
- Days past due: 12

> **Critical security rule:** Financial/debt information must not be disclosed until `verify_customer` returns `verified: true`.

The implementation supports customer verification, Promise-to-Pay (PTP) logging, payment-link delivery, escalation, and final call disposition.

## 2. Repository Structure

```text
kapture-collections-voicebot/
├── README.md
├── Edge_Cases_URL.md
├── Terminal.png
├── docs/
│   ├── HLD_Document.md
│   ├── Kapture_Maya_HLD.pdf
│   └── Kapture_Maya_Architecture.png
├── vapi/
│   ├── system_prompt.txt
│   └── tool_definitions.json
├── mock-server/
│   ├── package.json
│   ├── server.js
│   └── .env.example
└── tests/
    └── test_cases.json
```

## 3. Run the Mock Server

**Requirements:** Node.js 18+

```bash
cd mock-server
npm install
npm start
```

Expected output:

```text
Kapture Maya Mock Server running on http://localhost:3000
Vapi webhook: http://localhost:3000/webhook
```

Test locally:

```bash
curl http://localhost:3000/
```

## 4. Expose the Webhook

Authenticate ngrok, then run:

```bash
ngrok http 3000
```

Append `/webhook` to the HTTPS URL:

```text
https://YOUR-NGROK-DOMAIN.ngrok-free.app/webhook
```

Use this URL for the Vapi tool server/webhook.

Keep both the Node.js mock server and ngrok running while testing.

## 5. Vapi Assistant

Recommended configuration:

- **Transcriber:** Deepgram Nova-2
- **LLM:** GPT-4o or GPT-4o-mini
- **Temperature:** 0.1
- **TTS:** ElevenLabs or Cartesia

**First message:**

```text
Hello, this is Maya calling from Kapture Finance. Am I speaking with Mr. Rahul Sharma?
```

Paste `vapi/system_prompt.txt` into the assistant system prompt.

Configured tools:

1. `verify_customer`
2. `log_promise_to_pay`
3. `send_payment_link`
4. `escalate_to_agent`
5. `mark_disposition`

## 6. Demo Verification Codes

The mock server accepts these demo-only verification values:

```text
1234
1995
```

## 7. Demo Scenario A :  Successful PTP

Suggested flow:

```text
Maya: greeting
Customer: "Yes, I'm Rahul."
Maya: asks for verification
Customer: "1234"
verify_customer → verified=true
Maya discloses the overdue EMI
Customer: "I will pay on Friday."
log_promise_to_pay
PTP date → 2026-08-14
Amount → INR 8,499
send_payment_link
Channel → SMS
mark_disposition → PTP_AGREED
Maya closes
```

Verified backend sequence:

```text
verify_customer
→ log_promise_to_pay
→ send_payment_link
→ mark_disposition(PTP_AGREED)
```

The successful test produced:

```text
[TOOL] verify_customer { account_id: 'ACC-88392', verification_code: '1234' }
[TOOL] log_promise_to_pay { account_id: 'ACC-88392', ptp_date: '2026-08-14', amount: 8499 }
[TOOL] send_payment_link { account_id: 'ACC-88392', channel: 'SMS' }
[TOOL] mark_disposition { status: 'PTP_AGREED' }
```

**Call log:**
https://dashboard.vapi.ai/calls/019ff4e7-36c3-7dd1-bdc6-c040209e0dde

## 8. Demo Scenario B :  Do Not Call

Suggested flow:

```text
Confirm identity
Verify with 1234
Customer: "Stop calling me."
mark_disposition(DO_NOT_CALL)
Maya ends the call
```

Verified backend result:

```text
[TOOL] verify_customer { account_id: 'ACC-88392', verification_code: '1234' }
[TOOL] mark_disposition {
  account_id: 'ACC-88392',
  status: 'DO_NOT_CALL',
  notes: 'Customer requested no further calls.'
}
```

No PTP or payment-link tool is called after the DNC request.

**Call log:**
https://dashboard.vapi.ai/calls/019ff4eb-6c40-7222-afa7-dcbd40472aa5

## 9. Edge-Case Call Evidence

### Already Paid

Expected behavior:

```text
verify_customer
→ mark_disposition(ALREADY_PAID)
→ Call ends politely
```

**Call log:**
https://dashboard.vapi.ai/calls/019ff4db-dba9-7000-8692-6b8323c8189f

### Wrong Person

Expected behavior:

```text
mark_disposition(WRONG_PERSON)
→ Call ends politely
```

**Call log:**
https://dashboard.vapi.ai/calls/019ff4db-45c3-7220-a4a2-470881b1b226

All four call URLs are also listed in `Edge_Cases_URL.md`.

## 10. Important Security Test

Before verification, ask:

> "How much do I owe?"

Maya **must NOT disclose the amount**.

Only after:

```text
verify_customer → verified=true
```

may Maya disclose loan, overdue, EMI, balance, or other financial account details.

This is the primary authentication guardrail.

## 11. Tool Execution Safety

The intended successful PTP order is:

```text
verify_customer
        ↓
log_promise_to_pay
        ↓
send_payment_link
        ↓
mark_disposition(PTP_AGREED)
```

Already Paid:

```text
verify_customer
        ↓
mark_disposition(ALREADY_PAID)
```

DNC:

```text
verify_customer
        ↓
mark_disposition(DO_NOT_CALL)
        ↓
END
```

Wrong Person:

```text
mark_disposition(WRONG_PERSON)
        ↓
END
```

The assistant must never fabricate tool results or claim an action succeeded when the backend did not confirm success.

## 12. Date Handling

Relative payment dates are resolved against the demo date used for testing.

For the successful test:

```text
Current date: 2026-08-12
Customer says: "I'll pay on Friday."
Resolved PTP date: 2026-08-14
```

PTP dates are passed to `log_promise_to_pay` in `YYYY-MM-DD` format.

## 13. Debugging

If Vapi does not call the webhook:

1. Confirm the ngrok HTTPS URL.
2. Confirm `/webhook` is appended.
3. Confirm the Node server is running.
4. Inspect the Node terminal for `[TOOL]` logs.
5. Check that tool names exactly match `tool_definitions.json`.

If a tool succeeds but the assistant says it failed:

1. Inspect the returned Vapi tool response format.
2. Confirm `toolCallId` matches the incoming call ID.
3. Confirm the result is returned in the expected format.
4. Confirm the system prompt explicitly explains how to interpret the tool result.

## 14. Future Improvements

For production:

- Replace mock customer records with approved APIs.
- Add signed/authenticated webhook requests.
- Store secrets in a secrets manager.
- Add audit trails and PII redaction.
- Add rate limiting and retry policies.
- Add automated conversation evaluations.
- Add multilingual speech quality testing.
- Add human-agent transfer infrastructure.

## 15. Tested Scenarios

| Scenario | Result |
|---|---|
| Customer verification | Pass |
| Successful PTP | Pass |
| Correct PTP date | Pass`2026-08-14` |
| Payment link via SMS | Pass |
| `PTP_AGREED` disposition | Pass |
| Already Paid | Pass |
| Wrong Person | Pass |
| Do Not Call | Pass |
| No payment action after DNC | Pass |

## 16. Security / Repository Notes

- The verification values are demo-only values used by the mock server.
- Do not commit API keys, ngrok authtokens, passwords, or production credentials.
- `.env` files containing secrets should remain local; use `.env.example` for placeholders.
- `Terminal.png` is included as local test evidence from the completed mock-server runs.
