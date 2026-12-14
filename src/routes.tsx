import type { RouteObject } from "react-router";
import App from "./App";
import Landing from "./pages/Landing";
import Desktop from "./desktop/Desktop";
import Shell from "./board/Shell";
import { Course, Courses, Settings } from "./pages/Courses";
import Setup from "./pages/Setup";
import Task from "./pages/Task";
import Now from "./pages/Now";
import Assessment from "./pages/Assessment";
import AdditionalSubjects from "./pages/AdditionalSubjects";
import { ProjectDetail, Projects } from "./pages/Projects";

// Every page of the app is listed here, and only here. main.tsx builds the router from this
// array and exposes it as window.__baze.routes so the BAZE preview can list the pages.
// App (src/App.tsx) is the shell around every page; it renders the current page in <Outlet />.
// A page only the owner opens carries handle: { owner: true }: the preview's page list groups it
// apart from the visitor pages. The owner layer is in src/owner/ (src/owner/OWNER.md).
export const routes: RouteObject[] = [
  {
    element: <App />,
    children: [
      { index: true, element: <Desktop /> },
      { element: <Shell />, children: [
        { path: "board", element: <Landing /> },
        { path: "login", element: <Landing /> },
        { path: "setup", element: <Setup /> },
        { path: "subjects", element: <Courses /> },
        { path: "subjects/additional", element: <AdditionalSubjects /> },
        { path: "subjects/:subject", element: <Course /> },
        { path: "projects", element: <Projects /> },
        { path: "projects/:projectId", element: <ProjectDetail /> },
        { path: "task/:id", element: <Task /> },
        { path: "now", element: <Now /> },
        { path: "assessment", element: <Assessment /> },
        { path: "settings", element: <Settings /> },
        { path: "*", element: <Landing /> },
      ] },
    ],
  },
];
