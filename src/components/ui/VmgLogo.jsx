
export function VmgLogo({ className = "", title = "VMG Transport" }) {
    return (
        <svg
            viewBox="0 0 136 72"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label={title}
            className={className}
        >
            <path
                d="M18 48C10 38 14 20 34 12C58 2 98 2 116 15C130 25 126 44 106 54C84 65 44 65 24 55"
                stroke="var(--color-primary)"
                strokeWidth="3.2"
                strokeLinecap="round"
            />
            <text
                x="23"
                y="39"
                fill="var(--color-primary)"
                fontFamily="Inter, system-ui, sans-serif"
                fontWeight="800"
                fontSize="24"
                letterSpacing="-0.5"
            >
                VMG
            </text>
            <text
                x="33"
                y="53"
                fill="#43a047"
                fontFamily="Inter, system-ui, sans-serif"
                fontWeight="700"
                fontSize="12"
                letterSpacing="0.2"
            >
                Transport
            </text>
            <g transform="translate(82, 19)" fill="#43a047">
                <path d="M10 4C6.5 4 4 6.5 4 10V17H7.5V12.5H9.5V17H13V12.5H15V17H18.5V10.5C18.5 7 16 4 12.5 4H10Z" />
                <circle cx="15.5" cy="7.5" r="1" fill="#ffffff" />
                <path
                    d="M18.5 9.5C21 9.5 22 11 22 13C22 14.5 20.8 15 19.5 14.5"
                    stroke="#43a047"
                    strokeWidth="2"
                    strokeLinecap="round"
                    fill="none"
                />
            </g>
        </svg>
    );
}
