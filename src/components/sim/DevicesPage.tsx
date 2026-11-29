"use client";

import { AlertTriangle, CheckCircle2, Info, PackagePlus, Search, Wrench } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { DEVICES, SPARE_PARTS, type DeviceDef, type ReadingKey } from "@/lib/sim/devices";
import { GENERATOR_SERVICE_INTERVAL_HOURS, hoursUntilService } from "@/lib/sim/maintenance";
import { useSim } from "@/lib/sim/SimContext";
import type { Frame } from "@/lib/sim/types";

function reading(key: ReadingKey, f: Frame): string {
  switch (key) {
    case "controller":
      return "online";
    case "tempRh":
      return `${f.tIn.toFixed(1)}°C / ${Math.round(f.rhIn * 100)}%`;
    case "nh3":
      return `${f.nh3.toFixed(1)} ppm`;
    case "co2":
      return `${Math.round(f.co2)} ppm`;
    case "pen1":
      return `${f.penWater[0]?.toFixed(1) ?? "—"} L/h`;
    case "pen2":
      return `${f.penWater[1]?.toFixed(1) ?? "—"} L/h`;
    case "pen3":
      return `${f.penWater[2]?.toFixed(1) ?? "—"} L/h`;
    case "pen4":
      return `${f.penWater[3]?.toFixed(1) ?? "—"} L/h`;
    case "tank":
      return `${Math.round(f.tankPct * 100)}%`;
    case "battery":
      return `${Math.round(f.socPct * 100)}% SOC`;
    case "inverter":
      return `${(f.supply.solar + f.supply.grid + f.supply.battery).toFixed(1)} kW thru`;
    case "generator":
      return f.genBroken ? "fault" : f.genOn ? `running, ${f.supply.generator.toFixed(1)} kW` : "standby";
  }
}

function formatDate(iso: string) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function daysSince(iso: string) {
  return Math.floor((Date.now() - new Date(iso + "T00:00:00Z").getTime()) / 86_400_000);
}

function calibrationDaysLeft(device: DeviceDef) {
  return device.calibrationDueDays && device.lastCalibrated
    ? device.calibrationDueDays - daysSince(device.lastCalibrated)
    : null;
}

function isAttentionDevice(device: DeviceDef, faultyReading: ReadingKey | null, serviceLeft: number, frame: Frame) {
  const calibrationLeft = calibrationDaysLeft(device);
  return (
    device.reading === faultyReading ||
    (device.reading === "generator" && (frame.genBroken || serviceLeft < 30)) ||
    (calibrationLeft !== null && calibrationLeft < 14)
  );
}

type RequestKind = "Issue report" | "Part order" | "Technician visit";

interface ServiceRequest {
  id: string;
  kind: RequestKind;
  item: string;
  urgency: "Routine" | "Urgent";
  note: string;
  createdAt: string;
}

const ISSUE_TYPES = ["Not reading / offline", "Reading looks wrong", "Physically damaged", "Other"];

export default function DevicesPage() {
  const { frame, mode, scenarioId, paused } = useSim();
  const serviceLeft = hoursUntilService(frame.genHours);
  const maxFlow = frame.penWater.length ? Math.max(...frame.penWater) : 0;
  const faultyPenIdx = frame.penWater.findIndex((v) => maxFlow > 0 && v < maxFlow * 0.85);
  const faultyReading: ReadingKey | null = faultyPenIdx >= 0 ? (`pen${faultyPenIdx + 1}` as ReadingKey) : null;

  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [detailsDevice, setDetailsDevice] = useState<DeviceDef | null>(null);
  const [issueDevice, setIssueDevice] = useState<(typeof DEVICES)[number] | null>(null);
  const [orderPart, setOrderPart] = useState<(typeof SPARE_PARTS)[number] | null>(null);
  const [techOpen, setTechOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [attentionOnly, setAttentionOnly] = useState(false);

  const addRequest = (r: Omit<ServiceRequest, "id" | "createdAt">) => {
    setRequests((prev) => [
      { ...r, id: `${Date.now()}-${prev.length}`, createdAt: new Date().toLocaleString("en-GB") },
      ...prev,
    ]);
    toast.success(`${r.kind} queued`, {
      description: "This demo keeps it on this page; no real service request is sent.",
    });
  };

  const needsAttention = DEVICES.filter((device) => isAttentionDevice(device, faultyReading, serviceLeft, frame)).length;
  const visibleDevices = DEVICES.filter((device) => {
    const matchesQuery = `${device.name} ${device.id} ${device.type}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesQuery && (!attentionOnly || isAttentionDevice(device, faultyReading, serviceLeft, frame));
  });

  return (
    <div className="space-y-3">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-dim">Operations / equipment</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-fg sm:text-2xl">Devices</h1>
          <p className="mt-1 max-w-2xl text-[12px] text-muted">
            Sensor readings, service status and local maintenance requests for this farm.
          </p>
        </div>
        <div role="group" className="flex flex-wrap items-center gap-2 text-[11px]" aria-label="Simulation status">
          <Badge role="status" aria-live="polite" variant={paused ? "secondary" : "outline"}>
            {paused ? "Simulation paused" : "Simulation running"}
          </Badge>
          <span className="rounded-full border border-line bg-panel-2 px-2.5 py-1 text-muted">
            {mode === "broodshift" ? "Broodshift" : "Typical"} · {scenarioId.replaceAll("_", " ")}
          </span>
        </div>
      </header>

      <Alert>
        <Info className="text-cool" aria-hidden="true" />
        <AlertDescription className="text-[11.5px] text-muted">
          <span className="font-medium text-fg">No real workflow behind this page.</span>{" "}
          Reporting an issue, ordering a part or requesting a technician only saves the request in this browser tab —
          nothing is sent to a service provider, and it&apos;s gone when you leave or reload.
        </AlertDescription>
      </Alert>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="pt-1">
            <div className="text-[11.5px] text-muted-foreground">Devices</div>
            <div className="font-mono text-xl font-semibold">{DEVICES.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-1">
            <div className="text-[11.5px] text-muted-foreground">Needs attention</div>
            <div className={`font-mono text-xl font-semibold ${needsAttention > 0 ? "text-heat" : ""}`}>{needsAttention}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-1">
            <div className="text-[11.5px] text-muted-foreground">Generator service</div>
            <div className={`font-mono text-xl font-semibold ${serviceLeft < 30 ? "text-heat" : ""}`}>
              {serviceLeft <= 0 ? "Due now" : `${serviceLeft.toFixed(0)}h left`}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-1 flex h-full items-end">
            <Dialog open={techOpen} onOpenChange={setTechOpen}>
              <DialogTrigger render={<Button size="sm" className="w-full" />}>
                <Wrench className="size-3.5" /> Request technician
              </DialogTrigger>
              <TechnicianDialogContent
                onSubmit={(note, urgency) => {
                  addRequest({ kind: "Technician visit", item: "General site visit", urgency, note });
                  setTechOpen(false);
                }}
              />
            </Dialog>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Device registry</CardTitle>
              <p className="mt-1 text-[11px] text-muted">Readings are derived from the current simulation frame.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative block min-w-0 sm:w-56">
                <span className="sr-only">Search devices</span>
                <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-dim" />
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search name, ID or type"
                  className="pl-8"
                />
              </label>
              <Button
                type="button"
                size="sm"
                variant={attentionOnly ? "default" : "outline"}
                aria-pressed={attentionOnly}
                onClick={() => setAttentionOnly((current) => !current)}
              >
                {attentionOnly ? "Showing attention" : "Needs attention"}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div
            role="region"
            aria-label="Device registry table; scroll horizontally for all columns"
            tabIndex={0}
            className="overflow-x-auto"
          >
            <Table className="min-w-[700px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Device</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Current reading</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleDevices.map((d) => {
                  const attention = isAttentionDevice(d, faultyReading, serviceLeft, frame);
                  return (
                    <TableRow key={d.id}>
                      <TableCell className="whitespace-normal">
                        <div className="font-medium text-fg">{d.name}</div>
                        <div className="font-mono text-[10.5px] text-dim">{d.id}</div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{d.type}</TableCell>
                      <TableCell className="font-mono">{reading(d.reading, frame)}</TableCell>
                      <TableCell>
                        {attention ? (
                          <Badge variant="destructive">
                            <AlertTriangle aria-hidden="true" className="size-3" /> Attention
                          </Badge>
                        ) : (
                          <Badge variant="secondary">
                            <CheckCircle2 aria-hidden="true" className="size-3" /> OK
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="sm" onClick={() => setDetailsDevice(d)}>
                            Details
                          </Button>
                          <Dialog open={issueDevice?.id === d.id} onOpenChange={(o) => setIssueDevice(o ? d : null)}>
                            <DialogTrigger render={<Button variant="outline" size="sm" />}>Report issue</DialogTrigger>
                            <IssueDialogContent
                              device={d}
                              onSubmit={(issueType, urgency, note) => {
                                addRequest({
                                  kind: "Issue report",
                                  item: `${d.name} (${d.id}) — ${issueType}`,
                                  urgency,
                                  note,
                                });
                                setIssueDevice(null);
                              }}
                            />
                          </Dialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {visibleDevices.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="py-8 text-center text-[12px] text-muted">
                      {DEVICES.length === 0
                        ? "No devices are registered for this site."
                        : "No devices match these filters. Clear the search or turn off the attention filter."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <p aria-live="polite" className="mt-2 text-[10.5px] text-dim">
            Showing {visibleDevices.length} of {DEVICES.length} devices
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Order a replacement part</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {SPARE_PARTS.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-lg border border-line bg-panel-2/40 p-2.5">
                <div>
                  <div className="text-[12.5px] font-medium text-fg">{p.name}</div>
                  <div className="text-[10.5px] text-dim">{p.fitsType}</div>
                </div>
                <Dialog open={orderPart?.id === p.id} onOpenChange={(o) => setOrderPart(o ? p : null)}>
                  <DialogTrigger render={<Button variant="outline" size="icon-sm" />}>
                    <PackagePlus aria-hidden="true" className="size-4" />
                    <span className="sr-only">Order {p.name}</span>
                  </DialogTrigger>
                  <OrderDialogContent
                    part={p}
                    onSubmit={(qty, urgency, note) => {
                      addRequest({ kind: "Part order", item: `${qty} × ${p.name}`, urgency, note });
                      setOrderPart(null);
                    }}
                  />
                </Dialog>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-muted">
            Orders are routed to your installer partner (retrofit kits, {`₦350k–600k`} per house — see Houses & setup
            under the business model on the landing page). Pricing for individual spares is confirmed by the partner.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Requests, this session</CardTitle>
        </CardHeader>
        <CardContent aria-live="polite">
          {requests.length === 0 ? (
            <p className="rounded-lg border border-dashed border-line px-3 py-4 text-[12px] text-muted">
              No requests yet. Report a device issue, order a part or request a technician to see it listed here.
            </p>
          ) : (
            <div
              role="region"
              aria-label="Maintenance requests table; scroll horizontally for all columns"
              tabIndex={0}
              className="overflow-x-auto"
            >
              <Table className="min-w-[640px]">
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Urgency</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {requests.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono text-[11px] text-dim">{r.createdAt}</TableCell>
                      <TableCell>{r.kind}</TableCell>
                      <TableCell className="whitespace-normal">
                        <div>{r.item}</div>
                        {r.note && <div className="text-[11px] text-muted-foreground">{r.note}</div>}
                      </TableCell>
                      <TableCell>
                        <Badge variant={r.urgency === "Urgent" ? "destructive" : "secondary"}>{r.urgency}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">Saved locally</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <p className="pb-4 text-center text-[11px] text-dim">
        Generator service is due every {GENERATOR_SERVICE_INTERVAL_HOURS} engine-hours.
      </p>

      <Dialog open={!!detailsDevice} onOpenChange={(o) => !o && setDetailsDevice(null)}>
        {detailsDevice && (
          <DeviceDetailsDialogContent
            device={detailsDevice}
            reading={reading(detailsDevice.reading, frame)}
            attention={isAttentionDevice(detailsDevice, faultyReading, serviceLeft, frame)}
            onReportIssue={() => {
              setIssueDevice(detailsDevice);
              setDetailsDevice(null);
            }}
          />
        )}
      </Dialog>
    </div>
  );
}

function DeviceDetailsDialogContent({
  device,
  reading,
  attention,
  onReportIssue,
}: {
  device: DeviceDef;
  reading: string;
  attention: boolean;
  onReportIssue: () => void;
}) {
  const calibrationLeft =
    device.calibrationDueDays && device.lastCalibrated ? device.calibrationDueDays - daysSince(device.lastCalibrated) : null;

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{device.name}</DialogTitle>
        <DialogDescription className="font-mono text-[11px]">{device.id}</DialogDescription>
      </DialogHeader>
      <div className="space-y-3">
        <p className="text-[12.5px] text-muted-foreground">{device.about}</p>
        <div className="grid grid-cols-2 gap-3 rounded-md border border-line bg-panel-2/40 p-3 text-[12.5px]">
          <div>
            <div className="text-[10.5px] text-dim">Type</div>
            <div className="text-fg">{device.type}</div>
          </div>
          <div>
            <div className="text-[10.5px] text-dim">Condition</div>
            <Badge variant={attention ? "destructive" : "secondary"} className="mt-0.5">
              {attention ? <AlertTriangle className="size-3" /> : <CheckCircle2 className="size-3" />}
              {attention ? "Attention" : "OK"}
            </Badge>
          </div>
          <div>
            <div className="text-[10.5px] text-dim">Current reading</div>
            <div className="font-mono text-fg">{reading}</div>
          </div>
          <div>
            <div className="text-[10.5px] text-dim">Installed</div>
            <div className="text-fg">{formatDate(device.installed)}</div>
          </div>
          {device.firmware && (
            <div>
              <div className="text-[10.5px] text-dim">Firmware</div>
              <div className="font-mono text-fg">{device.firmware}</div>
            </div>
          )}
          {device.lastCalibrated && (
            <div>
              <div className="text-[10.5px] text-dim">Last calibrated</div>
              <div className="text-fg">{formatDate(device.lastCalibrated)}</div>
            </div>
          )}
          {calibrationLeft !== null && (
            <div>
              <div className="text-[10.5px] text-dim">Calibration due</div>
              <div className={calibrationLeft < 14 ? "text-heat" : "text-fg"}>
                {calibrationLeft < 0 ? "overdue" : `in ${calibrationLeft} days`}
              </div>
            </div>
          )}
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onReportIssue}>
          Report an issue
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function IssueDialogContent({
  device,
  onSubmit,
}: {
  device: (typeof DEVICES)[number];
  onSubmit: (issueType: string, urgency: "Routine" | "Urgent", note: string) => void;
}) {
  const [issueType, setIssueType] = useState(ISSUE_TYPES[0]);
  const [urgency, setUrgency] = useState<"Routine" | "Urgent">("Routine");
  const [note, setNote] = useState("");

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Report an issue — {device.name}</DialogTitle>
        <DialogDescription>{device.id} · {device.type}</DialogDescription>
      </DialogHeader>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor={`issue-type-${device.id}`}>What&apos;s wrong</Label>
          <Select value={issueType} onValueChange={(v) => v && setIssueType(v)}>
            <SelectTrigger id={`issue-type-${device.id}`} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {ISSUE_TYPES.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`issue-urgency-${device.id}`}>Urgency</Label>
          <Select value={urgency} onValueChange={(v) => setUrgency(v as "Routine" | "Urgent")}>
            <SelectTrigger id={`issue-urgency-${device.id}`} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Routine">Routine</SelectItem>
              <SelectItem value="Urgent">Urgent — birds or power at risk</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`issue-note-${device.id}`}>Notes (optional)</Label>
          <Textarea id={`issue-note-${device.id}`} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Anything the technician should know…" />
        </div>
      </div>
      <DialogFooter>
        <Button onClick={() => onSubmit(issueType, urgency, note)}>Submit report</Button>
      </DialogFooter>
    </DialogContent>
  );
}

function OrderDialogContent({
  part,
  onSubmit,
}: {
  part: (typeof SPARE_PARTS)[number];
  onSubmit: (qty: number, urgency: "Routine" | "Urgent", note: string) => void;
}) {
  const [qty, setQty] = useState("1");
  const [urgency, setUrgency] = useState<"Routine" | "Urgent">("Routine");
  const [note, setNote] = useState("");

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Order — {part.name}</DialogTitle>
        <DialogDescription>Fits: {part.fitsType} devices</DialogDescription>
      </DialogHeader>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor={`part-quantity-${part.id}`}>Quantity</Label>
          <Select value={qty} onValueChange={(v) => v && setQty(v)}>
            <SelectTrigger id={`part-quantity-${part.id}`} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4].map((n) => (
                <SelectItem key={n} value={String(n)}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`part-urgency-${part.id}`}>Urgency</Label>
          <Select value={urgency} onValueChange={(v) => setUrgency(v as "Routine" | "Urgent")}>
            <SelectTrigger id={`part-urgency-${part.id}`} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Routine">Routine — next scheduled visit</SelectItem>
              <SelectItem value="Urgent">Urgent — ship ahead of schedule</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`part-note-${part.id}`}>Notes (optional)</Label>
          <Textarea id={`part-note-${part.id}`} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Delivery address, access notes…" />
        </div>
      </div>
      <DialogFooter>
        <Button onClick={() => onSubmit(Number(qty), urgency, note)}>Place order</Button>
      </DialogFooter>
    </DialogContent>
  );
}

function TechnicianDialogContent({
  onSubmit,
}: {
  onSubmit: (note: string, urgency: "Routine" | "Urgent") => void;
}) {
  const [urgency, setUrgency] = useState<"Routine" | "Urgent">("Routine");
  const [note, setNote] = useState("");

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Request a technician visit</DialogTitle>
        <DialogDescription>For anything not tied to one device — a general servicing or site visit.</DialogDescription>
      </DialogHeader>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="technician-urgency">Urgency</Label>
          <Select value={urgency} onValueChange={(v) => setUrgency(v as "Routine" | "Urgent")}>
            <SelectTrigger id="technician-urgency" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="Routine">Routine — next scheduled visit</SelectItem>
              <SelectItem value="Urgent">Urgent — within 24 hours</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="technician-note">What do you need done?</Label>
          <Textarea id="technician-note" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="E.g. generator service, pad descaling…" />
        </div>
      </div>
      <DialogFooter>
        <Button onClick={() => onSubmit(note, urgency)}>Submit request</Button>
      </DialogFooter>
    </DialogContent>
  );
}
