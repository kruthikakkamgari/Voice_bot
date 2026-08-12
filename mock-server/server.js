const express = require("express");

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

const CUSTOMER = {
  account_id: "ACC-88392",
  name: "Rahul Sharma",
  valid_codes: ["1234", "1995"],
  overdue_amount: 8499,
  dpd: 12
};

function safeLog(value) {
  if (!value) return value;
  return String(value).replace(/\b\d{4,}\b/g, "****");
}

function toolResult(toolCallId, result) {
  return {
    results: [{
      toolCallId,
      result: JSON.stringify(result)
    }]
  };
}

app.get("/", (req, res) => {
  res.json({
    service: "Kapture Maya Mock Webhook",
    status: "ok"
  });
});

app.post("/webhook", (req, res) => {
  const message = req.body?.message;

  if (!message || message.type !== "tool-calls") {
    return res.status(200).json({ status: "acknowledged" });
  }

  const toolCall = message.toolCalls?.[0];

  if (!toolCall?.function) {
    return res.status(400).json({ error: "Invalid tool call payload" });
  }

  const name = toolCall.function.name;
  const args = toolCall.function.arguments || {};
  const callId = toolCall.id;

  console.log(`[TOOL] ${name}`, {
    account_id: safeLog(args.account_id),
    ...args
  });

  let result;

  switch (name) {
    case "verify_customer": {
      const validAccount = args.account_id === CUSTOMER.account_id;
      const validCode = CUSTOMER.valid_codes.includes(String(args.verification_code));

      result = validAccount && validCode
        ? {
            verified: true,
            customer_name: CUSTOMER.name,
            message: "Identity verified successfully."
          }
        : {
            verified: false,
            message: "Verification failed. Incorrect verification details."
          };
      break;
    }

    case "log_promise_to_pay": {
      const amount = Number(args.amount);

      if (!args.ptp_date || !Number.isFinite(amount) || amount <= 0) {
        result = {
          success: false,
          message: "Invalid PTP date or amount."
        };
        break;
      }

      result = {
        success: true,
        ptp_id: `PTP-${Math.floor(1000 + Math.random() * 9000)}`,
        confirmed_date: args.ptp_date,
        amount
      };
      break;
    }

    case "send_payment_link": {
      const channel = args.channel || "SMS";

      result = {
        success: true,
        link_sent: true,
        channel,
        payment_link: "https://example.com/mock-payment/ACC-88392"
      };
      break;
    }

    case "escalate_to_agent": {
      result = {
        success: true,
        escalation_id: `ESC-${Math.floor(1000 + Math.random() * 9000)}`,
        reason: args.reason,
        message: "Case escalated to a human agent."
      };
      break;
    }

    case "mark_disposition": {
      result = {
        success: true,
        disposition_logged: args.status,
        timestamp: new Date().toISOString()
      };
      break;
    }

    default:
      result = {
        success: false,
        message: `Unknown tool: ${name}`
      };
  }

  return res.status(200).json(toolResult(callId, result));
});

app.listen(PORT, () => {
  console.log(`Kapture Maya Mock Server running on http://localhost:${PORT}`);
  console.log(`Vapi webhook: http://localhost:${PORT}/webhook`);
});
