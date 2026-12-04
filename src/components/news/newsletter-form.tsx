"use client";

import * as React from "react";
import { Mail, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export function NewsletterForm() {
  const { pushToast } = useToast();
  const [email, setEmail] = React.useState("");
  const [cadence, setCadence] = React.useState<"DAILY" | "WEEKLY" | "BOTH">("DAILY");
  const [submitting, setSubmitting] = React.useState(false);
  const [doneMessage, setDoneMessage] = React.useState<string | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setDoneMessage(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, cadence }),
      });
      const json = (await res.json()) as {
        message?: string;
        error?: { message: string };
      };
      if (!res.ok) {
        const msg = json.error?.message ?? "Subscription failed. Check your email.";
        setErrorMessage(msg);
        pushToast({ title: "Subscription error", description: msg, variant: "error" });
      } else {
        const msg = json.message ?? "Subscribed to REDDEx Pulse briefings.";
        setDoneMessage(msg);
        setEmail("");
        pushToast({ title: "Briefing subscription active", description: msg, variant: "success" });
      }
    } catch {
      setErrorMessage("Network error while subscribing. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="newsletter-heading"
      className="rounded-[3px] border border-[#243240] bg-[#0E1318] p-6 sm:p-8"
    >
      <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6 space-y-2">
          <div className="inline-flex items-center gap-2 font-mono text-xs text-[#B6FF56]">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>INTELLIGENCE DISPATCH</span>
          </div>
          <h2
            id="newsletter-heading"
            className="font-display text-2xl font-bold text-[#F4F7F8]"
          >
            Receive verified Daily & Weekly Cyber Briefings
          </h2>
          <p className="text-sm leading-relaxed text-[#A6AFBA]">
            Compiled exclusively from source-validated reports and official
            advisories. Zero noise, full source attribution, one-click unsubscribe.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-6 space-y-3">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="analyst@organization.com"
              aria-label="Email address for briefing dispatch"
              className="sm:flex-1"
            />
            <Select
              value={cadence}
              onChange={(e) =>
                setCadence(e.target.value as "DAILY" | "WEEKLY" | "BOTH")
              }
              aria-label="Briefing cadence"
              className="sm:w-36"
            >
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly</option>
              <option value="BOTH">Daily + Weekly</option>
            </Select>
            <Button type="submit" loading={submitting} className="shrink-0">
              Subscribe
            </Button>
          </div>
          {errorMessage && (
            <p role="alert" className="text-xs text-[#FF555D]">
              {errorMessage}
            </p>
          )}
          {doneMessage && (
            <p className="inline-flex items-center gap-1.5 text-xs text-[#B6FF56]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {doneMessage}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
