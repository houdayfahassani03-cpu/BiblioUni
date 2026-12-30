
import mongoose from "mongoose";

import Emprunt from "../models/Emprunt.js";
import Lecteur from "../models/Lecteur.js";
import Livre from "../models/Livre.js";

import AppError from "../utils/AppError.js";
import { enregistrerSync } from "./syncService.js";

// ==========================================
// 1. Recuperer tous les emprunts
// ==========================================

export const getAllEmprunts = async () => {
    return await Emprunt.find()
        .populate("lecteurId", "nom email")
        .populate("livreId", "titre auteur disponible")
        .sort({ dateEmprunt: -1 });
};

// ==========================================
// 2. Recuperer un emprunt par ID
// ==========================================

export const getEmpruntById = async (id) => {
    const emprunt = await Emprunt.findById(id)
        .populate("lecteurId", "nom email")
        .populate("livreId", "titre auteur disponible");

    if (!emprunt) {
        throw new AppError("Emprunt introuvable", 404);
    }

    return emprunt;
};

// ==========================================
// 3. Recuperer les emprunts en retard
// ==========================================

export const getEmpruntsEnRetard = async () => {
    return await Emprunt.find({
        statut: "en_cours",
        dateRetourPrevue: { $lt: new Date() }
    })
        .populate("lecteurId", "nom email")
        .populate("livreId", "titre auteur")
        .sort({ dateRetourPrevue: 1 });
};

// ==========================================
// 4. Creer un emprunt
// ==========================================

export const createEmprunt = async (data) => {
    return await mongoose.connection.transaction(
        async (session) => {

            const dateEmprunt = new Date();

            if (data.dateRetourPrevue <= dateEmprunt) {
                throw new AppError(
                    "Date de retour prevue invalide",
                    400
                );
            }

            // Verifier et verrouiller le lecteur
            const lecteur = await Lecteur.findOneAndUpdate(
                { _id: data.lecteurId },
                { $inc: { revisionReferences: 1 } },
                { session, new: true }
            );

            if (!lecteur) {
                throw new AppError(
                    "Lecteur introuvable",
                    404
                );
            }

            // Reserver le livre atomiquement
            const livre = await Livre.findOneAndUpdate(
                {
                    _id: data.livreId,
                    disponible: true
                },
                {
                    $set: { disponible: false }
                },
                {
                    new: true,
                    session
                }
            );

            if (!livre) {
                const existe = await Livre.exists({
                    _id: data.livreId
                }).session(session);

                if (!existe) {
                    throw new AppError(
                        "Livre introuvable",
                        404
                    );
                }

                throw new AppError(
                    "Ce livre est deja emprunte",
                    409
                );
            }

            // Creer l'emprunt
            const [emprunt] = await Emprunt.create(
                [{
                    lecteurId: data.lecteurId,
                    livreId: data.livreId,
                    dateEmprunt,
                    dateRetourPrevue: data.dateRetourPrevue,
                    dateRetourEffective: null,
                    statut: "en_cours"
                }],
                { session }
            );

            // Synchronisation de l'emprunt
            await enregistrerSync(
                "emprunt",
                emprunt._id,
                "create",
                session
            );

            // Synchronisation de la disponibilite
            await enregistrerSync(
                "livre",
                livre._id,
                "update",
                session
            );

            return emprunt;
        }
    );
};

// ==========================================
// 5. Terminer un emprunt
// ==========================================

const terminerEmprunt = async (id, nouveauStatut) => {
    return await mongoose.connection.transaction(
        async (session) => {

            const emprunt = await Emprunt.findById(id)
                .session(session);

            if (!emprunt) {
                throw new AppError(
                    "Emprunt introuvable",
                    404
                );
            }

            if (emprunt.statut !== "en_cours") {
                throw new AppError(
                    "Cet emprunt n'est plus en cours",
                    409
                );
            }

            const dateRetourEffective =
                nouveauStatut === "retourne"
                    ? new Date()
                    : null;

            // Mise a jour avec la cle de sharding
            const empruntModifie =
                await Emprunt.findOneAndUpdate(
                    {
                        _id: emprunt._id,
                        lecteurId: emprunt.lecteurId,
                        statut: "en_cours"
                    },
                    {
                        $set: {
                            statut: nouveauStatut,
                            dateRetourEffective
                        }
                    },
                    {
                        new: true,
                        session
                    }
                );

            if (!empruntModifie) {
                throw new AppError(
                    "Emprunt deja termine",
                    409
                );
            }

            // Restaurer la disponibilite du livre
            const livre = await Livre.findOneAndUpdate(
                {
                    _id: emprunt.livreId,
                    disponible: false
                },
                {
                    $set: { disponible: true }
                },
                {
                    new: true,
                    session
                }
            );

            if (!livre) {
                throw new AppError(
                    "Incoherence de disponibilite du livre",
                    409
                );
            }

            await enregistrerSync(
                "emprunt",
                emprunt._id,
                "update",
                session
            );

            await enregistrerSync(
                "livre",
                livre._id,
                "update",
                session
            );

            return empruntModifie;
        }
    );
};

// ==========================================
// 6. Retourner un livre
// ==========================================

export const retournerEmprunt = async (id) => {
    return await terminerEmprunt(id, "retourne");
};

// ==========================================
// 7. Annuler un emprunt
// ==========================================

export const annulerEmprunt = async (id) => {
    return await terminerEmprunt(id, "annule");
};

// ==========================================
// 8. Supprimer un emprunt annule
// ==========================================

export const deleteEmprunt = async (id) => {
    return await mongoose.connection.transaction(
        async (session) => {

            const emprunt = await Emprunt.findById(id)
                .session(session);

            if (!emprunt) {
                throw new AppError(
                    "Emprunt introuvable",
                    404
                );
            }

            if (emprunt.statut !== "annule") {
                throw new AppError(
                    "Seul un emprunt annule peut etre supprime",
                    409
                );
            }

            const resultat = await Emprunt.deleteOne(
                {
                    _id: emprunt._id,
                    lecteurId: emprunt.lecteurId,
                    statut: "annule"
                },
                { session }
            );

            if (resultat.deletedCount !== 1) {
                throw new AppError(
                    "Suppression impossible",
                    409
                );
            }

            await enregistrerSync(
                "emprunt",
                emprunt._id,
                "delete",
                session
            );

            return true;
        }
    );
};
