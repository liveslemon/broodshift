"use client";

import { useState } from "react";
import { Router } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { DEFAULT_ASSUMPTIONS } from "@/lib/sim/farm";
import { framesToCsv } from "@/lib/sim/export";
import { DEFAULT_NOTIFICATIONS, useSim, type NotificationPrefs } from "@/lib/sim/SimContext";
import { ASSUMPTION_FIELDS } from "./SettingsPanel";

const CHANNELS: { key: keyof NotificationPrefs; label: string; detail: string }[] = [
  { key: "push", label: "Push notification", detail: "Instant, in the Broodshift app" },
  { key: "sms", label: "SMS", detail: "For outages — works without data" },
  { key: "whatsapp", label: "WhatsApp", detail: "Daily summary + urgent alerts" },
  { key: "email", label: "Email", detail: "Weekly report only" },
];

export default function SettingsPage() {
  const { assumptions, setAssumptions, notifications, setNotifications, role, setRole, scenarioId, mode, frames } = useSim();
  const [assumptionDrafts, setAssumptionDrafts] = useState(() =>
    Object.fromEntries(ASSUMPTION_FIELDS.map((field) => [field.key, String(assumptions[field.key])]))
  );
  const [exportStatus, setExportStatus] = useState("");

  const setAssumption = (key: keyof typeof assumptions, value: number) => {
    setAssumptions({ ...assumptions, [key]: value });
    setAssumptionDrafts((drafts) => ({ ...drafts, [key]: String(value) }));
  };

  const resetAssumptions = () => {
    setAssumptions({ ...DEFAULT_ASSUMPTIONS });
    setAssumptionDrafts(
      Object.fromEntries(ASSUMPTION_FIELDS.map((field) => [field.key, String(DEFAULT_ASSUMPTIONS[field.key])]))
    );
  };

  const resetNotifications = () => setNotifications({ ...DEFAULT_NOTIFICATIONS });

  const exportCsv = () => {
    let downloadUrl: string | null = null;
    let downloadLink: HTMLAnchorElement | null = null;
    try {
      downloadUrl = URL.createObjectURL(new Blob([framesToCsv(frames)], { type: "text/csv;charset=utf-8" }));
      downloadLink = document.createElement("a");
      downloadLink.href = downloadUrl;
      downloadLink.download = `broodshift-${scenarioId}-${mode}-${new Date().toISOString().slice(0, 10)}.csv`;
      downloadLink.hidden = true;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      const urlToRevoke = downloadUrl;
      window.setTimeout(() => URL.revokeObjectURL(urlToRevoke), 1000);
      downloadUrl = null;
      setExportStatus(`CSV export started (${frames.length} readings).`);
    } catch {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setExportStatus("The CSV export could not be started. Please try again.");
    } finally {
      downloadLink?.remove();
    }
  };

  return (
    <div className="space-y-3">
      {role === "owner" ? (
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle>Business assumptions</CardTitle>
              <Button variant="outline" size="sm" onClick={resetAssumptions}>Reset defaults</Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-5 sm:grid-cols-2">
              {ASSUMPTION_FIELDS.map((f) => (
                <div key={f.key} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
                    <Label htmlFor={`assumption-${f.key}`}>{f.label}</Label>
                    <div className="flex items-center gap-1.5">
                      {f.prefix}
                      <Input
                        id={`assumption-${f.key}`}
                        type="number"
                        inputMode="decimal"
                        min={f.min}
                        max={f.max}
                        step={f.step}
                        value={assumptionDrafts[f.key]}
                        onChange={(event) => setAssumptionDrafts((drafts) => ({ ...drafts, [f.key]: event.target.value }))}
                        onBlur={() => {
                          const parsed = Number(assumptionDrafts[f.key]);
                          const value = assumptionDrafts[f.key].trim() !== "" && Number.isFinite(parsed)
                            ? Math.min(f.max, Math.max(f.min, parsed))
                            : assumptions[f.key];
                          setAssumption(f.key, value);
                        }}
                        className="h-8 w-28 text-right font-mono text-fg"
                        aria-label={`${f.label} in naira`}
                      />
                      {f.suffix}
                    </div>
                  </div>
                  <Slider
                    min={f.min}
                    max={f.max}
                    step={f.step}
                    value={[assumptions[f.key]]}
                    aria-label={`${f.label} slider`}
                    onValueChange={(v) => setAssumption(f.key, Array.isArray(v) ? v[0] : v)}
                  />
                  <div className="flex justify-between text-[10px] text-dim">
                    <span>{f.prefix}{f.min.toLocaleString("en-NG")}{f.suffix}</span>
                    <span>{f.prefix}{f.max.toLocaleString("en-NG")}{f.suffix}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[11px] text-muted">
              Enter a value and leave the field, or adjust the slider. These illustrative prices recalculate the
              simulation; they are not live market data. The default button restores the demo values.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Business assumptions</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[12.5px] text-muted-foreground">
              Pricing assumptions and cost figures are set and viewed in the owner view. Switch to Owner below to edit them.
            </p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Alert channels</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11.5px] text-muted">
              {Object.values(notifications).filter(Boolean).length} of {CHANNELS.length} channels enabled
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setNotifications({ push: true, sms: true, whatsapp: true, email: true })}>
                Enable all
              </Button>
              <Button variant="outline" size="sm" onClick={() => setNotifications({ push: false, sms: false, whatsapp: false, email: false })}>
                Disable all
              </Button>
              <Button variant="outline" size="sm" onClick={resetNotifications}>
                Reset defaults
              </Button>
            </div>
          </div>
          {CHANNELS.map((c) => (
            <div key={c.key} className="flex min-h-14 items-center justify-between gap-3 rounded-lg border border-line bg-panel-2/40 p-3">
              <div>
                <Label htmlFor={`notification-${c.key}`} className="cursor-pointer text-[12px] font-medium text-fg">{c.label}</Label>
                <div id={`notification-detail-${c.key}`} className="mt-1 text-[10.5px] text-muted">{c.detail}</div>
              </div>
              <Switch
                id={`notification-${c.key}`}
                checked={notifications[c.key]}
                onCheckedChange={(v) => setNotifications({ ...notifications, [c.key]: v })}
                aria-describedby={`notification-detail-${c.key}`}
              />
            </div>
          ))}
          <p className="pt-1 text-[11px] text-dim">
            Demo preferences only: this simulation has no live alert service, so changing these switches sends nothing.
            Preferences last for this dashboard session.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Dashboard view</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            {(["owner", "technician"] as const).map((r) => (
              <Button key={r} variant={role === r ? "default" : "outline"} size="sm" className="capitalize" onClick={() => setRole(r)}>
                {r}
              </Button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-muted">
            Owner view adds cost, savings and pricing assumptions. Technician view is operational data only — climate, air,
            water, feed, equipment and faults — with the money figures held back.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data export</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
          <Button variant="outline" size="sm" onClick={exportCsv} disabled={frames.length === 0}>
            Export today&apos;s data (CSV)
          </Button>
          {role === "owner" && (
            <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/dashboard/report" />}>
              Open printable day report
            </Button>
          )}
          <span className="text-[11px] text-muted" role="status" aria-live="polite">{exportStatus}</span>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>System</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-[12.5px] text-muted-foreground">
            Controller, sensor readings, and part/technician requests are managed on the Devices page.
          </p>
          <Button className="mt-3" size="sm" nativeButton={false} render={<Link href="/dashboard/devices" />}>
            <Router className="size-3.5" /> Open Devices
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
