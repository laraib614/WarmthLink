import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useLocation, useParams } from "react-router-dom";
import { z } from "zod";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  HeartHandshake,
  Lock,
  MapPin,
  PackageCheck,
} from "lucide-react";
import { PrivacyAreaMap } from "@/components/map/PrivacyAreaMap";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext";
import { useCreatePledge } from "@/hooks/useCreatePledge";
import { useRequestDetail } from "@/hooks/useRequestDetail";
import { useUpdateRequestStatus } from "@/hooks/useUpdateRequestStatus";

const pledgeSchema = z.object({
  offeredItemsText: z.string().trim().min(2, "List the items you can contribute."),
  estimatedDropoffWindow: z
    .string()
    .trim()
    .min(3, "Specify when you can drop off or coordinate (e.g., Tomorrow 2–5 PM)."),
  message: z.string().trim().min(5, "Add a short coordination note for the NGO.").max(500),
});

type PledgeFormValues = z.infer<typeof pledgeSchema>;

const STATUS_VARIANT: Record<string, "warning" | "secondary" | "default" | "success"> = {
  pending: "warning",
  verified: "secondary",
  assigned: "default",
  delivered: "success",
};

export function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { user, hasRole } = useAuth();
  const { data: request, isLoading, isError, error } = useRequestDetail(id);
  const updateStatusMutation = useUpdateRequestStatus();
  const pledgeMutation = useCreatePledge();

  const [revealAddress, setRevealAddress] = useState(false);
  const [pledgeSubmitted, setPledgeSubmitted] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const justCreated = Boolean((location.state as { justCreated?: boolean } | null)?.justCreated);

  const pledgeForm = useForm<PledgeFormValues>({
    resolver: zodResolver(pledgeSchema),
    defaultValues: {
      offeredItemsText: "",
      estimatedDropoffWindow: "",
      message: "",
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 px-4 py-8" aria-busy="true">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !request) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-12">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Unable to Load Request</AlertTitle>
          <AlertDescription>
            {error instanceof Error ? error.message : "This aid request could not be found."}
          </AlertDescription>
        </Alert>
        <Button asChild variant="outline">
          <Link to="/browse">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Requests
          </Link>
        </Button>
      </div>
    );
  }

  const canMarkDelivered =
    request.status === "assigned" &&
    Boolean(
      user &&
        (hasRole(["admin"]) ||
          (hasRole(["volunteer"]) && request.assignedVolunteerId === user.sub))
    );

  const canPledge =
    (request.status === "pending" || request.status === "verified") && hasRole(["donor", "admin"]);

  async function handleMarkDelivered() {
    if (!request) return;
    setActionMessage(null);
    await updateStatusMutation.mutateAsync({
      requestId: request.id,
      status: "delivered",
    });
    setActionMessage("Delivery recorded as completed. Thank you for helping your community.");
  }

  async function handleSubmitPledge(values: PledgeFormValues) {
    if (!request) return;
    const offeredItems = values.offeredItemsText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    await pledgeMutation.mutateAsync({
      requestId: request.id,
      offeredItems,
      estimatedDropoffWindow: values.estimatedDropoffWindow,
      message: values.message,
    });
    setPledgeSubmitted(true);
    pledgeForm.reset();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link to="/browse">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Community Requests
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={STATUS_VARIANT[request.status] ?? "outline"} className="capitalize">
            Status: {request.status}
          </Badge>
          <Badge variant={request.urgencyAdvisory === "high" ? "danger" : "warning"}>
            AI Advisory Urgency: {request.urgencyAdvisory}
          </Badge>
        </div>
      </div>

      {justCreated && (
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Aid Request Submitted</AlertTitle>
          <AlertDescription>
            Your request is now in the review queue. Only your approximate neighborhood zone is
            visible publicly.
          </AlertDescription>
        </Alert>
      )}

      {actionMessage && (
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{actionMessage}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl text-navy">{request.title}</CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              {request.neighborhood} (approximate area)
            </span>
            <span>·</span>
            <span className="capitalize">{request.category.replace("_", " ")}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <p className="text-sm leading-relaxed text-foreground">{request.description}</p>

          <div className="space-y-2">
            <h4 className="font-heading text-sm font-semibold text-navy">Needed Items</h4>
            <div className="flex flex-wrap gap-2">
              {request.items.map((item) => (
                <Badge key={item} variant="secondary">
                  {item}
                </Badge>
              ))}
            </div>
          </div>

          <Separator />

          <PrivacyAreaMap requests={[request]} heightClassName="h-[260px]" />
        </CardContent>
      </Card>

      {/* Authorized-only Private Delivery Address Block */}
      {request.deliveryDetails ? (
        <Card className="border-success/30 bg-card">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-success" aria-hidden="true" />
                <CardTitle>Authorized Delivery Details</CardTitle>
              </div>
              <Badge variant="success">Private Access Granted</Badge>
            </div>
            <CardDescription>
              Visible only because you are the assigned volunteer, request owner, or NGO
              administrator. Never share or screenshot private addresses.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRevealAddress((prev) => !prev)}
            >
              {revealAddress ? (
                <>
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                  Hide Exact Address
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  Reveal Private Delivery Address
                </>
              )}
            </Button>

            {revealAddress && (
              <div className="space-y-2 rounded-md border border-border bg-cream/70 p-4 text-sm">
                <div>
                  <span className="font-semibold text-navy">Exact Delivery Address:</span>{" "}
                  <span>{request.deliveryDetails.exactAddress}</span>
                </div>
                {request.deliveryDetails.contactNotes && (
                  <div>
                    <span className="font-semibold text-navy">Delivery Notes:</span>{" "}
                    <span>{request.deliveryDetails.contactNotes}</span>
                  </div>
                )}
              </div>
            )}

            {canMarkDelivered && (
              <div className="pt-2">
                <Button
                  type="button"
                  disabled={updateStatusMutation.isPending}
                  onClick={() => void handleMarkDelivered()}
                >
                  <PackageCheck className="h-4 w-4" aria-hidden="true" />
                  {updateStatusMutation.isPending ? "Recording delivery..." : "Mark as Delivered"}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Alert>
          <Lock className="h-4 w-4" aria-hidden="true" />
          <AlertTitle>Private Delivery Address Protected</AlertTitle>
          <AlertDescription>
            Exact street details are redacted on public views and released strictly to the verified
            volunteer assigned to deliver this request.
          </AlertDescription>
        </Alert>
      )}

      {/* Donor Pledge Section */}
      {canPledge && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <HeartHandshake className="h-5 w-5 text-primary" aria-hidden="true" />
              <CardTitle>Pledge Support</CardTitle>
            </div>
            <CardDescription>
              Offer matching items through WarmthLink so our NGO coordinators can arrange safe
              volunteer pickup and delivery.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pledgeSubmitted ? (
              <Alert variant="success">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <AlertTitle>Pledge Recorded</AlertTitle>
                <AlertDescription>
                  Thank you! An NGO coordinator will follow up with pickup or drop-off details.
                </AlertDescription>
              </Alert>
            ) : (
              <form
                onSubmit={pledgeForm.handleSubmit(handleSubmitPledge)}
                className="space-y-4"
                noValidate
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="pledge-items">Items You Can Offer (comma-separated)</Label>
                    <Input
                      id="pledge-items"
                      placeholder="e.g., 2 warm blankets, 1 winter coat"
                      {...pledgeForm.register("offeredItemsText")}
                    />
                    {pledgeForm.formState.errors.offeredItemsText && (
                      <p className="text-xs text-danger" role="alert">
                        {pledgeForm.formState.errors.offeredItemsText.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="pledge-window">Estimated Drop-off / Pickup Window</Label>
                    <Input
                      id="pledge-window"
                      placeholder="e.g., Saturday 10 AM – 2 PM"
                      {...pledgeForm.register("estimatedDropoffWindow")}
                    />
                    {pledgeForm.formState.errors.estimatedDropoffWindow && (
                      <p className="text-xs text-danger" role="alert">
                        {pledgeForm.formState.errors.estimatedDropoffWindow.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="pledge-message">Coordination Note</Label>
                  <Textarea
                    id="pledge-message"
                    placeholder="Share item condition, sizes, or preferred community hub drop-off."
                    {...pledgeForm.register("message")}
                  />
                  {pledgeForm.formState.errors.message && (
                    <p className="text-xs text-danger" role="alert">
                      {pledgeForm.formState.errors.message.message}
                    </p>
                  )}
                </div>

                {pledgeMutation.isError && (
                  <Alert variant="destructive">
                    <AlertDescription>{pledgeMutation.error.message}</AlertDescription>
                  </Alert>
                )}

                <Button type="submit" disabled={pledgeMutation.isPending}>
                  {pledgeMutation.isPending ? "Submitting pledge..." : "Submit Donor Pledge"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
