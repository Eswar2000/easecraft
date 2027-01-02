import type { Metadata } from "next";

import { SiteHeader } from "../site-header";
import { PlaygroundWorkbench } from "./playground-workbench";
import { StyleContract } from "./style-contract";

export const metadata: Metadata = {
  title: "Motion Playground | Easecraft",
  description: "Tune accessible Easecraft motion and generate validated React code.",
};

export default function PlaygroundPage() {
  return (
    <div className="site-shell">
      <SiteHeader page="playground" />

      <main className="playground-main">
        <section className="explorer-heading" aria-labelledby="playground-title">
          <div>
            <p className="eyebrow">Playground / Version 01</p>
            <h1 id="playground-title">Motion workbench</h1>
          </div>
          <p className="heading-note">Tune real components. Generate only validated React.</p>
        </section>

        <PlaygroundWorkbench />
        <StyleContract />
      </main>
    </div>
  );
}
