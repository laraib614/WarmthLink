import {
  ArrowRight,
  EyeOff,
  FileLock2,
  KeyRound,
  Lock,
  MapPin,
  ScrollText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AppFooter } from "@/components/shared/AppFooter";

const COMMITMENTS = [
  {
    icon: MapPin,
    title: "Approximate Public Locations Only",
    description:
      "Public API responses return only rounded approximate coordinates (~500m–1km radius) and a neighborhood label. Exact home addresses are stripped before reaching the browser.",
  },
  {
    icon: KeyRound,
    title: "Strict Volunteer Delivery Access",
    description:
      "Delivery details such as exact street address and contact notes are returned only when the signed-in volunteer is explicitly assigned to that request (or for the requester and admin).",
  },
  {
    icon: Sparkles,
    title: "Advisory AI Guardrail",
    description:
      "All AI-generated fields (suggested category, urgency, summary, or translation) are flagged as advisory only. Humans review and make every verification and allocation decision.",
  },
  {
    icon: FileLock2,
    title: "Private, Short-Lived File Uploads",
    description:
      "Optional attachments upload directly to a 100% private storage bucket via short-lived 60-second presigned URLs, with MIME/size validation and a 7-day lifecycle policy.",
  },
  {
    icon: ShieldCheck,
    title: "Role-Based Access Control",
    description:
      "User roles (requester, donor, volunteer, admin) are managed through authenticated groups and verified via JWT authorizers before protected backend handlers execute.",
  },
  {
    icon: ScrollText,
    title: "PII-Scrubbed, Short-Retention Logs",
    description:
      "Operational logs scrub personally identifiable information and retain entries for 7 days only — reducing exposure risk and keeping cloud usage minimal.",
  },
];

export function PrivacySafetyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        {/* Header */}
        <section className="max-w-3xl space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-navy">
            <Lock className="h-3.5 w-3.5 text-coral" aria-hidden="true" />
            <span>Trust & Data Protection</span>
          </span>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-navy sm:text-4xl">
            Privacy & Safety Commitments
          </h1>
          <p className="text-base leading-relaxed text-slate sm:text-lg">
            People asking for urgent help deserve dignity and physical safety. WarmthLink protects
            sensitive location details and keeps human coordinators in full control.
          </p>
        </section>

        {/* Visual Comparison */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-bold text-navy">
              What Is Public vs. Private
            </h2>
            <p className="text-sm text-slate">
              Illustrative comparison of how WarmthLink separates public discovery from delivery
              details.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border/70 bg-mist/50">
                <CardTitle className="flex items-center gap-2 text-lg text-navy">
                  <MapPin className="h-5 w-5 text-coral" aria-hidden="true" />
                  <span>Public & Donor View</span>
                </CardTitle>
                <CardDescription>
                  Returned by public browse endpoints and shown on community maps.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-5 text-sm text-navy">
                <p>✓ Request title, description, and needed items</p>
                <p>✓ Category, status, and AI Advisory urgency badge</p>
                <p>✓ General neighborhood label & approximate radius (~500m–1km)</p>
                <p className="font-medium text-danger">✗ Exact street address or apartment number</p>
                <p className="font-medium text-danger">✗ Private contact notes or phone details</p>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border/70 bg-peach/50">
                <CardTitle className="flex items-center gap-2 text-lg text-navy">
                  <EyeOff className="h-5 w-5 text-navy" aria-hidden="true" />
                  <span>Assigned Volunteer / Coordinator View</span>
                </CardTitle>
                <CardDescription>
                  Unlocked only after authorization and explicit assignment verification.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5 pt-5 text-sm text-navy">
                <p>✓ All public request fields for fulfillment context</p>
                <p>✓ Verified assignment record linked to volunteer ID</p>
                <p>✓ Exact delivery address (strictly for assigned volunteer, requester, or admin)</p>
                <p>✓ Optional delivery contact notes needed for safe handoff</p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Detailed Commitments */}
        <section className="space-y-5">
          <h2 className="font-heading text-2xl font-bold text-navy">Built-In Guardrails</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {COMMITMENTS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} className="border-border bg-card">
                  <CardHeader className="space-y-3 pb-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-peach text-coral">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <CardTitle className="text-base text-navy">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-slate">{item.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Safety Notice */}
        <section className="rounded-lg border border-warning/30 bg-warning/10 p-5 text-sm leading-relaxed text-navy">
          <strong className="font-heading font-semibold">Emergency notice: </strong>
          WarmthLink coordinates community supply requests and is not an emergency dispatch service.
          If someone is in immediate physical danger or facing a life-threatening medical emergency,
          please contact local emergency services right away.
        </section>

        <section className="flex flex-wrap items-center gap-3 pb-4">
          <Button asChild size="lg">
            <Link to="/browse">
              <span>Browse Open Requests</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/how-it-works">See How It Works</Link>
          </Button>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}

export default PrivacySafetyPage;
