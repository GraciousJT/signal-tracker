import { useState, useMemo } from "react";

// ── helpers ──────────────────────────────────────────────────────────────────
const today = new Date();
const fmt = (d) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const weekStart = new Date(today);
weekStart.setDate(today.getDate() - today.getDay() + 1);
const weekEnd = new Date(weekStart);
weekEnd.setDate(weekStart.getDate() + 6);
const weekLabel = `Week of ${fmt(weekStart)} – ${fmt(weekEnd)}`;
const todayLabel = fmt(today);

const NEXT_ACTIONS = {
  risky: [
    "Schedule an executive sponsor call within 48 hrs — don't let silence grow.",
    "Raise a formal churn risk ticket and loop in your manager today.",
    "Send a personal, specific check-in — reference their goals, not a generic template.",
    "Propose a QBR or value recap call to re-anchor on ROI.",
    "Identify a secondary champion and start building that relationship now.",
  ],
  warning: [
    "Send a warm nudge to your champion — keep it brief and human.",
    "Share a success story from a similar company to re-spark interest.",
    "Book a short product check-in; offer to demo any new features.",
    "Review open tickets and proactively update the customer.",
    "Ask for feedback — sometimes silence means they feel unheard.",
  ],
  healthy: [
    "Look for expansion signals — new team members, new use cases.",
    "Ask for a case study or referral while momentum is high.",
    "Keep cadence; don't go dark just because things are good.",
    "Confirm renewal timeline and flag it in your CRM early.",
  ],
};

const AV_COLORS = ["blue", "teal", "amber", "coral", "purple"];

const SEED_ACCOUNTS = [
  {
    id: 1,
    name: "Meridian Health",
    initials: "MH",
    av: "coral",
    tier: "Enterprise",
    mrr: 18000,
    champion: "Dr. Aisha Okonkwo",
    lastLogin: "3 weeks ago",
    lastReply: "18 days ago",
    loginFreq: "low",
    nps: 6,
    health: "risky",
    tags: ["churn risk", "exec sponsor needed"],
    tickets: [
      { id: "CST-201", desc: "Onboarding stalled — IT blocker", status: "open" },
      { id: "CST-198", desc: "API timeout errors", status: "open" },
    ],
    lastMsg:
      "Haven't heard back after my last three follow-ups. Champion seems disengaged since their org change.",
    npdChange: true,
    npdNote:
      "Champion Dr. Okonkwo moved to a non-decision-making role. New buyer unknown.",
    weekNotes: "Usage dropped 40% last 30 days. QBR declined twice.",
    engagementScore: 18,
    nextAction: NEXT_ACTIONS.risky[0],
    logDate: "12 May",
  },
  {
    id: 2,
    name: "Larkin & Forde Legal",
    initials: "LF",
    av: "amber",
    tier: "Mid-Market",
    mrr: 5200,
    champion: "Tomás Larkin",
    lastLogin: "8 days ago",
    lastReply: "6 days ago",
    loginFreq: "medium",
    nps: 7,
    health: "warning",
    tags: ["slow reply", "renewal in 60 days"],
    tickets: [
      { id: "CST-215", desc: "Billing discrepancy — overcharge Q1", status: "in-progress" },
    ],
    lastMsg:
      "Tomas replied but was brief. Mentioned 'budget reviews happening.' Worth watching.",
    npdChange: false,
    npdNote: "",
    weekNotes: "Usage stable but champion reply time doubled. Budget season starting.",
    engagementScore: 54,
    nextAction: NEXT_ACTIONS.warning[0],
    logDate: "13 May",
  },
  {
    id: 3,
    name: "Volta Energy",
    initials: "VE",
    av: "blue",
    tier: "Enterprise",
    mrr: 22000,
    champion: "Priya Menon",
    lastLogin: "Yesterday",
    lastReply: "2 days ago",
    loginFreq: "high",
    nps: 9,
    health: "healthy",
    tags: ["expansion candidate", "reference ready"],
    tickets: [],
    lastMsg:
      "Priya loved the new reporting dashboard. Mentioned their CFO wants a broader rollout.",
    npdChange: false,
    npdNote: "",
    weekNotes: "Active across 3 teams. Asked about API limits — likely expanding usage.",
    engagementScore: 91,
    nextAction: NEXT_ACTIONS.healthy[0],
    logDate: "14 May",
  },
  {
    id: 4,
    name: "Clearpath Logistics",
    initials: "CL",
    av: "purple",
    tier: "Mid-Market",
    mrr: 7800,
    champion: "James Osei",
    lastLogin: "2 weeks ago",
    lastReply: "11 days ago",
    loginFreq: "low",
    nps: 5,
    health: "risky",
    tags: ["NPS dropped", "exec sponsor silent"],
    tickets: [
      { id: "CST-209", desc: "Integration failure — shipment module", status: "open" },
    ],
    lastMsg:
      "NPS dropped from 8 to 5 after integration issues. James was apologetic but the team is frustrated.",
    npdChange: false,
    npdNote: "",
    weekNotes: "Support tickets spiking. Integration issues unresolved for 3 weeks.",
    engagementScore: 22,
    nextAction: NEXT_ACTIONS.risky[1],
    logDate: "11 May",
  },
  {
    id: 5,
    name: "Bloom Retail Group",
    initials: "BR",
    av: "teal",
    tier: "SMB",
    mrr: 1900,
    champion: "Nina Achebe",
    lastLogin: "4 days ago",
    lastReply: "Today",
    loginFreq: "high",
    nps: 8,
    health: "healthy",
    tags: ["engaged", "QBR scheduled"],
    tickets: [],
    lastMsg:
      "Nina's team is getting real value from automations. Happy to be a reference customer.",
    npdChange: false,
    npdNote: "",
    weekNotes: "Monthly check-in done. Renewal in 90 days — good shape.",
    engagementScore: 83,
    nextAction: NEXT_ACTIONS.healthy[2],
    logDate: "14 May",
  },
];

// ── tiny uid ──────────────────────────────────────────────────────────────────
let _uid = 100;
const uid = () => ++_uid;

// ── colour maps ───────────────────────────────────────────────────────────────
const avBg = {
  blue: "#E6F1FB", teal: "#E1F5EE", amber: "#FAEEDA",
  coral: "#FAECE7", purple: "#EEEDFE",
};
const avText = {
  blue: "#0C447C", teal: "#085041", amber: "#633806",
  coral: "#712B13", purple: "#3C3489",
};

// ── sub-components ────────────────────────────────────────────────────────────
function Avatar({ initials, av, size = 36 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: "50%",
      background: avBg[av] || "#E6F1FB", color: avText[av] || "#0C447C",
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size < 32 ? 11 : 13, fontWeight: 500, flexShrink: 0,
    }}>
      {initials}
    </div>
  );
}

function Badge({ label, color }) {
  const map = {
    red: { bg: "#FCEBEB", text: "#A32D2D" },
    amber: { bg: "#FAEEDA", text: "#854F0B" },
    green: { bg: "#EAF3DE", text: "#3B6D11" },
    blue: { bg: "#E6F1FB", text: "#185FA5" },
    gray: { bg: "#F1EFE8", text: "#5F5E5A" },
  };
  const c = map[color] || map.gray;
  return (
    <span style={{
      fontSize: 11, padding: "3px 9px", borderRadius: 20, fontWeight: 500,
      background: c.bg, color: c.text,
    }}>
      {label}
    </span>
  );
}

function Signal({ label, value, tone }) {
  const toneColor = {
    danger: "#A32D2D", warn: "#854F0B", ok: "#3B6D11", muted: "#888780",
  };
  return (
    <div style={{
      background: "#F1EFE8", borderRadius: 8, padding: "8px 10px", minWidth: 110,
    }}>
      <div style={{ fontSize: 10, color: "#888780", marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.04em" }}>
        {label}
      </div>
      <div style={{ fontSize: 13, fontWeight: 500, color: toneColor[tone] || "#2C2C2A" }}>
        {value}
      </div>
    </div>
  );
}

// ── Modal shell ───────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }) {
  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.38)",
        display: "flex", alignItems: "flex-start", justifyContent: "center",
        paddingTop: 60, zIndex: 200, overflowY: "auto",
      }}
    >
      <div style={{
        background: "#fff", borderRadius: 12, border: "0.5px solid #D3D1C7",
        width: 540, maxWidth: "95vw", padding: "1.25rem",
        marginBottom: 40,
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
          <div style={{ fontSize: 16, fontWeight: 500, color: "#2C2C2A" }}>{title}</div>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", color: "#888780", lineHeight: 1 }}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── form helpers ──────────────────────────────────────────────────────────────
const inputStyle = {
  width: "100%", padding: "8px 10px",
  border: "0.5px solid #B4B2A9", borderRadius: 8,
  background: "#F1EFE8", color: "#2C2C2A",
  fontSize: 14, fontFamily: "inherit", outline: "none",
};
const labelStyle = {
  fontSize: 11, color: "#888780", marginBottom: 5,
  display: "block", textTransform: "uppercase", letterSpacing: "0.04em",
};
function FG({ label, children }) {
  return <div style={{ marginBottom: 14 }}><label style={labelStyle}>{label}</label>{children}</div>;
}
function Row({ children }) {
  return <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>{children}</div>;
}

// ── Log signal modal ──────────────────────────────────────────────────────────
function LogModal({ account, onSave, onClose }) {
  const [form, setForm] = useState({
    lastLogin: account.lastLogin,
    lastReply: account.lastReply,
    nps: account.nps,
    engagementScore: account.engagementScore,
    health: account.health,
    lastMsg: account.lastMsg,
    weekNotes: account.weekNotes,
    npdChange: account.npdChange,
    npdNote: account.npdNote,
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  function handleSave() {
    const eng = parseInt(form.engagementScore) || account.engagementScore;
    onSave({
      ...account,
      ...form,
      nps: parseInt(form.nps) || account.nps,
      engagementScore: eng,
      loginFreq: eng > 65 ? "high" : eng > 35 ? "medium" : "low",
      nextAction: NEXT_ACTIONS[form.health][Math.floor(Math.random() * NEXT_ACTIONS[form.health].length)],
      logDate: todayLabel,
    });
    onClose();
  }

  return (
    <Modal title={<span><Avatar initials={account.initials} av={account.av} size={26} style={{ display: "inline-flex", marginRight: 8 }} /> {account.name} — weekly signal</span>} onClose={onClose}>
      <Row>
        <FG label="Last login"><input style={inputStyle} value={form.lastLogin} onChange={set("lastLogin")} /></FG>
        <FG label="Champion last reply"><input style={inputStyle} value={form.lastReply} onChange={set("lastReply")} /></FG>
      </Row>
      <Row>
        <FG label="NPS score (1–10)"><input style={inputStyle} type="number" min="1" max="10" value={form.nps} onChange={set("nps")} /></FG>
        <FG label="Engagement (0–100)"><input style={inputStyle} type="number" min="0" max="100" value={form.engagementScore} onChange={set("engagementScore")} /></FG>
      </Row>
      <FG label="Health status">
        <select style={inputStyle} value={form.health} onChange={set("health")}>
          <option value="healthy">Healthy</option>
          <option value="warning">Watch list</option>
          <option value="risky">At risk</option>
        </select>
      </FG>
      <FG label="Message / interaction note">
        <textarea style={{ ...inputStyle, minHeight: 70, resize: "vertical", lineHeight: 1.5 }} value={form.lastMsg} onChange={set("lastMsg")} />
      </FG>
      <FG label="Week notes">
        <textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical", lineHeight: 1.5 }} value={form.weekNotes} onChange={set("weekNotes")} />
      </FG>
      <FG label="">
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#2C2C2A", cursor: "pointer" }}>
          <input type="checkbox" checked={form.npdChange} onChange={set("npdChange")} />
          NPD — key contact has changed?
        </label>
      </FG>
      {form.npdChange && (
        <FG label="Describe the contact change">
          <textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical" }} value={form.npdNote} onChange={set("npdNote")} placeholder="Who left, new contact or unknown buyer..." />
        </FG>
      )}
      <button onClick={handleSave} style={{
        width: "100%", padding: 10, borderRadius: 8, cursor: "pointer",
        background: "#E6F1FB", border: "0.5px solid #85B7EB", color: "#0C447C",
        fontSize: 14, fontWeight: 500,
      }}>
        Save signal ✓
      </button>
    </Modal>
  );
}

// ── Add account modal ─────────────────────────────────────────────────────────
function AddModal({ onSave, onClose }) {
  const [form, setForm] = useState({
    name: "", tier: "Enterprise", mrr: "", champion: "",
    lastLogin: "", lastReply: "", nps: 7, engagementScore: 60,
    health: "healthy", lastMsg: "", weekNotes: "", tags: "",
    npdChange: false, npdNote: "",
  });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  function handleSave() {
    if (!form.name.trim()) { alert("Account name is required."); return; }
    const eng = parseInt(form.engagementScore) || 60;
    const health = form.health;
    const initials = form.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
    onSave({
      id: uid(),
      name: form.name.trim(),
      initials,
      av: AV_COLORS[Math.floor(Math.random() * AV_COLORS.length)],
      tier: form.tier,
      mrr: parseInt(form.mrr) || 0,
      champion: form.champion || "Unknown",
      lastLogin: form.lastLogin || "Unknown",
      lastReply: form.lastReply || "Unknown",
      loginFreq: eng > 65 ? "high" : eng > 35 ? "medium" : "low",
      nps: parseInt(form.nps) || 7,
      health,
      tags: form.tags.split(",").map((t) => t.trim()).filter(Boolean),
      tickets: [],
      lastMsg: form.lastMsg || "—",
      npdChange: form.npdChange,
      npdNote: form.npdChange ? form.npdNote : "",
      weekNotes: form.weekNotes,
      engagementScore: eng,
      nextAction: NEXT_ACTIONS[health][Math.floor(Math.random() * NEXT_ACTIONS[health].length)],
      logDate: todayLabel,
    });
    onClose();
  }

  return (
    <Modal title="Add new account" onClose={onClose}>
      <Row>
        <FG label="Account name"><input style={inputStyle} placeholder="e.g. Acme Corp" value={form.name} onChange={set("name")} /></FG>
        <FG label="Tier">
          <select style={inputStyle} value={form.tier} onChange={set("tier")}>
            <option>Enterprise</option><option>Mid-Market</option><option>SMB</option>
          </select>
        </FG>
      </Row>
      <Row>
        <FG label="MRR ($)"><input style={inputStyle} type="number" placeholder="12000" value={form.mrr} onChange={set("mrr")} /></FG>
        <FG label="Champion name"><input style={inputStyle} placeholder="Full name" value={form.champion} onChange={set("champion")} /></FG>
      </Row>
      <Row>
        <FG label="Last login"><input style={inputStyle} placeholder="e.g. 3 days ago" value={form.lastLogin} onChange={set("lastLogin")} /></FG>
        <FG label="Champion last reply"><input style={inputStyle} placeholder="e.g. 1 week ago" value={form.lastReply} onChange={set("lastReply")} /></FG>
      </Row>
      <Row>
        <FG label="NPS (1–10)"><input style={inputStyle} type="number" min="1" max="10" value={form.nps} onChange={set("nps")} /></FG>
        <FG label="Engagement (0–100)"><input style={inputStyle} type="number" min="0" max="100" value={form.engagementScore} onChange={set("engagementScore")} /></FG>
      </Row>
      <FG label="Health status">
        <select style={inputStyle} value={form.health} onChange={set("health")}>
          <option value="healthy">Healthy</option>
          <option value="warning">Watch list</option>
          <option value="risky">At risk</option>
        </select>
      </FG>
      <FG label="Message note / observation">
        <textarea style={{ ...inputStyle, minHeight: 70, resize: "vertical", lineHeight: 1.5 }} value={form.lastMsg} onChange={set("lastMsg")} placeholder="What did you observe this week? Keep it real." />
      </FG>
      <FG label="Week notes">
        <textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical", lineHeight: 1.5 }} value={form.weekNotes} onChange={set("weekNotes")} placeholder="Usage trends, sentiment, anything notable..." />
      </FG>
      <FG label="Tags (comma-separated)">
        <input style={inputStyle} placeholder="expansion candidate, renewal in 30 days" value={form.tags} onChange={set("tags")} />
      </FG>
      <FG label="">
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#2C2C2A", cursor: "pointer" }}>
          <input type="checkbox" checked={form.npdChange} onChange={set("npdChange")} />
          NPD — key contact has changed?
        </label>
      </FG>
      {form.npdChange && (
        <FG label="Contact change detail">
          <textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical" }} value={form.npdNote} onChange={set("npdNote")} placeholder="Who left, new contact or unknown buyer..." />
        </FG>
      )}
      <button onClick={handleSave} style={{
        width: "100%", padding: 10, borderRadius: 8, cursor: "pointer",
        background: "#E6F1FB", border: "0.5px solid #85B7EB", color: "#0C447C",
        fontSize: 14, fontWeight: 500,
      }}>
        Save account ✓
      </button>
    </Modal>
  );
}

// ── Ticket modal ──────────────────────────────────────────────────────────────
function TicketModal({ account, onSave, onClose }) {
  const [desc, setDesc] = useState("");
  const [status, setStatus] = useState("open");
  function handleSave() {
    if (!desc.trim()) { alert("Ticket description required."); return; }
    const num = "CST-" + (200 + Math.floor(Math.random() * 800));
    onSave({ ...account, tickets: [...account.tickets, { id: num, desc: desc.trim(), status }] });
    onClose();
  }
  return (
    <Modal title={`Log ticket — ${account.name}`} onClose={onClose}>
      <FG label="Ticket description">
        <textarea style={{ ...inputStyle, minHeight: 80, resize: "vertical", lineHeight: 1.5 }} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="What's the issue?" />
      </FG>
      <FG label="Status">
        <select style={inputStyle} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="open">Open</option>
          <option value="in-progress">In progress</option>
          <option value="resolved">Resolved</option>
        </select>
      </FG>
      <button onClick={handleSave} style={{
        width: "100%", padding: 10, borderRadius: 8, cursor: "pointer",
        background: "#E6F1FB", border: "0.5px solid #85B7EB", color: "#0C447C",
        fontSize: 14, fontWeight: 500,
      }}>
        Add ticket ✓
      </button>
    </Modal>
  );
}

// ── Escalation modal ──────────────────────────────────────────────────────────
function EscalateModal({ account, onSave, onClose }) {
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState("");
  const [need, setNeed] = useState("");
  const [prob, setProb] = useState("High (>70%)");

  function handleSave() {
    const updated = {
      ...account,
      tags: account.tags.includes("formally escalated")
        ? account.tags
        : ["formally escalated", ...account.tags],
    };
    onSave(updated);
    onClose();
  }

  return (
    <Modal title={`Risk escalation — ${account.name}`} onClose={onClose}>
      <div style={{
        background: "#FCEBEB", borderRadius: 8, padding: 12, marginBottom: 14,
        fontSize: 13, color: "#A32D2D", lineHeight: 1.6,
      }}>
        This account is flagged as at risk. Raising a formal escalation logs it in the account history and notifies your manager. Be specific — vague escalations don't get traction.
      </div>
      <FG label="Why is this account at risk?">
        <textarea style={{ ...inputStyle, minHeight: 70, resize: "vertical", lineHeight: 1.5 }} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Be direct. What's the core issue?" />
      </FG>
      <FG label="What have you tried so far?">
        <textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical", lineHeight: 1.5 }} value={tried} onChange={(e) => setTried(e.target.value)} placeholder="Actions taken, who you've contacted..." />
      </FG>
      <FG label="What do you need from leadership?">
        <textarea style={{ ...inputStyle, minHeight: 60, resize: "vertical", lineHeight: 1.5 }} value={need} onChange={(e) => setNeed(e.target.value)} placeholder="Executive call, discount authority, product fix, etc." />
      </FG>
      <FG label="Estimated churn probability">
        <select style={inputStyle} value={prob} onChange={(e) => setProb(e.target.value)}>
          <option>High (&gt;70%)</option>
          <option>Medium (40–70%)</option>
          <option>Low (&lt;40%)</option>
        </select>
      </FG>
      <button onClick={handleSave} style={{
        width: "100%", padding: 10, borderRadius: 8, cursor: "pointer",
        background: "#FCEBEB", border: "0.5px solid #F09595", color: "#A32D2D",
        fontSize: 14, fontWeight: 500,
      }}>
        Submit escalation →
      </button>
    </Modal>
  );
}

// ── Account card ──────────────────────────────────────────────────────────────
function AccountCard({ account, onLog, onTicket, onEscalate }) {
  const borderColor = account.health === "risky" ? "#E24B4A"
    : account.health === "warning" ? "#BA7517" : "#639922";

  const loginTone = account.loginFreq === "low" ? "danger" : account.loginFreq === "medium" ? "warn" : "ok";
  const replyDays = parseInt(account.lastReply);
  const replyTone = replyDays > 10 ? "danger" : replyDays > 5 ? "warn" : "ok";
  const engTone = account.engagementScore < 35 ? "danger" : account.engagementScore < 65 ? "warn" : "ok";
  const npsTone = account.nps < 7 ? "danger" : account.nps < 9 ? "warn" : "ok";

  const tagColor = account.health === "risky" ? "red" : account.health === "warning" ? "amber" : "green";
  const ticketStatusColor = (s) => s === "open" ? "red" : s === "in-progress" ? "amber" : "green";

  return (
    <div style={{
      background: "#fff",
      border: `0.5px solid #D3D1C7`,
      borderLeft: `3px solid ${borderColor}`,
      borderRadius: "0 12px 12px 0",
      padding: "1rem 1.25rem",
      marginBottom: 12,
    }}>
      {/* header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar initials={account.initials} av={account.av} />
          <div>
            <div style={{ fontSize: 15, fontWeight: 500, color: "#2C2C2A" }}>{account.name}</div>
            <div style={{ fontSize: 12, color: "#888780" }}>
              {account.tier} · ${account.mrr.toLocaleString()}/mo · Logged {account.logDate}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {account.tags.map((t) => <Badge key={t} label={t} color={tagColor} />)}
        </div>
      </div>

      {/* NPD flag */}
      {account.npdChange && (
        <div style={{ fontSize: 12, color: "#A32D2D", display: "flex", alignItems: "flex-start", gap: 6, marginBottom: 10, background: "#FCEBEB", borderRadius: 8, padding: "8px 10px", lineHeight: 1.5 }}>
          <span>⚠</span>
          <span><strong>NPD change:</strong> {account.npdNote}</span>
        </div>
      )}

      {/* signals */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        <Signal label="Last login" value={account.lastLogin} tone={loginTone} />
        <Signal label="Champion reply" value={account.lastReply} tone={replyTone} />
        <Signal label="Engagement" value={`${account.engagementScore}/100`} tone={engTone} />
        <Signal label="NPS" value={account.nps} tone={npsTone} />
      </div>

      {/* next action */}
      <div style={{ borderTop: "0.5px solid #D3D1C7", paddingTop: 10, marginBottom: 10, display: "flex", gap: 8, alignItems: "flex-start" }}>
        <span style={{ color: "#BA7517", fontSize: 16, marginTop: 1, flexShrink: 0 }}>💡</span>
        <div style={{ fontSize: 13, color: "#888780", lineHeight: 1.5 }}>
          <strong style={{ color: "#2C2C2A" }}>Next move:</strong> {account.nextAction}
        </div>
      </div>

      {/* message note */}
      <div style={{ marginBottom: account.tickets.length ? 10 : 0 }}>
        <div style={{ fontSize: 10, color: "#B4B2A9", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 4 }}>Last message note</div>
        <div style={{ fontSize: 13, color: "#888780", lineHeight: 1.5, fontStyle: "italic" }}>"{account.lastMsg}"</div>
      </div>

      {/* tickets */}
      {account.tickets.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div style={{ fontSize: 10, color: "#B4B2A9", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 6 }}>
            Open tickets ({account.tickets.length})
          </div>
          {account.tickets.map((t) => (
            <div key={t.id} style={{
              fontSize: 12, padding: "6px 10px", background: "#F1EFE8",
              borderRadius: 8, display: "flex", alignItems: "center",
              justifyContent: "space-between", marginBottom: 5, gap: 8,
            }}>
              <span style={{ color: "#B4B2A9", fontFamily: "monospace" }}>{t.id}</span>
              <span style={{ flex: 1, color: "#5F5E5A" }}>{t.desc}</span>
              <Badge label={t.status} color={ticketStatusColor(t.status)} />
            </div>
          ))}
        </div>
      )}

      {/* actions */}
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <button onClick={() => onLog(account)} style={btnStyle}>✏ Log this week</button>
        <button onClick={() => onTicket(account)} style={btnStyle}>🎫 Add ticket</button>
        {account.health === "risky" && (
          <button onClick={() => onEscalate(account)} style={{ ...btnStyle, background: "#FCEBEB", borderColor: "#F09595", color: "#A32D2D" }}>
            ⚠ Flag risk
          </button>
        )}
      </div>
    </div>
  );
}

const btnStyle = {
  fontSize: 12, padding: "5px 12px", borderRadius: 8,
  border: "0.5px solid #B4B2A9", background: "transparent",
  color: "#2C2C2A", cursor: "pointer", display: "flex",
  alignItems: "center", gap: 5,
};

// ── Main app ──────────────────────────────────────────────────────────────────
export default function App() {
  const [accounts, setAccounts] = useState(SEED_ACCOUNTS);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null); // { type, account? }

  const stats = useMemo(() => ({
    total: accounts.length,
    risky: accounts.filter((a) => a.health === "risky").length,
    warning: accounts.filter((a) => a.health === "warning").length,
    healthy: accounts.filter((a) => a.health === "healthy").length,
    avgNps: (accounts.reduce((s, a) => s + a.nps, 0) / accounts.length).toFixed(1),
  }), [accounts]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return accounts
      .filter((a) => tab === "all" || a.health === tab)
      .filter((a) =>
        !q ||
        a.name.toLowerCase().includes(q) ||
        a.champion.toLowerCase().includes(q) ||
        a.lastMsg.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
      );
  }, [accounts, tab, search]);

  function updateAccount(updated) {
    setAccounts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  }
  function addAccount(a) {
    setAccounts((prev) => [a, ...prev]);
  }

  const tabs = [
    { key: "all", label: "All accounts" },
    { key: "risky", label: "At risk" },
    { key: "warning", label: "Watch list" },
    { key: "healthy", label: "Healthy" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "#F1EFE8", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "1.5rem 1rem" }}>

        {/* top bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1.5rem", flexWrap: "wrap", gap: 10 }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 500, color: "#2C2C2A", margin: 0 }}>📡 Signal Tracker</h1>
            <p style={{ fontSize: 13, color: "#888780", marginTop: 2 }}>Weekly account health log — built for CSMs, by CSMs</p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <div style={{
              fontSize: 12, background: "#fff", border: "0.5px solid #D3D1C7",
              borderRadius: 8, padding: "6px 12px", color: "#888780",
            }}>
              {weekLabel}
            </div>
            <button
              onClick={() => setModal({ type: "add" })}
              style={{
                fontSize: 13, padding: "7px 14px", borderRadius: 8,
                background: "#E6F1FB", border: "0.5px solid #85B7EB",
                color: "#0C447C", cursor: "pointer", fontWeight: 500,
              }}
            >
              + Log signal
            </button>
          </div>
        </div>

        {/* stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10, marginBottom: "1.5rem" }}>
          {[
            { label: "Total accounts", value: stats.total, color: "#2C2C2A" },
            { label: "At risk", value: stats.risky, color: "#A32D2D" },
            { label: "Watch list", value: stats.warning, color: "#854F0B" },
            { label: "Healthy", value: stats.healthy, color: "#3B6D11" },
            { label: "Avg NPS", value: stats.avgNps, color: "#2C2C2A" },
          ].map((s) => (
            <div key={s.label} style={{ background: "#D3D1C7", borderRadius: 8, padding: "12px 14px" }}>
              <div style={{ fontSize: 11, color: "#5F5E5A", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontSize: 22, fontWeight: 500, color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* tabs */}
        <div style={{ display: "flex", gap: 6, marginBottom: "1rem", flexWrap: "wrap" }}>
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              style={{
                fontSize: 13, padding: "6px 14px", borderRadius: 8, cursor: "pointer",
                border: "0.5px solid",
                borderColor: tab === t.key ? "#888780" : "#D3D1C7",
                background: tab === t.key ? "#fff" : "transparent",
                color: tab === t.key ? "#2C2C2A" : "#888780",
                fontWeight: tab === t.key ? 500 : 400,
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* search */}
        <input
          style={{
            width: "100%", padding: "9px 12px", border: "0.5px solid #D3D1C7",
            borderRadius: 8, background: "#fff", color: "#2C2C2A",
            fontSize: 14, fontFamily: "inherit", outline: "none", marginBottom: "1rem",
            boxSizing: "border-box",
          }}
          placeholder="Search accounts, champions, notes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {/* list */}
        {filtered.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem", color: "#888780", fontSize: 14 }}>
            No accounts match this filter.
          </div>
        ) : (
          filtered.map((a) => (
            <AccountCard
              key={a.id}
              account={a}
              onLog={(acct) => setModal({ type: "log", account: acct })}
              onTicket={(acct) => setModal({ type: "ticket", account: acct })}
              onEscalate={(acct) => setModal({ type: "escalate", account: acct })}
            />
          ))
        )}
      </div>

      {/* modals */}
      {modal?.type === "add" && (
        <AddModal onSave={addAccount} onClose={() => setModal(null)} />
      )}
      {modal?.type === "log" && (
        <LogModal account={modal.account} onSave={updateAccount} onClose={() => setModal(null)} />
      )}
      {modal?.type === "ticket" && (
        <TicketModal account={modal.account} onSave={updateAccount} onClose={() => setModal(null)} />
      )}
      {modal?.type === "escalate" && (
        <EscalateModal account={modal.account} onSave={updateAccount} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
