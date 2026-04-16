"use client";

import { motion } from "framer-motion";
import {
  Phone,
  Calendar,
  Shield,
  MessageSquare,
  ArrowRight,
  Clock,
  Users,
  BarChart3,
  Globe,
  HeartPulse,
  CheckCircle2,
  PhoneForwarded,
  BellRing,
  Settings,
  TrendingUp,
  ChevronDown,
  Stethoscope,
  Eye,
  Smile,
  Activity,
  Star,
  Zap,
  FileCheck,
} from "lucide-react";
import { useState } from "react";

/* ─── Constants ─── */
const BRAND = "Clina";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } },
};

const stagger = {
  visible: { transition: { staggerChildren: 0.08 } },
};

/* ─── Shared Components ─── */

function Section({
  children,
  className = "",
  id,
}: {
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`px-4 sm:px-8 lg:px-12 py-20 lg:py-28 ${className}`}>
      <div className="mx-auto max-w-[1280px]">{children}</div>
    </section>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-full bg-accent-blue-soft px-4 py-1.5 text-xs font-semibold tracking-wide text-accent-blue uppercase">
      {children}
    </span>
  );
}

function SectionHeading({
  children,
  sub,
}: {
  children: React.ReactNode;
  sub?: string;
}) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-primary leading-tight">
        {children}
      </h2>
      {sub && (
        <p className="mt-4 text-lg text-text-secondary leading-relaxed">{sub}</p>
      )}
    </div>
  );
}

/* ─── Nav ─── */
function Nav() {
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/40 backdrop-blur-xl border-b border-white/50">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between px-4 sm:px-8 lg:px-12 h-16">
        <a href="#" className="text-xl font-bold tracking-tight bg-gradient-to-r from-accent-blue to-accent-lavender bg-clip-text text-transparent">
          {BRAND}
        </a>
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-text-secondary">
          <a href="#features" className="hover:text-text-primary transition-colors">
            Features
          </a>
          <a href="#how-it-works" className="hover:text-text-primary transition-colors">
            How it works
          </a>
          <a href="#specialties" className="hover:text-text-primary transition-colors">
            Specialties
          </a>
          <a href="#pricing" className="hover:text-text-primary transition-colors">
            Pricing
          </a>
          <a href="#faq" className="hover:text-text-primary transition-colors">
            FAQ
          </a>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="#pricing"
            className="hidden sm:inline-flex items-center gap-2 rounded-xl bg-accent-blue px-5 py-2.5 text-sm font-medium text-white shadow-resting hover:bg-accent-blue/90 transition-colors"
          >
            Book a demo
          </a>
        </div>
      </div>
    </nav>
  );
}

/* ─── Hero ─── */
function Hero() {
  return (
    <Section className="pt-32 lg:pt-40 pb-12 lg:pb-20 bg-white/60 backdrop-blur-xl">
      <motion.div
        initial="hidden"
        animate="visible"
        variants={stagger}
        className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center"
      >
        {/* Left copy */}
        <motion.div variants={fadeUp}>
          <div className="inline-flex items-center gap-2 rounded-full bg-accent-mint-soft px-4 py-1.5 text-xs font-medium text-state-success mb-6">
            <span className="h-1.5 w-1.5 rounded-full bg-state-success animate-pulse" />
            Available 24/7, even when your front desk isn&apos;t
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight leading-[1.1] text-text-primary">
            Never miss a{" "}
            <span className="bg-gradient-to-r from-accent-blue to-accent-lavender bg-clip-text text-transparent">
              patient call
            </span>{" "}
            again
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-text-secondary leading-relaxed max-w-lg">
            {BRAND} is an AI receptionist that answers every call, books appointments,
            verifies insurance, and hands off to your team when it matters — so your
            clinic runs smoother around the clock.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <a
              href="#pricing"
              className="inline-flex items-center gap-2 rounded-xl bg-accent-blue px-7 py-3.5 text-base font-medium text-white shadow-raised hover:bg-accent-blue/90 transition-colors"
            >
              Book a demo
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#how-it-works"
              className="inline-flex items-center gap-2 rounded-xl bg-white/40 backdrop-blur-sm border border-white/50 px-7 py-3.5 text-base font-medium text-text-primary hover:bg-white/60 transition-colors"
            >
              See how it works
            </a>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-text-tertiary">
            <span className="flex items-center gap-1.5">
              <Shield className="h-4 w-4 text-accent-blue" /> HIPAA-conscious
            </span>
            <span className="flex items-center gap-1.5">
              <Globe className="h-4 w-4 text-accent-lavender" /> Multilingual
            </span>
            <span className="flex items-center gap-1.5">
              <PhoneForwarded className="h-4 w-4 text-accent-mint" /> Human handoff
            </span>
          </div>
        </motion.div>

        {/* Right — Dashboard mockup */}
        <motion.div variants={fadeUp} className="relative">
          <div className="rounded-3xl bg-white/40 backdrop-blur-xl shadow-floating p-6 border border-white/50">
            {/* Mock browser bar */}
            <div className="flex items-center gap-2 mb-5">
              <div className="h-3 w-3 rounded-full bg-neutral-300" />
              <div className="h-3 w-3 rounded-full bg-neutral-300" />
              <div className="h-3 w-3 rounded-full bg-neutral-300" />
              <div className="ml-3 h-6 flex-1 rounded-full bg-neutral-150" />
            </div>

            {/* Stat cards row */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="rounded-2xl bg-gradient-to-br from-accent-lavender-soft/60 via-white/50 to-accent-coral-soft/60 backdrop-blur-xl border border-white/40 p-5 shadow-resting">
                <p className="text-xs font-medium text-text-tertiary uppercase tracking-wider">
                  Calls today
                </p>
                <p className="mt-1 text-3xl font-bold text-text-primary">47</p>
                <p className="mt-1 text-xs text-state-success font-medium">
                  +12% from yesterday
                </p>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-accent-cyan-soft/60 via-white/50 to-accent-lavender-soft/60 backdrop-blur-xl border border-white/40 p-5 shadow-resting">
                <p className="text-xs font-medium text-text-tertiary uppercase tracking-wider">
                  Booked
                </p>
                <p className="mt-1 text-3xl font-bold text-text-primary">23</p>
                <p className="mt-1 text-xs text-state-success font-medium">
                  92% confirmation rate
                </p>
              </div>
            </div>

            {/* Call log mock */}
            <div className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-4 shadow-resting">
              <p className="text-sm font-semibold text-text-primary mb-3">
                Recent calls
              </p>
              {[
                {
                  name: "Sarah M.",
                  action: "Scheduled cleaning",
                  time: "2 min ago",
                  status: "Booked",
                },
                {
                  name: "James R.",
                  action: "Insurance question",
                  time: "8 min ago",
                  status: "Answered",
                },
                {
                  name: "Maria L.",
                  action: "Transferred to staff",
                  time: "14 min ago",
                  status: "Escalated",
                },
              ].map((call, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between py-2.5 ${
                    i < 2 ? "border-b border-neutral-100" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-neutral-150 flex items-center justify-center text-xs font-medium text-text-secondary">
                      {call.name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-text-primary">
                        {call.name}
                      </p>
                      <p className="text-xs text-text-tertiary">{call.action}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        call.status === "Booked"
                          ? "bg-accent-mint-soft text-state-success"
                          : call.status === "Answered"
                          ? "bg-accent-blue-soft text-accent-blue"
                          : "bg-accent-amber-soft text-accent-amber"
                      }`}
                    >
                      {call.status}
                    </span>
                    <p className="text-xs text-text-tertiary mt-0.5">{call.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Floating badge */}
          <div className="absolute -bottom-4 -left-4 rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 shadow-floating px-4 py-3 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-accent-mint-soft flex items-center justify-center">
              <Phone className="h-5 w-5 text-state-success" />
            </div>
            <div>
              <p className="text-sm font-semibold text-text-primary">Live now</p>
              <p className="text-xs text-text-tertiary">3 calls in progress</p>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </Section>
  );
}

/* ─── Social Proof ─── */
function SocialProof() {
  const proofs = [
    { icon: Clock, label: "24/7 coverage", color: "text-accent-blue" },
    { icon: Phone, label: "Zero missed calls", color: "text-accent-mint" },
    { icon: PhoneForwarded, label: "Human escalation", color: "text-accent-coral" },
    { icon: Globe, label: "English & Spanish", color: "text-accent-lavender" },
    { icon: BarChart3, label: "Admin dashboard", color: "text-accent-cyan" },
  ];
  return (
    <Section className="py-12 lg:py-16 bg-white/60 backdrop-blur-xl border-t border-white/50">
      <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
        {proofs.map(({ icon: Icon, label, color }) => (
          <div key={label} className="flex items-center gap-2 text-sm text-text-secondary">
            <Icon className={`h-4 w-4 ${color}`} />
            <span className="font-medium">{label}</span>
          </div>
        ))}
      </div>
    </Section>
  );
}

/* ─── Problem ─── */
function Problem() {
  const pains = [
    {
      stat: "30–40%",
      label: "of calls missed",
      desc: "Peak hours, lunch breaks, after-hours — patients call and no one picks up.",
      icon: Phone,
      bg: "bg-accent-coral-soft",
      fg: "text-accent-coral",
    },
    {
      stat: "75%",
      label: "never call back",
      desc: "Patients who reach voicemail rarely try again. That's revenue walking away.",
      icon: MessageSquare,
      bg: "bg-accent-amber-soft",
      fg: "text-accent-amber",
    },
    {
      stat: "$500–5K",
      label: "per lost patient",
      desc: "A single missed new-patient call can cost thousands in lifetime value.",
      icon: TrendingUp,
      bg: "bg-accent-orange-soft",
      fg: "text-accent-orange",
    },
    {
      stat: "14+ min",
      label: "per insurance call",
      desc: "Manual insurance verification eats staff time and delays patient care.",
      icon: FileCheck,
      bg: "bg-accent-lavender-soft",
      fg: "text-accent-lavender",
    },
  ];

  return (
    <Section id="problem" className="bg-surface-base">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={stagger}
      >
        <motion.div variants={fadeUp} className="text-center max-w-2xl mx-auto mb-14">
          <SectionLabel>The problem</SectionLabel>
          <h2 className="mt-4 text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
            Your front desk can&apos;t answer every call.{" "}
            <span className="text-text-secondary">Patients don&apos;t wait.</span>
          </h2>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {pains.map(({ stat, label, desc, icon: Icon, bg, fg }) => (
            <motion.div
              key={label}
              variants={fadeUp}
              className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-6 shadow-resting"
            >
              <div className={`h-10 w-10 rounded-full ${bg} flex items-center justify-center mb-4`}>
                <Icon className={`h-5 w-5 ${fg}`} />
              </div>
              <p className="text-3xl font-bold text-text-primary">{stat}</p>
              <p className="text-sm font-semibold text-text-primary mt-1">{label}</p>
              <p className="text-sm text-text-secondary mt-2 leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </Section>
  );
}

/* ─── Solution ─── */
function Solution() {
  const steps = [
    {
      num: "01",
      title: "Answers instantly",
      desc: "Every call is picked up within seconds. No hold music, no voicemail, no missed opportunity.",
      icon: Phone,
      color: "bg-accent-blue-soft",
      iconColor: "text-accent-blue",
    },
    {
      num: "02",
      title: "Handles the routine",
      desc: "Schedules appointments, answers FAQs, verifies insurance, sends confirmations — all in natural conversation.",
      icon: Calendar,
      color: "bg-accent-lavender-soft",
      iconColor: "text-accent-lavender",
    },
    {
      num: "03",
      title: "Escalates when needed",
      desc: "Clinical questions, emergencies, or a patient who asks for a person — transferred to your team with full context.",
      icon: PhoneForwarded,
      color: "bg-accent-mint-soft",
      iconColor: "text-accent-mint",
    },
  ];

  return (
    <Section className="bg-white/60 backdrop-blur-xl">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={stagger}
      >
        <motion.div variants={fadeUp} className="text-center max-w-2xl mx-auto mb-14">
          <SectionLabel>The solution</SectionLabel>
          <h2 className="mt-4 text-3xl sm:text-4xl font-semibold tracking-tight leading-tight">
            An AI receptionist that works{" "}
            <span className="bg-gradient-to-r from-accent-blue to-accent-lavender bg-clip-text text-transparent">
              the way your clinic does
            </span>
          </h2>
          <p className="mt-4 text-lg text-text-secondary">
            {BRAND} handles the calls your staff shouldn&apos;t have to. Your team
            focuses on patients in the room.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {steps.map(({ num, title, desc, icon: Icon, color, iconColor }) => (
            <motion.div
              key={num}
              variants={fadeUp}
              className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-8 shadow-resting"
            >
              <div className="flex items-center gap-3 mb-4">
                <div
                  className={`h-10 w-10 rounded-full ${color} flex items-center justify-center`}
                >
                  <Icon className={`h-5 w-5 ${iconColor}`} />
                </div>
                <span className="text-sm font-bold text-text-tertiary">{num}</span>
              </div>
              <h3 className="text-xl font-semibold text-text-primary">{title}</h3>
              <p className="mt-2 text-sm text-text-secondary leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </Section>
  );
}

/* ─── Features ─── */
function Features() {
  const features = [
    {
      icon: Phone,
      title: "24/7 call answering",
      desc: "Nights, weekends, lunch breaks — every call answered within seconds.",
      bg: "bg-accent-blue-soft",
      fg: "text-accent-blue",
    },
    {
      icon: Calendar,
      title: "Appointment scheduling",
      desc: "Books, reschedules, and cancels with real-time availability checks.",
      bg: "bg-accent-lavender-soft",
      fg: "text-accent-lavender",
    },
    {
      icon: FileCheck,
      title: "Insurance verification",
      desc: "Collects insurance details and confirms plan acceptance instantly.",
      bg: "bg-accent-mint-soft",
      fg: "text-accent-mint",
    },
    {
      icon: BellRing,
      title: "Reminders & follow-ups",
      desc: "Automated appointment reminders reduce no-shows by up to 40%.",
      bg: "bg-accent-orange-soft",
      fg: "text-accent-orange",
    },
    {
      icon: MessageSquare,
      title: "FAQ handling",
      desc: "Hours, directions, services, insurance — answered from your knowledge base.",
      bg: "bg-accent-cyan-soft",
      fg: "text-accent-cyan",
    },
    {
      icon: Globe,
      title: "Multilingual support",
      desc: "Full conversations in English and Spanish, with more languages coming.",
      bg: "bg-accent-coral-soft",
      fg: "text-accent-coral",
    },
    {
      icon: PhoneForwarded,
      title: "Human escalation",
      desc: "Transfers to staff on request, for clinical questions, or emergencies.",
      bg: "bg-accent-amber-soft",
      fg: "text-accent-amber",
    },
    {
      icon: BarChart3,
      title: "Admin dashboard",
      desc: "Call logs, transcripts, analytics, and real-time monitoring in one place.",
      bg: "bg-accent-blue-soft",
      fg: "text-accent-blue",
    },
    {
      icon: Settings,
      title: "Clinic configuration",
      desc: "Providers, hours, services, greeting, scheduling rules — all customizable.",
      bg: "bg-accent-lavender-soft",
      fg: "text-accent-lavender",
    },
  ];

  return (
    <Section id="features" className="bg-surface-base">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={stagger}
      >
        <motion.div variants={fadeUp} className="text-center max-w-2xl mx-auto mb-14">
          <SectionLabel>Features</SectionLabel>
          <SectionHeading sub="Everything your front desk handles — automated, accurate, and available around the clock.">
            Built for the way clinics actually work
          </SectionHeading>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map(({ icon: Icon, title, desc, bg, fg }) => (
            <motion.div
              key={title}
              variants={fadeUp}
              className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-6 shadow-resting hover:shadow-raised transition-shadow"
            >
              <div className={`h-10 w-10 rounded-full ${bg} flex items-center justify-center mb-4`}>
                <Icon className={`h-5 w-5 ${fg}`} />
              </div>
              <h3 className="text-base font-semibold text-text-primary">{title}</h3>
              <p className="mt-2 text-sm text-text-secondary leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </Section>
  );
}

/* ─── How It Works ─── */
function HowItWorks() {
  const steps = [
    {
      num: 1,
      title: "Patient calls your clinic",
      desc: "Your clinic number rings. Clina picks up within 2 rings — no hold queue, no voicemail.",
      icon: Phone,
      bg: "bg-accent-blue-soft",
      fg: "text-accent-blue",
    },
    {
      num: 2,
      title: "AI handles the conversation",
      desc: "Natural, multi-turn dialogue. Books appointments, answers questions, collects insurance info.",
      icon: MessageSquare,
      bg: "bg-accent-lavender-soft",
      fg: "text-accent-lavender",
    },
    {
      num: 3,
      title: "Actions happen automatically",
      desc: "Appointments are booked, confirmations are sent, and staff is notified — all in real time.",
      icon: Zap,
      bg: "bg-accent-mint-soft",
      fg: "text-accent-mint",
    },
    {
      num: 4,
      title: "Your team sees everything",
      desc: "Call logs, transcripts, analytics, and escalation alerts — right in your dashboard.",
      icon: BarChart3,
      bg: "bg-accent-cyan-soft",
      fg: "text-accent-cyan",
    },
  ];

  return (
    <Section id="how-it-works" className="bg-white/60 backdrop-blur-xl">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={stagger}
      >
        <motion.div variants={fadeUp} className="text-center max-w-2xl mx-auto mb-14">
          <SectionLabel>How it works</SectionLabel>
          <SectionHeading sub="From first ring to booked appointment — in under a minute.">
            Four steps. Zero missed calls.
          </SectionHeading>
        </motion.div>

        <div className="grid md:grid-cols-4 gap-6">
          {steps.map(({ num, title, desc, icon: Icon, bg, fg }) => (
            <motion.div key={num} variants={fadeUp} className="text-center">
              <div className={`mx-auto h-14 w-14 rounded-2xl ${bg} flex items-center justify-center mb-5`}>
                <Icon className={`h-6 w-6 ${fg}`} />
              </div>
              <div className="inline-flex items-center justify-center h-7 w-7 rounded-full bg-neutral-150 text-xs font-bold text-text-secondary mb-3">
                {num}
              </div>
              <h3 className="text-base font-semibold text-text-primary">{title}</h3>
              <p className="mt-2 text-sm text-text-secondary leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </Section>
  );
}

/* ─── Dashboard Showcase ─── */
function DashboardShowcase() {
  return (
    <Section className="bg-surface-base">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={stagger}
      >
        <motion.div variants={fadeUp} className="text-center max-w-2xl mx-auto mb-14">
          <SectionLabel>Dashboard</SectionLabel>
          <SectionHeading sub="Real-time visibility into every call, appointment, and interaction — designed for clinic teams, not analysts.">
            Your clinic&apos;s command center
          </SectionHeading>
        </motion.div>

        <motion.div
          variants={fadeUp}
          className="rounded-3xl bg-white/40 backdrop-blur-xl shadow-floating p-6 sm:p-8 border border-white/50"
        >
          {/* Top stat row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Active calls", value: "3", badge: "Live", badgeColor: "bg-accent-mint-soft text-state-success" },
              { label: "Calls today", value: "47", badge: "+12%", badgeColor: "bg-accent-blue-soft text-accent-blue" },
              { label: "Appointments booked", value: "23", badge: "92%", badgeColor: "bg-accent-lavender-soft text-accent-lavender" },
              { label: "Escalation rate", value: "8%", badge: "Low", badgeColor: "bg-accent-mint-soft text-state-success" },
            ].map(({ label, value, badge, badgeColor }) => (
              <div key={label} className="rounded-2xl bg-white/30 backdrop-blur-sm border border-white/40 p-5">
                <p className="text-xs font-medium text-text-tertiary uppercase tracking-wider">
                  {label}
                </p>
                <div className="flex items-end gap-2 mt-1">
                  <p className="text-3xl font-bold text-text-primary">{value}</p>
                  <span
                    className={`mb-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${badgeColor}`}
                  >
                    {badge}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Chart + sidebar mock */}
          <div className="grid lg:grid-cols-3 gap-4">
            {/* Chart area */}
            <div className="lg:col-span-2 rounded-2xl bg-white/30 backdrop-blur-sm border border-white/40 p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-semibold text-text-primary">
                  Call volume — last 7 days
                </p>
                <div className="flex gap-3 text-xs text-text-tertiary">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-accent-blue" /> Answered
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-accent-coral" /> Escalated
                  </span>
                </div>
              </div>
              {/* Chart placeholder */}
              <div className="h-48 flex items-end gap-2">
                {[40, 55, 38, 62, 48, 70, 47].map((h, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full flex flex-col gap-0.5">
                      <div
                        className="w-full rounded-t-md bg-accent-blue/80"
                        style={{ height: `${h * 2}px` }}
                      />
                      <div
                        className="w-full rounded-b-md bg-accent-coral/40"
                        style={{ height: `${Math.round(h * 0.12) * 2}px` }}
                      />
                    </div>
                    <span className="text-[10px] text-text-tertiary">
                      {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Side panels */}
            <div className="flex flex-col gap-4">
              <div className="rounded-2xl bg-white/30 backdrop-blur-sm border border-white/40 p-5 flex-1">
                <p className="text-sm font-semibold text-text-primary mb-3">
                  Top call reasons
                </p>
                {[
                  { reason: "Schedule appointment", pct: 42 },
                  { reason: "Insurance question", pct: 24 },
                  { reason: "Office hours / directions", pct: 18 },
                  { reason: "Cancel / reschedule", pct: 11 },
                ].map(({ reason, pct }) => (
                  <div key={reason} className="mb-3 last:mb-0">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-text-secondary">{reason}</span>
                      <span className="font-medium text-text-primary">{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-neutral-200">
                      <div
                        className="h-1.5 rounded-full bg-accent-blue"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl bg-gradient-to-br from-accent-lavender-soft/60 via-white/50 to-accent-cyan-soft/60 backdrop-blur-xl border border-white/40 p-5 shadow-resting">
                <p className="text-xs font-medium text-text-tertiary uppercase tracking-wider">
                  Resolution rate
                </p>
                <p className="text-4xl font-bold text-text-primary mt-1">92%</p>
                <p className="text-xs text-state-success font-medium mt-1">
                  Calls resolved without staff
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </Section>
  );
}

/* ─── Specialties ─── */
function Specialties() {
  const specs = [
    { icon: Smile, name: "Dental practices", desc: "Cleanings, exams, emergency visits — scheduled automatically.", bg: "bg-accent-cyan-soft", fg: "text-accent-cyan" },
    { icon: HeartPulse, name: "Primary care", desc: "Annual physicals, sick visits, lab follow-ups — routed efficiently.", bg: "bg-accent-coral-soft", fg: "text-accent-coral" },
    { icon: Activity, name: "Dermatology", desc: "Skin checks, cosmetic consults, follow-ups — booked with the right provider.", bg: "bg-accent-lavender-soft", fg: "text-accent-lavender" },
    { icon: Eye, name: "Ophthalmology", desc: "Eye exams, contact lens refills, post-op checks — handled seamlessly.", bg: "bg-accent-blue-soft", fg: "text-accent-blue" },
    { icon: Stethoscope, name: "Chiropractic", desc: "Adjustments, new patient intakes, recurring visits — all managed.", bg: "bg-accent-mint-soft", fg: "text-accent-mint" },
    { icon: Star, name: "Specialty clinics", desc: "Configurable for any practice type — your workflows, your rules.", bg: "bg-accent-orange-soft", fg: "text-accent-orange" },
  ];

  return (
    <Section id="specialties" className="bg-white/60 backdrop-blur-xl">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={stagger}
      >
        <motion.div variants={fadeUp} className="text-center max-w-2xl mx-auto mb-14">
          <SectionLabel>Specialties</SectionLabel>
          <SectionHeading sub="One platform, configured for your practice. From dental to dermatology — Clina adapts to your workflows.">
            Built for every type of clinic
          </SectionHeading>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {specs.map(({ icon: Icon, name, desc, bg, fg }) => (
            <motion.div
              key={name}
              variants={fadeUp}
              className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-6 shadow-resting hover:shadow-raised transition-shadow"
            >
              <div className={`h-10 w-10 rounded-full ${bg} flex items-center justify-center mb-4`}>
                <Icon className={`h-5 w-5 ${fg}`} />
              </div>
              <h3 className="text-base font-semibold text-text-primary">{name}</h3>
              <p className="mt-2 text-sm text-text-secondary leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </Section>
  );
}

/* ─── Trust / Compliance ─── */
function Trust() {
  const points = [
    {
      icon: Shield,
      title: "HIPAA-conscious architecture",
      desc: "Encrypted at rest and in transit. PHI redaction in logs. Role-based access controls.",
      bg: "bg-accent-blue-soft",
      fg: "text-accent-blue",
    },
    {
      icon: Users,
      title: "Human escalation built in",
      desc: "Clinical questions, emergencies, or patient preference — transferred to your team immediately.",
      bg: "bg-accent-mint-soft",
      fg: "text-state-success",
    },
    {
      icon: FileCheck,
      title: "Full audit trail",
      desc: "Every call, action, and data access is logged. Complete visibility for compliance reviews.",
      bg: "bg-accent-lavender-soft",
      fg: "text-accent-lavender",
    },
    {
      icon: Settings,
      title: "Admin controls",
      desc: "Staff roles, permissions, data retention, and clinic configuration — managed from the dashboard.",
      bg: "bg-accent-cyan-soft",
      fg: "text-accent-cyan",
    },
  ];

  return (
    <Section className="bg-surface-base">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={stagger}
      >
        <motion.div variants={fadeUp} className="text-center max-w-2xl mx-auto mb-14">
          <SectionLabel>Trust & compliance</SectionLabel>
          <SectionHeading sub="Built for healthcare workflows from day one. Not an afterthought.">
            Designed with compliance in mind
          </SectionHeading>
        </motion.div>

        <div className="grid sm:grid-cols-2 gap-5">
          {points.map(({ icon: Icon, title, desc, bg, fg }) => (
            <motion.div
              key={title}
              variants={fadeUp}
              className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-6 shadow-resting flex gap-5"
            >
              <div className={`h-11 w-11 shrink-0 rounded-full ${bg} flex items-center justify-center`}>
                <Icon className={`h-5 w-5 ${fg}`} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-text-primary">{title}</h3>
                <p className="mt-1 text-sm text-text-secondary leading-relaxed">{desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </Section>
  );
}

/* ─── ROI / Outcomes ─── */
function Outcomes() {
  const metrics = [
    { value: "0", label: "Missed calls", sub: "Every call answered, 24/7/365", color: "text-accent-mint" },
    { value: "40%", label: "Fewer no-shows", sub: "Automated reminders keep patients on schedule", color: "text-accent-blue" },
    { value: "85%+", label: "Calls resolved by AI", sub: "Staff handles only what needs a human", color: "text-accent-lavender" },
    { value: "< 1 min", label: "Average handle time", sub: "Patients get answers fast, not hold music", color: "text-accent-cyan" },
  ];

  return (
    <Section className="bg-white/60 backdrop-blur-xl">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={stagger}
      >
        <motion.div variants={fadeUp} className="text-center max-w-2xl mx-auto mb-14">
          <SectionLabel>Outcomes</SectionLabel>
          <SectionHeading sub="Better responsiveness, fewer missed opportunities, and a front desk that can focus on patients in the room.">
            What clinics see with {BRAND}
          </SectionHeading>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {metrics.map(({ value, label, sub, color }) => (
            <motion.div
              key={label}
              variants={fadeUp}
              className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-6 shadow-resting text-center"
            >
              <p className={`text-4xl font-bold ${color}`}>{value}</p>
              <p className="mt-2 text-sm font-semibold text-text-primary">{label}</p>
              <p className="mt-1 text-xs text-text-tertiary leading-relaxed">{sub}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </Section>
  );
}

/* ─── Pricing ─── */
function Pricing() {
  return (
    <Section id="pricing" className="bg-surface-base">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={stagger}
      >
        <motion.div variants={fadeUp} className="text-center max-w-2xl mx-auto mb-14">
          <SectionLabel>Pricing</SectionLabel>
          <SectionHeading sub="Simple pricing that scales with your practice. No per-minute charges. No surprise bills.">
            Start with a demo. Launch in days.
          </SectionHeading>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
          {/* Clinic plan */}
          <motion.div
            variants={fadeUp}
            className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-8 shadow-resting relative ring-2 ring-accent-blue/20"
          >
            <span className="absolute -top-3 left-8 bg-accent-blue text-white text-xs font-semibold px-3 py-1 rounded-full">
              Most popular
            </span>
            <h3 className="text-lg font-semibold text-text-primary">Clinic</h3>
            <p className="mt-1 text-sm text-text-secondary">
              For single-location practices
            </p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl font-bold text-text-primary">$299</span>
              <span className="text-sm text-text-tertiary">/month</span>
            </div>
            <ul className="mt-6 space-y-3">
              {[
                "Unlimited inbound calls",
                "Appointment scheduling",
                "Insurance verification",
                "Reminders & follow-ups",
                "Admin dashboard & analytics",
                "English & Spanish",
                "Human escalation",
                "Email & chat support",
              ].map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-text-secondary">
                  <CheckCircle2 className="h-4 w-4 text-state-success shrink-0 mt-0.5" />
                  {f}
                </li>
              ))}
            </ul>
            <a
              href="#"
              className="mt-8 block w-full rounded-xl bg-accent-blue py-3 text-center text-sm font-medium text-white hover:bg-accent-blue/90 transition-colors"
            >
              Book a demo
            </a>
          </motion.div>

          {/* Enterprise plan */}
          <motion.div
            variants={fadeUp}
            className="rounded-2xl bg-white/40 backdrop-blur-xl border border-white/50 p-8 shadow-resting"
          >
            <h3 className="text-lg font-semibold text-text-primary">Enterprise</h3>
            <p className="mt-1 text-sm text-text-secondary">
              For multi-location practices and DSOs
            </p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl font-bold text-text-primary">Custom</span>
            </div>
            <ul className="mt-6 space-y-3">
              {[
                "Everything in Clinic",
                "Multi-location support",
                "PMS / EHR integrations",
                "Custom scheduling rules",
                "Priority support & onboarding",
                "SSO / SAML",
                "SLA & uptime guarantees",
                "Dedicated account manager",
              ].map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm text-text-secondary">
                  <CheckCircle2 className="h-4 w-4 text-state-success shrink-0 mt-0.5" />
                  {f}
                </li>
              ))}
            </ul>
            <a
              href="#"
              className="mt-8 block w-full rounded-xl bg-white/40 backdrop-blur-sm border border-white/50 py-3 text-center text-sm font-medium text-text-primary hover:bg-white/60 transition-colors"
            >
              Contact sales
            </a>
          </motion.div>
        </div>
      </motion.div>
    </Section>
  );
}

/* ─── FAQ ─── */
function FAQ() {
  const faqs = [
    {
      q: "Can it transfer to a real staff member?",
      a: "Yes. If a patient asks for a person, or if the conversation involves clinical questions or emergencies, Clina transfers immediately — with full context passed to your team.",
    },
    {
      q: "Can it actually schedule appointments?",
      a: "Yes. Clina connects to your scheduling system, checks real-time availability, and books, reschedules, or cancels appointments directly during the call.",
    },
    {
      q: "Does it work after hours?",
      a: "Absolutely. Clina operates 24/7/365 — nights, weekends, holidays, and lunch breaks. Patients always reach someone.",
    },
    {
      q: "Can it speak Spanish?",
      a: "Yes. Clina supports full conversations in English and Spanish, with additional languages on the roadmap.",
    },
    {
      q: "How does it handle emergencies?",
      a: "Clina detects emergency keywords, provides 911 guidance, and immediately transfers to your staff or emergency services.",
    },
    {
      q: "Can it support multiple clinic locations?",
      a: "Yes. Each location gets its own configuration — providers, hours, scheduling rules, greeting, and knowledge base.",
    },
    {
      q: "How does it fit into healthcare workflows?",
      a: "Clina is built with HIPAA-conscious architecture, encrypted data handling, audit logging, and role-based access. It's designed for healthcare from the ground up.",
    },
    {
      q: "What does setup look like?",
      a: "We handle onboarding for you. Typical setup takes 3–5 business days — we configure your providers, hours, FAQ, and scheduling rules, then run test calls before going live.",
    },
  ];

  const [open, setOpen] = useState<number | null>(null);

  return (
    <Section id="faq" className="bg-white/60 backdrop-blur-xl">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={stagger}
      >
        <motion.div variants={fadeUp} className="text-center max-w-2xl mx-auto mb-14">
          <SectionLabel>FAQ</SectionLabel>
          <SectionHeading>Common questions</SectionHeading>
        </motion.div>

        <motion.div variants={fadeUp} className="max-w-2xl mx-auto">
          {faqs.map(({ q, a }, i) => (
            <div key={i} className="border-b border-neutral-100 last:border-b-0">
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="w-full flex items-center justify-between py-5 text-left"
              >
                <span className="text-base font-medium text-text-primary pr-4">{q}</span>
                <ChevronDown
                  className={`h-5 w-5 text-text-tertiary shrink-0 transition-transform ${
                    open === i ? "rotate-180" : ""
                  }`}
                />
              </button>
              <div
                className={`overflow-hidden transition-all ${
                  open === i ? "max-h-48 pb-5" : "max-h-0"
                }`}
              >
                <p className="text-sm text-text-secondary leading-relaxed">{a}</p>
              </div>
            </div>
          ))}
        </motion.div>
      </motion.div>
    </Section>
  );
}

/* ─── Final CTA ─── */
function FinalCTA() {
  return (
    <Section className="bg-surface-base">
      <motion.div
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        variants={fadeUp}
        className="rounded-3xl bg-gradient-to-br from-accent-lavender-soft/60 via-white/50 to-accent-cyan-soft/60 backdrop-blur-xl border border-white/40 p-12 sm:p-16 shadow-raised text-center"
      >
        <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-text-primary leading-tight">
          Stop missing patient calls.
          <br />
          <span className="text-text-secondary">Start with {BRAND} today.</span>
        </h2>
        <p className="mt-4 text-lg text-text-secondary max-w-lg mx-auto">
          Book a 15-minute demo and see how {BRAND} fits your clinic —
          setup takes days, not months.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <a
            href="#"
            className="inline-flex items-center gap-2 rounded-xl bg-accent-blue px-8 py-3.5 text-base font-medium text-white shadow-raised hover:bg-accent-blue/90 transition-colors"
          >
            Book a demo
            <ArrowRight className="h-4 w-4" />
          </a>
          <a
            href="#"
            className="inline-flex items-center gap-2 rounded-xl bg-white/40 backdrop-blur-sm border border-white/50 px-8 py-3.5 text-base font-medium text-text-primary shadow-resting hover:bg-white/60 transition-colors"
          >
            Contact sales
          </a>
        </div>
      </motion.div>
    </Section>
  );
}

/* ─── Footer ─── */
function Footer() {
  return (
    <footer className="px-4 sm:px-8 lg:px-12 py-12 bg-white/60 backdrop-blur-xl border-t border-white/50">
      <div className="mx-auto max-w-[1280px] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <p className="text-lg font-bold bg-gradient-to-r from-accent-blue to-accent-lavender bg-clip-text text-transparent">{BRAND}</p>
          <p className="text-sm text-text-tertiary mt-0.5">
            AI receptionist for healthcare clinics
          </p>
        </div>
        <div className="flex items-center gap-6 text-sm text-text-secondary">
          <a href="#" className="hover:text-text-primary transition-colors">
            Privacy
          </a>
          <a href="#" className="hover:text-text-primary transition-colors">
            Terms
          </a>
          <a href="#" className="hover:text-text-primary transition-colors">
            Contact
          </a>
        </div>
        <p className="text-xs text-text-tertiary">
          &copy; {new Date().getFullYear()} {BRAND}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

/* ─── Page ─── */
export default function LandingPage() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <SocialProof />
        <Problem />
        <Solution />
        <Features />
        <HowItWorks />
        <DashboardShowcase />
        <Specialties />
        <Trust />
        <Outcomes />
        <Pricing />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
