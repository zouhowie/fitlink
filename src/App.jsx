import { useState, useEffect, createContext, useContext } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { getUser, init, getGym } from "./lib/store";
import Layout from "./components/Layout";
import Auth from "./pages/Auth";
import TrainingLog from "./pages/TrainingLog";
import SessionHistory from "./pages/SessionHistory";
import Matches from "./pages/Matches";
import Chat from "./pages/Chat";
import Profile from "./pages/Profile";

export const UserContext = createContext(null);

export function useUser() {
  return useContext(UserContext);
}

export default function App() {
  const [user, setUser] = useState(() => getUser());

  useEffect(() => {
    if (user) {
      init(user.gym).catch(console.error);
    }
  }, [user]);

  return (
    <UserContext.Provider value={{ user, setUser }}>
      <BrowserRouter basename={window.location.host.includes("github.io") ? "/fitlink" : "/"}>
        <Routes>
          <Route
            path="/auth"
            element={user ? <Navigate to="/" /> : <Auth />}
          />
          <Route path="/chat/:matchId/:otherId" element={user ? <Chat /> : <Navigate to="/auth" />} />
          <Route element={user ? <Layout /> : <Navigate to="/auth" />}>
            <Route path="/" element={<TrainingLog />} />
            <Route path="/history" element={<SessionHistory />} />
            <Route path="/matches" element={<Matches />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </UserContext.Provider>
  );
}
