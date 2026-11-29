import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SimProvider } from "@/lib/sim/SimContext";
import ReportPage from "./ReportPage";

test("ReportPage renders the printable comparison for the default owner view", () => {
  const html = renderToStaticMarkup(
    <SimProvider>
      <ReportPage />
    </SimProvider>,
  );
  assert.match(html, /daily simulation report/i);
  assert.match(html, /Diesel burned/);
});
