import {
  ArrowRight,
  Check,
  EyeOff,
  FileLock2,
  KeyRound,
  MapPin,
  ScrollText,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const COMMITMENTS = [
  {
    icon: MapPin,
    title: "General Neighborhoods Only",
    description:
      "Community listings and neighborhood maps show only a general area—never a house number, apartment, or street name.",
  },
  {
    icon: KeyRound,
    title: "Addresses Shared Only for Delivery",
    description:
      "Exact delivery details are unlocked strictly for the trusted volunteer assigned to bring your items—and for the local coordinator overseeing the drop-off.",
  },
  {
    icon: Sparkles,
    title: "People Always Make the Decisions",
    description:
      "Helpful writing tools may suggest a category or priority level to save time, but real local coordinators review and decide every single request.",
  },
  {
    icon: FileLock2,
    title: "Private, Temporary Attachments",
    description:
      "Any optional photo or note you attach stays completely private for coordinator review and is automatically removed once it is no longer needed.",
  },
  {
    icon: ShieldCheck,
    title: "Verified Volunteer & Coordinator Access",
    description:
      "Anyone can ask for help or offer donations, while volunteer driver and coordinator accounts are approved individually by our local team.",
  },
  {
    icon: ScrollText,
    title: "Minimal Personal Information",
    description:
      "We collect only the details required to deliver essential items safely—and we never publish personal contact notes or sell community information.",
  },
];

export function PrivacySafetyPage() {
  return (
    <div className="bg-background">
      {/* Distinct Calm Mist Header */}
      <section className="border-b border-border bg-mist/60">
        <div className="mx-auto max-w-6xl space-y-2 px-4 py-10 sm:px-6 lg:px-8">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-navy sm:text-4xl">
            How We Protect Your Privacy
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-slate sm:text-lg">
            Asking for help should always feel safe and respectful. Here is what neighbors can see
            and what stays private.
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        {/* Visual Comparison */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-bold text-navy">
              What Is Shared vs. What Stays Private
            </h2>
            <p className="text-sm text-slate">
              We separate public community needs from private home delivery details.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border/70 bg-mist/50">
                <CardTitle className="flex items-center gap-2 text-lg text-navy">
                  <MapPin className="h-5 w-5 text-coral" aria-hidden="true" />
                  <span>What Donors &amp; Neighbors See</span>
                </CardTitle>
                <CardDescription>
                  Just enough information to offer matching supplies safely.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5">
                <ul className="space-y-3 text-sm text-navy">
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span>Request title, brief description, and needed items</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span>Category, current progress, and priority level</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span>General neighborhood name and shaded area on the map</span>
                  </li>
                  <li className="flex items-start gap-2.5 text-danger">
                    <X className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="font-medium">Exact street address or apartment number</span>
                  </li>
                  <li className="flex items-start gap-2.5 text-danger">
                    <X className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="font-medium">Private drop-off notes or personal details</span>
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-border bg-card">
              <CardHeader className="border-b border-border/70 bg-peach/50">
                <CardTitle className="flex items-center gap-2 text-lg text-navy">
                  <EyeOff className="h-5 w-5 text-navy" aria-hidden="true" />
                  <span>What Your Assigned Volunteer Sees</span>
                </CardTitle>
                <CardDescription>
                  Unlocked only after a coordinator verifies the need and assigns a driver.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-5">
                <ul className="space-y-3 text-sm text-navy">
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span>The items requested so the right supplies arrive</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span>Confirmation that they are the assigned driver for this trip</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span>Your exact delivery address (hidden until clicked to reveal)</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                    <span>Any drop-off notes you shared (such as buzzer or lobby info)</span>
                  </li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Detailed Commitments */}
        <section className="space-y-5">
          <h2 className="font-heading text-2xl font-bold text-navy">Our Safety Promises</h2>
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
          WarmthLink connects neighbors with essential supplies and is not an emergency response
          line. If someone is in immediate danger or facing a medical emergency, please contact
          local emergency services right away.
        </section>

        <section className="flex flex-wrap items-center gap-3 pb-4">
          <Button asChild size="lg">
            <Link to="/browse">
              <span>Browse Community Needs</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/how-it-works">See How It Works</Link>
          </Button>
        </section>
      </div>
    </div>
  );
}

export default PrivacySafetyPage;
