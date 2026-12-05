
import { useState, useEffect } from "react";
import "./App.css";

// Generate workflow steps based on user command
function createWorkflow(command) {
  const text = command.toLowerCase();

  if (text.includes("payment") || text.includes("transaction")) {
    return [
      "Understand payment request",
      "Identify payment details",
      "Verify transaction information",
      "Prepare payment workflow",
      "Request user approval"
    ];
  }

  if (text.includes("email") || text.includes("mail")) {
    return [
      "Understand email request",
      "Identify recipient details",
      "Prepare email content",
      "Review email",
      "Request user approval before sending"
    ];
  }

  if (
    text.includes("research") ||
    text.includes("search") ||
    text.includes("find")
  ) {
    return [
      "Understand research request",
      "Identify relevant information",
      "Search the web using Tavily",
      "Organize the findings",
      "Prepare a summary"
    ];
  }

  if (text.includes("report")) {
    return [
      "Understand report requirements",
      "Identify required data",
      "Organize information",
      "Generate report",
      "Review report"
    ];
  }

  return [
    "Understand user request",
    "Identify required actions",
    "Generate workflow steps",
    "Review workflow",
    "Prepare execution"
  ];
}

// Check whether an action requires approval
function requiresApproval(command) {
  return /send|delete|remove|purchase|buy|pay|transfer|submit|post|update/i.test(
    command
  );
}

function App() {
  const [command, setCommand] = useState("");
  const [workflow, setWorkflow] = useState([]);
  const [status, setStatus] = useState("");
  const [detectedIntent, setDetectedIntent] = useState("");
  const [approval, setApproval] = useState(null);
  const [approvalStatus, setApprovalStatus] = useState("");
  const [executionStatus, setExecutionStatus] = useState("idle");

  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  const [activePage, setActivePage] = useState("Dashboard");

  const [activityLogs, setActivityLogs] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("webintentos-logs") || "[]"
      );
    } catch {
      return [];
    }
  });

  // Save activity logs
  useEffect(() => {
    localStorage.setItem(
      "webintentos-logs",
      JSON.stringify(activityLogs)
    );
  }, [activityLogs]);

  // Add activity to history
  function addActivity(action, details) {
    const newLog = {
      id: Date.now(),
      action,
      details,
      time: new Date().toLocaleString()
    };

    setActivityLogs((previousLogs) => [
      newLog,
      ...previousLogs
    ]);
  }

  // Search the web using Tavily backend API
  async function searchWeb(query) {
    setSearchLoading(true);
    setSearchResults([]);

    try {
      const response = await fetch(
        "http://localhost:5000/api/search",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ query })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Web search failed.");
      }

      setSearchResults(data.results || []);

      addActivity(
        "Live Web Search",
        `Found ${(data.results || []).length} results for: ${query}`
      );

      setStatus("Live web search completed successfully!");

    } catch (error) {
      console.error("Search error:", error);

      setStatus(
        "Unable to fetch live search results. Please try again."
      );
    } finally {
      setSearchLoading(false);
    }
  }

  // Generate workflow and detect intent using backend
  async function generateWorkflow() {
    if (!command.trim()) {
      setStatus("Please enter a command first.");
      setWorkflow([]);
      setDetectedIntent("");
      setApproval(null);
      setSearchResults([]);
      return;
    }

    setWorkflow(createWorkflow(command));
    setExecutionStatus("idle");
    setStatus("Generating workflow...");
    setApproval(null);
    setApprovalStatus("");
    setDetectedIntent("");
    setSearchResults([]);

    addActivity("Generated", command);

    try {
      const response = await fetch(
        "http://localhost:5000/api/understand",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ command })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Backend request failed.");
      }

      console.log("Backend response:", data);

      setDetectedIntent(data.detectedIntent || "General Task");

      setStatus(
        "Backend connected successfully! Workflow generated."
      );

      // Automatically search the web for Research commands
      if (data.detectedIntent === "Research") {
        await searchWeb(command);
      }

    } catch (error) {
      console.error("Backend error:", error);

      setStatus(
        "Backend connection failed. Workflow generated locally."
      );
    }

    if (requiresApproval(command)) {
      setApproval("pending");
    }
  }

  // Approve workflow
  function approveWorkflow() {
    setApproval("approved");
    setApprovalStatus("Workflow approved successfully!");
    addActivity("Approved", command);
  }

  // Reject workflow
  function rejectWorkflow() {
    setApproval("rejected");
    setApprovalStatus("Workflow rejected.");
    setExecutionStatus("idle");
    addActivity("Rejected", command);
  }

  // Demo execution only
  function executeWorkflow() {
    if (approval === "pending") {
      setStatus("Please approve the workflow before execution.");
      return;
    }

    if (approval === "rejected") {
      setStatus("This workflow was rejected.");
      return;
    }

    if (workflow.length === 0) {
      setStatus("Generate a workflow first.");
      return;
    }

    setExecutionStatus("running");
    setStatus("Executing demo workflow...");

    setTimeout(() => {
      setExecutionStatus("completed");
      setStatus(
        "Demo execution completed! No external actions were performed."
      );

      addActivity("Completed (Demo)", command);
    }, 2000);
  }

  // Clear activity history
  function clearActivityLogs() {
    const confirmed = window.confirm(
      "Are you sure you want to clear all activity logs?"
    );

    if (confirmed) {
      setActivityLogs([]);
      localStorage.removeItem("webintentos-logs");
    }
  }

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">
        <h2>WebIntentOS</h2>

        <p>INTELLIGENT WEB AUTOMATION</p>

        <nav>
          <button onClick={() => setActivePage("Dashboard")}>
            Dashboard
          </button>

          <button onClick={() => setActivePage("Workflows")}>
            Workflows
          </button>

          <button onClick={() => setActivePage("Activity Logs")}>
            Activity Logs
          </button>

          <button onClick={() => setActivePage("Settings")}>
            Settings
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="main">

        {activePage === "Dashboard" && (
          <>
            <h1>Dashboard</h1>

            <h2>
              What would you like WebIntentOS to accomplish today?
            </h2>

            <textarea
              value={command}
              onChange={(e) => setCommand(e.target.value)}
              placeholder="Describe your goal in natural language..."
            />

            <button
              onClick={generateWorkflow}
              disabled={searchLoading}
            >
              {searchLoading
                ? "Searching the web..."
                : "Generate Workflow"}
            </button>

            {status && <p>{status}</p>}

            {/* Detected Intent */}
            {detectedIntent && (
              <div className="detected-intent">
                <h3>Detected Intent</h3>
                <p>{detectedIntent}</p>
              </div>
            )}

            {/* Generated Workflow */}
            {workflow.length > 0 && (
              <section className="workflow-section">
                <h2>Generated Workflow</h2>

                <ol>
                  {workflow.map((step, index) => (
                    <li key={index}>{step}</li>
                  ))}
                </ol>

                {/* Approval Section */}
                {approval === "pending" && (
                  <div>
                    <h3>Approval Required</h3>

                    <p>
                      This action requires your approval before proceeding.
                    </p>

                    <button onClick={approveWorkflow}>
                      Approve
                    </button>

                    <button onClick={rejectWorkflow}>
                      Reject
                    </button>
                  </div>
                )}

                {approvalStatus && <p>{approvalStatus}</p>}

                {/* Demo Execution */}
                <button
                  onClick={executeWorkflow}
                  disabled={
                    executionStatus === "running" ||
                    approval === "pending" ||
                    approval === "rejected"
                  }
                >
                  {executionStatus === "running"
                    ? "Executing..."
                    : "Start Demo Execution"}
                </button>

                {executionStatus === "completed" && (
                  <p>Completed (Demo)</p>
                )}
              </section>
            )}

            {/* Live Web Search Results */}
            {searchLoading && (
              <section className="search-results">
                <h2>Live Web Search</h2>
                <p>Searching the web using Tavily...</p>
              </section>
            )}

            {searchResults.length > 0 && (
              <section className="search-results">
                <h2>Live Web Search Results</h2>

                <p>
                  Found {searchResults.length} web results.
                </p>

                {searchResults.map((result, index) => (
                  <div
                    className="search-result-item"
                    key={result.url || index}
                  >
                    <h3>{result.title}</h3>

                    <p>{result.content}</p>

                    <a
                      href={result.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Visit Website
                    </a>
                  </div>
                ))}
              </section>
            )}
          </>
        )}

        {/* Workflows Page */}
        {activePage === "Workflows" && (
          <section>
            <h1>Workflows</h1>

            {workflow.length > 0 ? (
              <ol>
                {workflow.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            ) : (
              <p>No workflow generated yet.</p>
            )}
          </section>
        )}

        {/* Activity Logs Page */}
        {activePage === "Activity Logs" && (
          <section>
            <h1>Activity Logs</h1>

            <button onClick={clearActivityLogs}>
              Clear Activity Logs
            </button>

            {activityLogs.length === 0 ? (
              <p>No activity recorded yet.</p>
            ) : (
              activityLogs.map((log) => (
                <div key={log.id} className="activity-item">
                  <h3>{log.action}</h3>
                  <p>{log.details}</p>
                  <small>{log.time}</small>
                </div>
              ))
            )}
          </section>
        )}

        {/* Settings Page */}
        {activePage === "Settings" && (
          <section>
            <h1>Settings</h1>
            <p>WebIntentOS application settings.</p>
          </section>
        )}

      </main>
    </div>
  );
}

export default App;
