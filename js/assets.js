/* ============================================================================
   js/assets.js — Robust Asset Loader with Lazy Biome Loading, Extension
   Fallbacks, Hand-Crafted Storybook SVG Sprites & Hit-Flash Cache
   ============================================================================ */
window.StarlightAssets = (function () {
  'use strict';

  const CORE_MANIFEST = [
    {
      key: 'map_windmill_meadow',
      exts: ['webp', 'jpg', 'png', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.5 },
      isMap: true,
    },
    {
      key: 'hero_swordsman',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.516, footY: 0.918 },
    },
    {
      key: 'pet_dragon',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.498, footY: 0.871 },
    },
    {
      key: 'monster_acorn',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.504, footY: 0.887 },
    },
    {
      key: 'monster_turnip',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.498, footY: 0.906 },
    },
    {
      key: 'monster_tortoise',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.852 },
    },
    {
      key: 'prop_chest',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.498, footY: 0.877 },
    },
    {
      key: 'prop_chest_open',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.902 },
    },
    {
      key: 'prop_crate',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.869 },
    },
    {
      key: 'npc_owl',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.516, footY: 0.929 },
    },
  ];

  // Hand-crafted chibi storybook SVG characters (warm #3c1e0b outlines, shading, rosy cheeks)
  // Used for Crystal Cave & Dragon Castle creatures until WebP art is dropped into assets/
  const STORYBOOK_SVGS = {
    pet_dino: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <defs>
        <radialGradient id="dinoBody" cx="42%" cy="35%" r="65%"><stop offset="0%" stop-color="#8cf274"/><stop offset="62%" stop-color="#48bf53"/><stop offset="100%" stop-color="#278a3b"/></radialGradient>
        <linearGradient id="dinoBelly" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff9cf"/><stop offset="100%" stop-color="#f2d68a"/></linearGradient>
      </defs>
      <g stroke="#472816" stroke-width="11" stroke-linejoin="round" stroke-linecap="round">
        <path d="M174 342 C102 362 56 322 64 282 C96 306 136 304 176 290 Z" fill="url(#dinoBody)"/>
        <polygon points="154,196 122,174 166,158" fill="#ffd84d"/>
        <polygon points="134,244 102,226 146,208" fill="#ffd84d"/>
        <polygon points="124,292 94,280 138,262" fill="#ffd84d"/>
        <ellipse cx="242" cy="316" rx="102" ry="96" fill="url(#dinoBody)"/>
        <ellipse cx="268" cy="336" rx="58" ry="66" fill="url(#dinoBelly)" stroke="none"/>
        <path d="M210 144 C210 92 364 92 386 156 C406 212 360 256 286 254 C226 252 210 214 210 144 Z" fill="url(#dinoBody)"/>
        <ellipse cx="322" cy="300" rx="34" ry="20" transform="rotate(-18 322 300)" fill="#5cd162"/>
        <ellipse cx="204" cy="404" rx="36" ry="24" fill="#3da647"/>
        <ellipse cx="294" cy="408" rx="36" ry="24" fill="#48bf53"/>
      </g>
      <circle cx="308" cy="176" r="24" fill="#23160c"/><circle cx="316" cy="166" r="9" fill="#fff"/><circle cx="300" cy="186" r="4" fill="#9cf7b8"/>
      <ellipse cx="272" cy="204" rx="16" ry="10" fill="#ff94a8" opacity="0.65"/>
      <path d="M326 216 Q356 232 378 206" stroke="#472816" stroke-width="8" stroke-linecap="round" fill="none"/>
      <path d="M350 222 L356 234 L364 220" fill="#fff" stroke="#472816" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="246" cy="294" r="10" fill="#2e9942" opacity="0.45"/><circle cx="222" cy="322" r="7" fill="#2e9942" opacity="0.45"/>
    </svg>`,

    pet_unicorn: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <defs>
        <radialGradient id="uniBody" cx="45%" cy="35%" r="65%"><stop offset="0%" stop-color="#ffffff"/><stop offset="72%" stop-color="#f2ecff"/><stop offset="100%" stop-color="#d7caf5"/></radialGradient>
        <linearGradient id="uniMane" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff85c0"/><stop offset="35%" stop-color="#ffe066"/><stop offset="68%" stop-color="#70e4ff"/><stop offset="100%" stop-color="#c494ff"/></linearGradient>
        <linearGradient id="uniHorn" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stop-color="#ffb830"/><stop offset="55%" stop-color="#fff078"/><stop offset="100%" stop-color="#ffffff"/></linearGradient>
      </defs>
      <g stroke="#4c2b36" stroke-width="10" stroke-linejoin="round" stroke-linecap="round">
        <path d="M168 320 C90 340 52 284 74 236 C108 264 132 254 166 286 Z" fill="url(#uniMane)"/>
        <path d="M188 184 C146 168 134 226 174 260 C152 254 148 286 190 290 Z" fill="url(#uniMane)"/>
        <ellipse cx="250" cy="322" rx="94" ry="74" fill="url(#uniBody)"/>
        <path d="M196 374 L182 426 L216 426 L224 378 Z" fill="url(#uniBody)"/>
        <path d="M286 374 L302 426 L334 422 L314 372 Z" fill="url(#uniBody)"/>
        <rect x="180" y="412" width="38" height="18" rx="6" fill="#ffd452"/>
        <rect x="300" y="410" width="36" height="18" rx="6" fill="#ffd452"/>
        <ellipse cx="294" cy="204" rx="94" ry="84" fill="url(#uniBody)"/>
        <path d="M236 138 L218 82 L272 122 Z" fill="url(#uniBody)"/>
        <path d="M324 126 L362 52 L354 138 Z" fill="url(#uniHorn)"/>
        <path d="M242 134 C268 106 320 112 332 146 C300 136 270 144 248 164 Z" fill="url(#uniMane)"/>
      </g>
      <circle cx="316" cy="204" r="24" fill="#231c4a"/><circle cx="324" cy="194" r="9" fill="#fff"/><circle cx="308" cy="212" r="5" fill="#8ae8ff"/>
      <ellipse cx="282" cy="232" rx="16" ry="10" fill="#ff94c8" opacity="0.65"/>
      <path d="M338 242 Q358 256 374 240" stroke="#4c2b36" stroke-width="8" stroke-linecap="round" fill="none"/>
      <polygon points="396,74 404,90 422,92 408,104 412,120 396,110 380,120 384,104 370,92 388,90" fill="#ffe66b" stroke="#4c2b36" stroke-width="5"/>
    </svg>`,

    pet_solar_dragon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <defs>
        <radialGradient id="solBody" cx="45%" cy="35%" r="65%"><stop offset="0%" stop-color="#ff8a4c"/><stop offset="58%" stop-color="#e8483c"/><stop offset="100%" stop-color="#a82323"/></radialGradient>
        <linearGradient id="solWing" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff082"/><stop offset="55%" stop-color="#ff9c38"/><stop offset="100%" stop-color="#e8483c"/></linearGradient>
      </defs>
      <g stroke="#471d12" stroke-width="11" stroke-linejoin="round" stroke-linecap="round">
        <path d="M188 262 C88 158 34 198 58 292 C98 272 132 284 162 314 Z" fill="url(#solWing)"/>
        <path d="M336 254 C422 158 474 198 450 292 C412 274 378 286 350 314 Z" fill="url(#solWing)"/>
        <path d="M174 352 C104 378 68 338 82 292 C108 320 144 320 182 314 Z" fill="url(#solBody)"/>
        <path d="M214 148 L188 86 L244 128 Z" fill="#ffe680"/>
        <path d="M312 148 L338 86 L282 128 Z" fill="#ffe680"/>
        <ellipse cx="264" cy="296" rx="102" ry="102" fill="url(#solBody)"/>
        <ellipse cx="282" cy="328" rx="60" ry="62" fill="#ffe999" stroke="none"/>
        <ellipse cx="216" cy="396" rx="30" ry="22" fill="#e8483c"/>
        <ellipse cx="308" cy="398" rx="30" ry="22" fill="#e8483c"/>
      </g>
      <circle cx="242" cy="242" r="24" fill="#2b120a"/><circle cx="250" cy="232" r="9" fill="#fff"/><circle cx="236" cy="252" r="5" fill="#ffcf4d"/>
      <circle cx="322" cy="242" r="24" fill="#2b120a"/><circle cx="330" cy="232" r="9" fill="#fff"/><circle cx="316" cy="252" r="5" fill="#ffcf4d"/>
      <ellipse cx="206" cy="276" rx="16" ry="10" fill="#ff9470" opacity="0.7"/>
      <ellipse cx="348" cy="276" rx="16" ry="10" fill="#ff9470" opacity="0.7"/>
      <path d="M262 280 Q284 302 306 280" stroke="#471d12" stroke-width="9" stroke-linecap="round" fill="none"/>
      <polygon points="82,256 94,276 116,280 98,296 102,318 82,306 62,318 66,296 48,280 70,276" fill="#ffe866" stroke="#471d12" stroke-width="6"/>
    </svg>`,

    monster_bat: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <g stroke="#3c1e0b" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
        <path d="M168 265 C90 195 36 220 44 296 C64 282 88 286 96 312 C116 294 142 296 156 322 Z" fill="#6d4cc9"/>
        <path d="M344 265 C422 195 476 220 468 296 C448 282 424 286 416 312 C396 294 370 296 356 322 Z" fill="#6d4cc9"/>
        <path d="M188 188 L156 96 L232 152 Z" fill="#9270f5"/>
        <path d="M324 188 L356 96 L280 152 Z" fill="#9270f5"/>
        <path d="M186 168 L170 116 L216 152 Z" fill="#ffc4e8" stroke="none"/>
        <path d="M326 168 L342 116 L296 152 Z" fill="#ffc4e8" stroke="none"/>
        <ellipse cx="256" cy="278" rx="112" ry="104" fill="#8f6df5"/>
        <ellipse cx="256" cy="316" rx="70" ry="54" fill="#d9c4ff" stroke="none"/>
        <path d="M214 374 L204 404 M228 376 L224 408 M284 376 L288 408 M298 374 L308 404" fill="none"/>
      </g>
      <circle cx="212" cy="252" r="24" fill="#2b1742"/><circle cx="220" cy="242" r="9" fill="#fff"/><circle cx="204" cy="260" r="4" fill="#9ce8ff"/>
      <circle cx="300" cy="252" r="24" fill="#2b1742"/><circle cx="308" cy="242" r="9" fill="#fff"/><circle cx="292" cy="260" r="4" fill="#9ce8ff"/>
      <ellipse cx="182" cy="284" rx="16" ry="10" fill="#ff94c2" opacity="0.65"/>
      <ellipse cx="330" cy="284" rx="16" ry="10" fill="#ff94c2" opacity="0.65"/>
      <path d="M236 286 Q256 306 276 286" stroke="#3c1e0b" stroke-width="10" stroke-linecap="round" fill="none"/>
      <polygon points="156,74 164,92 184,94 168,106 172,124 156,114 140,124 144,106 128,94 148,92" fill="#ffe66b" stroke="#3c1e0b" stroke-width="6"/>
      <polygon points="356,74 364,92 384,94 368,106 372,124 356,114 340,124 344,106 328,94 348,92" fill="#ffe66b" stroke="#3c1e0b" stroke-width="6"/>
    </svg>`,

    monster_mole: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <g stroke="#3c1e0b" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
        <ellipse cx="256" cy="316" rx="122" ry="118" fill="#8f6347"/>
        <ellipse cx="256" cy="348" rx="76" ry="66" fill="#e6c3a1" stroke="none"/>
        <ellipse cx="188" cy="422" rx="34" ry="22" fill="#f5b3a6"/>
        <ellipse cx="324" cy="422" rx="34" ry="22" fill="#f5b3a6"/>
        <path d="M136 232 C136 142 376 142 376 232 Z" fill="#f5b833"/>
        <rect x="116" y="216" width="280" height="28" rx="14" fill="#d9931a"/>
        <circle cx="256" cy="186" r="30" fill="#fff7b8"/>
        <circle cx="256" cy="186" r="16" fill="#ffffff" stroke="none"/>
        <polygon points="338,274 374,230 412,272 396,342 350,342" fill="#63d6ff"/>
        <polygon points="366,274 378,242 396,274 384,328" fill="#c7f5ff" stroke="none"/>
        <ellipse cx="164" cy="322" rx="28" ry="20" fill="#f5b3a6"/>
        <ellipse cx="332" cy="322" rx="28" ry="20" fill="#f5b3a6"/>
      </g>
      <circle cx="212" cy="282" r="18" fill="#2b1708"/><circle cx="218" cy="275" r="6" fill="#fff"/>
      <circle cx="298" cy="282" r="18" fill="#2b1708"/><circle cx="304" cy="275" r="6" fill="#fff"/>
      <ellipse cx="256" cy="306" rx="20" ry="13" fill="#ff7fa3" stroke="#3c1e0b" stroke-width="8"/>
      <ellipse cx="184" cy="304" rx="14" ry="9" fill="#ff96a8" opacity="0.65"/>
      <ellipse cx="324" cy="304" rx="14" ry="9" fill="#ff96a8" opacity="0.65"/>
      <path d="M238 332 Q256 346 274 332" stroke="#3c1e0b" stroke-width="9" stroke-linecap="round" fill="none"/>
    </svg>`,

    monster_crystal_golem: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <g stroke="#3c1e0b" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
        <polygon points="154,196 112,96 186,126 206,196" fill="#d97eff"/>
        <polygon points="358,196 400,96 326,126 306,196" fill="#63dcff"/>
        <polygon points="236,154 256,74 282,154" fill="#ff94e8"/>
        <rect x="134" y="168" width="244" height="218" rx="68" fill="#6483c9"/>
        <rect x="164" y="194" width="184" height="162" rx="48" fill="#82a3eb" stroke="none"/>
        <rect x="82" y="226" width="66" height="122" rx="30" fill="#5b77b8"/>
        <rect x="364" y="226" width="66" height="122" rx="30" fill="#5b77b8"/>
        <rect x="166" y="366" width="66" height="72" rx="24" fill="#4f67a3"/>
        <rect x="280" y="366" width="66" height="72" rx="24" fill="#4f67a3"/>
        <polygon points="256,282 288,314 256,356 224,314" fill="#6ef0ff"/>
      </g>
      <circle cx="212" cy="248" r="22" fill="#222a54"/><circle cx="216" cy="244" r="11" fill="#70f5ff"/><circle cx="222" cy="238" r="5" fill="#fff"/>
      <circle cx="300" cy="248" r="22" fill="#222a54"/><circle cx="304" cy="244" r="11" fill="#70f5ff"/><circle cx="310" cy="238" r="5" fill="#fff"/>
      <path d="M228 286 Q256 304 284 286" stroke="#222a54" stroke-width="10" stroke-linecap="round" fill="none"/>
    </svg>`,

    boss_crystal_wyrm: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <g stroke="#3c1e0b" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
        <polygon points="108,214 58,92 162,148" fill="#63dcff"/>
        <polygon points="404,214 454,92 350,148" fill="#d97eff"/>
        <polygon points="158,154 134,62 204,116" fill="#ff8ee0"/>
        <polygon points="354,154 378,62 308,116" fill="#ff8ee0"/>
        <rect x="114" y="160" width="284" height="242" rx="76" fill="#6c4ac7"/>
        <rect x="148" y="188" width="216" height="178" rx="54" fill="#8b68eb" stroke="none"/>
        <rect x="64" y="218" width="70" height="134" rx="32" fill="#593ca8"/>
        <rect x="378" y="218" width="70" height="134" rx="32" fill="#593ca8"/>
        <rect x="156" y="380" width="76" height="68" rx="26" fill="#4b3291"/>
        <rect x="280" y="380" width="76" height="68" rx="26" fill="#4b3291"/>
        <polygon points="178,166 196,86 232,126 256,64 280,126 316,86 334,166" fill="#ffd84d"/>
        <circle cx="256" cy="126" r="14" fill="#63ecff"/>
        <polygon points="256,288 302,326 256,374 210,326" fill="#78f2ff"/>
      </g>
      <circle cx="206" cy="246" r="24" fill="#1e1542"/><circle cx="210" cy="242" r="12" fill="#ffe66b"/><circle cx="216" cy="236" r="5" fill="#fff"/>
      <circle cx="306" cy="246" r="24" fill="#1e1542"/><circle cx="310" cy="242" r="12" fill="#ffe66b"/><circle cx="316" cy="236" r="5" fill="#fff"/>
      <path d="M222 284 Q256 306 290 284" stroke="#1e1542" stroke-width="10" stroke-linecap="round" fill="none"/>
    </svg>`,

    monster_knight_slime: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <g stroke="#3c1e0b" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
        <path d="M256 96 C230 56 304 52 326 106 C296 102 276 112 256 126 Z" fill="#ff5e78"/>
        <path d="M116 378 C108 250 156 178 256 178 C356 178 404 250 396 378 C392 424 334 438 256 438 C178 438 120 424 116 378 Z" fill="#4ea8ff"/>
        <path d="M150 264 C168 220 210 202 256 202 C308 202 348 224 362 268" fill="#8ad0ff" stroke="none" opacity="0.65"/>
        <path d="M142 238 C142 132 370 132 370 238 L354 254 L256 226 L158 254 Z" fill="#c7d5e8"/>
        <path d="M196 154 L316 154 L302 224 L256 210 L210 224 Z" fill="#e6f0fc" stroke="none"/>
        <rect x="242" y="138" width="28" height="90" rx="8" fill="#ffd859"/>
        <path d="M352 308 L412 272 L426 346 L378 394 L344 358 Z" fill="#ffd859"/>
        <path d="M368 318 L402 296 L410 342 L382 372 L362 348 Z" fill="#4692f5" stroke="none"/>
      </g>
      <circle cx="208" cy="306" r="22" fill="#1b2c4a"/><circle cx="216" cy="298" r="8" fill="#fff"/>
      <circle cx="304" cy="306" r="22" fill="#1b2c4a"/><circle cx="312" cy="298" r="8" fill="#fff"/>
      <ellipse cx="176" cy="336" rx="16" ry="10" fill="#ff94b8" opacity="0.65"/>
      <ellipse cx="332" cy="336" rx="16" ry="10" fill="#ff94b8" opacity="0.65"/>
      <path d="M234 344 Q256 364 278 344" stroke="#3c1e0b" stroke-width="10" stroke-linecap="round" fill="none"/>
    </svg>`,

    monster_baby_wyvern: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <g stroke="#3c1e0b" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
        <path d="M174 266 C94 186 44 218 56 300 C88 286 118 296 140 322 Z" fill="#ff943d"/>
        <path d="M338 266 C418 186 468 218 456 300 C424 286 394 296 372 322 Z" fill="#ff943d"/>
        <path d="M168 358 C114 374 88 342 96 314 C118 334 146 334 176 326 Z" fill="#ff7338"/>
        <path d="M204 166 L186 106 L234 144 Z" fill="#ffe078"/>
        <path d="M308 166 L326 106 L278 144 Z" fill="#ffe078"/>
        <ellipse cx="256" cy="300" rx="108" ry="106" fill="#ff7840"/>
        <ellipse cx="256" cy="336" rx="64" ry="56" fill="#ffe899" stroke="none"/>
        <ellipse cx="206" cy="404" rx="28" ry="20" fill="#ff7840"/>
        <ellipse cx="306" cy="404" rx="28" ry="20" fill="#ff7840"/>
      </g>
      <circle cx="214" cy="264" r="22" fill="#2b1708"/><circle cx="222" cy="256" r="8" fill="#fff"/>
      <circle cx="298" cy="264" r="22" fill="#2b1708"/><circle cx="306" cy="256" r="8" fill="#fff"/>
      <ellipse cx="182" cy="296" rx="16" ry="10" fill="#ff5470" opacity="0.55"/>
      <ellipse cx="330" cy="296" rx="16" ry="10" fill="#ff5470" opacity="0.55"/>
      <path d="M234 300 Q256 322 278 300" stroke="#3c1e0b" stroke-width="10" stroke-linecap="round" fill="none"/>
      <polygon points="392,208 402,226 422,228 406,242 410,260 392,250 374,260 378,242 362,228 382,226" fill="#ffe66b" stroke="#3c1e0b" stroke-width="6"/>
    </svg>`,

    monster_stone_guardian: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <g stroke="#3c1e0b" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
        <rect x="132" y="138" width="248" height="248" rx="56" fill="#929fb3"/>
        <rect x="160" y="166" width="192" height="190" rx="40" fill="#aebacc" stroke="none"/>
        <rect x="172" y="106" width="44" height="44" rx="10" fill="#929fb3"/>
        <rect x="234" y="106" width="44" height="44" rx="10" fill="#929fb3"/>
        <rect x="296" y="106" width="44" height="44" rx="10" fill="#929fb3"/>
        <rect x="76" y="210" width="66" height="132" rx="28" fill="#7d8a9e"/>
        <rect x="370" y="210" width="66" height="132" rx="28" fill="#7d8a9e"/>
        <rect x="164" y="372" width="68" height="72" rx="22" fill="#727f94"/>
        <rect x="280" y="372" width="68" height="72" rx="22" fill="#727f94"/>
        <circle cx="256" cy="318" r="28" fill="#ffe270"/>
      </g>
      <circle cx="212" cy="236" r="22" fill="#2c3342"/><circle cx="216" cy="232" r="11" fill="#ffe36e"/><circle cx="222" cy="226" r="4" fill="#fff"/>
      <circle cx="300" cy="236" r="22" fill="#2c3342"/><circle cx="304" cy="232" r="11" fill="#ffe36e"/><circle cx="310" cy="226" r="4" fill="#fff"/>
      <path d="M230 274 Q256 290 282 274" stroke="#2c3342" stroke-width="10" stroke-linecap="round" fill="none"/>
    </svg>`,

    boss_dragon_lord: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <g stroke="#3c1e0b" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
        <path d="M154 252 C54 148 22 212 46 312 C82 292 114 304 140 332 Z" fill="#d9382e"/>
        <path d="M358 252 C458 148 490 212 466 312 C430 292 398 304 372 332 Z" fill="#d9382e"/>
        <path d="M168 386 L124 446 L388 446 L344 386 Z" fill="#7b2fa8"/>
        <path d="M188 158 L156 76 L224 128 Z" fill="#ffe070"/>
        <path d="M324 158 L356 76 L288 128 Z" fill="#ffe070"/>
        <ellipse cx="256" cy="296" rx="122" ry="120" fill="#e8483c"/>
        <ellipse cx="256" cy="336" rx="76" ry="68" fill="#ffe68a" stroke="none"/>
        <polygon points="184,162 202,88 234,128 256,70 278,128 310,88 328,162" fill="#ffd84d"/>
        <circle cx="256" cy="126" r="14" fill="#ff5470"/>
        <ellipse cx="196" cy="414" rx="34" ry="22" fill="#e8483c"/>
        <ellipse cx="316" cy="414" rx="34" ry="22" fill="#e8483c"/>
      </g>
      <circle cx="208" cy="252" r="24" fill="#2b120a"/><circle cx="216" cy="244" r="9" fill="#ffe66b"/><circle cx="222" cy="238" r="5" fill="#fff"/>
      <circle cx="304" cy="252" r="24" fill="#2b120a"/><circle cx="312" cy="244" r="9" fill="#ffe66b"/><circle cx="318" cy="238" r="5" fill="#fff"/>
      <ellipse cx="174" cy="288" rx="16" ry="10" fill="#ff9470" opacity="0.65"/>
      <ellipse cx="338" cy="288" rx="16" ry="10" fill="#ff9470" opacity="0.65"/>
      <path d="M226 294 Q256 320 286 294" stroke="#3c1e0b" stroke-width="11" stroke-linecap="round" fill="none"/>
    </svg>`,

    npc_castle_knight: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <g stroke="#3c1e0b" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">
        <path d="M242 90 C226 42 308 42 328 104 C294 98 272 108 242 124 Z" fill="#ff5c47"/>
        <path d="M160 284 L124 416 L388 416 L352 284 Z" fill="#2b74d9"/>
        <rect x="174" y="274" width="164" height="148" rx="38" fill="#c7d5e8"/>
        <rect x="174" y="348" width="164" height="24" fill="#8f5324"/>
        <rect x="240" y="344" width="32" height="32" rx="6" fill="#ffd859"/>
        <circle cx="256" cy="204" r="88" fill="#ffe0c2"/>
        <path d="M164 198 C164 110 348 110 348 198 L334 214 L256 184 L178 214 Z" fill="#ffd859"/>
        <rect x="342" y="248" width="66" height="92" rx="14" fill="#fff5cc"/>
        <line x1="358" y1="276" x2="392" y2="276" stroke="#b5742c" stroke-width="8"/>
        <line x1="358" y1="302" x2="392" y2="302" stroke="#b5742c" stroke-width="8"/>
        <ellipse cx="212" cy="434" rx="30" ry="18" fill="#8f5324"/>
        <ellipse cx="300" cy="434" rx="30" ry="18" fill="#8f5324"/>
      </g>
      <circle cx="222" cy="222" r="16" fill="#2b1708"/><circle cx="228" cy="216" r="5" fill="#fff"/>
      <circle cx="290" cy="222" r="16" fill="#2b1708"/><circle cx="296" cy="216" r="5" fill="#fff"/>
      <ellipse cx="196" cy="244" rx="13" ry="8" fill="#ff94a8" opacity="0.65"/>
      <ellipse cx="316" cy="244" rx="13" ry="8" fill="#ff94a8" opacity="0.65"/>
      <path d="M238 250 Q256 266 274 250" stroke="#3c1e0b" stroke-width="9" stroke-linecap="round" fill="none"/>
    </svg>`,
  };

  // Lazy-loaded biome & expansion asset registry
  const EXTRA_MANIFEST = {
    // ---- Purchasable Companion Pets ----
    pet_slime_pup: {
      key: 'pet_slime_pup',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_owl_chick: {
      key: 'pet_owl_chick',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_kitsune: {
      key: 'pet_kitsune',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_phoenix: {
      key: 'pet_phoenix',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_dino: {
      key: 'pet_dino',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_unicorn: {
      key: 'pet_unicorn',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    pet_solar_dragon: {
      key: 'pet_solar_dragon',
      exts: ['webp', 'png', 'jpg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },

    // ---- Biome 2: Arctic Pairs ----
    map_arctic_pairs: {
      key: 'map_arctic_pairs',
      exts: ['webp', 'jpg', 'png', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.5 },
      isMap: true,
    },
    monster_penguin: {
      key: 'monster_penguin',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.492, footY: 0.908 },
    },
    monster_seal: {
      key: 'monster_seal',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.472, footY: 0.895 },
    },
    monster_fox: {
      key: 'monster_fox',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.553, footY: 0.898 },
    },
    boss_polar_bear: {
      key: 'boss_polar_bear',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.932 },
    },
    npc_snowy_owl: {
      key: 'npc_snowy_owl',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.895 },
    },

    // ---- Biome 3: Mushroom Forest (Full Hand-Painted WebP Art!) ----
    map_mushroom_forest: {
      key: 'map_mushroom_forest',
      exts: ['webp', 'jpg', 'png', 'jpeg'],
      isMap: true,
      anchor: { cx: 0.5, footY: 0.5 },
    },
    monster_firefly: {
      key: 'monster_firefly',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.898 },
    },
    monster_frog: {
      key: 'monster_frog',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.898 },
    },
    monster_snail: {
      key: 'monster_snail',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.898 },
    },
    boss_mushroom_king: {
      key: 'boss_mushroom_king',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    npc_mushroom_sprite: {
      key: 'npc_mushroom_sprite',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.898 },
    },

    // ---- Biome 4: Crystal Cave (100% Hand-Painted WebP Art!) ----
    map_crystal_cave: {
      key: 'map_crystal_cave',
      exts: ['webp', 'jpg', 'png', 'jpeg'],
      isMap: true,
      anchor: { cx: 0.5, footY: 0.5 },
    },
    monster_bat: {
      key: 'monster_bat',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    monster_mole: {
      key: 'monster_mole',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    monster_crystal_golem: {
      key: 'monster_crystal_golem',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    boss_crystal_wyrm: {
      key: 'boss_crystal_wyrm',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    npc_gem_gnome: {
      key: 'npc_gem_gnome',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.499, footY: 0.898 },
    },

    // ---- Biome 5: Dragon Castle (100% Hand-Painted WebP Art!) ----
    map_dragon_castle: {
      key: 'map_dragon_castle',
      exts: ['webp', 'jpg', 'png', 'jpeg'],
      isMap: true,
      anchor: { cx: 0.5, footY: 0.5 },
    },
    monster_knight_slime: {
      key: 'monster_knight_slime',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    monster_baby_wyvern: {
      key: 'monster_baby_wyvern',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    monster_stone_guardian: {
      key: 'monster_stone_guardian',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    boss_dragon_lord: {
      key: 'boss_dragon_lord',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },
    npc_castle_knight: {
      key: 'npc_castle_knight',
      exts: ['webp', 'png', 'jpg', 'jpeg'],
      anchor: { cx: 0.5, footY: 0.898 },
    },

    // ---- Playable Hero Classes (Lazy-loaded on selection; hero_swordsman stays in CORE_PRECACHE) ----
    hero_silk_ranger: {
      key: 'hero_silk_ranger',
      exts: ['webp', 'png'],
      anchor: { cx: 0.47, footY: 0.922 },
    },
    hero_astral_mystic: {
      key: 'hero_astral_mystic',
      exts: ['webp', 'png'],
      anchor: { cx: 0.48, footY: 0.922 },
    },
    hero_sunstone_artificer: {
      key: 'hero_sunstone_artificer',
      exts: ['webp', 'png'],
      anchor: { cx: 0.523, footY: 0.922 },
    },
    hero_jade_brawler: {
      key: 'hero_jade_brawler',
      exts: ['webp', 'png'],
      anchor: { cx: 0.501, footY: 0.922 },
    },

    // ---- Hero Attack-Pose Sprites (Lazy-loaded on hero selection; kept out of CORE_PRECACHE < 2 MB) ----
    hero_swordsman_atk: {
      key: 'hero_swordsman_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.48, footY: 0.922 },
    },
    hero_silk_ranger_atk: {
      key: 'hero_silk_ranger_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.39, footY: 0.922 },
    },
    hero_astral_mystic_atk: {
      key: 'hero_astral_mystic_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.45, footY: 0.922 },
    },
    hero_sunstone_artificer_atk: {
      key: 'hero_sunstone_artificer_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.37, footY: 0.922 },
    },
    hero_jade_brawler_atk: {
      key: 'hero_jade_brawler_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.39, footY: 0.922 },
    },

    // ---- Boss Action & Signature Skill Pose Sprites (Lazy-loaded on biome/boss load; NEVER in CORE_PRECACHE) ----
    boss_elder_tortoise_atk: {
      key: 'boss_elder_tortoise_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.91 },
    },
    boss_elder_tortoise_skill: {
      key: 'boss_elder_tortoise_skill',
      exts: ['webp', 'png'],
      anchor: { cx: 0.499, footY: 0.908 },
    },
    boss_polar_bear_atk: {
      key: 'boss_polar_bear_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.499, footY: 0.91 },
    },
    boss_polar_bear_skill: {
      key: 'boss_polar_bear_skill',
      exts: ['webp', 'png'],
      anchor: { cx: 0.495, footY: 0.906 },
    },
    boss_mushroom_king_atk: {
      key: 'boss_mushroom_king_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.499, footY: 0.91 },
    },
    boss_mushroom_king_skill: {
      key: 'boss_mushroom_king_skill',
      exts: ['webp', 'png'],
      anchor: { cx: 0.508, footY: 0.908 },
    },
    boss_crystal_wyrm_atk: {
      key: 'boss_crystal_wyrm_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.499, footY: 0.912 },
    },
    boss_crystal_wyrm_skill: {
      key: 'boss_crystal_wyrm_skill',
      exts: ['webp', 'png'],
      anchor: { cx: 0.5, footY: 0.906 },
    },
    boss_dragon_lord_atk: {
      key: 'boss_dragon_lord_atk',
      exts: ['webp', 'png'],
      anchor: { cx: 0.501, footY: 0.912 },
    },
    boss_dragon_lord_skill: {
      key: 'boss_dragon_lord_skill',
      exts: ['webp', 'png'],
      anchor: { cx: 0.499, footY: 0.91 },
    },
  };

  const ASSET_MANIFEST = CORE_MANIFEST;

  const images = {};
  const anchors = {};
  const whiteFlashes = {};
  const loadedUrls = {};
  const inFlight = {};
  const svgSpecs = {};

  function getEntry(key) {
    const core = CORE_MANIFEST.find((e) => e.key === key);
    if (core) return core;
    if (EXTRA_MANIFEST[key]) return EXTRA_MANIFEST[key];
    return null;
  }

  function registerAsset(entry) {
    if (!entry || !entry.key) return;
    EXTRA_MANIFEST[entry.key] = entry;
    if (entry.svgSpec) svgSpecs[entry.key] = entry.svgSpec;
  }

  function buildWhiteFlashSprite(img) {
    if (typeof document === 'undefined') return null;
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const g = c.getContext('2d');
    if (!g) return null;
    g.drawImage(img, 0, 0, size, size);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, size, size);
    return c;
  }

  function buildPlaceholderDataUrl(spec) {
    if (spec && spec.customSvg) {
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(spec.customSvg)}`;
    }
    if (spec.isMap) {
      const bg1 = spec.bg1 || '#4d7a4f';
      const bg2 = spec.bg2 || '#2f5434';
      const pathCol = spec.pathColor || '#d7b98a';
      const waterCol = spec.waterColor || '#4fb5d9';
      const accent = spec.accentColor || '#ffe37a';
      const title = (spec.label || 'Biome').replace(/[<>&"]/g, '');
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900">
        <defs>
          <radialGradient id="g" cx="50%" cy="48%" r="68%">
            <stop offset="0%" stop-color="${bg1}"/>
            <stop offset="100%" stop-color="${bg2}"/>
          </radialGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#g)"/>
        <path d="M 960 0 Q 1120 260 1160 480 T 1480 900 L 1600 900 L 1600 0 Z" fill="${waterCol}" opacity="0.62"/>
        <ellipse cx="1230" cy="180" rx="110" ry="62" fill="${bg1}" stroke="${accent}" stroke-width="6"/>
        <path d="M 220 480 Q 740 440 1320 480 M 780 140 L 780 760 M 360 740 Q 780 680 1280 500" stroke="${pathCol}" stroke-width="68" stroke-linecap="round" fill="none" opacity="0.72"/>
        <rect x="920" y="420" width="280" height="84" rx="18" fill="#8b5428" stroke="#47230b" stroke-width="8"/>
        <text x="800" y="54" text-anchor="middle" font-family="Trebuchet MS, sans-serif" font-size="28" font-weight="900" fill="${accent}" opacity="0.75">${title} · Storybook Preview</text>
      </svg>`;
      return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    }

    const body = spec.bodyColor || '#7ec8ff';
    const rim = spec.rimColor || '#3c1e0b';
    const accent = spec.accentColor || '#ffe46b';
    const emoji = (spec.emoji || '⭐').replace(/[<>&"]/g, '');
    const crown = spec.isBoss ? `<text x="256" y="106" text-anchor="middle" font-size="72">👑</text>` : '';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
      <ellipse cx="256" cy="442" rx="112" ry="26" fill="rgba(25,20,14,0.22)"/>
      <circle cx="256" cy="272" r="142" fill="${body}" stroke="${rim}" stroke-width="18"/>
      <ellipse cx="256" cy="310" rx="96" ry="72" fill="${accent}" opacity="0.45"/>
      <circle cx="206" cy="240" r="18" fill="${rim}"/><circle cx="212" cy="234" r="6" fill="#fff"/>
      <circle cx="306" cy="240" r="18" fill="${rim}"/><circle cx="312" cy="234" r="6" fill="#fff"/>
      <path d="M 226 286 Q 256 314 286 286" stroke="${rim}" stroke-width="12" stroke-linecap="round" fill="none"/>
      <text x="256" y="388" text-anchor="middle" font-size="84">${emoji}</text>
      ${crown}
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  function loadSvgPlaceholder(entry) {
    return new Promise((resolve) => {
      const spec = entry.svgSpec || svgSpecs[entry.key] || { label: entry.key, isMap: !!entry.isMap };
      const url = buildPlaceholderDataUrl(spec);
      if (typeof Image === 'undefined') {
        anchors[entry.key] = entry.anchor || { cx: 0.5, footY: 0.88 };
        loadedUrls[entry.key] = url;
        resolve({ key: entry.key, url, width: spec.isMap ? 1600 : 512, height: spec.isMap ? 900 : 512, placeholder: true });
        return;
      }
      const img = new Image();
      img.onload = () => {
        images[entry.key] = img;
        anchors[entry.key] = entry.anchor || { cx: 0.5, footY: 0.88 };
        loadedUrls[entry.key] = url;
        if (!entry.isMap) {
          whiteFlashes[entry.key] = buildWhiteFlashSprite(img);
        }
        resolve({ key: entry.key, url, width: img.naturalWidth, height: img.naturalHeight, placeholder: true });
      };
      img.onerror = () => {
        anchors[entry.key] = entry.anchor || { cx: 0.5, footY: 0.88 };
        resolve({ key: entry.key, url: '', width: 0, height: 0, placeholder: true });
      };
      img.src = url;
    });
  }

  function loadSingleWithFallback(entry) {
    if (images[entry.key]) {
      return Promise.resolve({
        key: entry.key,
        url: loadedUrls[entry.key] || '',
        width: images[entry.key].naturalWidth || 0,
        height: images[entry.key].naturalHeight || 0,
      });
    }
    if (inFlight[entry.key]) return inFlight[entry.key];

    const p = new Promise((resolve, reject) => {
      if (entry.placeholderOnly || entry.svgSpec) {
        loadSvgPlaceholder(entry).then(resolve);
        return;
      }

      const exts = entry.exts || ['webp', 'png', 'jpg', 'jpeg'];
      let extIdx = 0;

      function tryNext() {
        if (extIdx >= exts.length) {
          if (svgSpecs[entry.key]) {
            loadSvgPlaceholder(entry).then(resolve);
            return;
          }
          reject(new Error(`Failed to load asset "${entry.key}" with extensions: ${exts.join(', ')}`));
          return;
        }
        const ext = exts[extIdx++];
        const url = `./assets/${entry.key}.${ext}`;
        const img = new Image();
        img.decoding = 'async';

        img.onload = () => {
          images[entry.key] = img;
          anchors[entry.key] = entry.anchor || { cx: 0.5, footY: 0.9 };
          loadedUrls[entry.key] = url;
          const finish = () => {
            resolve({ key: entry.key, url, width: img.naturalWidth, height: img.naturalHeight });
          };
          if (typeof img.decode === 'function') {
            img.decode().then(finish, finish);
          } else {
            finish();
          }
        };

        img.onerror = () => {
          tryNext();
        };

        img.src = url;
      }

      tryNext();
    }).finally(() => {
      delete inFlight[entry.key];
    });

    inFlight[entry.key] = p;
    return p;
  }

  async function loadAll(onProgress) {
    let completed = 0;
    const total = CORE_MANIFEST.length;
    const results = [];

    await Promise.all(
      CORE_MANIFEST.map((entry) =>
        loadSingleWithFallback(entry).then((res) => {
          completed += 1;
          results.push(res);
          if (typeof onProgress === 'function') {
            onProgress(completed, total, res.key);
          }
        })
      )
    );

    return {
      images,
      anchors,
      whiteFlashes,
      loadedUrls,
      results,
    };
  }

  async function loadKeys(keys) {
    if (!Array.isArray(keys) || keys.length === 0) return [];
    const tasks = keys.map((key) => {
      const entry = getEntry(key);
      if (!entry) return Promise.resolve(null);
      return loadSingleWithFallback(entry).catch((err) => {
        console.warn('Lazy asset load skipped:', err.message);
        return null;
      });
    });
    return Promise.all(tasks);
  }

  async function ensureBiomeLoaded(biome) {
    if (!biome || !biome.assets || !Array.isArray(biome.assets.keys)) return [];
    return loadKeys(biome.assets.keys);
  }

  function getSpritePreviewUrl(key) {
    if (loadedUrls[key]) return loadedUrls[key];
    const entry = getEntry(key);
    if (entry && (entry.placeholderOnly || entry.svgSpec)) {
      return buildPlaceholderDataUrl(entry.svgSpec || { label: key });
    }
    return `./assets/${key}.webp`;
  }

  return {
    ASSET_MANIFEST,
    CORE_MANIFEST,
    EXTRA_MANIFEST,
    registerAsset,
    loadAll,
    loadKeys,
    ensureBiomeLoaded,
    getSpritePreviewUrl,
    get(key) {
      return images[key] || null;
    },
    getAnchor(key) {
      return anchors[key] || (getEntry(key) && getEntry(key).anchor) || { cx: 0.5, footY: 0.9 };
    },
    getWhiteFlash(key) {
      if (whiteFlashes[key]) return whiteFlashes[key];
      const img = images[key];
      const entry = getEntry(key);
      if (img && (!entry || !entry.isMap)) {
        whiteFlashes[key] = buildWhiteFlashSprite(img);
        return whiteFlashes[key];
      }
      return null;
    },
    getLoadedUrls() {
      return Object.assign({}, loadedUrls);
    },
  };
})();
