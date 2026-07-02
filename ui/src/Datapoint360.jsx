import React, { useState, useEffect } from "react";
import { SectionHeader } from "./AppShell.jsx";
import { api } from "./api.js";

// =====================================================================
// Datapoint 360 — browse by Inbound / Outbound (parent groups, SEI),
// then drill into data points and see occurrences split by direction.
// Inbound = SWP EOD feeds; Outbound = loaders.
// =====================================================================
export default function Datapoint360({ t, selection }) {
  const [groups, setGroups] = useState(null);
  const [direction, setDirection] = useState(null);   // null = all, 'inbound', 'outbound', 'both'
  const [list, setList] = useState([]);
  const [q, setQ] = useState("");
  const [piiOnly, setPiiOnly] = useState(false);
  const [sel, setSel] = useState(null);
  const [dpTab, setDpTab] = useState("points");

  useEffect(() => { api.datapointGroups().then(setGroups); }, []);
  useEffect(() => {
    if (selection?.id) api.datapointDetail(selection.id).then((d) => { if (d && d.dp_name_normalized) setSel(d); });
  }, [selection]);
  useEffect(() => {
    api.datapoints({ direction, q, pii_only: piiOnly || undefined }).then((r) => {
      setList(r.datapoints || []);
      if ((r.datapoints || []).length) api.datapointDetail(r.datapoints[0].dp_name_normalized).then(setSel);
      else setSel(null);
    });
  }, [direction, q, piiOnly]);

  const DIR = { inbound: "#0091bf", outbound: "#7c3aed", both: "#159943" };

  return (
    <div>
      <SectionHeader t={t}>Datapoint 360</SectionHeader>
      <p style={{ fontSize: 13, color: t.sub || t.textMuted, margin: "0 0 14px", lineHeight: 1.6, maxWidth: 800 }}>
        <b>Anchored to the SEI feed/loader inventory.</b> The identity and metadata of each data point come from the
        SEI feeds and loaders; reference descriptions (by category) and flows are layered on top.
        Browse by direction — <b>Inbound</b> (SWP EOD feeds) or <b>Outbound</b> (loaders).</p>

      {/* tabs: Data Points / Browse by Category */}
      <div style={{ display: "flex", gap: 2, borderBottom: `1px solid ${t.border}`, margin: "0 0 18px" }}>
        {[["points", "Data Points"], ["category", "Browse by Category"]].map(([k, label]) => (
          <button key={k} onClick={() => setDpTab(k)} style={{
            background: "none", border: "none", fontSize: 13, fontWeight: 500,
            padding: "10px 18px", cursor: "pointer", fontFamily: t.font,
            color: dpTab === k ? t.accent : (t.sub || t.textMuted),
            borderBottom: `2px solid ${dpTab === k ? t.accent : "transparent"}`,
            marginBottom: -1 }}>{label}</button>))}
      </div>

      {dpTab === "category" && <CategoryBrowser t={t} />}

      {dpTab === "points" && <div>

      {/* parent group cards */}
      <div style={{ display: "flex", gap: 14, marginBottom: 22, flexWrap: "wrap" }}>
        {(groups?.groups || []).map((g) => (
          <button key={g.key} onClick={() => setDirection(direction === g.key ? null : g.key)}
            style={{ flex: "1 1 240px", textAlign: "left", cursor: "pointer", fontFamily: t.font,
              background: direction === g.key ? (t.infoBg || "#e0f5fd") : t.panel,
              border: `1px solid ${direction === g.key ? (DIR[g.key]) : t.border}`,
              borderTop: `4px solid ${DIR[g.key]}`, borderRadius: 10, padding: "16px 18px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: t.navy }}>{g.label}</span>
              <span style={{ marginLeft: "auto", fontSize: 22, fontWeight: 700, color: DIR[g.key] }}>{g.count}</span>
            </div>
            <div style={{ fontSize: 12, color: t.sub || t.textMuted, marginTop: 4 }}>
              {g.project} project · source: {g.source}</div>
            <div style={{ fontSize: 11, color: t.muted || t.textMuted, marginTop: 6 }}>
              {direction === g.key ? "✓ filtering by this group — click to clear" : "click to browse data points"}</div>
          </button>))}
        {/* shared / both card */}
        {groups && (
          <button onClick={() => setDirection(direction === "both" ? null : "both")}
            style={{ flex: "0 1 180px", textAlign: "left", cursor: "pointer", fontFamily: t.font,
              background: direction === "both" ? (t.infoBg || "#e0f5fd") : t.panel,
              border: `1px solid ${direction === "both" ? DIR.both : t.border}`,
              borderTop: `4px solid ${DIR.both}`, borderRadius: 10, padding: "16px 18px" }}>
            <div style={{ fontSize: 16, fontWeight: 700, color: t.navy }}>Both</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: DIR.both }}>{groups.shared}</div>
            <div style={{ fontSize: 11, color: t.muted || t.textMuted, marginTop: 6 }}>round-tripped fields</div>
          </button>)}
      </div>

      {/* search + pii filter */}
      <div style={{ display: "flex", gap: 10, marginBottom: 14, alignItems: "center" }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search data points…"
          style={{ flex: "0 1 320px", padding: "8px 12px", fontSize: 13, fontFamily: t.font,
            border: `1px solid ${t.border}`, borderRadius: 6 }} />
        <label style={{ fontSize: 12, color: t.sub || t.textMuted, display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
          <input type="checkbox" checked={piiOnly} onChange={(e) => setPiiOnly(e.target.checked)} /> PII only</label>
        <span style={{ fontSize: 12, color: t.muted || t.textMuted, marginLeft: "auto" }}>
          {direction ? `${direction} · ` : ""}{list.length} data points</span>
      </div>

      {/* list + detail */}
      <div style={{ display: "grid", gridTemplateColumns: "300px 1fr", gap: 18 }}>
        <div style={{ background: t.panel, border: `1px solid ${t.border}`, borderRadius: 8, overflow: "hidden", maxHeight: 520, overflowY: "auto" }}>
          {list.map((d) => (
            <div key={d.dp_name_normalized}
              onClick={() => api.datapointDetail(d.dp_name_normalized).then(setSel)}
              style={{ padding: "10px 14px", borderBottom: `1px solid ${t.bg}`, cursor: "pointer",
                background: sel?.dp_name_normalized === d.dp_name_normalized ? (t.infoBg || "#e0f5fd") : t.panel,
                borderLeft: sel?.dp_name_normalized === d.dp_name_normalized ? `3px solid ${t.accent}` : "3px solid transparent" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <b style={{ fontSize: 13, color: t.navy }}>{d.dp_display_name || d.dp_name_normalized}</b>
                {d.is_pii === "Y" && <span style={{ fontSize: 8, fontWeight: 700, color: "#fff", background: "#c1113a", padding: "1px 5px", borderRadius: 3 }}>PII</span>}
                {d.is_key === "Y" && <span style={{ fontSize: 8, fontWeight: 700, color: "#fff", background: "#5a6472", padding: "1px 5px", borderRadius: 3 }}>KEY</span>}
                <span style={{ marginLeft: "auto", fontSize: 11, color: t.muted || t.textMuted }}>{d.occurrence_count}×</span>
              </div>
              <div style={{ display: "flex", gap: 4, marginTop: 5 }}>
                {d.in_inbound === "Y" && <span style={{ fontSize: 8, fontWeight: 700, color: "#fff", background: DIR.inbound, padding: "1px 5px", borderRadius: 3 }}>IN</span>}
                {d.in_outbound === "Y" && <span style={{ fontSize: 8, fontWeight: 700, color: "#fff", background: DIR.outbound, padding: "1px 5px", borderRadius: 3 }}>OUT</span>}
                <span style={{ fontSize: 10, color: t.muted || t.textMuted }}>{d.module_count} modules</span>
              </div>
            </div>))}
          {list.length === 0 && <div style={{ padding: 16, color: t.muted || t.textMuted, fontSize: 12 }}>No data points.</div>}
        </div>

        <div>{sel && <DatapointDetail t={t} d={sel} DIR={DIR} />}</div>
      </div>
      </div>}
    </div>
  );
}

function DatapointDetail({ t, d, DIR }) {
  const [refs, setRefs] = useState([]);
  useEffect(() => {
    setRefs([]);
    if (d?.dp_name_normalized)
      api.referenceForDatapoint(d.dp_name_normalized).then((r) => setRefs(r.references || []));
  }, [d?.dp_name_normalized]);
  const bd = d.by_direction || { inbound: [], outbound: [], other: [] };
  const section = (label, color, rows) => rows.length > 0 && (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px", color }}>{label}</span>
        <span style={{ fontSize: 11, color: t.muted || t.textMuted }}>{rows.length} occurrence{rows.length > 1 ? "s" : ""}</span>
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", background: t.panel, border: `1px solid ${t.border}`, borderRadius: 6, overflow: "hidden" }}>
        <tbody>{rows.map((o, i) => (
          <tr key={i}>
            <td style={{ padding: "8px 10px", fontSize: 12, borderBottom: `1px solid ${t.bg}` }}>{o.ref_label || o.ref_key}</td>
            <td style={{ padding: "8px 10px", fontFamily: "monospace", fontSize: 11, color: t.muted || t.textMuted, borderBottom: `1px solid ${t.bg}` }}>{o.ref_key}</td>
          </tr>))}</tbody>
      </table>
    </div>
  );
  return (
    <div style={{ background: t.panel, border: `1px solid ${t.border}`, borderRadius: 8, padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: t.navy }}>{d.dp_display_name || d.dp_name_normalized}</div>
        {d.is_pii === "Y" && <span style={{ fontSize: 10, fontWeight: 700, color: "#fff", background: "#c1113a", padding: "2px 7px", borderRadius: 3 }}>PII</span>}
        {d.is_key === "Y" && <span style={{ fontSize: 10, fontWeight: 700, color: "#fff", background: "#5a6472", padding: "2px 7px", borderRadius: 3 }}>KEY</span>}
      </div>
      <div style={{ fontSize: 12, color: t.sub || t.textMuted, marginBottom: 4 }}>
        normalized: <code>{d.dp_name_normalized}</code> · {d.occurrence_count} occurrences across {d.module_count} modules</div>
      {d.is_pii === "Y" && d.pii_attribute && (
        <div style={{ fontSize: 12, color: "#c1113a", marginBottom: 14 }}>
          PII: {d.pii_attribute}{d.pii_category ? ` · ${d.pii_category}` : ""}</div>)}
      <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
        {d.in_inbound === "Y" && <span style={{ fontSize: 10, fontWeight: 700, color: "#fff", background: DIR.inbound, padding: "3px 9px", borderRadius: 4 }}>INBOUND · SWP feeds</span>}
        {d.in_outbound === "Y" && <span style={{ fontSize: 10, fontWeight: 700, color: "#fff", background: DIR.outbound, padding: "3px 9px", borderRadius: 4 }}>OUTBOUND · loaders</span>}
      </div>

      {refs.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".5px",
            color: t.accent, marginBottom: 8 }}>Reference descriptions (by category)</div>
          <table style={{ width: "100%", borderCollapse: "collapse", background: t.panel,
            border: `1px solid ${t.border}`, borderRadius: 6, overflow: "hidden" }}>
            <tbody>{refs.map((r, i) => (
              <tr key={i}>
                <td style={{ padding: "8px 10px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap",
                  color: "#fff", borderBottom: `1px solid ${t.bg}` }}>
                  <span style={{ background: "#0091bf", padding: "2px 8px", borderRadius: 10 }}>{r.category || "Uncategorized"}</span></td>
                <td style={{ padding: "8px 10px", fontSize: 12.5, fontWeight: 600, borderBottom: `1px solid ${t.bg}` }}>{r.field_description || r.field_name}</td>
                <td style={{ padding: "8px 10px", fontSize: 11.5, color: t.sub || t.textMuted, borderBottom: `1px solid ${t.bg}` }}>{(r.detail_description || "").slice(0, 220)}</td>
              </tr>))}</tbody>
          </table>
          <div style={{ fontSize: 10.5, color: t.muted || t.textMuted, marginTop: 5 }}>
            The same field can carry a different authoritative description per category — matched on category + field name.</div>
        </div>)}

      {section("Inbound — SWP EOD feeds", DIR.inbound, bd.inbound)}
      {section("Outbound — loaders", DIR.outbound, bd.outbound)}
      {section("Other modules", t.muted || "#9aa3b0", bd.other)}
    </div>
  );
}

// ===================================================================
// Browse by Category — reference data grouped by category (SWP EOD
// Reference List). Click a field to jump to its data point.
// ===================================================================
function CategoryBrowser({ t }) {
  const [cats, setCats] = useState([]);
  const [active, setActive] = useState(null);
  const [fields, setFields] = useState([]);

  useEffect(() => {
    api.referenceCategories().then((r) => {
      const list = r.categories || [];
      setCats(list);
      if (list[0]) { setActive(list[0].category); }
    });
  }, []);
  useEffect(() => {
    if (active) api.referenceCategory(active).then((r) => setFields(r.fields || []));
  }, [active]);

  const gaps = fields.filter((f) => f.resolved === "N");

  return (
    <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
      <div style={{ width: 280, flexShrink: 0, maxHeight: 560, overflowY: "auto" }}>
        <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase",
          color: t.muted || t.textMuted, marginBottom: 8 }}>Categories ({cats.length})</div>
        {cats.map((c) => (
          <button key={c.category || "(none)"} onClick={() => setActive(c.category)}
            style={{ display: "block", width: "100%", textAlign: "left", padding: "10px 12px",
              marginBottom: 5, cursor: "pointer", fontFamily: t.font,
              border: `1px solid ${active === c.category ? t.accent : t.border}`,
              borderRadius: 6, background: active === c.category ? (t.infoBg || "#e0f5fd") : t.panel }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: t.navy }}>{c.category || "Uncategorized"}</div>
            <div style={{ fontSize: 11, color: t.sub || t.textMuted, marginTop: 2 }}>
              {c.field_count} fields · {c.resolved_count} resolved</div>
          </button>))}
        {cats.length === 0 && <div style={{ fontSize: 12, color: t.muted || t.textMuted }}>
          No reference categories loaded. Run the reference_data ingestion step.</div>}
      </div>

      <div style={{ flex: 1 }}>
        {active != null && (
          <div>
            <div style={{ fontSize: 18, fontWeight: 600, color: t.navy, marginBottom: 2 }}>{active || "Uncategorized"}</div>
            <div style={{ fontSize: 12, color: t.sub || t.textMuted, marginBottom: 12 }}>{fields.length} fields · ordered by position</div>
            <table style={{ width: "100%", borderCollapse: "collapse", background: t.panel,
              border: `1px solid ${t.border}`, borderRadius: 8, overflow: "hidden" }}>
              <thead><tr>{["Pos", "Field", "Description", "Detail", "Datapoint"].map((h) => (
                <th key={h} style={{ background: t.bgsoft || "#eef3f3", textAlign: "left", padding: "8px 10px",
                  fontSize: 10, fontWeight: 700, textTransform: "uppercase", color: t.accent }}>{h}</th>))}</tr></thead>
              <tbody>{fields.map((f, i) => (
                <tr key={i}>
                  <td style={{ padding: "7px 10px", fontSize: 12 }}>{f.position_order ?? ""}</td>
                  <td style={{ padding: "7px 10px", fontSize: 12, fontFamily: "monospace", fontWeight: 600 }}>{f.field_name}</td>
                  <td style={{ padding: "7px 10px", fontSize: 12 }}>{f.field_description}</td>
                  <td style={{ padding: "7px 10px", fontSize: 11, color: t.sub || t.textMuted }}>{(f.detail_description || "").slice(0, 140)}</td>
                  <td style={{ padding: "7px 10px" }}>
                    <span style={{ fontSize: 9, fontWeight: 700, color: "#fff", padding: "2px 7px", borderRadius: 3,
                      background: f.resolved === "Y" ? "#159943" : "#c1113a" }}>
                      {f.resolved === "Y" ? "resolved" : "unresolved"}</span></td>
                </tr>))}</tbody>
            </table>
            {gaps.length > 0 && (
              <div style={{ marginTop: 14, background: "#fdf3f5", border: "1px solid #f2c3cf",
                borderRadius: 8, padding: "12px 16px" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#c1113a", marginBottom: 4 }}>Reference gaps ({gaps.length})</div>
                <div style={{ fontSize: 12, color: t.sub || "#5a6472", lineHeight: 1.5 }}>
                  These fields are described in the reference list but have no matching data point in the
                  feed/loader inventory — typically lookup enums (valid-value domains) rather than physical fields.</div>
              </div>)}
          </div>)}
      </div>
    </div>
  );
}
