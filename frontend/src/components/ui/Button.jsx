import { Loader2 } from "lucide-react";

const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700",
    secondary: "bg-slate-100 text-slate-700 hover:bg-slate-200",
    danger: "bg-red-600 text-white hover:bg-red-700",
    success: "bg-emerald-600 text-white hover:bg-emerald-700",
    outline: "border border-slate-300 text-slate-700 hover:bg-slate-50"
};

export default function Button({
    children,
    icon: Icon,
    variant = "primary",
    loading = false,
    disabled = false,
    className = "",
    type = "button",
    ...props
}) {
    return (
        <button
            type={type}
            disabled={disabled || loading}
            className={`
                inline-flex items-center justify-center
                gap-2 rounded-xl px-4 py-2.5
                text-sm font-medium transition
                ${variants[variant]}
                ${className}
            `}
            {...props}
        >
            {loading
                ? <Loader2 size={17} className="animate-spin" />
                : Icon && <Icon size={17} />
            }

            {children}
        </button>
    );
}