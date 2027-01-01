import Image from "next/image";
import Link from "next/link";
import { CodeBlock } from "@/components/catalog/code-block";
import { components } from "@/registry";
import { getAgentPrompt } from "@/registry/agent-prompt";
import logo from "./bubble-ui-logo.png";

export default function Home() {
  return (
    <div className="mx-auto max-w-6xl">
      <h1>
        <Image
          src={logo}
          alt="Bubble UI"
          preload
          sizes="(min-width: 32rem) 28rem, 90vw"
          className="mx-auto h-auto w-full max-w-md"
        />
      </h1>
      <section aria-labelledby="agent-prompt" className="mt-12">
        <h2 id="agent-prompt" className="text-2xl font-semibold">
          Use BUI with your coding agent
        </h2>
        <p className="mt-2 mb-5 max-w-prose text-muted">
          Copy this prompt and give it to your agent. It explains how to add BUI
          components to your project.
        </p>
        <CodeBlock label="Agent prompt" code={getAgentPrompt()} prose />
      </section>
      <h2 className="mt-12 text-2xl font-semibold">Components</h2>
      <p className="mt-2 max-w-prose text-muted">
        Preview a component, read its code, and download the file into your
        project.
      </p>
      <ul className="mt-10 border-t border-line">
        {components.map((component) => (
          <li key={component.slug} className="border-b border-line">
            <Link
              href={`/components/${component.slug}`}
              prefetch
              className="group grid gap-1 py-5 sm:grid-cols-[14rem_1fr_auto] sm:items-baseline sm:gap-6"
            >
              <span className="text-lg font-semibold group-hover:text-accent-text">
                {component.name}
              </span>
              <span className="text-muted">{component.description}</span>
              <span className="text-sm text-muted">{component.category}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
