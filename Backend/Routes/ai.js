const express = require("express");
const asyncHandler = require("express-async-handler");
const { authUser } = require("../middlewares/auth");
const { buildPermittedAiContext } = require("../utils/aiContext");

const aiRouter = express.Router();

const getAiServiceUrl = () =>
  (process.env.AI_SERVICE_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

// POST /api/ai/chat — forwards authenticated user chat to FastAPI AI service
aiRouter.post("/chat",authUser,asyncHandler(async (req, res) => {
    const { message, history = [] } = req.body || {};
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ message: "Message cannot be empty" });
    }
    const aiUrl = `${getAiServiceUrl()}/chat`;
    const permittedContext = await buildPermittedAiContext(req.user);
    let response;
    try {
      response = await fetch(aiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: message.trim(),
          history: Array.isArray(history) ? history : [],
          user_role: req.user?.role || null,
          user_name: req.user?.name || null,
          context: permittedContext,
        }),
        signal: AbortSignal.timeout(30000),
      });
    } catch (err) {
      return res.status(503).json({
        message: "AI service is unavailable. Please make sure FastAPI is running.",
        error: err.message,
      });
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return res.status(response.status).json({
        message: data.detail || data.message || "AI service returned an error",
      });
    }

    return res.status(200).json({ reply: data.reply });
  })
);

module.exports = aiRouter;
