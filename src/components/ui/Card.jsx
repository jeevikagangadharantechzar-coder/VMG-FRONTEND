export function Card({ as: Component = "section", className = "", children, ...props }) {
    return (
        <Component
            className={`min-w-0 rounded-xl border border-line-soft bg-surface shadow-card ${className}`}
            {...props}
        >
            {children}
        </Component>
    );
}
