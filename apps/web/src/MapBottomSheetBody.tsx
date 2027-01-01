import { PetitionChecklist } from "./PetitionChecklist";

export function MapBottomSheetBody({
  onDraftGenerated,
}: {
  onDraftGenerated: () => void;
}) {
  return (
    <div style={{ padding: "0 1rem" }}>
      <PetitionChecklist onDraftGenerated={onDraftGenerated} />
    </div>
  );
}
