
import { useState } from "react";
import { MapPin } from "lucide-react";
import type { StudioEditor } from "../../hooks/useStudioEditor";
import { FieldLabel, PanelSection } from "./panelControls";
import { useFindHubByLocation } from "../../../../../apiList/hub_api/hubApi";

interface HubSectionProps { editor: StudioEditor; organizationId: string; isOpen: boolean; onToggle: () => void }

const parseLatLng = (raw: string): { latitude?: number; longitude?: number } => {
  const match = raw.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  return match ? { latitude: Number(match[1]), longitude: Number(match[2]) } : {};
};

export const HubSection = ({ editor, organizationId, isOpen, onToggle }: HubSectionProps) => {
  const draft = editor.draft;
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [mapsInput, setMapsInput] = useState("");
  const [lookupParams, setLookupParams] = useState<{ city?: string; pincode?: string; latitude?: number; longitude?: number } | null>(null);

  const hubQuery = useFindHubByLocation({
    organizationId,
    city: lookupParams?.city,
    pincode: lookupParams?.pincode,
    latitude: lookupParams?.latitude,
    longitude: lookupParams?.longitude,
  });

  const findHub = () => {
    const { latitude, longitude } = parseLatLng(mapsInput);
    setLookupParams({ city: city.trim() || undefined, pincode: pincode.trim() || undefined, latitude, longitude });
  };

  const applyHub = () => {
    if (!hubQuery.data) return;
    editor.setHub({ hubId: hubQuery.data._id, materialPercentage: hubQuery.data.materialPercentage, labourPercentage: hubQuery.data.labourPercentage });
  };

  if (!draft) return null;
  const hasHub = Boolean(draft.hub.hubId);
  const subtitle = hasHub
    ? `Material ${(draft.hub.materialPercentage ?? 0) > 0 ? "+" : ""}${draft.hub.materialPercentage ?? 0}% · Labour ${(draft.hub.labourPercentage ?? 0) > 0 ? "+" : ""}${draft.hub.labourPercentage ?? 0}%`
    : "No city selected — standard rates";

  return (
    <PanelSection sectionId="studio-section-hub" title="Site & hub" subtitle={subtitle} icon={MapPin} tint="room" isOpen={isOpen} onToggle={onToggle}>
      <label className="block">
        <FieldLabel>City</FieldLabel>
        <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Chennai" className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-text-main outline-none focus:ring-2 focus:ring-action-primary" aria-label="City" />
      </label>
      <p className="text-[11px] text-text-muted">If the city alone doesn't match, add a pincode or coordinates below.</p>
      <label className="block">
        <FieldLabel>Pincode</FieldLabel>
        <input value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="e.g. 625020" className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-text-main outline-none focus:ring-2 focus:ring-action-primary" aria-label="Pincode" />
      </label>
      <label className="block">
        <FieldLabel>Google Maps link or lat, lng</FieldLabel>
        <input value={mapsInput} onChange={(e) => setMapsInput(e.target.value)} placeholder="9.9272949, 78.1695196" className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm text-text-main outline-none focus:ring-2 focus:ring-action-primary" aria-label="Google Maps link or lat, lng" />
      </label>

      <button type="button" onClick={findHub} disabled={!city.trim() && !pincode.trim() && !mapsInput.trim()}
        //////////////////CHANGES STARTED //////////////////////////
        title={(!city.trim() && !pincode.trim() && !mapsInput.trim()) ? "Type a city, a pincode or a Google Maps link first" : undefined}
        /////////////////////////CHGNES ENDED/////////////////////////
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-ash-light px-3 py-1.5 text-sm font-semibold text-text-main hover:bg-ash-lighter disabled:opacity-50">
        Find hub
      </button>

      {lookupParams && hubQuery.isFetching && <p className="text-[11px] text-text-muted">Looking up…</p>}
      {lookupParams && hubQuery.isError && <p className="text-[11px] text-red-600">No hub found for that location.</p>}
      {lookupParams && hubQuery.data && (
        <div className="rounded-lg border border-ash-light bg-white p-2.5 text-xs">
          <p className="font-semibold text-text-strong">{hubQuery.data.city}</p>
          <p className="text-text-muted">Material {hubQuery.data.materialPercentage > 0 ? "+" : ""}{hubQuery.data.materialPercentage}% · Labour {hubQuery.data.labourPercentage > 0 ? "+" : ""}{hubQuery.data.labourPercentage}%</p>
          <button type="button" onClick={applyHub} className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-action-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-action-primary-hover">
            Use this hub
          </button>
        </div>
      )}

      {hasHub && (
        <button type="button" onClick={() => editor.setHub(null)} className="text-xs font-semibold text-action-danger hover:underline">
          Clear — use standard rates
        </button>
      )}
    </PanelSection>
  );
};