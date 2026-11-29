import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SimProvider } from "@/lib/sim/SimContext";
import AlertsPage from "./AlertsPage";

test("AlertsPage renders the event log without crashing", () => {
  const html = renderToStaticMarkup(
    <SimProvider>
      <AlertsPage />
    </SimProvider>,
  );
  assert.match(html, /Alerts|event/i);
});
