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
const NAV = [
  ["dashboard", "Dashboard"],
  ["report", "Report a Bug"],
  ["queue", "Bug Queue"],
  ["how", "How It Works"],
  ["model", "Model"],
];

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

/* Scroll-reveal with direction variants: up / left / right / scale. */
function Reveal({ as: Tag = "div", className = "", children, delay = 0, variant = "up" }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setInView(true);
            obs.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return (
    <Tag
      ref={ref}
      className={`reveal rv-${variant} ${inView ? "in" : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}

/* Animated counter: eases from the previous value to the new one. */
function Counter({ value }) {
  const [shown, setShown] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    if (value == null) return;
    if (reducedMotion()) {
      prev.current = value;
      setShown(value);
      return;
    }
    const from = prev.current;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / 1100);
      const eased = 1 - Math.pow(1 - p, 4);
      setShown(Math.round(from + (value - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className="num">{value == null ? "—" : shown}</span>;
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
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  const heroRef = useRef(null);
  const bgVideoRef = useRef(null);
  const pageRef = useRef(null);
  const [videoReady, setVideoReady] = useState(false);
  const howRef = useRef(null);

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

  /* rAF-throttled scroll: progress bar, nav state, hero parallax layers,
     and the How-It-Works pipeline fill. Transform/opacity only. */
  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      setProgress(max > 0 ? h.scrollTop / max : 0);
      setScrolled(h.scrollTop > 24);
      /* Fixed cyber backdrop dims as you leave the hero, so content
         sections stay perfectly readable over the moving streams. */
      if (pageRef.current) {
        const dim = Math.min(1, h.scrollTop / Math.max(1, window.innerHeight * 0.9));
        pageRef.current.style.setProperty("--bg-dim", `${dim}`);
      }
      if (!reducedMotion()) {
        if (heroRef.current) {
          const y = Math.min(h.scrollTop, window.innerHeight);
          heroRef.current.style.setProperty("--par-slow", `${y * 0.12}px`);
          heroRef.current.style.setProperty("--par-mid", `${y * 0.28}px`);
          heroRef.current.style.setProperty("--par-fast", `${y * 0.45}px`);
          heroRef.current.style.setProperty("--hero-fade", `${Math.max(0, 1 - y / (window.innerHeight * 0.85))}`);
        }
        if (howRef.current) {
          const r = howRef.current.getBoundingClientRect();
          const p = Math.min(1, Math.max(0, (window.innerHeight * 0.78 - r.top) / Math.max(1, r.height)));
          howRef.current.style.setProperty("--pipe", `${p}`);
        }
      } else if (howRef.current) {
        howRef.current.style.setProperty("--pipe", "1");
      }
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  /* Cyber backdrop video: ONE fixed layer behind the whole page,
     autoplaying muted from open to footer. Pauses when the tab is
     hidden; never autoplays for reduced-motion users (poster shows).
     If the file is missing/fails, the gradient background shows. */
  useEffect(() => {
    const video = bgVideoRef.current;
    if (!video) return;
    video.muted = true;
    if (reducedMotion()) {
      video.pause();
      return;
    }
    const sync = () => {
      if (!document.hidden) video.play().catch(() => {});
      else video.pause();
    };
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => document.removeEventListener("visibilitychange", sync);
  }, []);

  /* Active nav link follows the section in view. */
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-38% 0px -55% 0px" }
    );
    NAV.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  /* Spotlight border glow + magnetic primary buttons, via delegation. */
  const onMouseMove = useCallback((e) => {
    if (reducedMotion()) return;
    const spot = e.target.closest?.(".spot");
    if (spot) {
      const r = spot.getBoundingClientRect();
      spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
      spot.style.setProperty("--my", `${e.clientY - r.top}px`);
    }
    const btn = e.target.closest?.(".btn.primary");
    if (btn) {
      const r = btn.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      btn.style.transform = `translate(${dx * 6}px, ${dy * 5 - 2}px)`;
    }
  }, []);
  const onMouseOut = useCallback((e) => {
    const btn = e.target.closest?.(".btn.primary");
    if (btn && !btn.contains(e.relatedTarget)) btn.style.transform = "";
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
    <div className="page" ref={pageRef} onMouseMove={onMouseMove} onMouseOut={onMouseOut}>
      {/* Fixed cyber backdrop: one video behind the entire page,
          hero to footer. Decorative; gradient fallback if it fails. */}
      <video
        ref={bgVideoRef}
        className={`bg-video ${videoReady ? "ready" : ""}`}
        src="/hero-cyber.mp4"
        poster="/hero-cyber-poster.jpg"
        autoPlay={!reducedMotion()}
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
        onCanPlay={() => setVideoReady(true)}
        onError={() => setVideoReady(false)}
      />
      <div className="bg-video-overlay" aria-hidden="true" />
      <div className="bg-dim" aria-hidden="true" />
      <div className="bg-ambience" aria-hidden="true" />
      <div className="progress" style={{ transform: `scaleX(${progress})` }} />
      <header className={`nav ${scrolled ? "scrolled" : ""}`}>
        <button className="brand" onClick={() => scrollToId("home")}>
          <span className="brand-mark">TF</span>
          <span className="brand-name">Triage<em>Flow</em></span>
        </button>
        <nav className="nav-links">
          {NAV.map(([id, label]) => (
            <button
              key={id}
              className={active === id ? "active" : ""}
              onClick={() => scrollToId(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <span className={`engine-pill ${model?.engine === "ml" ? "ml" : "mock"}`}>
          <span className="pulse-dot" />
          {engineLabel}
        </span>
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
        <div className="hero-grid" aria-hidden="true" />
        <div className="orb orb-a" aria-hidden="true" />
        <div className="orb orb-b" aria-hidden="true" />
        <div className="orb orb-c" aria-hidden="true" />
        <div className="hero-ring" aria-hidden="true" />
        <div className="hero-beam" aria-hidden="true" />
        <div className="hero-inner">
          <p className="eyebrow hero-eyebrow">
            <span className="eyebrow-line" /> Software Bug Triage System
          </p>
          <h1>
            <span className="line"><span>Report the bug.</span></span>
            <span className="line"><span className="grad">TriageFlow routes it.</span></span>
          </h1>
          <p className="hero-sub">
            One bug report in — module, severity, duplicate check, assigned developer
            and SLA out. No manual sorting, no lost reports.
          </p>
          <div className="hero-cta">
            <button className="btn primary big" onClick={() => scrollToId("report")}>
              Report a Bug <span className="btn-arrow">→</span>
            </button>
            <button className="btn ghost big" onClick={() => scrollToId("dashboard")}>
              View Live Dashboard
            </button>
          </div>
          <div className="hero-stats">
            <div className="hero-stat spot float-a">
              <strong><Counter value={stats?.total} /></strong><span>Total bugs</span>
            </div>
            <div className="hero-stat spot float-b">
              <strong><Counter value={stats?.open} /></strong><span>Open now</span>
            </div>
            <div className="hero-stat spot float-c">
              <strong><Counter value={stats?.critical_high} /></strong><span>Critical + High</span>
            </div>
            <div className="hero-stat spot float-d">
              <strong><Counter value={stats?.duplicates} /></strong><span>Duplicates caught</span>
            </div>
          </div>
          {loading && <p className="muted">Loading live data from the backend…</p>}
        </div>
        <button className="scroll-hint" onClick={() => scrollToId("dashboard")} aria-label="Scroll to dashboard">
          <span className="chev" />
        </button>
      </section>

      {/* Module marquee — decorative, not clickable. */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div className="marquee-set" key={copy}>
              {MODULES.map((m) => (
                <span className="marquee-item" key={m}>
                  {m} <i>◆</i>
                </span>
              ))}
              <span className="marquee-item">SLA 4h Critical <i>◆</i></span>
              <span className="marquee-item">Duplicate detection <i>◆</i></span>
            </div>
          ))}
        </div>
      </div>

      {/* ----------------------------------------------------- DASHBOARD */}
      <section id="dashboard" className="section">
        <Reveal variant="left">
          <p className="eyebrow"><span className="eyebrow-line" /> Live Dashboard</p>
          <h2>The queue, <span className="grad">at a glance</span></h2>
        </Reveal>
        <div className="cards">
          {[
            ["Total bugs", stats?.total],
            ["Open", stats?.open],
            ["Critical + High (open)", stats?.critical_high],
            ["Duplicates", stats?.duplicates],
          ].map(([label, value], i) => (
            <Reveal key={label} className="card stat-card spot" delay={i * 110} variant="scale">
              <strong><Counter value={value} /></strong>
              <span>{label}</span>
            </Reveal>
          ))}
        </div>
        <div className="grid-2">
          <Reveal className="card spot" variant="left">
            <h3>Bugs by module</h3>
            <BarList data={stats?.by_module} order={MODULES} />
          </Reveal>
          <Reveal className="card spot" delay={120} variant="right">
            <h3>Bugs by severity</h3>
            <BarList data={stats?.by_severity} order={SEVERITIES} />
            <h3 style={{ marginTop: 22 }}>Bugs by status</h3>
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
        <Reveal variant="left">
          <p className="eyebrow"><span className="eyebrow-line" /> Report a Bug</p>
          <h2>Describe it. <span className="grad">We classify it.</span></h2>
          <p className="muted section-sub">
            Preview shows the triage decision without saving. Triage &amp; Assign saves
            the bug, assigns a developer, and refreshes the queue.
          </p>
        </Reveal>
        <Reveal className="card form-card spot" variant="scale">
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
        <Reveal variant="left">
          <p className="eyebrow"><span className="eyebrow-line" /> Triage Result</p>
          <h2>{result ? <>Decision <span className="grad">ready</span></> : "Your decision will appear here"}</h2>
        </Reveal>
        {!result && (
          <Reveal className="card muted-card spot">
            <p className="muted">
              No triage run yet. Fill the form above (or tap a sample) and hit
              Preview or Triage &amp; Assign.
            </p>
            <button className="btn" onClick={() => scrollToId("report")}>Go to the form</button>
          </Reveal>
        )}
        {result && (
          <div
            className="card result-card spot result-in"
            key={`${result.saved ? "saved" : "preview"}-${result.id ?? result.title}-${result.module}`}
          >
            <div className="result-glow" aria-hidden="true" />
            <div className="result-head">
              <div>
                <h3>{result.title}</h3>
                <p className="muted">
                  {result.saved ? `Saved as bug #${result.id}` : "Preview — not saved"} ·
                  reported by {result.reporter} · engine: {result.engine}
                </p>
              </div>
              <span className={`badge badge-pop sev-${result.severity.toLowerCase()}`}>{result.severity}</span>
            </div>
            <div className="grid-2">
              <div>
                <p className="k">Module</p>
                <p className="v v-big">{result.module}</p>
                <ConfBar value={result.module_confidence || 0} />
                <p className="muted">
                  Confidence <span className="num">{Math.round((result.module_confidence || 0) * 100)}%</span>
                </p>
                <p className="k">Severity reasons</p>
                <ul className="tight">
                  {(result.severity_reasons || []).map((r, i) => (
                    <li key={i} style={{ animationDelay: `${250 + i * 90}ms` }}>{r}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="k">Duplicate check</p>
                <p className="v">
                  {result.duplicate ? "Likely duplicate of an existing bug" : "Not a duplicate"}
                </p>
                <p className="k">Assigned to</p>
                <p className="v v-big">
                  {result.assigned_to || "Unassigned"}
                  {result.team ? <span className="team-tag">{result.team} team</span> : null}
                </p>
                <p className="muted">{result.assignment_reason}</p>
                <div className="result-meta-row">
                  <div>
                    <p className="k">SLA</p>
                    <p className="v"><span className="num">{result.sla_hours}</span> hours</p>
                  </div>
                  <div>
                    <p className="k">Status</p>
                    <p className="v">{result.status}</p>
                  </div>
                </div>
              </div>
            </div>
            {(result.similar_bugs || []).length > 0 && (
              <>
                <p className="k">Similar bugs</p>
                <ul className="similar">
                  {result.similar_bugs.map((s, i) => (
                    <li key={i} style={{ animationDelay: `${350 + i * 100}ms` }}>
                      <span><span className="num">#{s.id}</span> {s.title}</span>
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
          </div>
        )}
      </section>

      {/* --------------------------------------------------------- QUEUE */}
      <section id="queue" className="section alt">
        <Reveal variant="left">
          <p className="eyebrow"><span className="eyebrow-line" /> Bug Queue</p>
          <h2>Every bug, <span className="grad">one queue</span></h2>
        </Reveal>
        <Reveal className="card spot" variant="scale">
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
            Showing <span className="num">{filtered.length}</span> of{" "}
            <span className="num">{bugs.length}</span> bugs
            {loading ? " · loading…" : ""}
          </p>
          {!loading && bugs.length === 0 && !error && (
            <p className="muted">No bugs yet — report the first one above.</p>
          )}
          {!loading && bugs.length > 0 && filtered.length === 0 && (
            <p className="muted">No bugs match these filters.</p>
          )}
          <div className="queue">
            {filtered.map((b, i) => (
              <article
                key={b.id}
                className="bug spot"
                style={{ animationDelay: `${Math.min(i, 10) * 55}ms` }}
              >
                <span className={`bug-edge sev-edge-${b.severity.toLowerCase()}`} aria-hidden="true" />
                <div className="bug-main">
                  <h3>
                    <span className="muted num">#{b.id}</span> {b.title}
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
      <section id="how" className="section" ref={howRef}>
        <Reveal variant="left">
          <p className="eyebrow"><span className="eyebrow-line" /> How It Works</p>
          <h2>From report to routed, <span className="grad">in seconds</span></h2>
        </Reveal>
        <div className="steps">
          <div className="pipe" aria-hidden="true"><div className="pipe-fill" /></div>
          {[
            ["Report", "A tester writes the bug title, description and their name. That is all the input TriageFlow needs."],
            ["Classify", "The engine predicts the module (Authentication, Payment, Database, User Interface, API / Backend, Notifications) with a confidence score."],
            ["Judge severity", "Severity — Critical, High, Medium or Low — is scored with reasons, and an SLA clock is set (4h / 24h / 72h / 168h)."],
            ["Check duplicates", "The report is compared against past bugs. Near-identical reports are flagged as duplicates with their similar matches."],
            ["Assign", "The least-loaded developer who covers that module gets the bug, with the assignment reason shown."],
            ["Track", "The bug lands in the queue where its status moves Open → In Progress → Resolved, and the dashboard updates live."],
          ].map(([title, body], i) => (
            <Reveal
              key={title}
              className="card step spot"
              delay={(i % 2) * 110}
              variant={i % 2 === 0 ? "left" : "right"}
            >
              <span className="step-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
              <h3><span className="num">{i + 1}</span> · {title}</h3>
              <p className="muted">{body}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* --------------------------------------------------------- MODEL */}
      <section id="model" className="section alt">
        <Reveal variant="left">
          <p className="eyebrow"><span className="eyebrow-line" /> Model</p>
          <h2>{model?.engine === "ml" ? <>Trained <span className="grad">ML engine</span></> : "Engine status"}</h2>
        </Reveal>
        <Reveal className="card spot" variant="scale">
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
                  <p className="k">Dataset size</p>
                  <p className="v"><span className="num">{model.dataset_size ?? "Not available"}</span></p>
                  <p className="k">Test size</p>
                  <p className="v"><span className="num">{model.test_size ?? "Not available"}</span></p>
                </div>
                <div>
                  <Accuracy label="Module accuracy" value={model.module_accuracy} />
                  <Accuracy label="Severity accuracy" value={model.severity_accuracy} />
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
        <div className="footer-word" aria-hidden="true">TriageFlow</div>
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

/* Bars fill with stagger the first time the list scrolls into view. */
function BarList({ data, order }) {
  const ref = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) {
      setInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            setInView(true);
            obs.unobserve(e.target);
          }
        }),
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  if (!data) return <p className="muted">Loading…</p>;
  const max = Math.max(1, ...order.map((k) => data[k] || 0));
  return (
    <div className="bars" ref={ref}>
      {order.map((k, i) => (
        <div className="bar-row" key={k}>
          <span className="bar-label">{k}</span>
          <div className="bar-track">
            <div
              className="bar-fill"
              style={{
                width: inView ? `${((data[k] || 0) / max) * 100}%` : "0%",
                transitionDelay: `${i * 90}ms`,
              }}
            />
          </div>
          <span className="bar-count num">{data[k] || 0}</span>
        </div>
      ))}
    </div>
  );
}

/* Confidence bar that fills from zero every time a new result mounts. */
function ConfBar({ value }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setW(Math.round(value * 100)))
    );
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return (
    <div className="conf-bar">
      <div className="conf-fill" style={{ width: `${w}%` }} />
    </div>
  );
}

function Accuracy({ label, value }) {
  return (
    <div className="accuracy">
      <p className="k">{label}</p>
      <p className="accuracy-num num">
        {value != null ? `${(value * 100).toFixed(1)}%` : "Not available"}
      </p>
      {value != null && <ConfBar value={value} />}
    </div>
  );
}
