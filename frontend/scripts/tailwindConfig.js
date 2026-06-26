// Tailwind Play CDN Configuration
// Redefining colors to match Mediterranean Global Training logo palette:
// Primary: Teal/Ocean Cyan (#0a8396)
// Accent/Secondary: Crimson Red (#991b1b)
// Neutral Dark: Deep Navy/Slate (#0d233a)

window.tailwind = window.tailwind || {};
window.tailwind.config = {
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                indigo: {
                    50: '#f0fafb',
                    100: '#dcf3f6',
                    200: '#bee7ed',
                    300: '#91d4e0',
                    400: '#5bb9cc',
                    500: '#3b9fb4',
                    600: '#008093', // Primary logo teal
                    700: '#006778', // Primary logo hover state
                    800: '#00505e',
                    850: '#04424e',
                    900: '#002a33',
                    950: '#001a20',
                },
                brand: {
                    50: '#f0fafb',
                    100: '#dcf3f6',
                    600: '#008093',
                    700: '#006778',
                },
                rose: {
                    50: '#fff1f2',
                    100: '#ffe4e6',
                    200: '#fecdd3',
                    300: '#fda4af',
                    400: '#fb7185',
                    500: '#d01c3b', // Primary crimson
                    600: '#be123c', // Logo border crimson
                    700: '#991b1b', // Darker logo crimson
                    800: '#881337',
                    900: '#4c0519',
                },
                red: {
                    50: '#fff1f2',
                    100: '#ffe4e6',
                    200: '#fecdd3',
                    300: '#fda4af',
                    400: '#fb7185',
                    500: '#d01c3b',
                    600: '#be123c',
                    700: '#991b1b',
                    800: '#881337',
                    900: '#4c0519',
                    950: '#30020e',
                },
                slate: {
                    50: '#f4f6f8',
                    100: '#e8ecef',
                    200: '#d5dde3',
                    300: '#b6c5d1',
                    400: '#91a7bc',
                    500: '#728da5',
                    600: '#5a738c',
                    700: '#495d72',
                    800: '#142c48', // Logo deep navy
                    900: '#0d233a', // Logo midnight navy
                    950: '#071321', // Darkest navy
                },
                crimson: {
                    50: '#fff1f2',
                    100: '#ffe4e6',
                    500: '#f43f5e',
                    600: '#e11d48',
                    700: '#be123c',
                    800: '#991b1b',
                    900: '#881337',
                },
                navy: {
                    50: '#f4f6f8',
                    800: '#142c48',
                    900: '#0d233a',
                }
            }
        }
    }
};
