import {
    BrowserRouter,
    Routes,
    Route
} from "react-router-dom";

import { Toaster } from "react-hot-toast";

import { LecteurProvider } from "./context/LecteurContext";

import MainLayout from "./components/layout/MainLayout";

import Dashboard from "./pages/Dashboard";
import Lecteurs from "./pages/Lecteurs";
import Livres from "./pages/Livres";
import Themes from "./pages/Themes";
import Emprunts from "./pages/Emprunts";
import Appreciations from "./pages/Appreciations";
import Recommandations from "./pages/Recommandations";
import Synchronisation from "./pages/Synchronisation";
import NotFound from "./pages/NotFound";

export default function App() {
    return (
        <BrowserRouter>
            <LecteurProvider>

                <Toaster
                    position="top-right"
                    toastOptions={{
                        duration: 4000,
                        style: {
                            borderRadius: "12px",
                            padding: "14px"
                        }
                    }}
                />

                <Routes>
                    <Route element={<MainLayout />}>

                        <Route
                            index
                            element={<Dashboard />}
                        />

                        <Route
                            path="lecteurs"
                            element={<Lecteurs />}
                        />

                        <Route
                            path="livres"
                            element={<Livres />}
                        />

                        <Route
                            path="themes"
                            element={<Themes />}
                        />

                        <Route
                            path="emprunts"
                            element={<Emprunts />}
                        />

                        <Route
                            path="appreciations"
                            element={<Appreciations />}
                        />

                        <Route
                            path="recommandations"
                            element={<Recommandations />}
                        />

                        <Route
                            path="synchronisation"
                            element={<Synchronisation />}
                        />

                        <Route
                            path="*"
                            element={<NotFound />}
                        />

                    </Route>
                </Routes>

            </LecteurProvider>
        </BrowserRouter>
    );
}