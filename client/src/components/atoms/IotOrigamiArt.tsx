import { cn } from '@/lib/cn';

/** Clean geometric origami IoT chip mark for the sky-blue top navbar (no airplanes). */
export function IotOrigamiBrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn('h-9 w-9 shrink-0 drop-shadow-sm', className)}
    >
      {/* Pins */}
      <path
        d="M14 5V10M20 5V10M26 5V10M14 30V35M20 30V35M26 30V35M5 14H10M5 20H10M5 26H10M30 14H35M30 20H35M30 26H35"
        stroke="#DBEAFE"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Faceted origami chip body */}
      <polygon points="10,10 30,10 20,20" fill="#FFFFFF" />
      <polygon points="30,10 30,30 20,20" fill="#DBEAFE" />
      <polygon points="10,10 20,20 10,30" fill="#EFF6FF" />
      <polygon points="10,30 30,30 20,20" fill="#BFDBFE" />
      {/* Inner core */}
      <rect x="15.5" y="15.5" width="9" height="9" rx="1.5" fill="#1D6CE0" />
      <circle cx="20" cy="20" r="2" fill="#FFFFFF" />
    </svg>
  );
}

/**
 * Bright, airy sky-blue & white geometric origami IoT hardware hero scene.
 * Replaces paper planes/landmarks with floating folded-paper ESP32 board, ultrasonic sensor,
 * wireless IoT signal waves, and lab workbench hardware facets.
 */
export function IotOrigamiHeroScene({
  variant = 'user',
  className,
}: {
  variant?: 'user' | 'admin';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 680 340"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMaxYMax meet"
      className={cn('pointer-events-none select-none', className)}
    >
      <defs>
        <linearGradient id="iotSoftGlow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.04" />
        </linearGradient>
        <filter id="iotPaperShadow" x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#0A398C" floodOpacity="0.22" />
        </filter>
      </defs>

      {/* Soft ambient geometric signal rings */}
      <circle
        cx="465"
        cy="135"
        r="128"
        stroke="#FFFFFF"
        strokeOpacity="0.16"
        strokeWidth="1.4"
        strokeDasharray="6 6"
      />
      <circle cx="465" cy="135" r="88" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1.2" />

      {/* Dashed PCB / wireless telemetry trace curving into the IoT module */}
      <path
        d="M 55 210 L 145 210 L 178 176 L 265 176 L 298 142 L 352 142"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="2"
        strokeDasharray="6 6"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="178" cy="176" r="4" fill="#FFFFFF" />
      <circle cx="298" cy="142" r="4" fill="#BAE6FD" />

      {/* Wireless IoT signal arcs radiating from top-right of floating ESP32 */}
      <path
        d="M 548 56 C 566 64, 578 80, 582 98"
        stroke="#FFFFFF"
        strokeOpacity="0.85"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M 558 40 C 584 52, 600 74, 606 102"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Floating Origami-Styled Isometric Microcontroller Board (ESP32 / IoT Core) */}
      <g filter="url(#iotPaperShadow)">
        {/* Board thickness */}
        <polygon points="455,204 344,148 344,136 455,192" fill="#93C5FD" />
        <polygon points="455,204 574,142 574,130 455,192" fill="#BFDBFE" />
        {/* Crisp white folded top board */}
        <polygon points="462,74 574,130 455,192 344,136" fill="#FFFFFF" />
        <polygon points="462,74 574,130 458,133" fill="#EFF6FF" />

        {/* Gold/blue header pins along board edge */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={`p-${i}`}>
            <circle cx={366 + i * 16} cy={138 + i * 8} r="2.4" fill="#3B82F6" />
            <circle cx={476 + i * 16} cy={176 - i * 8.2} r="2.4" fill="#3B82F6" />
          </g>
        ))}

        {/* Central ESP32 RF Module Shield (bright blue-tinted origami metallic block) */}
        <polygon points="462,96 514,122 460,150 408,124" fill="#1D6CE0" />
        <polygon points="462,96 514,122 461,123" fill="#3B82F6" />
        <polygon points="460,150 408,124 408,131 460,157" fill="#1E40AF" />
        <polygon points="460,150 514,122 514,129 460,157" fill="#1D4ED8" />

        {/* Micro-USB port nose */}
        <polygon points="366,120 388,108 402,115 380,127" fill="#DBEAFE" />
        <polygon points="380,127 366,120 366,128 380,135" fill="#93C5FD" />

        {/* Status LEDs */}
        <circle cx="430" cy="162" r="3.2" fill="#34D399" />
        <circle cx="442" cy="168" r="2.8" fill="#60A5FA" />
      </g>

      {/* Secondary Hardware Elements along the bottom-right horizon */}
      {variant === 'user' ? (
        <g filter="url(#iotPaperShadow)">
          {/* Twin-Eye Ultrasonic Sensor (HC-SR04) in clean folded white/blue */}
          <polygon points="236,306 236,246 346,246 346,306" fill="#FFFFFF" />
          <polygon points="346,246 360,256 360,306 346,306" fill="#DBEAFE" />
          <circle cx="268" cy="276" r="18" fill="#EFF6FF" stroke="#60A5FA" strokeWidth="2" />
          <circle cx="268" cy="276" r="10" fill="#DBEAFE" />
          <circle cx="314" cy="276" r="18" fill="#EFF6FF" stroke="#60A5FA" strokeWidth="2" />
          <circle cx="314" cy="276" r="10" fill="#DBEAFE" />

          {/* Folded Breadboard / Sensor Workbench Block */}
          <polygon points="384,314 486,262 630,314 528,340" fill="#FFFFFF" />
          <polygon points="384,314 486,262 512,302" fill="#EFF6FF" />
          <polygon points="528,340 630,314 630,340" fill="#C7DFFE" />
          <line
            x1="422"
            y1="306"
            x2="516"
            y2="278"
            stroke="#93C5FD"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <line
            x1="452"
            y1="316"
            x2="554"
            y2="286"
            stroke="#60A5FA"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
        </g>
      ) : (
        <g filter="url(#iotPaperShadow)">
          {/* Admin IoT Telemetry Bar Columns in Crisp Origami White/Blue */}
          <polygon points="392,320 392,256 426,242 426,320" fill="#FFFFFF" />
          <polygon points="426,242 442,250 442,320 426,320" fill="#BFDBFE" />

          <polygon points="462,320 462,226 498,212 498,320" fill="#FFFFFF" />
          <polygon points="498,212 514,220 514,320 498,320" fill="#BFDBFE" />

          <polygon points="534,320 534,242 570,228 570,320" fill="#FFFFFF" />
          <polygon points="570,228 586,236 586,320 570,320" fill="#BFDBFE" />
        </g>
      )}

      {/* Soft geometric ambient facets at bottom */}
      <polygon points="110,340 200,282 280,340" fill="url(#iotSoftGlow)" />
      <polygon points="540,340 620,275 680,340" fill="url(#iotSoftGlow)" />
    </svg>
  );
}

export type IotTileKind =
  | 'cpu'
  | 'shield'
  | 'code'
  | 'clipboard'
  | 'search'
  | 'calendar'
  | 'check'
  | 'chart'
  | 'box'
  | 'clock';

/** Clean folded-corner white tile with crisp blue IoT icon (zero airplanes). */
export function IotTileIcon({
  kind,
  className,
}: {
  kind: IotTileKind;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-sky-100 bg-gradient-to-br from-white via-[#F8FBFF] to-[#E6F1FF] text-[#1A6EE5] shadow-[0_8px_20px_-6px_rgba(26,110,229,0.22)]',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 h-3.5 w-3.5 rounded-bl-md bg-gradient-to-br from-sky-100 to-sky-200/80"
      />
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        {kind === 'cpu' && (
          <>
            <rect
              x="7"
              y="7"
              width="10"
              height="10"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.9"
              fill="#DBEAFE"
            />
            <path
              d="M9.5 4V7M14.5 4V7M9.5 17V20M14.5 17V20M4 9.5H7M4 14.5H7M17 9.5H20M17 14.5H20"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </>
        )}
        {kind === 'shield' && (
          <>
            <path
              d="M12 3L19 6V11.5C19 16 15.9 19.6 12 21C8.1 19.6 5 16 5 11.5V6L12 3Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
              fill="#DBEAFE"
            />
            <path
              d="M9.2 12.1L11.2 14.1L15 10.2"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
        {kind === 'code' && (
          <>
            <path
              d="M8.5 8L4.5 12L8.5 16M15.5 8L19.5 12L15.5 16M13.5 6.5L10.5 17.5"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
        {kind === 'clipboard' && (
          <>
            <rect
              x="6"
              y="5"
              width="12"
              height="16"
              rx="2"
              stroke="currentColor"
              strokeWidth="1.9"
              fill="#DBEAFE"
            />
            <path
              d="M9 5.5V4.5C9 3.95 9.45 3.5 10 3.5H14C14.55 3.5 15 3.95 15 4.5V5.5M9 11H15M9 14.5H13"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </>
        )}
        {kind === 'search' && (
          <>
            <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.9" fill="#DBEAFE" />
            <path
              d="M15.6 15.6L20 20"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </>
        )}
        {kind === 'calendar' && (
          <>
            <rect
              x="4"
              y="6"
              width="16"
              height="14"
              rx="2.2"
              stroke="currentColor"
              strokeWidth="1.9"
              fill="#DBEAFE"
            />
            <path
              d="M8 3.5V7M16 3.5V7M4 10.5H20"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </>
        )}
        {kind === 'check' && (
          <>
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.9" fill="#DBEAFE" />
            <path
              d="M8.5 12.2L10.9 14.6L15.8 9.6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
        {kind === 'chart' && (
          <path
            d="M5 19V13M10 19V9M15 19V11M20 19V6"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        )}
        {kind === 'box' && (
          <>
            <path
              d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
              fill="#DBEAFE"
            />
            <path d="M12 12L20 7.5M12 12L4 7.5M12 12V21" stroke="currentColor" strokeWidth="1.6" />
          </>
        )}
        {kind === 'clock' && (
          <>
            <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.9" fill="#DBEAFE" />
            <path
              d="M12 7.5V12L15 14"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}
      </svg>
    </div>
  );
}
