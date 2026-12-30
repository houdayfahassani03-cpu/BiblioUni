
import Lecteur from "../models/Lecteur.js";
import Livre from "../models/Livre.js";
import Theme from "../models/Theme.js";
import Emprunt from "../models/Emprunt.js";
import Appreciation from "../models/Appreciation.js";

// ==========================================
// STATISTIQUES GENERALES
// ==========================================

export const getStatistiquesGenerales = async () => {

    const maintenant = new Date();

    const [
        totalLecteurs,
        totalLivres,
        livresDisponibles,
        totalThemes,
        totalEmprunts,
        empruntsEnCours,
        empruntsRetournes,
        empruntsAnnules,
        empruntsEnRetard,
        totalAppreciations
    ] = await Promise.all([

        Lecteur.countDocuments(),

        Livre.countDocuments(),

        Livre.countDocuments({
            disponible: true
        }),

        Theme.countDocuments(),

        Emprunt.countDocuments({
            statut: { $ne: "annule" }
        }),

        Emprunt.countDocuments({
            statut: "en_cours"
        }),

        Emprunt.countDocuments({
            statut: "retourne"
        }),

        Emprunt.countDocuments({
            statut: "annule"
        }),

        Emprunt.countDocuments({
            statut: "en_cours",
            dateRetourPrevue: {
                $lt: maintenant
            }
        }),

        Appreciation.countDocuments()
    ]);

    return {
        totalLecteurs,
        totalLivres,
        livresDisponibles,
        livresIndisponibles:
            totalLivres - livresDisponibles,
        totalThemes,
        totalEmprunts,
        empruntsEnCours,
        empruntsRetournes,
        empruntsAnnules,
        empruntsEnRetard,
        totalAppreciations
    };
};

// ==========================================
// EMPRUNTS PAR MOIS
// ==========================================

export const getEmpruntsMensuels = async () => {

    const maintenant = new Date();

    const debut = new Date(Date.UTC(
        maintenant.getUTCFullYear(),
        maintenant.getUTCMonth() - 11,
        1
    ));

    const fin = new Date(Date.UTC(
        maintenant.getUTCFullYear(),
        maintenant.getUTCMonth() + 1,
        1
    ));

    const resultats = await Emprunt.aggregate([
        {
            $match: {
                statut: { $ne: "annule" },
                dateEmprunt: {
                    $gte: debut,
                    $lt: fin
                }
            }
        },
        {
            $group: {
                _id: {
                    $dateToString: {
                        format: "%Y-%m",
                        date: "$dateEmprunt",
                        timezone: "UTC"
                    }
                },
                total: { $sum: 1 }
            }
        },
        {
            $sort: { _id: 1 }
        }
    ]);

    const statistiques = new Map(
        resultats.map(item => [
            item._id,
            item.total
        ])
    );

    const mois = [];

    for (let i = 0; i < 12; i++) {

        const date = new Date(Date.UTC(
            debut.getUTCFullYear(),
            debut.getUTCMonth() + i,
            1
        ));

        const cle = date.toISOString().slice(0, 7);

        mois.push({
            mois: cle,
            total: statistiques.get(cle) || 0
        });
    }

    return mois;
};

// ==========================================
// TOP 5 DES LIVRES
// ==========================================

export const getTopLivres = async () => {

    return Emprunt.aggregate([
        {
            $match: {
                statut: { $ne: "annule" }
            }
        },
        {
            $group: {
                _id: "$livreId",
                totalEmprunts: { $sum: 1 }
            }
        },
        {
            $sort: {
                totalEmprunts: -1,
                _id: 1
            }
        },
        {
            $limit: 5
        },
        {
            $lookup: {
                from: "livres",
                localField: "_id",
                foreignField: "_id",
                as: "livre"
            }
        },
        {
            $unwind: "$livre"
        },
        {
            $project: {
                _id: 0,
                livreId: "$_id",
                titre: "$livre.titre",
                auteur: "$livre.auteur",
                disponible: "$livre.disponible",
                totalEmprunts: 1
            }
        }
    ]);
};

// ==========================================
// EMPRUNTS EN RETARD
// ==========================================

export const getEmpruntsEnRetard = async () => {

    const maintenant = new Date();

    const emprunts = await Emprunt.find({
        statut: "en_cours",
        dateRetourPrevue: {
            $lt: maintenant
        }
    })
        .populate("lecteurId", "nom email")
        .populate("livreId", "titre auteur")
        .sort({ dateRetourPrevue: 1 })
        .lean();

    return emprunts.map(emprunt => ({

        ...emprunt,

        enRetard: true,

        joursRetard: Math.ceil(
            (
                maintenant.getTime() -
                new Date(
                    emprunt.dateRetourPrevue
                ).getTime()
            ) / (1000 * 60 * 60 * 24)
        )
    }));
};

// ==========================================
// REPARTITION DES EMPRUNTS
// ==========================================

export const getRepartitionEmprunts = async () => {

    const resultats = await Emprunt.aggregate([
        {
            $group: {
                _id: "$statut",
                total: { $sum: 1 }
            }
        }
    ]);

    const valeurs = new Map(
        resultats.map(item => [
            item._id,
            item.total
        ])
    );

    return [
        {
            statut: "en_cours",
            total: valeurs.get("en_cours") || 0
        },
        {
            statut: "retourne",
            total: valeurs.get("retourne") || 0
        },
        {
            statut: "annule",
            total: valeurs.get("annule") || 0
        }
    ];
};

// ==========================================
// REPARTITION DES LIVRES PAR THEME
// ==========================================

export const getLivresParTheme = async () => {

    return Theme.aggregate([
        {
            $lookup: {
                from: "livres",
                localField: "_id",
                foreignField: "themeIds",
                as: "livres"
            }
        },
        {
            $project: {
                _id: 0,
                themeId: "$_id",
                nom: 1,
                totalLivres: {
                    $size: "$livres"
                }
            }
        },
        {
            $sort: {
                totalLivres: -1,
                nom: 1
            }
        }
    ]);
};

// ==========================================
// DASHBOARD COMPLET
// ==========================================

export const getDashboard = async () => {

    const [
        statistiques,
        empruntsMensuels,
        topLivres,
        empruntsEnRetard,
        repartitionEmprunts,
        livresParTheme
    ] = await Promise.all([

        getStatistiquesGenerales(),

        getEmpruntsMensuels(),

        getTopLivres(),

        getEmpruntsEnRetard(),

        getRepartitionEmprunts(),

        getLivresParTheme()
    ]);

    return {
        statistiques,
        empruntsMensuels,
        topLivres,
        empruntsEnRetard,
        repartitionEmprunts,
        livresParTheme,
        dateActualisation: new Date()
    };
};
