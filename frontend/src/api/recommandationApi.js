import api from "./axios";

export const recommandationApi = {
    getAll: (lecteurId, limit = 10) =>
        api.get(`/recommandations/${lecteurId}`, {
            params: { limit }
        }),

    getLecturesCommunes: (lecteurId, limit = 10) =>
        api.get(
            `/recommandations/${lecteurId}/lectures-communes`,
            { params: { limit } }
        ),

    getLecteursSimilaires: (lecteurId, limit = 10) =>
        api.get(
            `/recommandations/${lecteurId}/lecteurs-similaires`,
            { params: { limit } }
        ),

    getThemesFavoris: (lecteurId, limit = 10) =>
        api.get(
            `/recommandations/${lecteurId}/themes-favoris`,
            { params: { limit } }
        )
};