export default function HeroCutout() {
  const hemRibs = Array.from({ length: 32 }, (_, i) => 174 + i * 8);
  const cuffRibs = Array.from({ length: 14 }, (_, i) => 64 + i * 9);
  const collarRibs = Array.from({ length: 12 }, (_, i) => 252 + i * 8.5);

  return (
    <svg
      className="cine-cutout"
      viewBox="0 0 600 700"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="wo-body" x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#3d3d45" />
          <stop offset="0.32" stopColor="#24242a" />
          <stop offset="0.68" stopColor="#151519" />
          <stop offset="1" stopColor="#0a0a0d" />
        </linearGradient>
        <linearGradient id="wo-sleeve-l" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#35353d" />
          <stop offset="0.4" stopColor="#1c1c21" />
          <stop offset="1" stopColor="#0a0a0d" />
        </linearGradient>
        <linearGradient id="wo-sleeve-r" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2e2e35" />
          <stop offset="0.45" stopColor="#17171c" />
          <stop offset="1" stopColor="#08080b" />
        </linearGradient>
        <linearGradient id="wo-rib" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#25252b" />
          <stop offset="0.5" stopColor="#141418" />
          <stop offset="1" stopColor="#0a0a0d" />
        </linearGradient>
        <linearGradient id="wo-collar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#33333b" />
          <stop offset="0.55" stopColor="#19191e" />
          <stop offset="1" stopColor="#0b0b0e" />
        </linearGradient>
        <linearGradient id="wo-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fbf7ef" />
          <stop offset="0.28" stopColor="#b9b7b4" />
          <stop offset="0.5" stopColor="#7e7d82" />
          <stop offset="0.72" stopColor="#e6e1d8" />
          <stop offset="1" stopColor="#8f8e93" />
        </linearGradient>
        <linearGradient id="wo-metal-v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7f3eb" />
          <stop offset="0.48" stopColor="#a5a4a8" />
          <stop offset="0.52" stopColor="#6c6b70" />
          <stop offset="1" stopColor="#e9e4dc" />
        </linearGradient>
        <linearGradient id="wo-red" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff3a3a" />
          <stop offset="1" stopColor="#c91212" />
        </linearGradient>
        <linearGradient id="wo-edge-l" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000000" stopOpacity="0.62" />
          <stop offset="1" stopColor="#000000" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="wo-edge-r" x1="1" y1="0" x2="0" y2="0">
          <stop offset="0" stopColor="#000000" stopOpacity="0.5" />
          <stop offset="1" stopColor="#000000" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="wo-chest" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#f4f1eb" stopOpacity="0.16" />
          <stop offset="0.45" stopColor="#f4f1eb" stopOpacity="0.05" />
          <stop offset="1" stopColor="#f4f1eb" stopOpacity="0" />
        </radialGradient>

        <clipPath id="wo-hem-clip">
          <path d="M 166 598 C 210 610 254 616 300 616 C 346 616 390 610 434 598 L 430 640 C 388 650 344 654 300 654 C 256 654 212 650 170 640 Z" />
        </clipPath>
        <clipPath id="wo-collar-clip">
          <path d="M 236 130 C 238 102 256 80 280 72 L 320 72 C 344 80 362 102 364 130 C 340 144 318 150 300 150 C 282 150 260 144 236 130 Z" />
        </clipPath>
        <clipPath id="wo-cuff-clip-l">
          <rect x="54" y="532" width="132" height="44" rx="9" />
        </clipPath>
        <clipPath id="wo-cuff-clip-r">
          <rect x="414" y="532" width="132" height="44" rx="9" />
        </clipPath>
      </defs>

      <g>
        <path
          d="M 214 136 C 176 132 136 148 116 180 C 96 214 84 292 74 382 C 67 444 60 494 56 530 L 186 576 L 198 424 L 206 236 Z"
          fill="url(#wo-sleeve-l)"
        />
        <path
          d="M 204 142 C 172 141 140 156 122 186 C 108 211 98 252 90 302"
          stroke="#f4f1eb"
          strokeOpacity="0.18"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path d="M 96 336 C 120 348 144 342 164 324" stroke="#000000" strokeOpacity="0.35" strokeWidth="6" strokeLinecap="round" />
        <path d="M 94 344 C 118 354 142 348 162 332" stroke="#f4f1eb" strokeOpacity="0.07" strokeWidth="3" strokeLinecap="round" />
        <path d="M 78 444 C 106 456 138 448 166 428" stroke="#000000" strokeOpacity="0.38" strokeWidth="8" strokeLinecap="round" />
        <path d="M 78 452 C 106 462 136 456 164 436" stroke="#f4f1eb" strokeOpacity="0.06" strokeWidth="3" strokeLinecap="round" />
        <g transform="rotate(20 120 554)">
          <rect x="54" y="532" width="132" height="44" rx="9" fill="url(#wo-rib)" />
          <g clipPath="url(#wo-cuff-clip-l)" stroke="#f4f1eb" strokeOpacity="0.1" strokeWidth="1.4">
            {cuffRibs.map((x) => (
              <path key={x} d={`M ${x} 528 V 580`} />
            ))}
          </g>
          <path d="M 58 538 C 90 534 150 534 182 538" stroke="#f4f1eb" strokeOpacity="0.18" strokeWidth="1.2" />
          <rect x="54" y="566" width="132" height="10" rx="5" fill="#000000" fillOpacity="0.32" />
        </g>
      </g>

      <g>
        <path
          d="M 386 136 C 424 132 464 148 484 180 C 504 214 516 292 526 382 C 533 444 540 494 544 530 L 414 576 L 402 424 L 394 236 Z"
          fill="url(#wo-sleeve-r)"
        />
        <path
          d="M 396 142 C 428 141 460 156 478 186 C 492 211 502 252 510 302"
          stroke="#f4f1eb"
          strokeOpacity="0.2"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path d="M 504 336 C 480 348 456 342 436 324" stroke="#000000" strokeOpacity="0.38" strokeWidth="6" strokeLinecap="round" />
        <path d="M 506 344 C 482 354 458 348 438 332" stroke="#f4f1eb" strokeOpacity="0.06" strokeWidth="3" strokeLinecap="round" />
        <path d="M 522 444 C 494 456 462 448 434 428" stroke="#000000" strokeOpacity="0.4" strokeWidth="8" strokeLinecap="round" />
        <path d="M 522 452 C 494 462 464 456 436 436" stroke="#f4f1eb" strokeOpacity="0.05" strokeWidth="3" strokeLinecap="round" />
        <g transform="rotate(-20 480 554)">
          <rect x="414" y="532" width="132" height="44" rx="9" fill="url(#wo-rib)" />
          <g clipPath="url(#wo-cuff-clip-r)" stroke="#f4f1eb" strokeOpacity="0.1" strokeWidth="1.4">
            {cuffRibs.map((x) => (
              <path key={x} d={`M ${x + 360} 528 V 580`} />
            ))}
          </g>
          <path d="M 418 538 C 450 534 510 534 542 538" stroke="#f4f1eb" strokeOpacity="0.16" strokeWidth="1.2" />
          <rect x="414" y="566" width="132" height="10" rx="5" fill="#000000" fillOpacity="0.35" />
        </g>
      </g>

      <path
        d="M 224 142 C 246 132 272 126 300 126 C 328 126 354 132 376 142 C 396 148 412 154 422 164 C 436 180 440 204 440 232 L 432 402 C 430 470 432 538 436 598 L 430 640 C 388 650 344 654 300 654 C 256 654 212 650 170 640 L 164 598 C 168 538 170 470 168 402 L 160 232 C 160 204 164 180 178 164 C 188 154 204 148 224 142 Z"
        fill="url(#wo-body)"
      />

      <path
        d="M 160 232 L 168 402 C 170 470 168 538 164 598 L 198 602 C 190 522 188 420 192 316 C 194 254 199 200 205 168 L 178 164 C 164 180 160 204 160 232 Z"
        fill="url(#wo-edge-l)"
      />
      <path
        d="M 440 232 L 432 402 C 430 470 432 538 436 598 L 402 602 C 410 522 412 420 408 316 C 406 254 401 200 395 168 L 422 164 C 436 180 440 204 440 232 Z"
        fill="url(#wo-edge-r)"
      />
      <ellipse cx="262" cy="336" rx="84" ry="158" transform="rotate(-9 262 336)" fill="url(#wo-chest)" />

      <path d="M 206 326 C 234 344 260 350 288 344" stroke="#000000" strokeOpacity="0.3" strokeWidth="6" strokeLinecap="round" />
      <path d="M 206 318 C 232 334 258 340 286 334" stroke="#f4f1eb" strokeOpacity="0.06" strokeWidth="4" strokeLinecap="round" />
      <path d="M 192 520 C 226 536 262 540 294 534" stroke="#000000" strokeOpacity="0.32" strokeWidth="7" strokeLinecap="round" />
      <path d="M 194 512 C 226 526 260 530 292 524" stroke="#f4f1eb" strokeOpacity="0.05" strokeWidth="4" strokeLinecap="round" />
      <path d="M 408 520 C 374 536 338 540 306 534" stroke="#000000" strokeOpacity="0.34" strokeWidth="7" strokeLinecap="round" />
      <path d="M 406 512 C 374 526 340 530 308 524" stroke="#f4f1eb" strokeOpacity="0.05" strokeWidth="4" strokeLinecap="round" />

      <path d="M 184 166 C 202 154 228 146 254 142" stroke="#f4f1eb" strokeOpacity="0.22" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 416 166 C 398 154 372 146 346 142" stroke="#f4f1eb" strokeOpacity="0.16" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M 238 132 C 208 150 188 186 180 244" stroke="#f4f1eb" strokeOpacity="0.12" strokeWidth="1.4" />
      <path d="M 362 132 C 392 150 412 186 420 244" stroke="#f4f1eb" strokeOpacity="0.12" strokeWidth="1.4" />
      <path d="M 178 164 C 164 180 160 204 160 232 L 168 402 C 170 470 168 538 164 598" stroke="#f4f1eb" strokeOpacity="0.18" strokeWidth="1.8" />
      <path d="M 422 164 C 436 180 440 204 440 232 L 432 402 C 430 470 432 538 436 598" stroke="#f4f1eb" strokeOpacity="0.24" strokeWidth="1.8" />

      <path
        d="M 166 598 C 210 610 254 616 300 616 C 346 616 390 610 434 598 L 430 640 C 388 650 344 654 300 654 C 256 654 212 650 170 640 Z"
        fill="url(#wo-rib)"
      />
      <g clipPath="url(#wo-hem-clip)" stroke="#f4f1eb" strokeOpacity="0.09" strokeWidth="1.3">
        {hemRibs.map((x) => (
          <path key={x} d={`M ${x} 604 C ${x + (300 - x) * 0.02} 626 ${x} 640 300 658`} />
        ))}
      </g>
      <path d="M 168 606 C 212 618 256 622 300 622 C 344 622 388 618 432 606" stroke="#000000" strokeOpacity="0.45" strokeWidth="5" />
      <path d="M 168 602 C 212 614 256 620 300 620 C 344 620 388 614 432 602" stroke="#f4f1eb" strokeOpacity="0.16" strokeWidth="1.4" />
      <path d="M 174 641 C 214 650 256 653 300 653 C 344 653 386 650 426 641" stroke="#f4f1eb" strokeOpacity="0.08" strokeWidth="1.2" />

      <path d="M 201 475 L 263 511 L 258 528 L 194 492 Z" fill="#000000" fillOpacity="0.35" />
      <path d="M 198 472 L 260 508 L 255 525 L 191 489 Z" fill="#09090c" stroke="#f4f1eb" strokeOpacity="0.16" strokeWidth="1.2" />
      <path d="M 203 476 L 257 507" stroke="#f4f1eb" strokeOpacity="0.2" strokeWidth="1" />
      <circle cx="199" cy="479" r="2.6" fill="url(#wo-metal)" stroke="#0b0b0e" strokeWidth="0.8" />
      <circle cx="252" cy="512" r="2.6" fill="url(#wo-metal)" stroke="#0b0b0e" strokeWidth="0.8" />

      <path d="M 399 475 L 337 511 L 342 528 L 406 492 Z" fill="#000000" fillOpacity="0.38" />
      <path d="M 402 472 L 340 508 L 345 525 L 409 489 Z" fill="#09090c" stroke="#f4f1eb" strokeOpacity="0.18" strokeWidth="1.2" />
      <path d="M 397 476 L 343 507" stroke="#f4f1eb" strokeOpacity="0.2" strokeWidth="1" />
      <circle cx="401" cy="479" r="2.6" fill="url(#wo-metal)" stroke="#0b0b0e" strokeWidth="0.8" />
      <circle cx="348" cy="512" r="2.6" fill="url(#wo-metal)" stroke="#0b0b0e" strokeWidth="0.8" />

      <text
        x="222"
        y="274"
        fontFamily="'Bebas Neue', Oswald, sans-serif"
        fontSize="30"
        letterSpacing="2.4"
        fill="#f4f1eb"
        fillOpacity="0.86"
      >
        WO
      </text>
      <path d="M 223 281 H 254" stroke="url(#wo-red)" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="360" y="244" width="17" height="17" rx="2" fill="url(#wo-red)" />
      <text
        x="368.5"
        y="257"
        fontFamily="'Bebas Neue', Oswald, sans-serif"
        fontSize="12"
        textAnchor="middle"
        fill="#f4f1eb"
      >
        W
      </text>

      <rect x="294" y="138" width="12" height="476" fill="#070709" />
      <path d="M 294 138 V 614 M 306 138 V 614" stroke="#ffffff" strokeOpacity="0.07" strokeWidth="1" />
      <path
        d="M 300 158 V 612"
        stroke="url(#wo-metal-v)"
        strokeWidth="3.2"
        strokeDasharray="2.5 4"
      />
      <rect x="292.5" y="149" width="15" height="21" rx="3.5" fill="url(#wo-metal)" stroke="#0b0b0e" strokeWidth="0.8" />
      <path d="M 297 155 H 303" stroke="#f4f1eb" strokeOpacity="0.55" strokeWidth="1" />
      <rect x="296" y="168" width="8" height="27" rx="4" stroke="url(#wo-metal)" strokeWidth="2.6" />
      <g transform="rotate(7 308 182)">
        <rect x="304.5" y="170" width="7" height="25" rx="3" fill="url(#wo-red)" />
        <path d="M 306.5 176 V 188" stroke="#f4f1eb" strokeOpacity="0.5" strokeWidth="1" />
      </g>
      <rect x="296" y="610" width="8" height="4" rx="1" fill="url(#wo-metal)" />

      <path
        d="M 236 130 C 238 102 256 80 280 72 L 320 72 C 344 80 362 102 364 130 C 340 144 318 150 300 150 C 282 150 260 144 236 130 Z"
        fill="url(#wo-collar)"
      />
      <g clipPath="url(#wo-collar-clip)" stroke="#f4f1eb" strokeOpacity="0.08" strokeWidth="1.3">
        {collarRibs.map((x) => (
          <path key={x} d={`M ${x + 6} 68 L ${x - 6} 152`} />
        ))}
      </g>
      <path d="M 258 102 C 266 86 280 78 298 75" stroke="#f4f1eb" strokeOpacity="0.22" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M 252 124 C 258 104 274 90 300 90 C 326 90 342 104 348 124 C 330 134 314 138 300 138 C 286 138 270 134 252 124 Z"
        fill="#050507"
      />
      <path
        d="M 256 122 C 262 104 276 93 300 93 C 324 93 338 104 344 122"
        stroke="#f4f1eb"
        strokeOpacity="0.16"
        strokeWidth="1.2"
      />
      <path
        d="M 260 120 C 266 106 278 97 300 97 C 322 97 334 106 340 120"
        stroke="url(#wo-red)"
        strokeWidth="3.6"
        strokeLinecap="round"
      />

      <g transform="rotate(20 120 554)">
        <rect x="172" y="544" width="9" height="28" rx="2" fill="url(#wo-red)" />
        <path d="M 175.5 550 V 564" stroke="#f4f1eb" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
      </g>
    </svg>
  );
}
