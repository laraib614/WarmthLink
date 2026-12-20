import "leaflet/dist/leaflet.css";
import { useState } from "react";
import { Circle, MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { MapPin, Search } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useGeocode } from "@/hooks/useGeocode";
import {
  approximateCoordinates,
  PUBLIC_PRIVACY_RADIUS_METERS,
  type ApproxCoordinate,
} from "@/lib/privacy";

export interface LocationPinPickerProps {
  value: ApproxCoordinate | null;
  onChange: (coords: ApproxCoordinate, displayLabel?: string) => void;
}

const DEFAULT_CENTER: [number, number] = [40.75, -73.98];

function MapClickListener({ onPick }: { onPick: (coords: ApproxCoordinate) => void }) {
  useMapEvents({
    click(event) {
      const approx = approximateCoordinates(event.latlng.lat, event.latlng.lng);
      if (approx) onPick(approx);
    },
  });
  return null;
}

function RecenterOnChange({ center }: { center: [number, number] }) {
  const map = useMap();
  map.setView(center, map.getZoom(), { animate: true });
  return null;
}

export function LocationPinPicker({ value, onChange }: LocationPinPickerProps) {
  const [searchText, setSearchText] = useState("");
  const geocodeMutation = useGeocode();

  const center: [number, number] = value ? [value.lat, value.lng] : DEFAULT_CENTER;

  async function handleAreaSearch() {
    if (!searchText.trim()) return;
    try {
      const result = await geocodeMutation.mutateAsync({ query: searchText });
      const approx = approximateCoordinates(result.approxLat, result.approxLng);
      if (approx) {
        onChange(approx, result.displayName);
      }
    } catch {
      // Error state is rendered from geocodeMutation.error
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-card p-4">
      <div className="space-y-1">
        <Label htmlFor="area-search-input">Choose Your General Neighbourhood</Label>
        <p className="text-xs text-muted-foreground">
          Search your neighbourhood (not your street address) or tap the map to mark a general area.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id="area-search-input"
          type="text"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void handleAreaSearch();
            }
          }}
          placeholder="e.g., Northside District, New York"
        />
        <Button
          type="button"
          variant="secondary"
          disabled={geocodeMutation.isPending || searchText.trim().length < 3}
          onClick={() => void handleAreaSearch()}
        >
          <Search className="h-4 w-4" aria-hidden="true" />
          {geocodeMutation.isPending ? "Locating..." : "Find Area"}
        </Button>
      </div>

      {geocodeMutation.isError && (
        <Alert variant="destructive">
          <AlertDescription>{geocodeMutation.error.message}</AlertDescription>
        </Alert>
      )}

      <div className="h-[240px] w-full overflow-hidden rounded-md border border-border">
        <MapContainer
          center={center}
          zoom={12}
          scrollWheelZoom={false}
          className="h-full w-full z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <RecenterOnChange center={center} />
          <MapClickListener onPick={(coords) => onChange(coords)} />

          {value && (
            <Circle
              center={[value.lat, value.lng]}
              radius={PUBLIC_PRIVACY_RADIUS_METERS}
              pathOptions={{
                color: "#C43E3E",
                fillColor: "#C43E3E",
                fillOpacity: 0.22,
                weight: 2,
              }}
            />
          )}
        </MapContainer>
      </div>

      <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        {value
          ? "Neighbourhood area selected."
          : "Tap the map or search your neighbourhood above."}
      </p>
    </div>
  );
}
