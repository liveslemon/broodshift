import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SimProvider } from "@/lib/sim/SimContext";
import PowerPage from "./PowerPage";

test("PowerPage renders without crashing", () => {
  const html = renderToStaticMarkup(
    <SimProvider>
      <PowerPage />
    </SimProvider>,
  );
  assert.match(html, /Power|Generator|Battery/i);
});
