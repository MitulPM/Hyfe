/** Test-only fixture rendering the actual AdminPreview component without a server account.
 * Production loader/authority is deliberately NOT qualified by this test. */
import React from "react";
import {createRoot} from "react-dom/client";
import {createMemoryRouter,RouterProvider} from "react-router";
import AdminPreview from "../../../app/routes/admin-preview";
import "../../../app/app.css";
const router=createMemoryRouter([{path:"/app/admin/preview",Component:AdminPreview,loader:()=>({authorized:true})},{path:"/app/settings/approvals",element:<p>Test fixture exit only.</p>}],{initialEntries:["/app/admin/preview"]});
createRoot(document.getElementById("lab-root")!).render(<RouterProvider router={router}/>);
