import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SimProvider } from "@/lib/sim/SimContext";
import SettingsPage from "./SettingsPage";

test("SettingsPage renders business assumptions and export controls without crashing", () => {
  const html = renderToStaticMarkup(
    <SimProvider>
      <SettingsPage />
    </SimProvider>,
  );
  assert.match(html, /Business assumptions/);
  assert.match(html, /Data export/);
});
