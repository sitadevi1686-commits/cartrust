import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./styles/base.css";
import Landing from "./pages/Landing";
import Garage from "./pages/Garage";

const Showroom = lazy(() => import("./pages/Showroom")); // keeps three.js out of the landing bundle
const Thumbs = lazy(() => import("./pages/Thumbs"));

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Suspense fallback={null}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/garage" element={<Garage />} />
          <Route path="/showroom/:id" element={<Showroom />} />
          {import.meta.env.DEV && <Route path="/thumbs" element={<Thumbs />} />}
        </Routes>
      </Suspense>
    </BrowserRouter>
  </StrictMode>,
);
