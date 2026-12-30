
import Sync from "../models/Sync.js";


// Enregistrer un evenement de synchronisation
export const enregistrerSync = async (
    typeEntite,
    entiteId,
    operation,
    session,
    payload = null
) => {

    // Recuperer la derniere version de l'entite
    const dernierEvenement = await Sync.findOne({
        typeEntite,
        entiteId
    })
        .sort({ version: -1 })
        .session(session);

    // Calculer la nouvelle version
    const nouvelleVersion = dernierEvenement
        ? dernierEvenement.version + 1
        : 1;

    // Creer le nouvel evenement
    const [evenement] = await Sync.create(
        [
            {
                typeEntite,
                entiteId,
                operation,
                version: nouvelleVersion,
                etat: "pending",
                dateModification: new Date(),
                payload
            }
        ],
        {
            session
        }
    );

    return evenement;
};
