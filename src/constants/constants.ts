import noimg from '../assets/no image.jpeg'

export const SIDEBAR_LABELS: Record<string, string> = {
  //   DASHBOARD: "Dashboard",
  PROJECTS: "Projects",
  // PROJECTCONFIGURATION: "Project"
  SHORTLIST: "Reference Design",
  // SHORTLISTMICA: "Mica Designs",
  ORGANIZATION: "Organization",
  COMMONORDER: "Common Order",
  SUBCONTRACT: `Sub Contract`,
  CAD: "CAD Analytics",
  TOOLMANAGEMENT: "Tools & Hardware Management",
  HR: "HR Dept",
  LOGISTICS: "Logistics",
  PROCUREMENT: "Procurement",
  ACCOUNTING: "Accounting",
  DESIGNLAB: "Design Lab",
  // CUSTOMERACCOUNT: "Customer",
  // INVOICEACCOUNT: "Invoice",
  LEADCOLLECTION: "Lead Collections",
  COSTCALCULATIONLEADFORM: " Cost Calculator Leads",
  INSTAGRAMLEAD: "Instagram Leads",
  WHATSAPPLEAD: "Whatsapp Leads",
  METALEAD: "Meta Leads",
  METAADSETTING: "Meta Ad Setting",
  VERTICALLIVINGCONFIG: "Vertical Living Configuration",
  CUTLIST: "Cutlist Generation",
  LIBRARYDESIGN: "Library Design",
  STUDIO: "Studios",
  STUDIOVARIANT: "Studio Variant",
  CLIENTVARIANT: "Client Studio",
  LABOURENGINE: "Labour Engine",
  HUB: "Hubs",

  PINCODE: `Pincode Master`,
  PINCODEMAPPING: `Pincode and Vendor Mapping`,
  PINCODEPROJECTSASSIGNMENT: "Partner Project Allocation",
  EXECUTIONPARTNER: "Execution Partner",


  CALCULATOR: "Calculator",
  INSTANTCOSTCALCULATION: "Instant Cost Calculation",

  MATERIAL_SHOP_DOCS: "Shop Quotations",
  RATECONIGPRESALES: "Rate Config (Pre Sales)",
  RATECONIG: "Rate Config (Material)",
  RATECONIGSTAFF: "Rate Config (Staff)",
  RATECONIGMATERIALWITHSTAFF: "Rate Config (Material & Staff)",
  WORKTEMPLATE: "Work Data Templates",
  PRESALESQUOTE: "Pre Sales Quote",
  INTERNALQUOTE: "Internal Quote",
  QUOTEVARIENT: "Quote Varient",
  "QUOTES (CLIENT)": "Quotes for Clients",
  WORKLIBRARY: "Work Library",
  STAFFTASK: "Staff Tasks",
  SINGLESTAFFTASK: "Tasks",
  MATERIALINVENTORY: "Product Inventory",

  EBLOG: "EB Logs",
  PREMISES: "Premises",
  EBDASHBOARD: "EB Dashboard",
  TARIFF: "Tariff Settings"

  // NOTIFICATION: "Notification",

  // ISSUES: "Issues",
  // COLLABORATION: "Collaboration",
  // TASKS: "Tasks",
  // PHASES: "Phases",
};

export const SIDEBAR_ICONS: Record<string, string> = {
  PROJECTS: "fa-solid fa-city text-2xl",
  SHORTLIST: "fa-solid fa-object-group text-2xl",
  // SHORTLISTMICA: "fa-solid fa-object-group text-2xl",
  ORGANIZATION: "fa-solid fa-building text-2xl",
  COMMONORDER: "fa-solid fa-box text-2xl",
  SUBCONTRACT: "fa-solid fa-person-digging text-2xl",
  CAD: "fas fa-wand-magic-sparkles text-2xl",
  TOOLMANAGEMENT: "fas fa-tools text-2xl",


  HR: "fa-solid fa-users text-2xl",
  LOGISTICS: "fa-solid fa-dolly text-2xl",
  PROCUREMENT: "fa-solid fa-box-open text-2xl",
  ACCOUNTING: "fas fa-money-bill-wave text-2xl",
  DESIGNLAB: "fas fa-layer-group text-2xl",

  // CUSTOMERACCOUNT: "fas fa-user text-2xl",
  // INVOICEACCOUNT: "fas fa-note text-2xl",
  // CUTLIST: "fas fa-measurement text-2xl",
  LEADCOLLECTION: "fas fa-file-alt text-2xl",
  COSTCALCULATIONLEADFORM: "fas fa-calculator text-2xl",
  INSTAGRAMLEAD: "fas fa-instagram text-2xl",
  METALEAD: "fas fa-facebook text-2xl",
  METAADSETTING: "fas fa-gear text-2xl",
  WHATSAPPLEAD: "fas fa-whatsapp text-2xl",
  CUTLIST: "fas fa-scissors text-2xl",
  LIBRARYDESIGN: "fas fa-swatchbook text-2xl",
  STUDIO: "fas fa-file-invoice text-2xl",
  STUDIOVARIANT: "fas fa-file-invoice text-2xl",
  CLIENTVARIANT: "fas fa-file-invoice text-2xl",
  LABOURENGINE: "fas fa-person-digging text-2xl",
  HUB: "fas fa-building text-2xl",

  PINCODE: `fas fa-map-marker-alt text-2xl`,
  PINCODEMAPPING: `fas fa-map text-2xl`,
  PINCODEPROJECTSASSIGNMENT: "fas fa-diagram-project text-2xl",
  EXECUTIONPARTNER: "fas fa-digging text-2xl",


  CALCULATOR: "fas fa-calculator text-2xl",
  INSTANTCOSTCALCULATION: "fas fa-calculator text-2xl",
  MATERIAL_SHOP_DOCS: "fas fa-file-invoice text-2xl",
  RATECONIGPRESALES: "fas fa-box-archive text-2xl",
  RATECONIG: "fas fa-box-archive text-2xl",
  RATECONIGSTAFF: "fa-solid fa-person-digging text-2xl",
  RATECONIGMATERIALWITHSTAFF: "fa-solid fa-calculator text-2xl",
  WORKTEMPLATE: "fa-solid fa-clipboard-list text-2xl",
  PRESALESQUOTE: "fas fa-file-alt text-2xl",
  INTERNALQUOTE: "fas fa-file text-2xl",
  QUOTEVARIENT: "fas fa-file-invoice text-2xl",
  "QUOTES (CLIENT)": "fas fa-users text-2xl",
  WORKLIBRARY: "fas fa-code-fork text-2xl",
  STAFFTASK: "fa-solid fa-list-check text-2xl",
  SINGLESTAFFTASK: "fas fa-object-group text-2xl",
  MATERIALINVENTORY: "fa-solid fa-object-group text-2xl",
  // NOTIFICATION: "fas fa-message",

  EBLOG: "fas fa-bolt",
  PREMISES: "fas fa-building",
  EBDASHBOARD: "fas fa-chart-pie",
  TARIFF: "fas fa-file-invoice"

  // ISSUES: "fa-solid fa-bug text-2xl",
  // COLLABORATION: "fa-solid fa-user-group text-2xl",
  // TASKS: "fa-solid fa-list text-2xl",
  // PHASES: "fa-solid fa-briefcase text-2xl",
}


export const LOGIN_ICONS_LOGIN_GROUP = {
  // ADMIN: "fas fa-user-tie text-2xl",
  // STAFF: "fas fa-user-gear text-2xl",
  // CTO: "fas fa-users-gear text-2xl",
  // WORKER: "fas fa-hard-hat text-2xl",
  // CLIENT: "fas fa-user text-2xl",
  COMMONLOGIN: "fas fa-user-tie text-2xl", // 👈 Add this line
  PUBLICORDERS: `fas fa-box text-2xl`,

}

export const LOGIN_LABELS = {
  // ADMIN: `Admin Login`,
  // STAFF: `Staff Login`,
  // CTO: `CTO Login`,
  // WORKER: `Worker Login`,
  // CLIENT: `Client Login`,
  COMMONLOGIN: "Login", // 👈 Add this line
  PUBLICORDERS: `Public Orders`,
}

export const ORGANIZATION_ICONS: Record<string, string> = {
  INVITECTO: "fa-solid fa-user-tie text-2xl",
  INVITESTAFFS: "fa-solid fa-user text-2xl",
  ROLESPERMISSIONS: "fa-solid fa-dashboard text-2xl",
  DETAILS: "fa-solid fa-building text-2xl",
  ALLORGS: "fa-solid fa-buildings text-2xl",
  PROJECTS: "fa-solid fa-city  text-2xl",
  PLAN: "fa-solid fa-wallet  text-2xl",
  PROFILE: "fa-solid fa-user-gear  text-2xl",
  MODULAR: "fa-solid fa-box  text-2xl",
  // SETTINGS: "fa-solid fa-gear  text-2xl",
  // EXTERNAL: "fa-solid fa-boxes-stacked text-2xl",
}

export const ORGANIZATION_LABELS: Record<string, string> = {
  INVITECTO: "Invite CTO",
  INVITESTAFFS: "Invite Staffs",
  ROLESPERMISSIONS: "Roles And Permission",
  DETAILS: "Org Details",
  ALLORGS: "All Organizations",
  PROJECTS: "Projects",
  PLAN: "Upgrade Plan",
  PROFILE: "User Profile",
  MODULAR: "Modular Units",
  // SETTINGS: "Settings",
  // EXTERNAL: "External Units",
}

export const PROJECTS_LABELS: Record<string, string> = {
  // MATERIALS: "Materials",
  // LABOURS: "Labours",
  // TRANSPORTATION: "Transportation",
  // DOCUMENTATION: "Documentation",
  INVENTORY: "Inventory",
  WORKERS: "Invite Workers",
  INVITECLIENT: "Invite Client",
  ONBOARDING: "Onboarding",
  PREREQUISTIES: "Prerequisites",
  REQUIREMENTFORM: "Requirement Form",
  SITEMEASUREMENT: "Site Measurement",
  SAMPLEDESIGN: "Sample Designs",
  DESIGNAPPROVAL: "Design Approval",

  WORKSCHEDULE: "Work Schedule",
  TECHNICALCONSULTANT: "Technical consultantation",
  // TICKETOPERATIONS: "Ticket Operations",
  // SELECTSTAGE: "Select Stage",
  // EXTERNAL: "External Units",
  // MATERIALSELECTION: "Material Selection",
  // COSTESTIMATION: "Cost Estimation",
  PAYMENTCONFIRMATION: "Payment Stage",
  // QUOTEPDF: "Quote Pdfs",
  MODULARUNIT: "Modular Units",
  ORDERMATERIALS: "Ordering Material",
  MATERIALARRIVED: "Material Arrival",
  INSTALLATION: "Installation & execution",
  QUALITYCHECK: "Quality Check",
  CLEANINGSANITATION: "Cleaning & Sanitation",
  PROJECTDELIVERY: "Project Delivery",
}


export const PROJECTS_ICONS: Record<string, string> = {
  // MATERIALS: "fa-solid fa-cubes-stacked text-2xl",
  // LABOURS: "fa-solid fa-users text-2xl",
  // TRANSPORTATION: "fa-solid fa-road text-2xl",
  // DOCUMENTATION: "fa-solid fa-file text-2xl",
  INVENTORY: "fa-solid fa-boxes-stacked text-2xl",
  WORKERS: "fa-solid fa-circle-info text-2xl",
  INVITECLIENT: "fa-solid fa-user-group text-2xl",
  ONBOARDING: "fa-solid fa-user text-2xl",
  PREREQUISTIES: "fa-solid fa-clipboard text-2xl",
  REQUIREMENTFORM: "fa-solid fa-pencil text-2xl",
  SITEMEASUREMENT: "fa-solid fa-building text-2xl",
  SAMPLEDESIGN: "fa-solid fa-object-group text-2xl",
  DESIGNAPPROVAL: "fa-solid fa-object-group text-2xl",
  WORKSCHEDULE: "fas fa-digging text-2xl",
  TECHNICALCONSULTANT: "fa-solid fa-comments text-2xl",
  // TICKETOPERATIONS: "fas fa-ticket text-2xl",

  // SELECTSTAGE: "fa-solid fa-square-check text-2xl",
  // EXTERNAL: "fa-solid fa-boxes-stacked text-2xl",
  // MATERIALSELECTION: "fas fa-box text-2xl",
  // COSTESTIMATION: "fa-solid fa-money-bill-1-wave text-2xl",
  PAYMENTCONFIRMATION: "fa-solid fa-money-bill-wave text-2xl",
  // QUOTEPDF: "fas fa-file-invoice text-2xl",
  MODULARUNIT: "fa-solid fa-box text-2xl",
  ORDERMATERIALS: "fa-solid fa-shopping-cart text-2xl",
  MATERIALARRIVED: "fa-solid fa-receipt text-2xl",
  INSTALLATION: "fas fa-tools text-2xl",
  QUALITYCHECK: "fas fa-check-double text-2xl",
  CLEANINGSANITATION: "fas fa-broom text-2xl",
  PROJECTDELIVERY: "fas fa-handshake text-2xl",
}



export const MAIN_PATH_LABEL: Record<any, string> = {
  // labourlist: "Labours",
  // materiallist: "Materials",
  // transportationlist: "Transportation",
  workers: "Workers",
  inviteclient: "Invite Client",
  requirementform: "1 Requirement Form",
  sitemeasurement: "2 Site Measurement",
  sampledesign: "3 Sample Designs",
  technicalconsultant: "4 Technical consultant",
  SELECTSTAGE: "5 Select Stage",
  modularunits: "5 Modular Unit",
  externalunits: "5.1 External Unit",
  materialselection: "5 Material Selection",
  costestimation: "6 Cost Estiamtion",
  paymentconfirmation: "7 Payment Stage",
  ordermaterial: "8 Ordering Material",
  materialarrival: "9 Material Arrival",
  workmainschedule: "10 Work Schedule",
  installation: "11 Installation and execution",
  qualitycheck: "12 Quality Check",
  cleaning: "13 Cleaning & Sanitation",
  projectdelivery: "14 Project Delivery",
}


export const MAIN_PATH_ICON: Record<any, string> = {
  labourlist: "LABOURS",
  materiallist: "MATERIALS",
  transportationlist: "TRANSPORTATION",
  workers: "WORKERS",
  inviteclient: "INVITECLIENT",
  requirementform: "REQUIREMENTFORM",
  sitemeasurement: "SITEMEASUREMENT",
  sampledesign: "SAMPLEDESIGN",
  modularunits: "MODULARUNIT",
  externalunits: "EXTERNAL",
  selectstage: "SELECTSTAGE",
  technicalconsultant: "TECHNICALCONSULTANT",
  materialselection: "MATERIALSELECTION",
  costestimation: "COSTESTIMATION",
  paymentconfirmation: "PAYMENTCONFIRMATION",
  ordermaterial: "ORDERMATERIALS",
  materialarrival: "MATERIALARRIVED",
  workmainschedule: "WORKSCHEDULE",
  installation: "INSTALLATION",
  qualitycheck: "QUALITYCHECK",
  cleaning: "CLEANINGSANITATION",
  projectdelivery: "PROJECTDELIVERY",
}

export const NO_IMAGE = noimg

export const COMPANY_DETAILS = {
  COMPANY_NAME: "Vertical Living",
  COMPANY_LOGO: "https://th.bing.com/th/id/OIP.Uparc9uI63RDb82OupdPvwAAAA?w=80&h=80&c=1&bgcl=c77779&r=0&o=6&dpr=1.3&pid=ImgRC"
}


// SUBSCRIPTION PLANS


export const plans = [
  {
    key: "basic",
    name: "Basic",
    price: 1000,
    color: "border-blue-500",
    btnColor: "bg-blue-600 hover:bg-blue-700",
    planNameColor: "text-blue-700",
    features: ["✔ 5 Roles Allowed", "✔ Email Notification", "✔ Timer Functionality", "✔ Image Upload", "✔ PDF Upload", "✔ Assign Staffs", "✔ Cost Estimation"],
    // features: ["✔ 5 Roles Allowed", "✔ Email Notification", "✔ Timer Functionality", "✔ Image Upload","✔ PDF Upload",  "✘ No Analytics", ],
    available: true,
  },
  {
    key: "advanced",
    name: "Advanced",
    price: 0,
    color: "border-purple-500",
    btnColor: "bg-purple-600 hover:bg-purple-700",
    planNameColor: "text-purple-700",
    features: [],
    available: false,
  },
  {
    key: "enterprise",
    name: "Enterprise",
    price: 0,
    color: "border-rose-500",
    btnColor: "bg-rose-600 hover:bg-rose-700",
    planNameColor: "text-rose-700",
    features: [],
    available: false,
  },
];

export const requiredFieldsByRoomOrderMaterials: Record<string, string[]> = {
  carpentry: ["material", "brandName", "specification", "quantity", "unit", "remarks"],
  hardware: ["item", "size", "material", "brandName", "quantity", "unit", "remarks"],
  electricalFittings: ["item", "specification", "quantity", "unit", "remarks"],
  tiles: ["type", "brandName", "size", "quantity", "unit", "remarks"],
  ceramicSanitaryware: ["item", "specification", "quantity", "unit", "remarks"],
  paintsCoatings: ["type", "brandName", "color", "quantity", "unit", "remarks"],
  lightsFixtures: ["type", "brandName", "specification", "quantity", "unit", "remarks"],
  glassMirrors: ["type", "brandName", "size", "thickness", "quantity", "remarks"],
  upholsteryCurtains: ["item", "fabric", "color", "quantity", "unit", "remarks"],
  falseCeilingMaterials: ["item", "specification", "quantity", "unit", "remarks"]
};


export const brandNamesByRoomKey: Record<string, string[]> = {
  carpentry: [
    "Greenply",
    "CenturyPly",
    "Kitply",
    "Archidply",
    "Merino Laminates",
    "Action TESA",
    "Austin Plywood"
  ],

  hardware: [
    "Hettich",
    "Hafele",
    "Ebco",
    "Godrej Locks",
    "Dorset",
    "Ozone",
    "Blum",
    "Yale"
  ],

  electricalFittings: [
    "Havells",
    "Anchor by Panasonic",
    "Legrand",
    "Schneider Electric",
    "GM Modular",
    "Wipro",
    "Philips",
    "Syska"
  ],

  tiles: [
    "Kajaria",
    "Somany",
    "Nitco",
    "Orientbell",
    "Johnson Tiles",
    "Varmora",
    "Asian Granito"
  ],

  ceramicSanitaryware: [
    "Hindware",
    "Jaquar",
    "CERA",
    "Parryware",
    "Kohler India",
    "Roca India"
  ],

  paintsCoatings: [
    "Asian Paints",
    "Berger Paints",
    "Nerolac Paints",
    "Dulux Paints",
    "Indigo Paints",
    "Shalimar Paints"
  ],

  lightsFixtures: [
    "Philips Lighting",
    "Syska LED",
    "Wipro Lighting",
    "Havells",
    "Crompton",
    "Bajaj Electricals"
  ],

  glassMirrors: [
    "Saint-Gobain",
    "Modiguard",
    "AIS Glass",
    "HNG Float Glass",
    "Gold Plus Glass"
  ],

  upholsteryCurtains: [
    "D’Decor",
    "Fabindia",
    "Bombay Dyeing",
    "Raymond Furnishings",
    "Spaces Home & Beyond"
  ],

  falseCeilingMaterials: [
    "Gyproc by Saint-Gobain",
    "Armstrong Ceilings",
    "USG Boral",
    "Everest Industries",
    "Shera"
  ]
};




export const requiredFieldsByRoomArrival: Record<string, string[]> = {
  carpentry: ["material", "brandName", "specification", "quantity", "unit", "remarks", "image", "verifiedByAccountant"],
  hardware: ["item", "size", "material", "brandName", "quantity", "unit", "remarks", "image", "verifiedByAccountant"],
  electricalFittings: ["item", "specification", "quantity", "unit", "remarks", "image", "verifiedByAccountant"],
  tiles: ["type", "brandName", "size", "quantity", "unit", "remarks", "image", "verifiedByAccountant"],
  ceramicSanitaryware: ["item", "specification", "quantity", "unit", "remarks", "image", "verifiedByAccountant"],
  paintsCoatings: ["type", "brandName", "color", "quantity", "unit", "remarks", "image", "verifiedByAccountant"],
  lightsFixtures: ["type", "brandName", "specification", "quantity", "unit", "remarks", "image", "verifiedByAccountant"],
  glassMirrors: ["type", "brandName", "size", "thickness", "quantity", "remarks", "image", "verifiedByAccountant"],
  upholsteryCurtains: ["item", "fabric", "color", "quantity", "unit", "remarks", "image", "verifiedByAccountant"],
  falseCeilingMaterials: ["item", "specification", "quantity", "unit", "remarks", "image", "verifiedByAccountant"]
};


export const predefinedOptionsRooms: any = {
  brandName: {
    carpentry: ["Greenply", "Century", "Kitply", "Archid", "Austin"],
    hardware: ["Hettich", "Hafele", "Blum", "Godrej"],
    tiles: ["Kajaria", "Somany", "Johnson", "Nitco"],
    paintsCoatings: ["Asian Paints", "Berger", "Dulux"],
    lightsFixtures: ["Philips", "Syska", "Wipro"],
    glassMirrors: ["Saint-Gobain", "Modiguard", "Asahi"],
    ceramicSanitaryware: ["Cera", "Parryware", "Hindware"],
  },
  fabric: {
    upholsteryCurtains: ["Cotton", "Linen", "Velvet", "Polyester", "Silk"],
  },
};





export const PREDEFINED_ROOMS = [
  "Living Room",
  "Bedroom",
  "Kitchen",
  "Dining Room",
  "Balcony",
  "Foyer Area",
  "Terrace",
  "Study Room",
  "Car Parking",
  "Garden",
  "Storage Room",
  "Entertainment Room",
  "Home Gym"
];





export const roles = [
  "payment",
  "billing",
  "hr",
  "accounts",
  "designlab",
  "ordermaterial",
  "carpentor",
  "procurement",
  "logistics"
];





// FOR WORKER LABLES
// ✅ STEP LABELS AND INSTRUCTIONS for Workers Wall Painting SOP

export const WORKER_WALL_PAINTING_STEPS = [
  {
    stepNumber: 1,
    label: "Identify Painting Area",
    rules: [
      "Measure and record room dimensions (length, width, height) in feet and inches using a measuring tape or laser tool.",
      "Take high-resolution photos of all walls, corners, and ceiling edges for supervisor reference.",
      "Highlight and document any cracks, dampness, or surface irregularities that need attention.",
      "Upload details of the paint brand and colour code selected for approval before proceeding.",
    ],
  },
  {
    stepNumber: 2,
    label: "Protect Flooring and Items",
    rules: [
      "Cover the floor using durable plastic sheets or canvas drop cloths to prevent paint spillage.",
      "Move all movable furniture to the center of the room and cover them securely with protective sheets.",
      "Apply masking tape to skirting boards, switches, sockets, and window trims for protection.",
    ],
  },
  {
    stepNumber: 3,
    label: "Surface Preparation",
    rules: [
      "Clean all walls thoroughly to remove dust, dirt, and grease spots.",
      "Scrape off any old loose paint using a putty knife.",
      "Fill cracks and holes with quality wall putty and allow it to dry.",
      "Sand the surface to ensure a smooth and even base for putty application.",
    ],
  },
  {
    stepNumber: 4,
    label: "First Coat of Putty",
    rules: [
      "Apply the first coat of wall putty using a broad putty knife for even application.",
      "Allow sufficient drying time as per the manufacturer’s guidelines.",
      "Lightly sand the surface to remove any excess material and achieve a smooth finish.",
    ],
  },
  {
    stepNumber: 5,
    label: "Second Coat of Putty",
    rules: [
      "Apply a second coat of wall putty for a fine, uniform surface.",
      "After drying, sand the surface again to ensure it is perfectly smooth and ready for scrubbing.",
      "Clean all dust particles with a dry cloth before proceeding.",
    ],
  },
  {
    stepNumber: 6,
    label: "Scrubbing the Wall",
    rules: [
      "After applying two coats of putty, scrub the wall surface to eliminate any rough patches.",
      "Choose between manual scrubbing (using sandpaper for small areas and edges) or machine scrubbing (for large walls, ensuring consistency and time-saving).",
      "Scrub in circular motions and clean off all dust after scrubbing.",
    ],
  },
  {
    stepNumber: 6,
    label: "Primer Application",
    rules: [
      "Apply one uniform coat of primer using a roller or brush.",
      "Allow the primer to dry completely before moving to paint application.",
    ],
  },
  {
    stepNumber: 7,
    label: "First Coat of Paint",
    rules: [
      "Apply the first coat of approved paint using consistent strokes to avoid streaks.",
      "Allow sufficient drying time before applying the second coat.",
    ],
  },
  {
    stepNumber: 8,
    label: "Second Coat of Paint",
    rules: [
      "Apply the second coat of paint for a smooth, uniform finish.",
      "Inspect walls for any missed spots and touch up as required.",
    ],
  },
  {
    stepNumber: 9,
    label: "Final Finishing and Cleanup",
    rules: [
      "Conduct a final inspection of all painted surfaces for uniformity.",
      "Carefully remove all masking tape to avoid peeling paint.",
      "Clean up the workspace, remove protective sheets, and reset furniture.",
    ],
  },
];




// ✅ ADMIN WALL PAINTING SOP STEPS

export const ADMIN_WALL_PAINTING_STEPS = [
  {
    stepNumber: 1,
    label: "Identify Painting Area",
    rules: [
      "Review worker-uploaded images and details for Step 1.",
      "Verify if all tasks were completed as per standard operating procedures.",
      "Approve if satisfactory, or add notes and upload correction images if changes are required.",
    ],
  },
  {
    stepNumber: 2,
    label: "Protect Flooring and Items",
    rules: [
      "Review worker-uploaded images and details for Step 2.",
      "Verify if all tasks were completed as per standard operating procedures.",
      "Approve if satisfactory, or add notes and upload correction images if changes are required.",
    ],
  },
  {
    stepNumber: 3,
    label: "Surface Preparation",
    rules: [
      "Review worker-uploaded images and details for Step 3.",
      "Verify if all tasks were completed as per standard operating procedures.",
      "Approve if satisfactory, or add notes and upload correction images if changes are required.",
    ],
  },
  {
    stepNumber: 4,
    label: "First Coat of Putty",
    rules: [
      "Review worker-uploaded images and details for Step 4.",
      "Verify if all tasks were completed as per standard operating procedures.",
      "Approve if satisfactory, or add notes and upload correction images if changes are required.",
    ],
  },
  {
    stepNumber: 5,
    label: "Second Coat of Putty",
    rules: [
      "Review worker-uploaded images and details for Step 5.",
      "Verify if all tasks were completed as per standard operating procedures.",
      "Approve if satisfactory, or add notes and upload correction images if changes are required.",
    ],
  },
  {
    stepNumber: 6,
    label: "Scrubbing the Wall",
    rules: [
      "Review worker-uploaded images and details for Step 6.",
      "Verify if all tasks were completed as per standard operating procedures.",
      "Approve if satisfactory, or add notes and upload correction images if changes are required.",
    ],
  },
  {
    stepNumber: 7,
    label: "Primer Application",
    rules: [
      "Review worker-uploaded images and details for Step 7.",
      "Verify if all tasks were completed as per standard operating procedures.",
      "Approve if satisfactory, or add notes and upload correction images if changes are required.",
    ],
  },
  {
    stepNumber: 8,
    label: "First Coat of Paint",
    rules: [
      "Review worker-uploaded images and details for Step 8.",
      "Verify if all tasks were completed as per standard operating procedures.",
      "Approve if satisfactory, or add notes and upload correction images if changes are required.",
    ],
  },
  {
    stepNumber: 9,
    label: "Second Coat of Paint",
    rules: [
      "Review worker-uploaded images and details for Step 9.",
      "Verify if all tasks were completed as per standard operating procedures.",
      "Approve if satisfactory, or add notes and upload correction images if changes are required.",
    ],
  },
  {
    stepNumber: 10,
    label: "Final Finishing and Cleanup",
    rules: [
      "Review worker-uploaded images and details for Step 10.",
      "Verify if all tasks were completed as per standard operating procedures.",
      "Approve if satisfactory, or add notes and upload correction images if changes are required.",
    ],
  },
];
