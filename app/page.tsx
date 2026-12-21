
import Link from "next/link";
import { Suspense } from "react";
import FeaturedProjects from "./components/FeaturedProjects";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 px-6 pt-4 pb-20 text-white">
      {/* Hero Section */}
      <section className="relative mx-auto max-w-6xl overflow-hidden px-4 py-12 text-center sm:py-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-24 -z-10 h-72 w-72 -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl"
        />

        <div className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/80 px-4 py-2 text-sm font-medium text-slate-300">
          <span className="h-2 w-2 rounded-full bg-blue-400" />
          Ready-made software solutions
        </div>

        <h1 className="mt-8 text-5xl font-extrabold leading-tight tracking-tight sm:text-7xl">
          Build with confidence.
          <span className="block bg-linear-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            Launch faster.
          </span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-400 sm:text-xl">
          Explore original ready-made full-stack software,
          purchase source code, and deploy your next digital
          product with confidence.
        </p>

        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
          <Link
            href="/projects"
            className="rounded-xl bg-blue-500 px-8 py-4 text-base font-bold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-400"
          >
            Explore Projects →
          </Link>

          <a
            href="#about"
            className="rounded-xl border border-slate-700 px-8 py-4 text-base font-semibold text-slate-200 transition hover:border-slate-500 hover:bg-slate-900"
          >
            Discover And4Web
          </a>
        </div>

        <p className="mt-6 text-sm text-slate-500">
          Original source code · Practical solutions · Developer-focused
        </p>
      </section>

      {/* Featured Projects */}
      <Suspense
        fallback={
          <section
            id="projects"
            className="mx-auto max-w-6xl px-4 pb-24"
          >
            <div className="mb-10">
              <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
                Our software collection
              </p>

              <h2 className="mt-3 text-3xl font-bold sm:text-4xl">
                Featured Projects
              </h2>
            </div>

            <p className="text-slate-400" role="status">
              Loading featured projects...
            </p>
          </section>
        }
      >
        <FeaturedProjects />
      </Suspense>

      {/* Custom Development Section */}
      <section
        id="custom-development"
        className="mx-auto max-w-6xl px-4 py-16 sm:py-20"
      >
        <div className="relative overflow-hidden rounded-3xl border border-blue-500/20 bg-linear-to-br from-slate-900 via-slate-900 to-blue-950/60 px-6 py-14 text-center sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl"
          />

          <div className="relative mx-auto max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
              Custom Development Services
            </p>

            <h2 className="mt-5 text-3xl font-extrabold leading-tight sm:text-5xl">
              Have a unique idea?
              <span className="mt-2 block bg-linear-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Let&apos;s build it together.
              </span>
            </h2>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-400 sm:text-lg">
              Beyond ready-made software, I also take on custom
              development projects. Whether you need a business
              website, an e-commerce platform, an admin dashboard,
              or a complete full-stack application, I can help turn
              your requirements into a working solution.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {[
                "Full-stack web applications",
                "Custom dashboards",
                "E-commerce solutions",
                "API integrations",
                "Deployment assistance",
              ].map((service) => (
                <span
                  key={service}
                  className="rounded-full border border-slate-700 bg-slate-950/50 px-4 py-2 text-sm text-slate-300"
                >
                  {service}
                </span>
              ))}
            </div>

            <div className="mt-10 flex justify-center">
              <Link
                href="/contact?type=custom-project"
                className="rounded-xl bg-blue-500 px-8 py-4 font-bold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-400"
              >
                Discuss your project →
              </Link>
            </div>

            <p className="mt-6 text-xs leading-6 text-slate-500">
              Project scope, pricing and terms are finalized
              before a formal development contract is prepared.
            </p>
          </div>
        </div>
      </section>

      {/* About And4Web */}
      <section
        id="about"
        className="mx-auto max-w-6xl px-4 py-20"
      >
        <div className="rounded-3xl border border-slate-800 bg-slate-900/60 px-6 py-12 text-center sm:px-12">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            About And4Web
          </p>

          <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
            Technology solutions for ideas that move forward.
          </h2>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-slate-400">
            And4Web is a software brand operated by
            Divine Flame IT Solutions. The business develops
            and offers its own original ready-made software
            and full-stack source-code projects for developers,
            entrepreneurs, and businesses.
          </p>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-slate-400">
            Customers can purchase source code and deploy
            projects independently on their own hosting
            infrastructure, or request an additional
            deployment service.
          </p>

          <Link
            href="/about"
            className="mt-8 inline-flex rounded-xl bg-blue-500 px-6 py-3 font-semibold text-white transition hover:bg-blue-400"
          >
            Learn About Our Business →
          </Link>
        </div>
      </section>
    </main>
  );
}
