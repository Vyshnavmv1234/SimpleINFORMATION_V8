import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import "./styles.css";

const examples = [
  "What is an API?",
  "Explain JavaScript closures",
  "How does DNS work?",
];

function MatrixBackdrop() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return undefined;

    const characters = "01アイウエオカキクケコTECHSIMPLIFIER$#@*";
    const fontSize = 14;
    let columns = 0;
    let drops = [];
    let frame;
    let lastFrame = 0;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = window.innerWidth * ratio;
      canvas.height = window.innerHeight * ratio;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      columns = Math.ceil(window.innerWidth / fontSize);
      drops = Array.from(
        { length: columns },
        () => Math.floor(Math.random() * (window.innerHeight / fontSize)),
      );
    };

    const draw = (timestamp) => {
      if (timestamp - lastFrame < 70) {
        frame = window.requestAnimationFrame(draw);
        return;
      }
      lastFrame = timestamp;
      context.fillStyle = "rgba(13, 21, 12, 0.12)";
      context.fillRect(0, 0, window.innerWidth, window.innerHeight);
      context.fillStyle = "rgba(65, 243, 100, 0.7)";
      context.font = `${fontSize}px "Space Mono", monospace`;

      for (let index = 0; index < drops.length; index += 1) {
        const character =
          characters[Math.floor(Math.random() * characters.length)];
        context.fillText(character, index * fontSize, drops[index] * fontSize);
        if (
          drops[index] * fontSize > window.innerHeight &&
          Math.random() > 0.975
        ) {
          drops[index] = 0;
        }
        drops[index] += 1;
      }
      frame = window.requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);
    if (!reduceMotion) frame = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener("resize", resize);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={canvasRef} className="matrix-backdrop" aria-hidden="true" />;
}

function Icon({ children, className = "" }) {
  return (
    <span className={`material-symbols-outlined ${className}`} aria-hidden="true">
      {children}
    </span>
  );
}

function AnswerCard({ answer, model, fallback, onCopy, copied }) {
  return (
    <article className="answer-card" aria-label="SIMPx response">
      <header className="answer-header">
        <div className="answer-brand">
          <span className="avatar-mark">S</span>
          <span className="answer-name">SIMPx</span>
          <span className="answer-tag">
            {fallback ? "FALLBACK · " : ""}
            {model.toUpperCase()}
          </span>
        </div>
        <span className="answer-status">
          <span className="status-dot" />
          COMPLETE
        </span>
      </header>
      <div className="answer-content">
        <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]}>
          {answer}
        </ReactMarkdown>
      </div>
      <footer className="answer-footer">
        <span className="answer-footnote">
          <Icon>tips_and_updates</Icon>
          Clear answers. No unnecessary jargon.
        </span>
        <button className="quiet-button copy-button" type="button" onClick={onCopy}>
          <Icon>{copied ? "check" : "content_copy"}</Icon>
          {copied ? "Copied" : "Copy answer"}
        </button>
      </footer>
    </article>
  );
}

function App() {
  const [question, setQuestion] = useState("");
  const [submittedQuestion, setSubmittedQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [answerModel, setAnswerModel] = useState("");
  const [answerUsesFallback, setAnswerUsesFallback] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [speed, setSpeed] = useState("Instant");
  const [notice, setNotice] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const inputRef = useRef(null);
  const resultRef = useRef(null);

  useEffect(() => {
    if (answer || error) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [answer, error]);

  async function askQuestion(event) {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt || loading) return;

    setSubmittedQuestion(prompt);
    setQuestion("");
    setAnswer("");
    setAnswerModel("");
    setAnswerUsesFallback(false);
    setError("");
    setCopied(false);
    setLoading(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);

    try {
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: prompt }),
        signal: controller.signal,
      });

      const data = await response.json().catch(() => null);
      if (!response.ok || data?.success !== true || typeof data.answer !== "string") {
        throw new Error(
          data?.message || `The request failed (${response.status}).`,
        );
      }

      setAnswer(data.answer);
      setAnswerModel(
        typeof data.model === "string" ? data.model : "gemini-3.5-flash-lite",
      );
      setAnswerUsesFallback(data.fallback === true);
    } catch (requestError) {
      setError(
        requestError instanceof Error && requestError.name === "AbortError"
          ? "This request timed out. Check your Gemini API quota and the server terminal, then try again."
          : requestError instanceof Error
          ? requestError.message
          : "Could not reach the server. Check that it is running and try again.",
      );
    } finally {
      window.clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  async function copyAnswer() {
    try {
      await navigator.clipboard.writeText(answer);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard access was blocked by the browser.");
    }
  }

  function startNewQuestion() {
    setQuestion("");
    setSubmittedQuestion("");
    setAnswer("");
    setError("");
    setNotice("");
    setSidebarOpen(false);
    inputRef.current?.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function chooseInspiration() {
    const suggestion = examples[Math.floor(Math.random() * examples.length)];
    setQuestion(suggestion);
    setNotice("");
    inputRef.current?.focus();
  }

  return (
    <div className="app-shell">
      <MatrixBackdrop />
      <div className={`app-content ${submittedQuestion ? "session-content" : ""}`}>
        <header className={`topbar ${submittedQuestion ? "topbar-session" : ""}`}>
          {!submittedQuestion ? (
            <>
              <button
                type="button"
                className="icon-button sidebar-toggle"
                aria-label="Toggle sidebar"
                aria-expanded={sidebarOpen}
                onClick={() => setSidebarOpen((open) => !open)}
              >
                <Icon>dock_to_right</Icon>
              </button>
              <button
                type="button"
                className="upgrade-button"
                onClick={() =>
                  setNotice("Manage Gemini API usage and billing in Google AI Studio.")
                }
              >
                <Icon>auto_awesome</Icon>
                Upgrade your plan
              </button>
              <span className="system-status">SYS.ONLINE</span>
              {sidebarOpen && (
                <aside className="sidebar-panel" aria-label="Prompt ideas">
                  <span className="sidebar-title">PROMPT IDEAS</span>
                  {examples.map((example) => (
                    <button
                      type="button"
                      key={example}
                      onClick={() => {
                        setQuestion(example);
                        setSidebarOpen(false);
                        inputRef.current?.focus();
                      }}
                    >
                      {example}
                    </button>
                  ))}
                </aside>
              )}
            </>
          ) : (
            <>
              <div className="session-brand">
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Start a new question"
                  onClick={startNewQuestion}
                  disabled={loading}
                >
                  <Icon>dock_to_right</Icon>
                </button>
                <span className="session-wordmark">SIMPx</span>
                <span className="session-code">SESSION #0x4F2</span>
              </div>
              <div className="session-actions">
                <button
                  type="button"
                  className="upgrade-button"
                  onClick={() =>
                    setNotice("Manage Gemini API usage and billing in Google AI Studio.")
                  }
                >
                  <Icon>auto_awesome</Icon>
                  Upgrade your plan
                </button>
                <button
                  type="button"
                  className="new-question-button"
                  onClick={startNewQuestion}
                  disabled={loading}
                >
                  <Icon>edit_square</Icon>
                  New query
                </button>
              </div>
            </>
          )}
        </header>

        <main className={`workspace ${submittedQuestion ? "workspace-active" : ""}`}>
          {!submittedQuestion && (
            <section className="hero">
              <h1 className="hero-wordmark">
                SIMPx<span>_</span>
              </h1>
              <p className="hero-subtitle">NEURAL TERMINAL · MATRIX PROTOCOL</p>
            </section>
          )}

          {submittedQuestion && (
            <section className="conversation" aria-live="polite">
              <div className="question-block">
                <div className="question-bubble">{submittedQuestion}</div>
                <span className="message-label">YOU · JUST NOW</span>
              </div>

              <div ref={resultRef}>
                {loading && (
                  <article className="answer-card loading-card" role="status">
                    <div className="answer-header">
                      <div className="answer-brand">
                        <span className="avatar-mark">S</span>
                        <span className="answer-name">SIMPx</span>
                      </div>
                      <span className="answer-tag">PROCESSING</span>
                    </div>
                    <div className="thinking-state">
                      <span className="thinking-orb">
                        <span />
                      </span>
                      <div>
                        <strong>Processing your question</strong>
                        <span>Waiting for the matrix response…</span>
                      </div>
                    </div>
                  </article>
                )}
                {answer && (
                  <AnswerCard
                    answer={answer}
                    model={answerModel}
                    fallback={answerUsesFallback}
                    onCopy={copyAnswer}
                    copied={copied}
                  />
                )}
                {error && (
                  <div className="error-card" role="alert">
                    <Icon>error</Icon>
                    <div>
                      <strong>We couldn’t get an answer</strong>
                      <p>{error}</p>
                      <span>
                        Check the server terminal for details, then try again.
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </section>
          )}

          <section className="composer-section">
            <form className="composer" onSubmit={askQuestion}>
              <div className="composer-input">
                <label className="prompt-mark" htmlFor="question-input">
                  &gt;_
                </label>
                <textarea
                  ref={inputRef}
                  id="question-input"
                  rows="1"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  placeholder={
                    submittedQuestion
                      ? "Ask another technical question…"
                      : 'Type "/" to invoke plugins and skills'
                  }
                  aria-label="Ask a technical question"
                  disabled={loading}
                  maxLength={2000}
                />
              </div>
              <div className="composer-bottom">
                <button
                  className="utility-icon attach-button"
                  type="button"
                  aria-label="Attach file or context"
                  onClick={() => setNotice("File attachments are not available yet.")}
                >
                  <Icon>add</Icon>
                </button>
                <div className="composer-controls">
                  <div className="speed-toggle" role="group" aria-label="Reasoning speed">
                    {["Instant", "High"].map((option) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={speed === option}
                        className={speed === option ? "speed-option selected" : "speed-option"}
                        onClick={() => setSpeed(option)}
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                  <button
                    className="utility-icon microphone-button"
                    type="button"
                    aria-label="Voice input"
                    onClick={() => setNotice("Voice input is not available yet.")}
                  >
                    <Icon>mic</Icon>
                  </button>
                </div>
                <button
                  className="send-button"
                  type="submit"
                  disabled={!question.trim() || loading}
                  aria-label={loading ? "Waiting for answer" : "Send question"}
                >
                  {loading ? (
                    <span className="button-spinner" />
                  ) : (
                    <Icon>arrow_upward</Icon>
                  )}
                </button>
              </div>
            </form>
            {!submittedQuestion && (
              <div className="utility-bar">
                <div className="utility-group">
                  <button type="button" onClick={startNewQuestion}>
                    <Icon>folder</Icon>
                    New project
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotice("Plugins are coming soon.")}
                  >
                    <Icon>extension</Icon>
                    Plugins
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setNotice("The desktop app is coming soon.")}
                >
                  <Icon>laptop_mac</Icon>
                  Use desktop app
                </button>
              </div>
            )}
            {notice && (
              <p className="inline-status" role="status">
                {notice}
              </p>
            )}
          </section>
        </main>

        <footer className="page-footer">
          {!submittedQuestion ? (
            <button type="button" className="inspiration-button" onClick={chooseInspiration}>
              <Icon>lightbulb</Icon>
              Explore inspiration
            </button>
          ) : (
            <span className="footer-session-label">TECH MADE SIMPLE · MATRIX PROTOCOL</span>
          )}
        </footer>
      </div>
    </div>
  );
}

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("The app root element is missing.");
}

const root = import.meta.hot?.data.root ?? createRoot(rootElement);
if (import.meta.hot) {
  import.meta.hot.data.root = root;
}

root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
