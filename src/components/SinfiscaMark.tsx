// Marca SINFISCA (opción 3): badge lima #9FE870, S vert forêt #163300 con coche fiscal.
export function SinfiscaMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      role="img"
      aria-label="SINFISCA"
    >
      <rect x="0" y="0" width="128" height="128" rx="30" fill="#9FE870"/><path d="M60.42 102.50Q52.68 102.50 46.56 99.84Q40.44 97.17 36.91 92.06Q33.38 86.95 33.18 79.68H48.36Q48.49 82.82 49.93 85.26Q51.38 87.70 54.04 89.10Q56.71 90.51 60.39 90.51Q63.41 90.51 65.73 89.61Q68.06 88.70 69.43 86.87Q70.79 85.03 70.79 82.23Q70.79 79.30 69.30 77.28Q67.81 75.27 65.20 73.83Q62.60 72.39 59.33 71.24Q56.06 70.09 52.50 68.90Q43.86 65.96 39.29 61.24Q34.71 56.52 34.71 48.82Q34.71 42.48 37.85 37.94Q40.98 33.41 46.54 30.95Q52.09 28.50 59.17 28.50Q66.48 28.50 72.00 31.02Q77.52 33.54 80.74 38.22Q83.97 42.90 84.16 49.38H68.79Q68.72 46.72 67.45 44.71Q66.18 42.70 63.99 41.54Q61.81 40.38 58.85 40.38Q56.32 40.32 54.22 41.11Q52.13 41.91 50.90 43.57Q49.68 45.24 49.68 47.87Q49.68 50.29 50.84 52.00Q52.01 53.72 54.15 54.98Q56.30 56.23 59.28 57.39Q62.25 58.54 65.88 59.79Q71.29 61.63 75.82 64.13Q80.36 66.64 83.09 70.62Q85.82 74.59 85.82 81.08Q85.82 86.82 82.90 91.70Q79.98 96.58 74.34 99.54Q68.69 102.50 60.42 102.50Z" fill="#163300"/><path d="M 74 37 L 82.5 45.5 L 100 26.5" fill="none" stroke="#9FE870" strokeWidth="15" strokeLinecap="square" strokeLinejoin="miter"/><path d="M 74 37 L 82.5 45.5 L 100 26.5" fill="none" stroke="#163300" strokeWidth="7.8" strokeLinecap="square" strokeLinejoin="miter"/>
    </svg>
  );
}
