// import type { RouteObject } from "react-router-dom";
// import { StudioMainPage } from "../pages/StudioMainPage";
// // import { StudioDocumentsPage } from "../pages/StudioDocumentsPage";
// import { SharedStudioPage } from "../pages/SharedStudioPage";
// import { StudioSettingsPage } from "../pages/StudioSettingsPage";
// import { StudioSinglePage } from "../pages/StudioSinglePage";
// import { STUDIO_SHARE_PATH } from "./studioPaths";

// /**
//  * Add these as children of the organisation route that provides ":organizationId", for example
//  *   { path: ":organizationId", children: [...otherRoutes, ...studioRoutes] }
//  * Pages navigate relatively ("../single/:id", "../../main"), so the parent path can be anything.
//  */
// export const studioRoutes: RouteObject[] = [
//   { path: "studio/main", element: <StudioMainPage /> },
//   { path: "studio/single/:id", element: <StudioSinglePage /> },
//   // { path: "studio/documents/:id", element: <StudioDocumentsPage /> },
//   { path: "studio/settings", element: <StudioSettingsPage /> },
// ];

// /**
//  * PUBLIC: the client's read-only 3D / 360° page. Add at the TOP level of the router, outside sign-in, e.g.
//  *   createBrowserRouter([...studioPublicRoutes, { path: "/", element: <SignedInLayout />, children: [...] }])
//  */
// export const studioPublicRoutes: RouteObject[] = [{ path: `${STUDIO_SHARE_PATH}/:shareToken`, element: <SharedStudioPage /> }];

// export default studioRoutes;
