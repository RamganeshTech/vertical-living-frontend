// import { Outlet, useParams } from "react-router-dom";
// import Sidebar from "../../shared/Sidebar";
// import { SIDEBAR_ICONS, SIDEBAR_LABELS } from "../../constants/constants";
// import MobileSidebar from "../../shared/MobileSidebar";
// import { useEffect, useState } from "react";
// import { useAuthCheck } from "../../Hooks/useAuthCheck";

// type ProjectType = {
//   projectId: string | null,
//   setProjectId: React.Dispatch<React.SetStateAction<string | null>>
// }

// const PERMISSION_MAPPING: Record<string, string> = {
//     HR: "hr",
//     LOGISTICS: "logistics",
//     PROCUREMENT: "procurement",
//     // ACCOUNTING: "accounts",       // 'ACCOUNTING' in sidebar -> 'accounts' in DB
//     DESIGNLAB: "design",          // 'DESIGNLAB' in sidebar -> 'design' in DB
// };



// const Projects: React.FC<ProjectType> = ({ projectId, setProjectId }) => {

//   const { organizationId } = useParams()
//   const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
//   const [isMobile, setIsMobile] = useState(window.innerWidth < 470);
//   const { role, permission } = useAuthCheck();

//   const path: Record<string, string> = {
//     PROJECTS: `/organizations/${organizationId}/projects`,
//     ORGANIZATION: `/organizations/${organizationId}/invitecto`,
//     SHORTLIST: `/organizations/${organizationId}/projects/shortlistdesign`,
//     // SHORTLISTMICA: `/organizations/${organizationId}/projects/shortlistmicadesign`,
//     COMMONORDER: `/organizations/${organizationId}/projects/commonorder`,
//     SUBCONTRACT: `/organizations/${organizationId}/projects/subcontractmain`,
//     HR: `/organizations/${organizationId}/projects/hr`,
//     LOGISTICS: `/organizations/${organizationId}/projects/logistics`,
//     PROCUREMENT: `/organizations/${organizationId}/projects/procurement`,
//     ACCOUNTING: `/organizations/${organizationId}/projects/accounting`,

//     DESIGNLAB: `/organizations/${organizationId}/projects/designlabmain`,
//     RATECONIG: `/organizations/${organizationId}/projects/rateconfig`,
//     RATECONIGSTAFF: `/organizations/${organizationId}/projects/labourrateconfig`,
//     INTERNALQUOTE: `/organizations/${organizationId}/projects/internalquote`,
//     QUOTEVARIENT: `/organizations/${organizationId}/projects/quotevariant`,
//     "QUOTES (CLIENT)": `/organizations/${organizationId}/projects/clientquotes`,
//     WORKLIBRARY: `/organizations/${organizationId}/projects/worklibrary`,
//     STAFFTASK: `/organizations/${organizationId}/projects/stafftask`,
//     SINGLESTAFFTASK: `/organizations/${organizationId}/projects/associatedstafftask`,
//     MATERIALINVENTORY: `/organizations/${organizationId}/projects/materialinventory`,
//     // NOTIFICATION: `/organizations/${organizationId}/projects/notification`,
//     // PROCUREMENT: `/organizations/${organizationId}/procurement`
//     // ISSUES: "/issues",
//     // COLLABORATION: "/collaboration",
//     // TASKS: "/tasks",
//     // PHASES: "/phases",
//   }





//   // Clone originals so you don’t mutate the constants
//   let sidebarLabels = { ...SIDEBAR_LABELS }
//   let sidebarIcons = { ...SIDEBAR_ICONS }
//   let sidebarPath = { ...path }

//   // Remove both first
//   delete sidebarLabels.STAFFTASK;
//   delete sidebarIcons.STAFFTASK
//   delete sidebarPath.STAFFTASK

//   delete sidebarLabels.SINGLESTAFFTASK
//   delete sidebarIcons.SINGLESTAFFTASK
//   delete sidebarPath.SINGLESTAFFTASK

//   // Now add only the correct one based on role
//   if (role?.toLowerCase() === "owner" || role?.toLowerCase() === "cto") {
//     sidebarLabels.STAFFTASK = SIDEBAR_LABELS.STAFFTASK
//     sidebarIcons.STAFFTASK = SIDEBAR_ICONS.STAFFTASK
//     sidebarPath.STAFFTASK = path.STAFFTASK
//   } else if (role?.toLowerCase() === "staff") {
//     sidebarLabels.SINGLESTAFFTASK = SIDEBAR_LABELS.SINGLESTAFFTASK
//     sidebarIcons.SINGLESTAFFTASK = SIDEBAR_ICONS.SINGLESTAFFTASK
//     sidebarPath.SINGLESTAFFTASK = path.SINGLESTAFFTASK
//   }



//   const lowerRole = role?.toLowerCase();

//   // 5. ⭐ PERMISSION FILTER LOGIC ⭐
//   // Only run this if NOT owner (Owner sees everything)
//   if (lowerRole !== "owner") {

//       // Iterate over the keys we want to check
//       Object.keys(PERMISSION_MAPPING).forEach((sidebarKey) => {

//           const backendKey = PERMISSION_MAPPING[sidebarKey];
//           const deptPermissions = permission?.[backendKey];

//           // Check if user has ANY 'true' permission in this department
//           // Logic: 
//           // 1. deptPermissions exists?
//           // 2. Are there any keys inside it that are true?
//           const hasAccess = deptPermissions && Object.values(deptPermissions).some(val => val === true);

//           // If NO ACCESS, delete from sidebar
//           if (!hasAccess) {
//               delete sidebarLabels[sidebarKey];
//               delete sidebarIcons[sidebarKey];
//               delete sidebarPath[sidebarKey];
//           }
//       });
//   }

//   useEffect(() => {
//     const handleResize = () => {
//       setIsMobile(window.innerWidth < 470);
//     };

//     window.addEventListener('resize', handleResize);

//     // Cleanup
//     return () => window.removeEventListener('resize', handleResize);
//   }, []);




//   return (
//     <>
//       <div className="flex w-full h-full">
//         {/* <Sidebar path={path} labels={SIDEBAR_LABELS} icons={SIDEBAR_ICONS} /> */}

//         {isMobile ? (
//           <MobileSidebar
//             labels={SIDEBAR_LABELS}
//             path={path}
//             isOpen={isMobileSidebarOpen}
//             onClose={() => setIsMobileSidebarOpen(false)}
//           />
//         ) : (


//           <Sidebar
//             path={sidebarPath}
//             labels={sidebarLabels}
//             icons={sidebarIcons}
//           />
//         )}

//         <main className="!w-[100%] h-full p-4">
//           <Outlet context={{
//             projectId, setProjectId, organizationId,
//             isMobile,
//             isMobileSidebarOpen,
//             openMobileSidebar: () => setIsMobileSidebarOpen(true),
//             closeMobileSidebar: () => setIsMobileSidebarOpen(false),
//           }} />
//         </main>
//       </div>
//     </>

//   );
// };

// export default Projects;





import { Outlet, useParams } from "react-router-dom";
import Sidebar from "../../shared/Sidebar";
import { SIDEBAR_ICONS, SIDEBAR_LABELS } from "../../constants/constants";
import MobileSidebar from "../../shared/MobileSidebar";
import { useEffect, useState } from "react";
import { useAuthCheck } from "../../Hooks/useAuthCheck";
import HeaderSidebar from "../../shared/HeaderSidebar";

type ProjectType = {
  projectId: string | null,
  setProjectId: React.Dispatch<React.SetStateAction<string | null>>
}

// 1. Mapping Sidebar Keys to Backend Permission Keys
export const PERMISSION_MAPPING: Record<string, string | string[]> = {
  PROJECTCONFIGURATION: "project_configuration",
  ARCHIEVEDPROJECTS: "archieve_projects",
  HR: "hr",
  LOGISTICS: "logistics",
  PROCUREMENT: "procurement",
  SHORTLIST: "referencedesign",
  DESIGNLAB: "design",
  CAD: "cad",

  COMMONORDER: "commonorder",
  TOOLMANAGEMENT: "toolhardware",

  // ACCOUNTING: "accounts" || "billing" || "payments",
  ACCOUNTING: ["accounts", "billing", "payments", "vendor", "customer", "invoice",
    "expense", "billtemplate", "purchaseorder",
    "vendorpayment", "salesorder", "retailinvoice",],

  LIBRARYDESIGN: "librarydesign",
  STUDIO: "studio",
  STUDIOVARIANT: "studio",
  CLIENTVARIANT: "studio",
  LABOURENGINE: "labourengine",
  HUB: "hub",

  CUTLIST: "cutlist",
  PINCODE: "pincode",
  PINCODEMAPPING: "pincodemappingmain",
  PINCODEPROJECTSASSIGNMENT: "pincodeproject",
  EXECUTIONPARTNER: "executionpartner",

  LEADCOLLECTION: "leadmodule",
  COSTCALCULATIONLEADFORM: "leadmodule",
  INSTAGRAMLEAD: "leadmodule",
  WHATSAPPLEAD: "leadmodule",
  METALEAD: "leadmodule",
  METAADSETTING: "leadmodule",
  VERTICALLIVINGCONFIG: "leadmodule",

  RATECONIGPRESALES: "presalesmaterialrateconfig", // Add this line!
  RATECONIG: "materialrateconfig",
  RATECONIGSTAFF: "labourratequote",
  RATECONIGMATERIALWITHSTAFF: "materialwithlabourratequote",
  WORKTEMPLATE: "materialquote",
  CALCULATOR: "calculator",
  PRESALESQUOTE: `presales`,

  INTERNALQUOTE: "internalquote",
  QUOTEVARIENT: "quotevariant",
  "QUOTES (CLIENT)": "clientquote",

  SUBCONTRACT: "subcontract",

  INSTANTCOSTCALCULATION: "instant_cost_calculation",
  EBLOG: "eb",
  PREMISES: "premises",
  EBDASHBOARD: "eb",
  TARIFF: "tariff",


  STAFFTASK: "stafftask",
  SINGLESTAFFTASK: "stafftask",
  WORKLIBRARY: "stafftask",

  MATERIALINVENTORY: "productinventory"
  // Add "payments" if it exists in constants
};


// Add this to your constants/constants.ts file

export const getProjectPaths = (organizationId: string | undefined): Record<string, string> => {
  if (!organizationId) return {};
  return {
    PROJECTS: `/organizations/${organizationId}/projects`,
    PROJECTCONFIGURATION: `/organizations/${organizationId}/projects/projectconfiguration`,
    ARCHIEVEDPROJECTS: `/organizations/${organizationId}/projects/archievedprojects`,
    ORGANIZATION: `/organizations/${organizationId}`,
    SHORTLIST: `/organizations/${organizationId}/projects/shortlistdesign`,
    COMMONORDER: `/organizations/${organizationId}/projects/commonorder`,
    SUBCONTRACT: `/organizations/${organizationId}/projects/subcontractmain`,
    TOOLMANAGEMENT: `/organizations/${organizationId}/projects/toolhub`,
    CAD: `/organizations/${organizationId}/projects/cadmain`,
    HR: `/organizations/${organizationId}/projects/hr`,
    LOGISTICS: `/organizations/${organizationId}/projects/logistics`,
    PROCUREMENT: `/organizations/${organizationId}/projects/procurement`,
    ACCOUNTING: `/organizations/${organizationId}/projects/accounting`,
    DESIGNLAB: `/organizations/${organizationId}/projects/designlabmain`,
    CUTLIST: `/organizations/${organizationId}/projects/cutlistmain`,
    LIBRARYDESIGN: `/organizations/${organizationId}/projects/library-design`,
    STUDIO: `/organizations/${organizationId}/projects/studio`,
    STUDIOVARIANT: `/organizations/${organizationId}/projects/studio/variant`,
    CLIENTVARIANT: `/organizations/${organizationId}/projects/studio/client`,
    LABOURENGINE: `/organizations/${organizationId}/projects/labour-engine`,
    PINCODE: `/organizations/${organizationId}/projects/pincodemain`,
    PINCODEPROJECTSASSIGNMENT: `/organizations/${organizationId}/projects/pincodeprojectmain`,
    EXECUTIONPARTNER: `/organizations/${organizationId}/projects/executionpartnermain`,
    LEADCOLLECTION: `/organizations/${organizationId}/projects/publicleadcollection`,
    COSTCALCULATIONLEADFORM: `/organizations/${organizationId}/projects/publiccostcalculation`,
    INSTAGRAMLEAD: `/organizations/${organizationId}/projects/instagram-leads`,
    METALEAD: `/organizations/${organizationId}/projects/meta-leads`,
    METAADSETTING: `/organizations/${organizationId}/projects/meta-ad-account`,
    HUB: `/organizations/${organizationId}/projects/hubs`,
    WHATSAPPLEAD: `/organizations/${organizationId}/projects/whatsapp-leads`,
    VERTICALLIVINGCONFIG: `/organizations/${organizationId}/projects/vertical-living-configuration`,
    RATECONIGPRESALES: `/organizations/${organizationId}/projects/rateconfigpresales`,
    RATECONIG: `/organizations/${organizationId}/projects/rateconfig`,
    RATECONIGSTAFF: `/organizations/${organizationId}/projects/labourrateconfig`,
    RATECONIGMATERIALWITHSTAFF: `/organizations/${organizationId}/projects/materialwithlabourrate`,
    INSTANTCOSTCALCULATION: `/organizations/${organizationId}/projects/instantcostcalculation`,
    CALCULATOR: `/organizations/${organizationId}/projects/calculator`,
    PRESALESQUOTE: `/organizations/${organizationId}/projects/presalesquote`,
    INTERNALQUOTE: `/organizations/${organizationId}/projects/internalquote`,
    QUOTEVARIENT: `/organizations/${organizationId}/projects/quotevariant`,
    "QUOTES (CLIENT)": `/organizations/${organizationId}/projects/clientquotes`,
    WORKLIBRARY: `/organizations/${organizationId}/projects/worklibrary`,
    STAFFTASK: `/organizations/${organizationId}/projects/stafftask`,
    SINGLESTAFFTASK: `/organizations/${organizationId}/projects/associatedstafftask`,
    MATERIALINVENTORY: `/organizations/${organizationId}/projects/materialinventory`,

    EBLOG: `/organizations/${organizationId}/projects/eb-log`,
    PREMISES: `/organizations/${organizationId}/projects/premises`,
    EBDASHBOARD: `/organizations/${organizationId}/projects/eb-dashboard`,
    TARIFF: `/organizations/${organizationId}/projects/tariff`,
  };
};


const Projects: React.FC<ProjectType> = ({ projectId, setProjectId }) => {

  const { organizationId } = useParams()
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 470);

  const { role, permission } = useAuthCheck();
  const lowerRole = role?.toLowerCase() || "";

  // 2. Define All Paths
  // const projectPath: Record<string, string> = {
  //   PROJECTS: `/organizations/${organizationId}/projects`,
  //   ORGANIZATION: `/organizations/${organizationId}`,
  //   SHORTLIST: `/organizations/${organizationId}/projects/shortlistdesign`,
  //   COMMONORDER: `/organizations/${organizationId}/projects/commonorder`,
  //   SUBCONTRACT: `/organizations/${organizationId}/projects/subcontractmain`,
  //   TOOLMANAGEMENT: `/organizations/${organizationId}/projects/toolhub`,
  //   CAD: `/organizations/${organizationId}/projects/cadmain`,
  //   HR: `/organizations/${organizationId}/projects/hr`,
  //   LOGISTICS: `/organizations/${organizationId}/projects/logistics`,
  //   PROCUREMENT: `/organizations/${organizationId}/projects/procurement`,
  //   ACCOUNTING: `/organizations/${organizationId}/projects/accounting`,
  //   DESIGNLAB: `/organizations/${organizationId}/projects/designlabmain`,
  //   CUTLIST: `/organizations/${organizationId}/projects/cutlistmain`,
  //   PINCODE: `/organizations/${organizationId}/projects/pincodemain`,
  //   // PINCODEMAPPING: `/organizations/${organizationId}/projects/pincodemappingmain`,
  //   PINCODEPROJECTSASSIGNMENT: `/organizations/${organizationId}/projects/pincodeprojectmain`,
  //   // MATERIAL_SHOP_DOCS: `/organizations/${organizationId}/projects/shopmaterialdoc`,
  //   LEADCOLLECTION: `/organizations/${organizationId}/projects/publicleadcollection`,
  //   COSTCALCULATIONLEADFORM: `/organizations/${organizationId}/projects/publiccostcalculation`,
  //   RATECONIGPRESALES: `/organizations/${organizationId}/projects/rateconfigpresales`,
  //   RATECONIG: `/organizations/${organizationId}/projects/rateconfig`,
  //   RATECONIGSTAFF: `/organizations/${organizationId}/projects/labourrateconfig`,
  //   RATECONIGMATERIALWITHSTAFF: `/organizations/${organizationId}/projects/materialwithlabourrate`,
  //   // WORKTEMPLATE: `/organizations/${organizationId}/projects/worktemplates`,
  //   CALCULATOR: `/organizations/${organizationId}/projects/calculator`,
  //   PRESALESQUOTE: `/organizations/${organizationId}/projects/presalesquote`,
  //   INTERNALQUOTE: `/organizations/${organizationId}/projects/internalquote`,
  //   QUOTEVARIENT: `/organizations/${organizationId}/projects/quotevariant`,
  //   "QUOTES (CLIENT)": `/organizations/${organizationId}/projects/clientquotes`,
  //   WORKLIBRARY: `/organizations/${organizationId}/projects/worklibrary`,
  //   STAFFTASK: `/organizations/${organizationId}/projects/stafftask`,
  //   SINGLESTAFFTASK: `/organizations/${organizationId}/projects/associatedstafftask`,
  //   MATERIALINVENTORY: `/organizations/${organizationId}/projects/materialinventory`,
  // }

  const projectPath = getProjectPaths(organizationId);

  // =========================================================
  // 3. ROLE-BASED FILTERING (The Whitelist Logic)
  // =========================================================

  // Start with all available keys from your constants
  const allKeys = Object.keys(SIDEBAR_LABELS);
  let allowedKeys: string[] = [];

  if (organizationId === "684a57015e439b678e8f6918") {
    allowedKeys = allKeys.filter(key => key === "LEADCOLLECTION")
  }

  if (lowerRole === "owner" || lowerRole === "cto") {
    // Owner/CTO: Everything EXCEPT SingleStaffTask
    allowedKeys = allKeys.filter(key => key !== "SINGLESTAFFTASK");
  }
  else if (lowerRole === "staff") {
    // Staff: Everything EXCEPT StaffTask (Manager View)
    allowedKeys = allKeys.filter(key => key !== "STAFFTASK" && key !== "WORKLIBRARY");
  }
  else if (lowerRole === "worker") {
    // Worker: Strict Whitelist
    allowedKeys = allKeys.filter(key => key !== "STAFFTASK" && key !== "WORKLIBRARY");
  }
  else if (lowerRole === "client") {
    // Client: Strict Whitelist
    allowedKeys = allKeys.filter(key => key !== "STAFFTASK" && key !== "WORKLIBRARY");
  }
  else {
    // Default / No Role: Show nothing or just Projects
    allowedKeys = ["PROJECTS", "ORGANIZATION"];
  }


  // If NOT the special org → remove LEADCOLLECTION
  if (organizationId !== "684a57015e439b678e8f6918") {
    allowedKeys = allowedKeys.filter(key => key !== "LEADCOLLECTION" && key !== "COSTCALCULATIONLEADFORM" && key !== "INSTAGRAMLEAD" && key !== "WHATSAPPLEAD" && key !== "METALEAD" && key !== "METAADSETTING" && key !== "VERTICALLIVINGCONFIG");
  }
  // =========================================================
  // 4. CONSTRUCT INITIAL SIDEBAR OBJECTS
  // =========================================================

  let finalLabels: any = {};
  let finalIcons: any = {};
  let finalPaths: any = {};

  allowedKeys.forEach(key => {
    if (SIDEBAR_LABELS[key] && projectPath[key]) {
      finalLabels[key] = SIDEBAR_LABELS[key];
      finalIcons[key] = SIDEBAR_ICONS[key];
      finalPaths[key] = projectPath[key];
    }
  });

  // =========================================================
  // 5. PERMISSION-BASED HIDING
  // =========================================================

  // If NOT owner, remove items if they lack specific permissions
  if (lowerRole !== "owner") {

    // Check every key currently in our allowed list
    Object.keys(finalLabels).forEach((sidebarKey) => {

      const backendKey = PERMISSION_MAPPING[sidebarKey];

      // if (sidebarKey === "CAD" || sidebarKey === "TOOLMANAGEMENT"  || sidebarKey === "WORKTEMPLATES") return;

      // If this sidebar item maps to a permission module (e.g. HR, LOGISTICS)
      if (backendKey) {
        // const deptPermissions = permission?.[backendKey];

        // // Check if user has AT LEAST ONE permission set to true
        // const hasAccess = deptPermissions && Object.values(deptPermissions).some(val => val === true);

        const keysToCheck = Array.isArray(backendKey) ? backendKey : [backendKey];

        const hasAccess = keysToCheck.some(key => {
          const deptPermissions = permission?.[key];
          return deptPermissions && Object.values(deptPermissions).some(val => val === true);
        });


        // If no access, remove it from the final objects
        if (!hasAccess) {
          delete finalLabels[sidebarKey];
          delete finalIcons[sidebarKey];
          delete finalPaths[sidebarKey];
        }
      }
    });
  }


  // =========================================================
  // 6. GROUPING & ALPHABETICAL SORTING
  // =========================================================

  // Define your groups
  const SIDEBAR_GROUPS_CONFIG = [
    {
      id: "RATE_CONFIG",
      label: "Rate Configuration",
      keys: ["RATECONIGPRESALES", "RATECONIG", "RATECONIGSTAFF", "RATECONIGMATERIALWITHSTAFF"]
    },
    {
      id: "QUOTE_ENGINE",
      label: "Quote Engine",
      keys: ["WORKTEMPLATE", "PRESALESQUOTE", "INTERNALQUOTE", "QUOTEVARIENT", "QUOTES (CLIENT)"]
    },
    {
      id: "LEAD_COLLECTION",
      label: "Lead Collection",
      keys: ["LEADCOLLECTION", "COSTCALCULATIONLEADFORM", "INSTAGRAMLEAD", "WHATSAPPLEAD", "METALEAD", "METAADSETTING", "VERTICALLIVINGCONFIG"]

    },
    {
      id: "PINCODE_MODULE",
      label: "Pincode Module",
      keys: ["PINCODE", "PINCODEPROJECTSASSIGNMENT", "EXECUTIONPARTNER"]
    },
    {
      id: "EB_MODULE",
      label: "EB Management",
      keys: ["EBDASHBOARD", "PREMISES", "EBLOG", "TARIFF",]
    },
    {
      id: "STUDIO_MODULE",
      label: "Studio",
      keys: ["STUDIO", "STUDIOVARIANT", "CLIENTVARIANT", "LABOURENGINE", "HUB"]
    },
  ];

  // 1. Identify which keys belong to groups
  const groupedKeys = SIDEBAR_GROUPS_CONFIG.flatMap(group => group.keys);

  // 2. Get Standalone items (not in groups) and sort them alphabetically by Label
  const standaloneItems = Object.entries(finalLabels)
    .filter(([key]) => !groupedKeys.includes(key))
    .sort((a, b) => (a[1] as string).localeCompare(b[1] as string));

  // 3. Filter groups (only keep groups that have at least one allowed item) 
  // and sort groups by their own label (Quote Engine vs Rate Configuration)
  const activeGroups = SIDEBAR_GROUPS_CONFIG
    .filter(group => group.keys.some(key => finalLabels[key]))
    .sort((a, b) => a.label.localeCompare(b.label));

  // 4. Combine them: Standalone items + Groups, sorted alphabetically as a whole
  const allSidebarElements = [
    ...standaloneItems.map(([key, value]) => ({ type: 'item', key, label: value })),
    ...activeGroups.map(group => ({ type: 'group', ...group }))
  ].sort((a: any, b) => a.label.localeCompare(b.label));


  // =========================================================
  // 6. RESPONSIVE LOGIC
  // =========================================================
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 470);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);


  return (
    <>
      <div className="flex w-full h-full">
        {isMobile ? (
          <MobileSidebar
            labels={finalLabels}
            path={finalPaths}
            isOpen={isMobileSidebarOpen}
            onClose={() => setIsMobileSidebarOpen(false)}
          />
        ) : (
          <Sidebar
            path={finalPaths}
            labels={finalLabels}
            icons={finalIcons}
            menuStructure={allSidebarElements} // Pass the new sorted structure
          />
        )}

        {/* 3. RIGHT COLUMN: This holds both the Header and the Main content */}
        <div className="flex-1 flex flex-col h-full min-w-0">

          {/* TOP: The new Header Sidebar */}
          <HeaderSidebar
            isMobile={isMobile}
            openMobileSidebar={() => setIsMobileSidebarOpen(true)}
          />
          {/* <main className="!w-[100%] / p-4"> */}
          <main className="flex-1 overflow-y-auto p-4 bg-white/50">
            <Outlet context={{
              projectId, setProjectId, organizationId,
              isMobile,
              isMobileSidebarOpen,
              openMobileSidebar: () => setIsMobileSidebarOpen(true),
              closeMobileSidebar: () => setIsMobileSidebarOpen(false),
            }} />
          </main>
        </div>
      </div>
    </>

  );
};

export default Projects;