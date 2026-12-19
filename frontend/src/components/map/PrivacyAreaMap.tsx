import "leaflet/dist/leaflet.css";
import { useMemo } from "react";
import { Circle, MapContainer, Popup, TileLayer } from "react-leaflet";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  approximateCoordinates,
  PUBLIC_PRIVACY_RADIUS_METERS,
} from "@/lib/privacy";
import type { PublicAidRequest } from "@/types/warmthlink";

export interface PrivacyAreaMapProps {
  requests: PublicAidRequest[];
  onSelectRequest?: (requestId: string) => void;
  heightClassName?: string;
}

const DEFAULT_CENTER: [number, number] = [40.75, -73.98];

function getCircleColor(request: PublicAidRequest): string {
  if (request.status === "delivered") return "#2F7D62";
  if (request.urgencyAdvisory === "high") return "#B94C4C";
  if (request.urgencyAdvisory === "medium") return "#D76B50";
  return "#E8AD65";
}

export function PrivacyAreaMap({
  requests,
  onSelectRequest,
  heightClassName = "h-[360px]",
}: PrivacyAreaMapProps) {
  const safeCircles = useMemo(() => {
    return requests
      .map((req) => {
        const approx = approximateCoordinates(req.approxLat, req.approxLng);
        if (!approx) return null;
        return { request: req, approx };
      })
      .filter((entry): entry is { request: PublicAidRequest; approx: { lat: number; lng: number } } =>
        Boolean(entry)
      );
  }, [requests]);

  const mapCenter: [number, number] =
    safeCircles.length > 0
      ? [safeCircles[0].approx.lat, safeCircles[0].approx.lng]
      : DEFAULT_CENTER;

  return (
    <div className="space-y-2">
      <div
        className={`relative w-full overflow-hidden rounded-lg border border-border bg-mist ${heightClassName}`}
        aria-label="Community aid approximate area map"
      >
        <MapContainer
          center={mapCenter}
          zoom={12}
          scrollWheelZoom={false}
          className="h-full w-full z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Privacy-by-design: render shaded approximate radius zones ONLY, never exact home pins */}
          {safeCircles.map(({ request, approx }) => {
            const color = getCircleColor(request);
            return (
              <Circle
                key={request.id}
                center={[approx.lat, approx.lng]}
                radius={PUBLIC_PRIVACY_RADIUS_METERS}
                pathOptions={{
                  color,
                  fillColor: color,
                  fillOpacity: 0.22,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="min-w-[200px] space-y-2 font-sans text-foreground">
                    <div className="font-heading text-sm font-semibold text-navy">
                      {request.title}
                    </div>
                    <div className="text-xs text-slate">
                      Area: <strong>{request.neighborhood}</strong> (approximate zone)
                    </div>
                    <div className="text-xs text-slate">
                      Status: <strong className="capitalize">{request.status}</strong> · Advisory
                      Urgency: <strong className="capitalize">{request.urgencyAdvisory}</strong>
                    </div>
                    {onSelectRequest && (
                      <Button
                        type="button"
                        size="sm"
                        className="mt-1 w-full"
                        onClick={() => onSelectRequest(request.id)}
                      >
                        View Request Details
                      </Button>
                    )}
                  </div>
                </Popup>
              </Circle>
            );
          })}
        </MapContainer>
      </div>

      <div className="flex items-start gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
        <p>
          <strong>Location Privacy Protected:</strong> Shaded circles show approximate
          neighborhood zones (~700m radius). Exact street addresses are never displayed publicly and
          are shared only with assigned volunteers.
        </p>
      </div>
    </div>
  );
}
