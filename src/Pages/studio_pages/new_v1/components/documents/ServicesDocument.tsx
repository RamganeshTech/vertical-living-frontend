//////////////////CHANGES STARTED //////////////////////////
// ServicesDocument.tsx (new file)
/**
 * Documents → "AC and fire": the air-conditioning and fire-safety items of the design, room by room.
 * When a room (or the whole design) has none, it says so plainly ("No AC is installed in this room"),
 * instead of an empty page.
 */
import type { EditorRoom } from "../../editor/editorModel";

/** Fire-safety item types (the same names the Labour Engine's fire rule looks for). */
const FIRE_PATTERN = /(sprinkler|detector|callpoint|call point|hooter|exitsign|exit sign|emergencylight|emergency light|extinguisher|fire)/i;

interface RoomServices {
  roomName: string;
  acUnits: { label: string; size: string; position: string }[];
  acPoints: { position: string }[];
  fireItems: { label: string; position: string }[];
}

const servicesOfRoom = (room: EditorRoom): RoomServices => {
  const decorItems = room.decorItems ?? [];
  const acUnits = decorItems
    .filter((item) => item.isIncludedInQuote !== false && item.decorType === "splitAirConditioner")
    .map((item) => ({
      label: item.label || "Split AC, indoor unit",
      size: `${Math.round(item.width)} × ${Math.round(item.height)} × ${Math.round(item.depth)} mm`,
      position: `${item.placement.wallLabel ? `wall ${item.placement.wallLabel}` : "free-standing"}, ${Math.round(item.heightFromFloor)} mm from floor`,
    }));
  const acPoints = (room.electricalPoints ?? [])
    .filter((point) => point.isIncludedInQuote !== false && point.pointType === "acPoint")
    .map((point) => ({ position: `wall ${point.wallLabel}, ${Math.round(point.positionAlongWall)} mm along, ${Math.round(point.heightFromFloor)} mm high` }));
  const fireItems = decorItems
    .filter((item) => item.isIncludedInQuote !== false && FIRE_PATTERN.test(item.decorType))
    .map((item) => ({ label: item.label || item.decorType, position: item.placement.wallLabel ? `wall ${item.placement.wallLabel}` : "ceiling / free-standing" }));
  return { roomName: room.name, acUnits, acPoints, fireItems };
};

export const ServicesDocument = ({ rooms, quoteNo }: { rooms: EditorRoom[]; quoteNo: string }) => {
  const roomServices = rooms.map(servicesOfRoom);
  const acUnitCount = roomServices.reduce((total, room) => total + room.acUnits.length, 0);
  const acPointCount = roomServices.reduce((total, room) => total + room.acPoints.length, 0);
  const fireCount = roomServices.reduce((total, room) => total + room.fireItems.length, 0);
  return (
    <article className="mx-auto max-w-[210mm] space-y-4 bg-white p-6 text-[12px] text-slate-900 print:p-0">
      <header className="border-b-4 border-sky-500 pb-2">
        <h1 className="text-lg font-black">AC and fire services · {quoteNo}</h1>
        <p className="text-[11px] text-slate-600">Air-conditioning and fire-safety items in this design, room by room.</p>
      </header>

      <section className="break-inside-avoid">
        <h2 className="mb-1 text-sm font-extrabold">Air-conditioning</h2>
        {acUnitCount === 0 && acPointCount === 0 ? (
          <p className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-700">No AC is installed in this design. No AC indoor units and no AC power points are planned in any room.</p>
        ) : (
          <>
            <p className="mb-1 text-[11px] text-slate-600">{acUnitCount} AC indoor unit{acUnitCount === 1 ? "" : "s"} and {acPointCount} AC power point{acPointCount === 1 ? "" : "s"} in all.</p>
            <table className="w-full border-collapse text-[11px]">
              <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Room</th><th className="py-1">AC</th></tr></thead>
              <tbody>
                {roomServices.map((room, index) => (
                  <tr key={`${room.roomName}-${index}`} className="border-t border-slate-100 align-top">
                    <td className="py-1 pr-2 font-semibold">{room.roomName}</td>
                    <td className="py-1">
                      {room.acUnits.length === 0 && room.acPoints.length === 0 && <span className="text-slate-500">No AC is installed in this room.</span>}
                      {room.acUnits.map((unit, unitIndex) => <span key={`unit-${unitIndex}`} className="block">{unit.label} · {unit.size} · {unit.position}</span>)}
                      {room.acPoints.map((point, pointIndex) => <span key={`point-${pointIndex}`} className="block text-slate-600">AC power point (16 A) · {point.position}</span>)}
                      {room.acUnits.length > 0 && room.acPoints.length === 0 && <span className="block text-amber-700">No AC power point planned for this unit.</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      <section className="break-inside-avoid">
        <h2 className="mb-1 text-sm font-extrabold">Fire safety</h2>
        {fireCount === 0 ? (
          <p className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-semibold text-slate-700">No fire-safety items are installed in this design (no sprinklers, smoke or heat detectors, call points, hooters, exit signs, emergency lights or extinguishers).</p>
        ) : (
          <table className="w-full border-collapse text-[11px]">
            <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-1">Room</th><th className="py-1">Fire-safety items</th></tr></thead>
            <tbody>
              {roomServices.map((room, index) => (
                <tr key={`${room.roomName}-fire-${index}`} className="border-t border-slate-100 align-top">
                  <td className="py-1 pr-2 font-semibold">{room.roomName}</td>
                  <td className="py-1">
                    {room.fireItems.length === 0 ? <span className="text-slate-500">None in this room.</span> : room.fireItems.map((item, itemIndex) => <span key={itemIndex} className="block">{item.label} · {item.position}</span>)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </article>
  );
};
/////////////////////////CHGNES ENDED/////////////////////////
