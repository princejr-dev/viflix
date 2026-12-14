import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { LibraryProvider } from "./context/LibraryContext";

// Chargement à la demande (chaque page devient un petit fichier séparé)
const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/Login"));
const Home = lazy(() => import("./pages/Home"));
const DramaDetail = lazy(() => import("./pages/DramaDetail"));

// Écran de transition ultra-léger assorti à ton fond #09090d (sans flash blanc)
function PageLoader() {
  return (
    <div className="min-h-screen bg-[#09090d] flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-[#c74545] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LibraryProvider>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/home" element={<Home />} />
            <Route path="/drama/:id" element={<DramaDetail />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </LibraryProvider>
    </AuthProvider>
  );
}
