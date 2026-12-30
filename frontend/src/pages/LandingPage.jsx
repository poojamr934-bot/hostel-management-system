import { Link } from 'react-router-dom'

// Change this one line to rename the hostel everywhere on the page.
const HOSTEL_NAME = 'Hostel Management System'

const btn =
  'inline-flex items-center justify-center min-h-[48px] px-6 rounded-xl font-bold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300'
const btnSolid = `${btn} bg-blue-900 text-white hover:bg-blue-800`
const btnOutline = `${btn} border-2 border-blue-900 text-blue-900 hover:bg-blue-50`
const btnWhite = `${btn} bg-white text-blue-900 hover:bg-blue-50`
const btnGhost = `${btn} border-2 border-blue-300 text-white hover:bg-blue-800`

const problems = [
  {
    problem: 'Food was cooked for everyone, but only some ate.',
    detail: 'Nobody could say in advance who would eat, so extra food went to waste.',
    fix: 'Mark tiffin before 7:30 AM and dinner before 7:00 PM. Cancel any time until the deadline, and the warden sees exact counts.',
  },
  {
    problem: 'A leave letter missing one initial caused confusion.',
    detail: 'Handwritten letters lose details, get misread and leave students guessing about the answer.',
    fix: 'A form collects your name, dates, destination and reason. The status moves from pending to approved where you can see it.',
  },
  {
    problem: 'Notices on the board went unseen.',
    detail: 'Water cuts, events and deadlines were pinned up or passed on by word of mouth.',
    fix: 'Announcements and the daily menu appear on every dashboard, with pinned notices on top.',
  },
]

const steps = [
  {
    title: 'Register',
    text: 'Enter your name, roll number, room and course, then choose a username and password.',
  },
  {
    title: 'Wait for the warden',
    text: 'The warden checks your request and approves it. Wardens can also add students directly.',
  },
  {
    title: 'Use it every day',
    text: 'Mark meals, apply for leave and read announcements from your dashboard.',
  },
]

const studentFeatures = [
  'Mark and cancel meals before the deadline',
  'Apply for leave and track its status',
  'Tell the warden you are returning early',
  'Report an overstay with extra days and a reason',
  "See today's menu and pinned announcements",
  'Update your own contact details',
]

const wardenFeatures = [
  'Live count of students in the hostel and on leave',
  'Meal counts with the list of who is eating',
  'Approve or reject leave with remarks',
  'Review registration requests and add students',
  'Post daily menus and announcements',
  'Download leave and meal reports',
]

const faqs = [
  {
    q: 'Can I cancel my meal?',
    a: 'Yes, until the deadline: 7:30 AM for tiffin and 7:00 PM for dinner.',
  },
  {
    q: 'What if I cannot return when my leave ends?',
    a: 'Report it in the app with the extra days you need and a reason. The warden sees it straight away.',
  },
  {
    q: "Why can't I log in after registering?",
    a: 'The warden has to approve your request first. You can log in as soon as she does.',
  },
  {
    q: 'Can the warden add students without a request?',
    a: 'Yes. Wardens can add a student from their dashboard, and that student can log in right away.',
  },
]

function Check({ className = '' }) {
  return (
    <svg
      className={`mt-1 h-5 w-5 flex-none ${className}`}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 10.5l4 4 8-9" />
    </svg>
  )
}

function Heading({ title, sub, light = false }) {
  return (
    <div className="max-w-2xl">
      <h2
        className={`text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight ${
          light ? 'text-white' : 'text-slate-900'
        }`}
      >
        {title}
      </h2>
      {sub && (
        <p className={`mt-3 text-lg leading-relaxed ${light ? 'text-blue-100' : 'text-slate-600'}`}>
          {sub}
        </p>
      )}
    </div>
  )
}

export default function LandingPage() {
  return (
    <div
      id="top"
      className="min-h-screen bg-slate-50 text-slate-900"
      style={{ fontFamily: "'Plus Jakarta Sans', Inter, system-ui, sans-serif" }}
    >
      {/* ── Navbar ── */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3">
          <a href="#top" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-900">
              <svg
                className="h-5 w-5 text-white"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 11l9-8 9 8" />
                <path d="M5 10v10h5v-6h4v6h5V10" />
              </svg>
            </span>
            <span className="text-lg font-extrabold">{HOSTEL_NAME}</span>
          </a>
          <nav aria-label="Main" className="flex flex-wrap items-center gap-x-7 gap-y-2 font-medium">
            <a href="#how" className="hover:text-blue-900">How it works</a>
            <a href="#features" className="hover:text-blue-900">Features</a>
            <a href="#faq" className="hover:text-blue-900">FAQ</a>
            <Link to="/login" className={`${btnOutline} !min-h-[44px]`}>Log in</Link>
            <Link to="/signup" className={`${btnSolid} !min-h-[44px]`}>Register</Link>
          </nav>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="bg-blue-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-14 px-6 py-20">
          <div className="flex min-w-[280px] flex-1 basis-[440px] flex-col gap-6">
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Hostel life, without the paperwork.
            </h1>
            <p className="max-w-lg text-lg leading-relaxed text-blue-100">
              Mark your meals, ask for leave and read notices in one place. Wardens see who is in,
              who is eating and what needs approval at a glance.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/signup" className={btnWhite}>Register as student</Link>
              <Link to="/login" className={btnGhost}>Log in</Link>
            </div>
            <p className="text-sm text-blue-200">
              New student accounts are approved by the warden before first login.
            </p>
          </div>

          {/* Sample dashboard: decorative only */}
          <div
            aria-hidden="true"
            className="flex w-full max-w-[470px] flex-1 basis-[380px] flex-col gap-4 rounded-3xl bg-white p-6 text-slate-900 shadow-2xl"
          >
            <div>
              <p className="text-sm text-slate-600">Good morning, Ananya</p>
              <p className="text-xl font-extrabold">Today's meals</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 rounded-2xl border-2 border-blue-900 bg-blue-50 p-4">
                <span className="font-bold">Tiffin</span>
                <span className="text-sm text-slate-700">Marked. Cancel before 7:30 AM</span>
                <span className="mt-1.5 inline-flex min-h-[44px] items-center justify-center rounded-xl border-2 border-blue-900 bg-white text-sm font-bold text-blue-900">
                  Cancel
                </span>
              </div>
              <div className="flex flex-col gap-1.5 rounded-2xl border-2 border-slate-300 bg-white p-4">
                <span className="font-bold">Dinner</span>
                <span className="text-sm text-slate-700">Closes at 7:00 PM</span>
                <span className="mt-1.5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-blue-900 text-sm font-bold text-white">
                  Mark attendance
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-100 px-4 py-3">
              <div>
                <p className="text-sm font-bold">Leave to Jaipur</p>
                <p className="text-sm text-slate-600">12 Apr to 15 Apr</p>
              </div>
              <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-bold text-blue-900">
                Approved
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <span className="rounded-full bg-amber-100 px-3 py-1 font-bold text-amber-900">Pinned</span>
              <span>Water supply off on Saturday, 10 AM to 2 PM.</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Problems and fixes ── */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Heading
            title="Built from six years of hostel life"
            sub="Every feature answers something that went wrong, or went unseen, in a real hostel."
          />
          <div className="mt-10 hidden border-b border-slate-200 pb-3 text-sm font-bold text-slate-500 md:grid md:grid-cols-2 md:gap-10">
            <span>What went wrong</span>
            <span>What it does now</span>
          </div>
          <div className="divide-y divide-slate-200 md:border-t-0">
            {problems.map((p) => (
              <div key={p.problem} className="grid gap-4 py-8 md:grid-cols-2 md:gap-10">
                <div>
                  <h3 className="text-xl font-extrabold leading-snug">{p.problem}</h3>
                  <p className="mt-2 leading-relaxed text-slate-600">{p.detail}</p>
                </div>
                <p className="rounded-2xl bg-blue-50 p-5 leading-relaxed text-blue-950">{p.fix}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Heading title="Up and running in three steps" />
          <ol className="mt-10 grid gap-10 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="border-t-4 border-blue-900 pt-5">
                <span className="text-4xl font-extrabold text-blue-900">{i + 1}</span>
                <h3 className="mt-2 text-xl font-extrabold">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-slate-600">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Features by role ── */}
      <section id="features" className="scroll-mt-20 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <Heading title="One system, two dashboards" />
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            <div className="rounded-3xl bg-slate-100 p-8">
              <h3 className="text-2xl font-extrabold">For students</h3>
              <ul className="mt-6 flex flex-col gap-3">
                {studentFeatures.map((f) => (
                  <li key={f} className="flex gap-3 text-lg leading-snug">
                    <Check className="text-blue-900" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl bg-blue-900 p-8 text-white">
              <h3 className="text-2xl font-extrabold">For wardens</h3>
              <ul className="mt-6 flex flex-col gap-3">
                {wardenFeatures.map((f) => (
                  <li key={f} className="flex gap-3 text-lg leading-snug">
                    <Check className="text-amber-300" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="faq" className="scroll-mt-20">
        <div className="mx-auto max-w-3xl px-6 py-20">
          <Heading title="Quick answers" />
          <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
            {faqs.map((f) => (
              <details key={f.q} className="group py-1">
                <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300">
                  {f.q}
                  <span
                    aria-hidden="true"
                    className="text-2xl font-normal text-blue-900 group-open:hidden"
                  >
                    +
                  </span>
                  <span
                    aria-hidden="true"
                    className="hidden text-2xl font-normal text-blue-900 group-open:inline"
                  >
                    −
                  </span>
                </summary>
                <p className="pb-5 leading-relaxed text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Call to action ── */}
      <section className="bg-blue-900 text-white">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-5 px-6 py-20 text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Ready to leave the paper behind?
          </h2>
          <p className="text-lg leading-relaxed text-blue-100">
            Register in a minute, or log in if you already have an account.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/signup" className={btnWhite}>Register as student</Link>
            <Link to="/login" className={btnGhost}>Log in</Link>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="bg-slate-900 text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm leading-relaxed">
          <p className="max-w-xl">
            {HOSTEL_NAME}. Built by Pooja M R, Don Bosco Institute of Technology, during an
            internship at Rooman Technologies.
          </p>
          <div className="flex gap-5">
            <Link to="/login" className="underline hover:text-white">Log in</Link>
            <Link to="/signup" className="underline hover:text-white">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}