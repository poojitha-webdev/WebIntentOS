
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { tavily } = require("@tavily/core");
const tvly = tavily();

const app = express();

app.use(cors());
app.use(express.json());

function understandIntent(command) {
  const text = command.toLowerCase();

  if (text.includes("email") || text.includes("mail")) return "Email";
  if (text.includes("payment") || text.includes("transaction")) return "Payment";
  if (text.includes("report")) return "Report";
  if (text.includes("research") || text.includes("search") || text.includes("find")) return "Research";

  return "General Task";
}

app.get("/", (req, res) => {
  res.send("WebIntentOS Backend is Running!");
});

app.post("/api/understand", (req, res) => {
  const { command } = req.body;

  if (!command || !command.trim()) {
    return res.status(400).json({
      error: "Please provide a valid command."
    });
  }

  const intent = understandIntent(command);

  res.json({
    message: "Intent understood successfully!",
    originalCommand: command,
    detectedIntent: intent,
    status: "success"
  });
});

app.post("/api/search", async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== "string" || !query.trim()) {
      return res.status(400).json({
        error: "Please enter a valid search query."
      });
    }

    if (!process.env.TAVILY_API_KEY) {
      return res.status(500).json({
        error: "Tavily API key is missing."
      });
    }

    const response = await tvly.search(query.trim(), {
      maxResults: 5
    });

    res.json({
      status: "success",
      query: query.trim(),
      results: response.results
    });

  } catch (error) {
    console.error("Tavily search error:", error.message);

    res.status(500).json({
      error: "Unable to perform web search. Please try again."
    });
  }
});

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`WebIntentOS backend running on port ${PORT}`);
});
