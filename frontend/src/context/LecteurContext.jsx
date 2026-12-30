import {
    createContext,
    useContext,
    useState,
    useEffect
} from "react";

import { lecteurApi } from "../api/lecteurApi";

const LecteurContext = createContext(null);

export function LecteurProvider({ children }) {

    const [lecteurs, setLecteurs] = useState([]);

    const [lecteurId, setLecteurId] = useState(
        () => localStorage.getItem("lecteurActif") || ""
    );

    const [loading, setLoading] = useState(true);

    const [error, setError] = useState(null);

    const refreshLecteurs = async () => {
        try {
            setError(null);

            const response = await lecteurApi.getAll();

            const data = response.data || [];

            setLecteurs(data);

            setLecteurId(previous => {
                if (data.some(l => l._id === previous)) {
                    return previous;
                }

                return data[0]?._id || "";
            });

        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        refreshLecteurs();
    }, []);

    useEffect(() => {
        if (lecteurId) {
            localStorage.setItem(
                "lecteurActif",
                lecteurId
            );
        } else {
            localStorage.removeItem("lecteurActif");
        }
    }, [lecteurId]);

    const lecteurActif = lecteurs.find(
        lecteur => lecteur._id === lecteurId
    ) || null;

    return (
        <LecteurContext.Provider value={{
            lecteurs,
            lecteurId,
            lecteurActif,
            setLecteurId,
            refreshLecteurs,
            loading,
            error
        }}>
            {children}
        </LecteurContext.Provider>
    );
}

export function useLecteur() {
    return useContext(LecteurContext);
}