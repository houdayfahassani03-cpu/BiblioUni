
import mongoose from "mongoose";

import Appreciation from "../models/Appreciation.js";
import Lecteur from "../models/Lecteur.js";
import Livre from "../models/Livre.js";

import AppError from "../utils/AppError.js";
import { enregistrerSync } from "./syncService.js";


// ==========================================
// RECUPERER TOUTES LES APPRECIATIONS
// ==========================================

export const getAllAppreciations = async () => {

    return await Appreciation.find()
        .populate("lecteurId", "nom email")
        .populate("livreId", "titre auteur disponible")
        .sort({ dateCreation: -1 });

};


// ==========================================
// RECUPERER LES APPRECIATIONS D'UN LECTEUR
// ==========================================

export const getAppreciationsByLecteur = async (lecteurId) => {

    const lecteur = await Lecteur.exists({
        _id: lecteurId
    });

    if (!lecteur) {
        throw new AppError(
            "Lecteur introuvable",
            404
        );
    }

    return await Appreciation.find({
        lecteurId
    })
        .populate("livreId", "titre auteur disponible")
        .sort({ dateCreation: -1 });

};


// ==========================================
// RECUPERER LES APPRECIATIONS D'UN LIVRE
// ==========================================

export const getAppreciationsByLivre = async (livreId) => {

    const livre = await Livre.exists({
        _id: livreId
    });

    if (!livre) {
        throw new AppError(
            "Livre introuvable",
            404
        );
    }

    return await Appreciation.find({
        livreId
    })
        .populate("lecteurId", "nom")
        .sort({ dateCreation: -1 });

};


// ==========================================
// CREER UNE APPRECIATION
// ==========================================

export const createAppreciation = async (data) => {

    try {

        return await mongoose.connection.transaction(
            async (session) => {

                // 1. Verifier et proteger le lecteur
                const lecteur = await Lecteur.findOneAndUpdate(
                    {
                        _id: data.lecteurId
                    },
                    {
                        $inc: {
                            revisionReferences: 1
                        }
                    },
                    {
                        session,
                        new: true
                    }
                );

                if (!lecteur) {
                    throw new AppError(
                        "Lecteur introuvable",
                        404
                    );
                }


                // 2. Verifier et proteger le livre
                const livre = await Livre.findOneAndUpdate(
                    {
                        _id: data.livreId
                    },
                    {
                        $inc: {
                            revisionReferences: 1
                        }
                    },
                    {
                        session,
                        new: true
                    }
                );

                if (!livre) {
                    throw new AppError(
                        "Livre introuvable",
                        404
                    );
                }


                // 3. Verifier les doublons
                const existe = await Appreciation.exists({
                    lecteurId: data.lecteurId,
                    livreId: data.livreId
                }).session(session);

                if (existe) {
                    throw new AppError(
                        "Ce lecteur aime deja ce livre",
                        409
                    );
                }


                // 4. Creer l'appreciation
                const [appreciation] =
                    await Appreciation.create(
                        [
                            {
                                lecteurId: data.lecteurId,
                                livreId: data.livreId,
                                dateCreation: new Date()
                            }
                        ],
                        {
                            session
                        }
                    );


                // 5. Enregistrer l'evenement de synchronisation
                await enregistrerSync(
                    "appreciation",
                    appreciation._id,
                    "create",
                    session,
                    {
                        lecteurId: appreciation.lecteurId,
                        livreId: appreciation.livreId
                    }
                );


                // 6. Retourner l'appreciation
                return appreciation;

            }
        );

    } catch (error) {

        // Protection supplementaire par index unique
        if (error.code === 11000) {
            throw new AppError(
                "Une valeur unique existe deja",
                409
            );
        }

        throw error;

    }

};


// ==========================================
// SUPPRIMER UNE APPRECIATION
// ==========================================

export const deleteAppreciation = async (id) => {

    return await mongoose.connection.transaction(
        async (session) => {

            // 1. Recuperer l'appreciation
            const appreciation =
                await Appreciation.findById(id)
                    .session(session);

            if (!appreciation) {
                throw new AppError(
                    "Appreciation introuvable",
                    404
                );
            }


            // 2. Conserver les references
            const payload = {
                lecteurId: appreciation.lecteurId,
                livreId: appreciation.livreId
            };


            // 3. Supprimer l'appreciation
            const resultat = await Appreciation.deleteOne(
                {
                    _id: appreciation._id
                },
                {
                    session
                }
            );

            if (resultat.deletedCount !== 1) {
                throw new AppError(
                    "Suppression impossible",
                    409
                );
            }


            // 4. Enregistrer la suppression dans sync
            await enregistrerSync(
                "appreciation",
                appreciation._id,
                "delete",
                session,
                payload
            );


            // 5. Confirmer la suppression
            return true;

        }
    );

};
