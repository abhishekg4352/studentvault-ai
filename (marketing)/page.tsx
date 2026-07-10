"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  BookOpen,
  Calculator,
  CalendarCheck,
  FileStack,
  FolderLock,
  Sparkles,
  Shield,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const features = [
  {
    icon: FolderLock,
    title: "Resource Vault",
    description: "Upload and organize notes, PDFs, and study materials in one secure place.",
  },
  {
    icon: FileStack,
    title: "Previous Papers Hub",
    description: "Browse and share past exam papers by subject, course, and semester.",
  },
  {
    icon: CalendarCheck,
    title: "Attendance Calculator",
    description: "Track classes attended and know exactly how many you can miss safely.",
  },
  {
    icon: Calculator,
    title: "GPA Calculator",
    description: "Calculate semester and cumulative GPA with multiple grading scales.",
  },
  {
    icon: Sparkles,
    title: "AI-Powered Study",
    description: "Coming soon: semantic search, flashcards, and exam prep from your vault.",
  },
  {
    icon: Shield,
    title: "Secure & Private",
    description: "Your documents are protected with enterprise-grade encryption via Supabase.",
  },
];

const stats = [
  { value: "10K+", label: "Documents stored" },
  { value: "500+", label: "Past papers shared" },
  { value: "99.9%", label: "Uptime" },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 border-b bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Logo />
          <nav className="hidden items-center gap-6 md:flex">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground">
              Features
            </a>
            <a href="#tools" className="text-sm text-muted-foreground hover:text-foreground">
              Tools
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden px-6 py-24 md:py-32">
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-primary/5 via-background to-background" />
          <div className="mx-auto max-w-4xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background px-4 py-1.5 text-sm">
                <Zap className="h-4 w-4 text-primary" />
                Built for students, by students
              </div>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl">
                Your study life,{" "}
                <span className="bg-gradient-to-r from-primary to-blue-400 bg-clip-text text-transparent">
                  organized
                </span>
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
                StudentVault AI combines a secure document vault with essential academic tools —
                previous papers, attendance tracking, and GPA calculation — all in one place.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Button size="lg" asChild>
                  <Link href="/signup">Start for free</Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/login">Sign in</Link>
                </Button>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="border-y bg-muted/30 px-6 py-12">
          <div className="mx-auto grid max-w-4xl grid-cols-3 gap-8 text-center">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="text-3xl font-bold text-primary">{stat.value}</div>
                <div className="text-sm text-muted-foreground">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </section>

        <section id="features" className="px-6 py-24">
          <div className="mx-auto max-w-6xl">
            <div className="mb-16 text-center">
              <h2 className="text-3xl font-bold tracking-tight">Everything you need to excel</h2>
              <p className="mt-4 text-muted-foreground">
                Phase 1 features designed for the modern student workflow
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="h-full transition-shadow hover:shadow-md">
                    <CardHeader>
                      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                        <feature.icon className="h-5 w-5 text-primary" />
                      </div>
                      <CardTitle className="text-lg">{feature.title}</CardTitle>
                      <CardDescription>{feature.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section id="tools" className="bg-muted/30 px-6 py-24">
          <div className="mx-auto max-w-4xl text-center">
            <BookOpen className="mx-auto h-12 w-12 text-primary" />
            <h2 className="mt-6 text-3xl font-bold tracking-tight">Ready to get organized?</h2>
            <p className="mt-4 text-muted-foreground">
              Join StudentVault AI and take control of your academic journey today.
            </p>
            <Button size="lg" className="mt-8" asChild>
              <Link href="/signup">Create free account</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 md:flex-row">
          <Logo className="text-sm" />
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} StudentVault AI. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
