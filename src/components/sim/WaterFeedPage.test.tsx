import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SimProvider } from "@/lib/sim/SimContext";
import WaterFeedPage from "./WaterFeedPage";

test("WaterFeedPage renders without crashing", () => {
  const html = renderToStaticMarkup(
    <SimProvider>
      <WaterFeedPage />
    </SimProvider>,
  );
  assert.match(html, /Water|Feed/);
});
