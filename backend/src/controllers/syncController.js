
import {
    getSyncStatus
} from "../services/syncStatusService.js";

// ========================================
// GET /api/sync/status
// ========================================

export const getStatus = async (req, res, next) => {

    try {

        const status = await getSyncStatus();

        return res.status(200).json({

            success: true,

            data: status

        });

    } catch (error) {

        console.error(
            "[SYNC CONTROLLER ERROR]",
            error.message
        );

        return res.status(503).json({

            success: false,

            message:
                "Statut de synchronisation indisponible"

        });
    }
};
