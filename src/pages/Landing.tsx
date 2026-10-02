import useEmblaCarousel from "embla-carousel-react"
import { motion } from "motion/react"
import { Link } from "react-router"
import { SplitHeading } from "@/components/SplitHeading"
import { ArrowRight } from "lucide-react"
import { StatusBadge } from "@/components/app/StatusBadge"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/db/store"
import { formatDate } from "@/lib/format"
import type { Role } from "@/lib/mock-data"
import { useLenis } from "@/lib/useLenis"
import { CoverImage } from "@/components/app/CoverImage"

const WHO_ARE_YOU: { role: Role; label: string; blurb: string }[] = [
  { role: "participant", label: "Participant", blurb: "Get matched into a team with the skills yours is missing." },
  { role: "organizer", label: "Organizer", blurb: "Start and run a hackathon — even where none exists yet." },
  { role: "recruiter", label: "Recruiter", blurb: "Browse verified talent across every event, not just your own." },
  { role: "investor", label: "Investor / Sponsor", blurb: "Discover events worth backing, anywhere." },
]

// The value chain in four steps — the full diagram lives on /about.
const HOW_IT_WORKS = [
  { step: "01", title: "Builders show up", body: "Students anywhere find events, get matched into balanced teams, and earn a verified track record." },
  { step: "02", title: "Anyone can organize", body: "A student in a city with no hackathon scene can run one, with a playbook, auto-grouping and a sponsor link." },
  { step: "03", title: "Recruiters hire on proof", body: "Talent is searchable across every event — by skill, city and how people actually placed." },
  { step: "04", title: "Sponsors back the long tail", body: "Investors discover events in tier-3/4/5 cities, sponsor in a tap, and see what it delivered." },
]

const fadeUp = {
  // Content is never hidden: if the reveal never fires (print, link previews,
  // full-page capture, reduced motion), the section is simply already in place.
  hidden: { opacity: 1, y: 16 },
  show: { opacity: 1, y: 0 },
}

// Full marketing page — see docs/Page Specs - Common.md. The first screen carries
// the pitch, the way in for each role and live numbers (ux-09); the headline uses a
// word-by-word reveal (SplitHeading) and later sections slide in on scroll.
export function Landing() {
  useLenis()
  const { events, participantProfiles } = useData()
  const underserved = events.filter((e) => e.isUnderservedRegion).length
  const featured = events.filter((e) => e.status === "registration-open").slice(0, 6)
  // Looping/cloning slides to fill space would violate the spec's "fewer than 3
  // events" scenario, so loop is only enabled once there are enough real slides.
  const [emblaRef] = useEmblaCarousel({ loop: featured.length >= 3, align: "start" })

  return (
    <div>
      <section className="mx-auto flex min-h-[78svh] max-w-4xl flex-col items-center justify-center gap-7 px-4 pt-16 pb-10 text-center">
        <SplitHeading text="Hyfe" className="text-6xl font-semibold tracking-tight sm:text-8xl" />
        <p className="text-muted-foreground max-w-xl text-lg text-balance sm:text-xl">
          One platform for hackathon builders, organizers, recruiters and sponsors — reaching the cities the walled
          networks don't.
        </p>
        <Button size="lg" className="h-11 px-6 text-base" asChild>
          <Link to="/start">Enter Hyfe</Link>
        </Button>
        <nav aria-label="Start as" className="flex flex-wrap justify-center gap-2">
          {WHO_ARE_YOU.map((tile) => (
            <Link
              key={tile.role}
              to={`/start?role=${tile.role}`}
              className="border-border hover:border-foreground/40 rounded-full border px-3.5 py-1.5 text-sm transition-colors pointer-coarse:py-2.5"
            >
              I'm {tile.role === "investor" ? "a sponsor" : `a${tile.role === "organizer" ? "n" : ""} ${tile.role}`}
            </Link>
          ))}
        </nav>
        <dl className="text-muted-foreground mt-4 flex flex-wrap justify-center gap-x-8 gap-y-2 text-sm">
          <div>
            <dt className="sr-only">Hackathons</dt>
            <dd>
              <span className="text-foreground font-semibold">{events.length}</span> hackathons
            </dd>
          </div>
          <div>
            <dt className="sr-only">In tier-3/4/5 cities</dt>
            <dd>
              <span className="text-foreground font-semibold">{underserved}</span> in tier-3/4/5 cities
            </dd>
          </div>
          <div>
            <dt className="sr-only">Builders</dt>
            <dd>
              <span className="text-foreground font-semibold">{participantProfiles.length}</span> builders
            </dd>
          </div>
        </dl>
      </section>

      <motion.section
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-80px" }}
        variants={fadeUp}
        transition={{ duration: 0.5 }}
        className="mx-auto max-w-5xl px-4 py-16"
      >
        <h2 className="mb-8 text-center text-sm font-medium tracking-wide text-muted-foreground uppercase">
          Who are you?
        </h2>
        <div className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {WHO_ARE_YOU.map((tile) => (
            <Link
              key={tile.role}
              to={`/start?role=${tile.role}`}
              className="group bg-background hover:bg-muted/50 flex flex-col gap-2 p-6 transition-colors active:translate-y-px"
            >
              <span className="flex items-center justify-between font-semibold">
                {tile.label}
                <ArrowRight className="size-4 opacity-0 transition-opacity group-hover:opacity-100" />
              </span>
              <span className="text-muted-foreground text-sm">{tile.blurb}</span>
            </Link>
          ))}
        </div>
      </motion.section>

      <motion.section
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-80px" }}
        variants={fadeUp}
        transition={{ duration: 0.5 }}
        className="mx-auto max-w-5xl px-4 py-16"
      >
        <div className="mb-10 flex items-end justify-between gap-4">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">How it works</h2>
          <Link to="/about" className="text-sm font-medium underline-offset-4 hover:underline">
            The full picture →
          </Link>
        </div>
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <li key={item.step} className="flex flex-col gap-2">
              <span className="text-primary-foreground bg-primary w-fit rounded px-1.5 font-mono text-xs font-semibold">
                {item.step}
              </span>
              <span className="font-semibold">{item.title}</span>
              <span className="text-muted-foreground text-sm">{item.body}</span>
            </li>
          ))}
        </ol>
      </motion.section>

      {featured.length > 0 && (
        <motion.section
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
          variants={fadeUp}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-5xl px-4 py-16"
        >
          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
              Open right now
            </h2>
            <Link to="/about" className="text-sm font-medium underline-offset-4 hover:underline">
              How it works
            </Link>
          </div>
          <div ref={emblaRef} className="overflow-hidden">
            <div className="flex gap-4">
              {featured.map((event) => (
                <Link
                  key={event.id}
                  to={`/events/${event.id}`}
                  className="min-w-0 flex-[0_0_80%] sm:flex-[0_0_45%] lg:flex-[0_0_30%]"
                >
                  <div className="border-border hover:border-foreground/30 flex h-full flex-col gap-3 overflow-hidden rounded-xl border transition-colors">
                    <CoverImage src={event.coverImage} className="h-32 w-full object-cover" />
                    <div className="flex flex-col gap-1 px-4 pb-4">
                      <span className="font-semibold">{event.title}</span>
                      <span className="text-muted-foreground text-sm">
                        {event.city} · {event.mode} · closes {formatDate(event.dates.regDeadline)}
                      </span>
                      <span className="mt-1 flex gap-2">
                        <StatusBadge status={event.status} />
                        {event.isUnderservedRegion && <span className="text-muted-foreground text-xs">Underserved region</span>}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </motion.section>
      )}

      <footer className="border-t border-border py-8 text-sm text-muted-foreground">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4">
          <span>Hyfe — Hackathon Lyfe</span>
          <span className="flex gap-4">
            <Link to="/about" className="hover:text-foreground">
              How it works
            </Link>
            <Link to="/start" className="hover:text-foreground">
              Enter Hyfe
            </Link>
          </span>
        </div>
      </footer>
    </div>
  )
}
