import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api.js";

const MODULES = [
  "Authentication",
  "Payment",
  "Database",
  "User Interface",
  "API / Backend",
  "Notifications",
];
const SEVERITIES = ["Critical", "High", "Medium", "Low"];
const STATUSES = ["Open", "In Progress", "Resolved", "Duplicate"];

const SAMPLES = [
  {
    label: "Login failure",
    title: "Login fails with correct password",
    description:
      "Users enter the correct password but login is rejected with invalid credentials error on the sign in page.",
    reporter: "qa.priya",
  },
  {
    label: "Double payment",
    title: "Payment charged twice for one order",
    description:
      "Checkout charged the customer card twice for a single order and both transactions show in billing history.",
    reporter: "support.rahul",
  },
  {
    label: "UI overlap",
    title: "Dashboard charts overlap on mobile",
    description:
      "On small screens the dashboard charts overlap the sidebar and buttons are not clickable in the user interface.",
    reporter: "tester.meera",
  },
  {
    label: "API 500 error",
    title: "API returns 500 on profile update",
    description:
      "PUT profile endpoint returns a 500 server error whenever the user changes their display name via the API.",
    reporter: "dev.kiran",
  },
];

const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Scroll-reveal: adds .in when the element enters the viewport. */
function Reveal({ as: Tag = "div", className = "", children, delay = 0 }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setInView(true)),
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <Tag
      ref={ref}
      className={`reveal ${inView ? "in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}

/* Animated counter that counts up when its value changes. */
function Counter({ value }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (value == null) return;
    if (reducedMotion()) {
      setShown(value);
      return;
    }
    const start = performance.now();
    const from = 0;
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 900);
      setShown(Math.round(from + (value - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span>{value == null ? "—" : shown}</span>;
}

function scrollToId(id) {
  document.getElementById(id)?.scrollIntoView({
    behavior: reducedMotion() ? "auto" : "smooth",
    block: "start",
  });
}

export default function App() {
  const [bugs, setBugs] = useState([]);
  const [stats, setStats] = useState(null);
  const [model, setModel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ title: "", description: "", reporter: "" });
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState("");
  const [search, setSearch] = useState("");
  const [fModule, setFModule] = useState("All");
  const [fSeverity, setFSeverity] = useState("All");
  const [fStatus, setFStatus] = useState("All");
  const [progress, setProgress] = useState(0);
  const heroRef = useRef(null);

  const refresh = useCallback(async () => {
    setError("");
    try {
      const [list, modelInfo] = await Promise.all([api.listBugs(), api.model()]);
      setBugs(list.bugs);
      setStats(list.stats);
      setModel(modelInfo);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  /* Scroll progress bar + hero parallax. */
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? h.scrollTop / max : 0);
      if (heroRef.current && !reducedMotion()) {
        heroRef.current.style.setProperty("--par", `${Math.min(120, h.scrollTop * 0.25)}px`);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bugs.filter(
      (b) =>
        (fModule === "All" || b.module === fModule) &&
        (fSeverity === "All" || b.severity === fSeverity) &&
        (fStatus === "All" || b.status === fStatus) &&
        (!q ||
          `${b.title} ${b.description} ${b.reporter} ${b.assigned_to || ""}`
            .toLowerCase()
            .includes(q))
    );
  }, [bugs, search, fModule, fSeverity, fStatus]);

  async function runTriage(save) {
    setError("");
    setNotice("");
    if (form.title.trim().length < 3 || form.description.trim().length < 10 || !form.reporter.trim()) {
      setError("Fill title (3+ characters), description (10+ characters) and reporter first — or tap a sample bug.");
      return;
    }
    setBusy(save ? "save" : "preview");
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        reporter: form.reporter.trim(),
      };
      const decision = save ? await api.createBug(payload) : await api.previewTriage(payload);
      setResult(decision);
      if (save) {
        setNotice(`Bug #${decision.id} saved and assigned to ${decision.assigned_to || "the queue"}.`);
        await refresh();
      } else {
        setNotice("Preview only — nothing was saved. Use Triage & Assign to save it.");
      }
      setTimeout(() => scrollToId("result"), 60);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy("");
    }
  }

  async function onStatusChange(bug, status) {
    setError("");
    setBusy(`status-${bug.id}`);
    try {
      const updated = await api.changeStatus(bug.id, status);
      setBugs((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      setNotice(`Bug #${updated.id} moved to ${updated.status}.`);
      const list = await api.listBugs();
      setBugs(list.bugs);
      setStats(list.stats);
    } catch (e) {
      setError(e.message);
      await refresh();
    } finally {
      setBusy("");
    }
  }

  const engineLabel = model
    ? model.engine === "ml"
      ? "Real ML engine connected"
      : "Mock fallback engine (ml/ not connected)"
    : "Checking engine…";

  return (
    <div className="page">
      <div className="progress" style={{ transform: `scaleX(${progress})` }} />
      <header className="nav">
        <button className="brand" onClick={() => scrollToId("home")}>
          <span className="brand-mark">TF</span> TriageFlow
        </button>
        <nav className="nav-links">
          <button onClick={() => scrollToId("dashboard")}>Dashboard</button>
          <button onClick={() => scrollToId("report")}>Report a Bug</button>
          <button onClick={() => scrollToId("queue")}>Bug Queue</button>
          <button onClick={() => scrollToId("how")}>How It Works</button>
          <button onClick={() => scrollToId("model")}>Model</button>
        </nav>
        <span className={`engine-pill ${model?.engine === "ml" ? "ml" : "mock"}`}>{engineLabel}</span>
      </header>

      {error && (
        <div className="banner error" role="alert">
          <span>{error}</span>
          <button className="btn small" onClick={refresh}>Retry</button>
        </div>
      )}
      {notice && !error && <div className="banner ok">{notice}</div>}

      {/* ---------------------------------------------------------- HERO */}
      <section id="home" className="hero" ref={heroRef}>
        <div className="orb orb-a" />
        <div className="orb orb-b" />
        <div className="orb orb-c" />
        <div className="hero-inner">
          <p className="eyebrow">Software Bug Triage System</p>
          <h1>
            Report the bug.
            <span className="grad"> TriageFlow routes it.</span>
          </h1>
          <p className="hero-sub">
            One bug report in — module, severity, duplicate check, assigned developer
            and SLA out. No manual sorting, no lost reports.
          </p>
          <div className="hero-cta">
            <button className="btn primary big" onClick={() => scrollToId("report")}>
              Report a Bug
            </button>
            <button className="btn ghost big" onClick={() => scrollToId("dashboard")}>
              View Live Dashboard
            </button>
          </div>
          <div className="hero-stats">
            <div className="hero-stat float-a">
              <strong><Counter value={stats?.total} /></strong><span>Total bugs</span>
            </div>
            <div className="hero-stat float-b">
              <strong><Counter value={stats?.open} /></strong><span>Open now</span>
            </div>
            <div className="hero-stat float-c">
              <strong><Counter value={stats?.critical_high} /></strong><span>Critical + High</span>
            </div>
            <div className="hero-stat float-d">
              <strong><Counter value={stats?.duplicates} /></strong><span>Duplicates caught</span>
            </div>
          </div>
          {loading && <p className="muted">Loading live data from the backend…</p>}
        </div>
        <button className="scroll-hint" onClick={() => scrollToId("dashboard")} aria-label="Scroll to dashboard">
          <span className="chev" />
        </button>
      </section>

      {/* ----------------------------------------------------- DASHBOARD */}
      <section id="dashboard" className="section">
        <Reveal>
          <p className="eyebrow">Live Dashboard</p>
          <h2>The queue at a glance</h2>
        </Reveal>
        <div className="cards">
          {[
            ["Total bugs", stats?.total],
            ["Open", stats?.open],
            ["Critical + High (open)", stats?.critical_high],
            ["Duplicates", stats?.duplicates],
          ].map(([label, value], i) => (
            <Reveal key={label} className="card stat-card" delay={i * 90}>
              <strong><Counter value={value} /></strong>
              <span>{label}</span>
            </Reveal>
          ))}
        </div>
        <div className="grid-2">
          <Reveal className="card">
            <h3>Bugs by module</h3>
            <BarList data={stats?.by_module} order={MODULES} />
          </Reveal>
          <Reveal className="card" delay={100}>
            <h3>Bugs by severity</h3>
            <BarList data={stats?.by_severity} order={SEVERITIES} />
            <h3 style={{ marginTop: 18 }}>Bugs by status</h3>
            <BarList data={stats?.by_status} order={STATUSES} />
          </Reveal>
        </div>
        <Reveal>
          <button className="btn" onClick={refresh} disabled={loading}>
            {loading ? "Refreshing…" : "Refresh live data"}
          </button>
        </Reveal>
      </section>

      {/* -------------------------------------------------------- REPORT */}
      <section id="report" className="section alt">
        <Reveal>
          <p className="eyebrow">Report a Bug</p>
          <h2>Describe it. We classify it.</h2>
          <p className="muted">
            Preview shows the triage decision without saving. Triage &amp; Assign saves
            the bug, assigns a developer, and refreshes the queue.
          </p>
        </Reveal>
        <Reveal className="card form-card">
          <div className="samples">
            <span>Try a sample:</span>
            {SAMPLES.map((s) => (
              <button
                key={s.label}
                className="chip"
                onClick={() => {
                  setForm({ title: s.title, description: s.description, reporter: s.reporter });
                  setNotice(`Sample loaded: ${s.label}. Now Preview or Triage & Assign.`);
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
          <label>
            Bug title
            <input
              value={form.title}
              maxLength={200}
              placeholder="e.g. Login fails with correct password"
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>
          <label>
            Description
            <textarea
              rows={4}
              maxLength={5000}
              placeholder="What happened, what did you expect, and how often does it happen?"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <label>
            Reporter
            <input
              value={form.reporter}
              maxLength={100}
              placeholder="e.g. qa.priya"
              onChange={(e) => setForm({ ...form, reporter: e.target.value })}
            />
          </label>
          <div className="row">
            <button className="btn" onClick={() => runTriage(false)} disabled={!!busy}>
              {busy === "preview" ? "Previewing…" : "Preview triage"}
            </button>
            <button className="btn primary" onClick={() => runTriage(true)} disabled={!!busy}>
              {busy === "save" ? "Triaging…" : "Triage & Assign"}
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                setForm({ title: "", description: "", reporter: "" });
                setResult(null);
                setNotice("");
              }}
            >
              Clear
            </button>
          </div>
        </Reveal>
      </section>

      {/* -------------------------------------------------------- RESULT */}
      <section id="result" className="section">
        <Reveal>
          <p className="eyebrow">Triage Result</p>
          <h2>{result ? "Decision ready" : "Your decision will appear here"}</h2>
        </Reveal>
        {!result && (
          <Reveal className="card muted-card">
            <p className="muted">
              No triage run yet. Fill the form above (or tap a sample) and hit
              Preview or Triage &amp; Assign.
            </p>
            <button className="btn" onClick={() => scrollToId("report")}>Go to the form</button>
          </Reveal>
        )}
        {result && (
          <Reveal className="card result-card">
            <div className="result-head">
              <div>
                <h3>{result.title}</h3>
                <p className="muted">
                  {result.saved ? `Saved as bug #${result.id}` : "Preview — not saved"} ·
                  reported by {result.reporter} · engine: {result.engine}
                </p>
              </div>
              <span className={`badge sev-${result.severity.toLowerCase()}`}>{result.severity}</span>
            </div>
            <div className="grid-2">
              <div>
                <p className="k">Module</p>
                <p className="v">{result.module}</p>
                <div className="conf-bar">
                  <div
                    className="conf-fill"
                    style={{ width: `${Math.round((result.module_confidence || 0) * 100)}%` }}
                  />
                </div>
                <p className="muted">
                  Confidence {Math.round((result.module_confidence || 0) * 100)}%
                </p>
                <p className="k">Severity reasons</p>
                <ul className="tight">
                  {(result.severity_reasons || []).map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
              <div>
                <p className="k">Duplicate check</p>
                <p className="v">
                  {result.duplicate ? "Likely duplicate of an existing bug" : "Not a duplicate"}
                </p>
                <p className="k">Assigned to</p>
                <p className="v">
                  {result.assigned_to || "Unassigned"}
                  {result.team ? ` · ${result.team} team` : ""}
                </p>
                <p className="muted">{result.assignment_reason}</p>
                <p className="k">SLA</p>
                <p className="v">{result.sla_hours} hours</p>
                <p className="k">Status</p>
                <p className="v">{result.status}</p>
              </div>
            </div>
            {(result.similar_bugs || []).length > 0 && (
              <>
                <p className="k">Similar bugs</p>
                <ul className="similar">
                  {result.similar_bugs.map((s, i) => (
                    <li key={i}>
                      <span>#{s.id} {s.title}</span>
                      <span className="muted">
                        {s.module} · {s.severity} · {s.status}
                        {s.similarity != null ? ` · ${Math.round(s.similarity * 100)}% similar` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div className="row">
              <button className="btn" onClick={() => scrollToId("queue")}>See it in the queue</button>
              <button className="btn ghost" onClick={() => scrollToId("report")}>Report another</button>
            </div>
          </Reveal>
        )}
      </section>

      {/* --------------------------------------------------------- QUEUE */}
      <section id="queue" className="section alt">
        <Reveal>
          <p className="eyebrow">Bug Queue</p>
          <h2>Every bug, one queue</h2>
        </Reveal>
        <Reveal className="card">
          <div className="filters">
            <input
              className="search"
              placeholder="Search title, description, reporter, assignee…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select label="Module" value={fModule} set={setFModule} options={MODULES} />
            <Select label="Severity" value={fSeverity} set={setFSeverity} options={SEVERITIES} />
            <Select label="Status" value={fStatus} set={setFStatus} options={STATUSES} />
            <button
              className="btn ghost"
              onClick={() => {
                setSearch("");
                setFModule("All");
                setFSeverity("All");
                setFStatus("All");
              }}
            >
              Clear filters
            </button>
            <button className="btn" onClick={refresh}>Refresh</button>
          </div>
          <p className="muted">
            Showing {filtered.length} of {bugs.length} bugs
            {loading ? " · loading…" : ""}
          </p>
          {!loading && bugs.length === 0 && !error && (
            <p className="muted">No bugs yet — report the first one above.</p>
          )}
          {!loading && bugs.length > 0 && filtered.length === 0 && (
            <p className="muted">No bugs match these filters.</p>
          )}
          <div className="queue">
            {filtered.map((b) => (
              <article key={b.id} className="bug">
                <div className="bug-main">
                  <h3>
                    <span className="muted">#{b.id}</span> {b.title}
                  </h3>
                  <p className="muted clamp">{b.description}</p>
                  <p className="bug-meta">
                    {b.module} · {Math.round((b.module_confidence || 0) * 100)}% confidence ·
                    assigned to {b.assigned_to || "—"} ({b.team || "—"}) · SLA {b.sla_hours}h ·
                    reported by {b.reporter}
                    {b.duplicate ? " · duplicate" : ""}
                  </p>
                </div>
                <div className="bug-side">
                  <span className={`badge sev-${b.severity.toLowerCase()}`}>{b.severity}</span>
                  <label className="status-label">
                    Status
                    <select
                      value={b.status}
                      disabled={busy === `status-${b.id}`}
                      onChange={(e) => onStatusChange(b, e.target.value)}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </article>
            ))}
          </div>
        </Reveal>
      </section>

      {/* ----------------------------------------------------------- HOW */}
      <section id="how" className="section">
        <Reveal>
          <p className="eyebrow">How It Works</p>
          <h2>From report to routed in seconds</h2>
        </Reveal>
        <div className="steps">
          {[
            ["1 · Report", "A tester writes the bug title, description and their name. That is all the input TriageFlow needs."],
            ["2 · Classify", "The engine predicts the module (Authentication, Payment, Database, User Interface, API / Backend, Notifications) with a confidence score."],
            ["3 · Judge severity", "Severity — Critical, High, Medium or Low — is scored with reasons, and an SLA clock is set (4h / 24h / 72h / 168h)."],
            ["4 · Check duplicates", "The report is compared against past bugs. Near-identical reports are flagged as duplicates with their similar matches."],
            ["5 · Assign", "The least-loaded developer who covers that module gets the bug, with the assignment reason shown."],
            ["6 · Track", "The bug lands in the queue where its status moves Open → In Progress → Resolved, and the dashboard updates live."],
          ].map(([title, body], i) => (
            <Reveal key={title} className="card step" delay={i * 80}>
              <h3>{title}</h3>
              <p className="muted">{body}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* --------------------------------------------------------- MODEL */}
      <section id="model" className="section alt">
        <Reveal>
          <p className="eyebrow">Model</p>
          <h2>{model?.engine === "ml" ? "Trained ML engine" : "Engine status"}</h2>
        </Reveal>
        <Reveal className="card">
          {!model && <p className="muted">Loading model info from the backend…</p>}
          {model && (
            <>
              <div className="grid-2">
                <div>
                  <p className="k">Engine</p>
                  <p className="v">{model.engine === "ml" ? "ML (ml/src/engine.py)" : "Mock fallback"}</p>
                  <p className="k">Module model</p>
                  <p className="v">{model.module_model}</p>
                  <p className="k">Severity model</p>
                  <p className="v">{model.severity_model}</p>
                </div>
                <div>
                  <p className="k">Dataset size</p>
                  <p className="v">{model.dataset_size ?? "Not available"}</p>
                  <p className="k">Test size</p>
                  <p className="v">{model.test_size ?? "Not available"}</p>
                  <p className="k">Module accuracy</p>
                  <p className="v">
                    {model.module_accuracy != null
                      ? `${(model.module_accuracy * 100).toFixed(1)}%`
                      : "Not available"}
                  </p>
                  <p className="k">Severity accuracy</p>
                  <p className="v">
                    {model.severity_accuracy != null
                      ? `${(model.severity_accuracy * 100).toFixed(1)}%`
                      : "Not available"}
                  </p>
                </div>
              </div>
              <p className="muted">{model.note}</p>
              <p className="muted">
                Modules: {model.modules.join(" · ")} — SLA: Critical {model.sla_hours.Critical}h,
                High {model.sla_hours.High}h, Medium {model.sla_hours.Medium}h, Low {model.sla_hours.Low}h.
              </p>
            </>
          )}
          <button className="btn" onClick={refresh}>Refresh model info</button>
        </Reveal>
      </section>

      <footer className="footer">
        <p>
          <strong>TriageFlow</strong> — Software Bug Triage System. Backend + frontend by
          Shrihari (Shadow); ML engine + data by Sourabh.
        </p>
        <div className="row center">
          <button className="btn ghost" onClick={() => scrollToId("home")}>Back to top</button>
          <button className="btn ghost" onClick={() => scrollToId("report")}>Report a bug</button>
        </div>
      </footer>
    </div>
  );
}

function Select({ label, value, set, options }) {
  return (
    <label className="filter">
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        <option value="All">All</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}

function BarList({ data, order }) {
  if (!data) return <p className="muted">Loading…</p>;
  const max = Math.max(1, ...order.map((k) => data[k] || 0));
  return (
    <div className="bars">
      {order.map((k) => (
        <div className="bar-row" key={k}>
          <span className="bar-label">{k}</span>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${((data[k] || 0) / max) * 100}%` }} />
          </div>
          <span className="bar-count">{data[k] || 0}</span>
        </div>
      ))}
    </div>
  );
}
