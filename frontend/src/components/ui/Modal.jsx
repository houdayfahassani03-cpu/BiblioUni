import { useEffect } from "react";
import { X } from "lucide-react";

export default function Modal({
    open,
    title,
    children,
    onClose
}) {
    useEffect(() => {
        if (!open) return;

        const handleKey = event => {
            if (event.key === "Escape") {
                onClose();
            }
        };

        document.addEventListener("keydown", handleKey);

        return () => {
            document.removeEventListener(
                "keydown",
                handleKey
            );
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div className="
            fixed inset-0 z-50 flex items-center
            justify-center bg-slate-950/50
            p-4 backdrop-blur-sm
        ">
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="
                    w-full max-w-xl max-h-[90vh]
                    overflow-y-auto rounded-2xl
                    bg-white shadow-2xl
                "
            >
                <div className="
                    flex items-center justify-between
                    border-b border-slate-200 p-5
                ">
                    <h2 className="text-lg font-bold">
                        {title}
                    </h2>

                    <button
                        onClick={onClose}
                        aria-label="Fermer"
                        className="
                            rounded-lg p-2
                            hover:bg-slate-100
                        "
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="p-6">
                    {children}
                </div>
            </div>
        </div>
    );
}