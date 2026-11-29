import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SimProvider } from "@/lib/sim/SimContext";
import DevicesPage from "./DevicesPage";

test("DevicesPage renders the device registry without crashing", () => {
  const html = renderToStaticMarkup(
    <SimProvider>
      <DevicesPage />
    </SimProvider>,
  );
  assert.match(html, /Devices/);
  assert.match(html, /No real workflow behind this page/);
});
