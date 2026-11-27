// LabourEngineMain.tsx
/**
 * Standalone page for the Labour Engine settings (firm-wide), reachable from the sidebar/route directly —
 * no studio or quote needs to be open. The "Test on this design" tab has nothing to test against here
 * (rooms is empty), which is expected outside a quote.
 */
import { useNavigate, useParams } from "react-router-dom";
import { LabourEngineSettingsPanel } from "../labourEngine/LabourEngineSettingsPanel";

const LabourEngineMain = () => {
  const { organizationId = "" } = useParams<{ organizationId: string }>();
  const navigate = useNavigate();

  return (
    <LabourEngineSettingsPanel
      organizationId={organizationId}
      rooms={[]}
      onClose={() => navigate(-1)}
    />
  );
};

export default LabourEngineMain