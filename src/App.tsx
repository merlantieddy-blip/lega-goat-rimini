import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AuthProvider } from "./context/AuthContext";
import { LeagueProvider } from "./context/LeagueContext";
import { Admin } from "./pages/Admin";
import { ArchivioDeck } from "./pages/ArchivioDeck";
import { Auth } from "./pages/Auth";
import { Calendario } from "./pages/Calendario";
import { Classifica } from "./pages/Classifica";
import { Home } from "./pages/Home";
import { LifePoints } from "./pages/LifePoints";
import { Profilo } from "./pages/Profilo";

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <LeagueProvider>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/classifica" element={<Classifica />} />
              <Route path="/calendario" element={<Calendario />} />
              <Route path="/lifepoints" element={<LifePoints />} />
              <Route path="/archivio-deck" element={<ArchivioDeck />} />
              <Route path="/profilo" element={<Profilo />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/sign-in/*" element={<Auth mode="sign-in" />} />
              <Route path="/sign-up/*" element={<Auth mode="sign-up" />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </LeagueProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
