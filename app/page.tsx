import Link from "next/link";
import { site } from "@/lib/site";
import { repo, starLabel } from "@/lib/repo";
import { InstallPicker } from "@/components/InstallPicker";
import { ReplayDemo } from "@/components/ReplayDemo";
import { BenchBars } from "@/components/BenchBars";
import { XibeLogo } from "@/components/XibeLogo";
import bench from "@/lib/bench.generated.json";

const us = bench.tools.find((t) => t.id === "xibe")!;

export default function Home() {
  return (
    <div className="home">
      <header className="home-head">
        <div className="home-logo"><XibeLogo /></div>
        <p className="home-say">pronounced X-I-B-E</p>
        <h1>An <Link href="/agent-harness/">agent harness</Link> for your terminal.</h1>
        <p>
          <span className="nobr">Ready to type in {Math.round(us.readyMs.median)} ms, {Math.round(us.idleRssMB)} MB idle.</span>{" "}
          <span className="nobr">One small binary, any model.</span>
        </p>
      </header>

      <figure className="home-demo">
        <ReplayDemo />
        <figcaption>a real xibe session, replayed from the terminal</figcaption>
      </figure>

      <section className="home-info" aria-label="Install">
        <dl className="home-facts">
          <dt>install</dt>
          <dd className="home-install">
            <InstallPicker />
          </dd>
        </dl>
      </section>

      <section className="home-bench" aria-label="Benchmarks">
        <BenchBars metrics={["ready", "rss"]} compare />
      </section>

      <section className="home-info">
        <dl className="home-facts">
          <dt>sandbox</dt><dd>kernel-enforced by claybin; <code className="c-path">~/.ssh</code>, <code className="c-path">~/.aws</code>, <code className="c-path">.env</code> masked</dd>
          <dt>models</dt><dd>switch live: <kbd>^P</kbd> provider, <kbd>^/</kbd> model</dd>
          <dt>editors</dt><dd>Zed and JetBrains over <code className="c-sym">ACP</code>; <code className="c-sym">MCP</code> both ways</dd>
          <dt>air-gap</dt><dd><code className="c-cmd">xibe airgap user@host</code> over SSH</dd>
          <dt>memory</dt><dd>threads, checkpoints, subagents, local retrieval</dd>
        </dl>
      </section>

      <nav className="home-links" aria-label="More">
        <Link href="/docs/">docs</Link>
        <Link href="/docs/quick-start/">quick start</Link>
        <Link href="/docs/providers/">providers</Link>
        <Link href="/compare/">compare</Link>
        <a href={repo.url} target="_blank" rel="noreferrer">github <span>{starLabel}</span></a>
        <a href={site.discord} target="_blank" rel="noopener noreferrer">discord</a>
        <Link href="/blog/">blog</Link>
        <Link href="/guides/">guides</Link>
        <Link href="/changelog/">changelog</Link>
        <span className="home-license">
          MIT · <Link href="/license/">license</Link> · <Link href="/security/">security</Link> ·{" "}
          <Link href="/acknowledgements/">acknowledgements</Link> · <Link href="/code-of-conduct/">code of conduct</Link>
        </span>
      </nav>
    </div>
  );
}
