/**
 * Crisp pixel-voxel SVG icons, staff/yokai portraits, and furniture thumbnails
 * crafted for the "体素朱漆 · 汤屋木牌风" (Voxel Lacquer & Bathhouse Plaques) UI theme.
 */

const svgWrap = (viewBox, body, cls = 'px-svg') =>
  `<svg class="${cls}" viewBox="${viewBox}" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;

export const UI_ICONS = {
  // Glowing top-left & modal eaves amber paper lantern
  lantern: svgWrap('0 0 16 20', `
    <rect x="7" y="0" width="2" height="2" fill="#6b2e16"/>
    <rect x="4" y="2" width="8" height="2" fill="#3a180c"/>
    <rect x="3" y="4" width="10" height="1" fill="#5e2a14"/>
    <rect x="2" y="5" width="12" height="9" fill="#ff9e2c"/>
    <rect x="3" y="5" width="10" height="9" fill="#ffcf5c"/>
    <rect x="5" y="6" width="6" height="7" fill="#fff0a6"/>
    <rect x="2" y="5" width="1" height="9" fill="#c95b14"/>
    <rect x="13" y="5" width="1" height="9" fill="#c95b14"/>
    <rect x="7" y="7" width="2" height="1" fill="#d4471c"/>
    <rect x="6" y="8" width="1" height="3" fill="#d4471c"/>
    <rect x="9" y="8" width="1" height="3" fill="#d4471c"/>
    <rect x="7" y="11" width="2" height="1" fill="#d4471c"/>
    <rect x="7" y="9" width="2" height="1" fill="#ff8426"/>
    <rect x="3" y="14" width="10" height="1" fill="#5e2a14"/>
    <rect x="4" y="15" width="8" height="2" fill="#3a180c"/>
    <rect x="7" y="17" width="2" height="3" fill="#c8351e"/>
  `),

  // Gold square-hole yokai coin
  coin: svgWrap('0 0 16 16', `
    <rect x="4" y="1" width="8" height="14" fill="#8f4c0c"/>
    <rect x="2" y="3" width="12" height="10" fill="#8f4c0c"/>
    <rect x="1" y="5" width="14" height="6" fill="#8f4c0c"/>
    <rect x="4" y="2" width="8" height="12" fill="#f3b72c"/>
    <rect x="2" y="4" width="12" height="8" fill="#f3b72c"/>
    <rect x="5" y="3" width="6" height="10" fill="#ffe270"/>
    <rect x="3" y="5" width="10" height="6" fill="#ffe270"/>
    <rect x="5" y="3" width="3" height="2" fill="#fff6b8"/>
    <rect x="6" y="6" width="4" height="4" fill="#7c3e0a"/>
    <rect x="7" y="7" width="2" height="2" fill="#3a1908"/>
  `),

  // Pink pixel sakura blossom
  sakura: svgWrap('0 0 16 16', `
    <rect x="6" y="1" width="4" height="4" fill="#e86f99"/>
    <rect x="6" y="11" width="4" height="4" fill="#e86f99"/>
    <rect x="1" y="6" width="4" height="4" fill="#e86f99"/>
    <rect x="11" y="6" width="4" height="4" fill="#e86f99"/>
    <rect x="3" y="3" width="4" height="4" fill="#ff9ec2"/>
    <rect x="9" y="3" width="4" height="4" fill="#ff9ec2"/>
    <rect x="3" y="9" width="4" height="4" fill="#ff9ec2"/>
    <rect x="9" y="9" width="4" height="4" fill="#ff9ec2"/>
    <rect x="5" y="5" width="6" height="6" fill="#ffc4dc"/>
    <rect x="6" y="6" width="4" height="4" fill="#ffdf5c"/>
    <rect x="7" y="7" width="2" height="2" fill="#e88a24"/>
  `),

  // Iconic pixel stone boiler furnace arch with glowing fire
  furnace: svgWrap('0 0 20 20', `
    <rect x="6" y="0" width="8" height="3" fill="#6b635c"/>
    <rect x="7" y="1" width="6" height="2" fill="#9a9086"/>
    <rect x="3" y="3" width="14" height="2" fill="#524a45"/>
    <rect x="4" y="3" width="12" height="1" fill="#aba096"/>
    <rect x="1" y="5" width="18" height="14" fill="#3d3531"/>
    <rect x="2" y="6" width="16" height="12" fill="#7c736b"/>
    <rect x="2" y="6" width="5" height="3" fill="#9c9288"/>
    <rect x="8" y="6" width="5" height="3" fill="#8b8278"/>
    <rect x="14" y="6" width="4" height="3" fill="#9c9288"/>
    <rect x="2" y="10" width="3" height="3" fill="#8f867c"/>
    <rect x="15" y="10" width="3" height="3" fill="#8f867c"/>
    <rect x="2" y="14" width="3" height="4" fill="#6e665f"/>
    <rect x="15" y="14" width="3" height="4" fill="#6e665f"/>
    <rect x="6" y="9" width="8" height="9" fill="#21110b"/>
    <rect x="5" y="11" width="10" height="7" fill="#21110b"/>
    <rect x="6" y="14" width="8" height="4" fill="#c9360c"/>
    <rect x="7" y="12" width="6" height="6" fill="#ff7315"/>
    <rect x="8" y="10" width="4" height="7" fill="#ffbe2e"/>
    <rect x="9" y="12" width="2" height="4" fill="#fff4a8"/>
    <rect x="1" y="18" width="18" height="2" fill="#4f4640"/>
  `),

  // Wooden pixel chair (装修扩建)
  chair: svgWrap('0 0 16 16', `
    <rect x="3" y="2" width="2" height="12" fill="#3d1c0c"/>
    <rect x="11" y="2" width="2" height="12" fill="#3d1c0c"/>
    <rect x="4" y="3" width="8" height="2" fill="#c9803c"/>
    <rect x="4" y="6" width="8" height="2" fill="#a86228"/>
    <rect x="3" y="8" width="10" height="3" fill="#b82e20"/>
    <rect x="4" y="8" width="8" height="1" fill="#e6533c"/>
    <rect x="4" y="11" width="2" height="3" fill="#7d431e"/>
    <rect x="10" y="11" width="2" height="3" fill="#7d431e"/>
    <rect x="5" y="11" width="6" height="1" fill="#592c12"/>
  `),

  // Cute pixel tanuki head (员工设施)
  tanukiIcon: svgWrap('0 0 16 16', `
    <rect x="2" y="2" width="3" height="3" fill="#4f2710"/>
    <rect x="11" y="2" width="3" height="3" fill="#4f2710"/>
    <rect x="3" y="3" width="1" height="1" fill="#c78348"/>
    <rect x="12" y="3" width="1" height="1" fill="#c78348"/>
    <rect x="3" y="4" width="10" height="9" fill="#9c5c2b"/>
    <rect x="2" y="6" width="12" height="6" fill="#9c5c2b"/>
    <rect x="4" y="5" width="8" height="7" fill="#c27c42"/>
    <rect x="3" y="7" width="4" height="3" fill="#4a230e"/>
    <rect x="9" y="7" width="4" height="3" fill="#4a230e"/>
    <rect x="4" y="8" width="2" height="1" fill="#fff8e8"/>
    <rect x="10" y="8" width="2" height="1" fill="#fff8e8"/>
    <rect x="5" y="10" width="6" height="3" fill="#f2dcb8"/>
    <rect x="7" y="10" width="2" height="1" fill="#2b140a"/>
    <rect x="6" y="1" width="4" height="2" fill="#4fb83c"/>
    <rect x="7" y="2" width="2" height="2" fill="#7ae05c"/>
  `),

  // Pixel yokai book ledger (图鉴)
  book: svgWrap('0 0 16 16', `
    <rect x="2" y="2" width="12" height="12" fill="#21122c"/>
    <rect x="3" y="3" width="10" height="10" fill="#4c3d75"/>
    <rect x="3" y="3" width="2" height="10" fill="#312452"/>
    <rect x="6" y="4" width="6" height="4" fill="#f5deb3"/>
    <rect x="7" y="5" width="4" height="1" fill="#8f5424"/>
    <rect x="7" y="7" width="3" height="1" fill="#8f5424"/>
    <rect x="6" y="10" width="6" height="2" fill="#f0c048"/>
    <rect x="12" y="3" width="1" height="10" fill="#ffe599"/>
  `),

  // Sound / Mute utility icon
  sound: svgWrap('0 0 16 16', `
    <rect x="2" y="6" width="3" height="4" fill="#3d1e0d"/>
    <rect x="3" y="6" width="2" height="4" fill="#f5cf78"/>
    <rect x="5" y="4" width="2" height="8" fill="#f5cf78"/>
    <rect x="7" y="3" width="2" height="10" fill="#e0a63b"/>
    <rect x="10" y="6" width="1" height="4" fill="#ffe699"/>
    <rect x="12" y="4" width="1" height="8" fill="#f5cf78"/>
    <rect x="14" y="3" width="1" height="10" fill="#d99a32"/>
  `),

  soundMuted: svgWrap('0 0 16 16', `
    <rect x="2" y="6" width="3" height="4" fill="#b89970"/>
    <rect x="5" y="4" width="2" height="8" fill="#b89970"/>
    <rect x="7" y="3" width="2" height="10" fill="#997c57"/>
    <rect x="10" y="5" width="2" height="2" fill="#ff5a45"/>
    <rect x="12" y="7" width="2" height="2" fill="#ff5a45"/>
    <rect x="10" y="9" width="2" height="2" fill="#ff5a45"/>
    <rect x="14" y="5" width="1" height="2" fill="#ff5a45"/>
    <rect x="14" y="9" width="1" height="2" fill="#ff5a45"/>
  `),

  // Fullscreen expand / exit icon
  fullscreen: svgWrap('0 0 16 16', `
    <rect x="2" y="2" width="4" height="2" fill="#ffe28a"/>
    <rect x="2" y="2" width="2" height="4" fill="#ffe28a"/>
    <rect x="10" y="2" width="4" height="2" fill="#ffe28a"/>
    <rect x="12" y="2" width="2" height="4" fill="#ffe28a"/>
    <rect x="2" y="12" width="4" height="2" fill="#ffe28a"/>
    <rect x="2" y="10" width="2" height="4" fill="#ffe28a"/>
    <rect x="10" y="12" width="4" height="2" fill="#ffe28a"/>
    <rect x="12" y="10" width="2" height="4" fill="#ffe28a"/>
    <rect x="5" y="5" width="2" height="2" fill="#d69838"/>
    <rect x="9" y="5" width="2" height="2" fill="#d69838"/>
    <rect x="5" y="9" width="2" height="2" fill="#d69838"/>
    <rect x="9" y="9" width="2" height="2" fill="#d69838"/>
  `),

  exitFullscreen: svgWrap('0 0 16 16', `
    <rect x="4" y="4" width="3" height="2" fill="#ffe28a"/>
    <rect x="5" y="2" width="2" height="4" fill="#ffe28a"/>
    <rect x="9" y="4" width="3" height="2" fill="#ffe28a"/>
    <rect x="9" y="2" width="2" height="4" fill="#ffe28a"/>
    <rect x="4" y="10" width="3" height="2" fill="#ffe28a"/>
    <rect x="5" y="10" width="2" height="4" fill="#ffe28a"/>
    <rect x="9" y="10" width="3" height="2" fill="#ffe28a"/>
    <rect x="9" y="10" width="2" height="4" fill="#ffe28a"/>
  `),

  // Settings gear cogwheel
  gear: svgWrap('0 0 16 16', `
    <rect x="6" y="1" width="4" height="2" fill="#ffe082"/>
    <rect x="6" y="13" width="4" height="2" fill="#ffe082"/>
    <rect x="1" y="6" width="2" height="4" fill="#ffe082"/>
    <rect x="13" y="6" width="2" height="4" fill="#ffe082"/>
    <rect x="3" y="3" width="2" height="2" fill="#e0a63b"/>
    <rect x="11" y="3" width="2" height="2" fill="#e0a63b"/>
    <rect x="3" y="11" width="2" height="2" fill="#e0a63b"/>
    <rect x="11" y="11" width="2" height="2" fill="#e0a63b"/>
    <rect x="4" y="4" width="8" height="8" fill="#f5c65b"/>
    <rect x="6" y="6" width="4" height="4" fill="#3a1c0d"/>
  `),

  // Pause twin bars
  pause: svgWrap('0 0 16 16', `
    <rect x="3" y="2" width="4" height="12" fill="#9c5c16"/>
    <rect x="9" y="2" width="4" height="12" fill="#9c5c16"/>
    <rect x="4" y="3" width="3" height="10" fill="#ffe28a"/>
    <rect x="10" y="3" width="3" height="10" fill="#ffe28a"/>
    <rect x="4" y="3" width="1" height="10" fill="#fff6c7"/>
    <rect x="10" y="3" width="1" height="10" fill="#fff6c7"/>
  `),

  // Undo curved back arrow
  undo: svgWrap('0 0 16 16', `
    <rect x="5" y="2" width="2" height="2" fill="#ffe28a"/>
    <rect x="3" y="4" width="2" height="2" fill="#ffe28a"/>
    <rect x="2" y="6" width="10" height="2" fill="#ffe28a"/>
    <rect x="3" y="8" width="2" height="2" fill="#f5c65b"/>
    <rect x="5" y="10" width="2" height="2" fill="#f5c65b"/>
    <rect x="11" y="7" width="2" height="5" fill="#f5c65b"/>
    <rect x="8" y="11" width="5" height="2" fill="#d99a32"/>
  `),

  // Stamina lightning bolt
  bolt: svgWrap('0 0 14 16', `
    <rect x="6" y="1" width="5" height="2" fill="#ffe566"/>
    <rect x="5" y="3" width="4" height="2" fill="#ffd233"/>
    <rect x="3" y="5" width="8" height="3" fill="#fff29c"/>
    <rect x="6" y="8" width="4" height="3" fill="#ffb824"/>
    <rect x="4" y="11" width="4" height="2" fill="#ff9e1a"/>
    <rect x="3" y="13" width="3" height="2" fill="#e67712"/>
  `),

  // Close X
  close: svgWrap('0 0 14 14', `
    <rect x="2" y="2" width="2" height="2" fill="#ffe6b0"/>
    <rect x="4" y="4" width="2" height="2" fill="#ffe6b0"/>
    <rect x="6" y="6" width="2" height="2" fill="#ffe6b0"/>
    <rect x="8" y="8" width="2" height="2" fill="#ffe6b0"/>
    <rect x="10" y="10" width="2" height="2" fill="#ffe6b0"/>
    <rect x="10" y="2" width="2" height="2" fill="#ffe6b0"/>
    <rect x="8" y="4" width="2" height="2" fill="#ffe6b0"/>
    <rect x="4" y="8" width="2" height="2" fill="#ffe6b0"/>
    <rect x="2" y="10" width="2" height="2" fill="#ffe6b0"/>
  `),

  // Golden Trophy
  trophy: svgWrap('0 0 16 16', `
    <rect x="4" y="2" width="8" height="6" fill="#ffd84d"/>
    <rect x="5" y="3" width="2" height="4" fill="#fff5a8"/>
    <rect x="2" y="3" width="2" height="3" fill="#d48e1a"/>
    <rect x="12" y="3" width="2" height="3" fill="#d48e1a"/>
    <rect x="5" y="8" width="6" height="2" fill="#e0a024"/>
    <rect x="7" y="10" width="2" height="2" fill="#c78316"/>
    <rect x="4" y="12" width="8" height="2" fill="#a86410"/>
    <rect x="5" y="12" width="6" height="1" fill="#ffd252"/>
  `),

  // Lock
  lock: svgWrap('0 0 14 16', `
    <rect x="4" y="2" width="6" height="2" fill="#d6be9c"/>
    <rect x="3" y="4" width="2" height="3" fill="#d6be9c"/>
    <rect x="9" y="4" width="2" height="3" fill="#d6be9c"/>
    <rect x="2" y="7" width="10" height="7" fill="#8c6f52"/>
    <rect x="3" y="8" width="8" height="5" fill="#b39270"/>
    <rect x="6" y="9" width="2" height="3" fill="#2e1b10"/>
  `),

  // Leaf (Tanuki prank tag)
  leaf: svgWrap('0 0 16 16', `
    <rect x="8" y="2" width="5" height="3" fill="#52c43a"/>
    <rect x="5" y="4" width="8" height="4" fill="#6be04c"/>
    <rect x="3" y="7" width="8" height="4" fill="#46a832"/>
    <rect x="2" y="11" width="3" height="2" fill="#327d22"/>
    <rect x="6" y="6" width="4" height="2" fill="#a8f57a"/>
    <rect x="9" y="9" width="4" height="4" fill="#ffd54a"/>
    <rect x="10" y="10" width="2" height="2" fill="#9c5a0c"/>
  `),

  // Star for review wall
  star: svgWrap('0 0 12 12', `
    <rect x="5" y="1" width="2" height="2" fill="#ffe156"/>
    <rect x="1" y="4" width="10" height="2" fill="#ffd036"/>
    <rect x="3" y="3" width="6" height="5" fill="#ffe156"/>
    <rect x="2" y="8" width="3" height="3" fill="#e69e1e"/>
    <rect x="7" y="8" width="3" height="3" fill="#e69e1e"/>
    <rect x="5" y="4" width="2" height="2" fill="#fff8bd"/>
  `, 'px-star'),

  starEmpty: svgWrap('0 0 12 12', `
    <rect x="5" y="1" width="2" height="2" fill="#6b5038"/>
    <rect x="1" y="4" width="10" height="2" fill="#6b5038"/>
    <rect x="3" y="3" width="6" height="5" fill="#543c29"/>
    <rect x="2" y="8" width="3" height="3" fill="#473120"/>
    <rect x="7" y="8" width="3" height="3" fill="#473120"/>
  `, 'px-star'),

  // Rotate / Pickup / Checkmark for Decor Dock
  rotate: svgWrap('0 0 14 14', `
    <rect x="4" y="2" width="6" height="2" fill="#ffe399"/>
    <rect x="10" y="3" width="2" height="4" fill="#ffe399"/>
    <rect x="8" y="5" width="4" height="2" fill="#ffe399"/>
    <rect x="2" y="4" width="2" height="6" fill="#e6b050"/>
    <rect x="4" y="10" width="6" height="2" fill="#e6b050"/>
  `),

  pickup: svgWrap('0 0 14 14', `
    <rect x="2" y="5" width="10" height="7" fill="#c9803c"/>
    <rect x="3" y="6" width="8" height="5" fill="#9c5922"/>
    <rect x="1" y="3" width="12" height="3" fill="#e6a656"/>
    <rect x="6" y="3" width="2" height="9" fill="#ffe399"/>
  `),

  check: svgWrap('0 0 14 14', `
    <rect x="2" y="7" width="2" height="2" fill="#d4ffe2"/>
    <rect x="4" y="9" width="2" height="2" fill="#d4ffe2"/>
    <rect x="6" y="7" width="2" height="2" fill="#d4ffe2"/>
    <rect x="8" y="5" width="2" height="2" fill="#d4ffe2"/>
    <rect x="10" y="3" width="2" height="2" fill="#d4ffe2"/>
  `),
};

// --- Policy Plaque Emblems ---
export const POLICY_ICONS = {
  sakura_chill: UI_ICONS.sakura,
  tanuki_prank: UI_ICONS.leaf,
  tea_ceremony: svgWrap('0 0 16 16', `
    <rect x="5" y="1" width="1" height="3" fill="#fff0c8"/>
    <rect x="9" y="2" width="1" height="2" fill="#fff0c8"/>
    <rect x="2" y="6" width="12" height="2" fill="#4f2d1b"/>
    <rect x="3" y="6" width="10" height="2" fill="#77c94a"/>
    <rect x="3" y="8" width="10" height="5" fill="#6b3d24"/>
    <rect x="4" y="9" width="8" height="3" fill="#8f5534"/>
    <rect x="5" y="13" width="6" height="2" fill="#452312"/>
  `),
  storm_rush: svgWrap('0 0 16 16', `
    <rect x="4" y="2" width="8" height="4" fill="#9cb8d9"/>
    <rect x="2" y="4" width="12" height="4" fill="#6c89b0"/>
    <rect x="7" y="8" width="3" height="2" fill="#ffe156"/>
    <rect x="6" y="10" width="3" height="2" fill="#ffb824"/>
    <rect x="5" y="12" width="2" height="3" fill="#ff941a"/>
    <rect x="3" y="10" width="1" height="3" fill="#7cd8ff"/>
    <rect x="12" y="10" width="1" height="3" fill="#7cd8ff"/>
  `),
  boss_gods: svgWrap('0 0 16 16', `
    <rect x="5" y="2" width="7" height="2" fill="#ffe77a"/>
    <rect x="3" y="4" width="6" height="2" fill="#ffd040"/>
    <rect x="10" y="4" width="3" height="3" fill="#fff5b8"/>
    <rect x="2" y="6" width="5" height="4" fill="#f0a824"/>
    <rect x="8" y="7" width="6" height="3" fill="#ffd84d"/>
    <rect x="2" y="10" width="12" height="3" fill="#d47f16"/>
    <rect x="4" y="12" width="8" height="2" fill="#ffe77a"/>
    <rect x="11" y="5" width="1" height="1" fill="#ff5e1a"/>
  `),
};

// --- Yokai Pixel Portraits (for Codex & Night Review Wall) ---
export const YOKAI_PORTRAITS = {
  kappa: svgWrap('0 0 16 16', `
    <rect x="4" y="1" width="8" height="2" fill="#eef9ff"/>
    <rect x="5" y="2" width="6" height="1" fill="#9ce6ff"/>
    <rect x="2" y="3" width="12" height="3" fill="#3a6e1e"/>
    <rect x="3" y="5" width="10" height="8" fill="#7cc73c"/>
    <rect x="4" y="6" width="8" height="6" fill="#9de055"/>
    <rect x="4" y="7" width="2" height="2" fill="#1e130c"/>
    <rect x="10" y="7" width="2" height="2" fill="#1e130c"/>
    <rect x="3" y="9" width="2" height="1" fill="#ff8ea8"/>
    <rect x="11" y="9" width="2" height="1" fill="#ff8ea8"/>
    <rect x="6" y="9" width="4" height="2" fill="#f5b82e"/>
    <rect x="4" y="13" width="8" height="2" fill="#5ea32b"/>
  `),

  tanuki: UI_ICONS.tanukiIcon,

  lantern: svgWrap('0 0 16 16', `
    <rect x="6" y="1" width="4" height="2" fill="#3b190d"/>
    <rect x="4" y="3" width="8" height="1" fill="#5e2a14"/>
    <rect x="3" y="4" width="10" height="9" fill="#d9321c"/>
    <rect x="4" y="5" width="8" height="7" fill="#f2502c"/>
    <rect x="5" y="6" width="6" height="4" fill="#fff7e0"/>
    <rect x="7" y="7" width="2" height="2" fill="#1c0d08"/>
    <rect x="5" y="11" width="6" height="1" fill="#3b120c"/>
    <rect x="7" y="12" width="2" height="2" fill="#ff8fa8"/>
    <rect x="4" y="13" width="8" height="1" fill="#3b190d"/>
  `),

  yukionna: svgWrap('0 0 16 16', `
    <rect x="3" y="1" width="10" height="5" fill="#1d2d4a"/>
    <rect x="2" y="4" width="12" height="7" fill="#273c63"/>
    <rect x="4" y="4" width="8" height="7" fill="#e8f4ff"/>
    <rect x="5" y="6" width="2" height="2" fill="#1b2c4d"/>
    <rect x="9" y="6" width="2" height="2" fill="#1b2c4d"/>
    <rect x="4" y="8" width="1" height="1" fill="#a8d8ff"/>
    <rect x="11" y="8" width="1" height="1" fill="#a8d8ff"/>
    <rect x="7" y="9" width="2" height="1" fill="#e87a90"/>
    <rect x="3" y="11" width="10" height="4" fill="#82cfff"/>
    <rect x="5" y="11" width="6" height="4" fill="#bce6ff"/>
    <rect x="7" y="12" width="2" height="3" fill="#4aa0db"/>
  `),

  inari: svgWrap('0 0 16 16', `
    <rect x="2" y="1" width="3" height="4" fill="#ffffff"/>
    <rect x="11" y="1" width="3" height="4" fill="#ffffff"/>
    <rect x="3" y="2" width="1" height="2" fill="#d93822"/>
    <rect x="12" y="2" width="1" height="2" fill="#d93822"/>
    <rect x="3" y="4" width="10" height="8" fill="#ffffff"/>
    <rect x="2" y="6" width="12" height="5" fill="#f7eee6"/>
    <rect x="4" y="7" width="2" height="1" fill="#d93822"/>
    <rect x="10" y="7" width="2" height="1" fill="#d93822"/>
    <rect x="5" y="8" width="2" height="1" fill="#1f110a"/>
    <rect x="9" y="8" width="2" height="1" fill="#1f110a"/>
    <rect x="7" y="9" width="2" height="1" fill="#2b160d"/>
    <rect x="4" y="12" width="8" height="3" fill="#c9301c"/>
    <rect x="7" y="12" width="2" height="2" fill="#ffd54a"/>
  `),

  rivergod: svgWrap('0 0 16 16', `
    <rect x="4" y="2" width="8" height="3" fill="#ffdf66"/>
    <rect x="2" y="4" width="12" height="9" fill="#d9941c"/>
    <rect x="3" y="5" width="10" height="7" fill="#f5be3b"/>
    <rect x="4" y="6" width="8" height="5" fill="#ffe885"/>
    <rect x="5" y="7" width="2" height="2" fill="#fffdf0"/>
    <rect x="9" y="7" width="2" height="2" fill="#fffdf0"/>
    <rect x="3" y="12" width="10" height="3" fill="#63d4e8"/>
    <rect x="5" y="13" width="6" height="2" fill="#a8f5ff"/>
  `),

  rivergodHidden: svgWrap('0 0 16 16', `
    <rect x="4" y="2" width="8" height="3" fill="#261c14"/>
    <rect x="2" y="4" width="12" height="10" fill="#1a120c"/>
    <rect x="3" y="5" width="10" height="8" fill="#2b2018"/>
    <rect x="5" y="7" width="2" height="2" fill="#ffd84d"/>
    <rect x="9" y="7" width="2" height="2" fill="#ffd84d"/>
    <rect x="1" y="12" width="14" height="3" fill="#140e09"/>
  `),
};

// --- Souvenir Pixel Icons (for Codex) ---
export const SOUVENIR_ICONS = {
  kappa: svgWrap('0 0 16 16', `
    <rect x="6" y="2" width="4" height="8" fill="#46a832"/>
    <rect x="7" y="3" width="2" height="6" fill="#7ae05c"/>
    <rect x="4" y="6" width="2" height="3" fill="#52c43a"/>
    <rect x="10" y="5" width="2" height="3" fill="#52c43a"/>
    <rect x="4" y="10" width="8" height="4" fill="#8f4b24"/>
    <rect x="3" y="10" width="10" height="1" fill="#b86b3a"/>
  `),
  tanuki: svgWrap('0 0 16 16', `
    <rect x="6" y="2" width="4" height="3" fill="#ded5c3"/>
    <rect x="5" y="5" width="6" height="2" fill="#4a5f82"/>
    <rect x="4" y="7" width="8" height="7" fill="#c7bfb0"/>
    <rect x="5" y="8" width="6" height="5" fill="#e8e0d0"/>
    <rect x="6" y="9" width="4" height="3" fill="#3a4c6e"/>
  `),
  lantern: UI_ICONS.lantern,
  yukionna: svgWrap('0 0 16 16', `
    <rect x="7" y="1" width="2" height="2" fill="#9cd8ff"/>
    <rect x="5" y="3" width="6" height="5" fill="#bce6ff"/>
    <rect x="6" y="4" width="4" height="3" fill="#ffffff"/>
    <rect x="7" y="8" width="2" height="2" fill="#5eb8ff"/>
    <rect x="6" y="10" width="4" height="5" fill="#e8f7ff"/>
    <rect x="7" y="11" width="2" height="3" fill="#6cc4ff"/>
  `),
  inari: svgWrap('0 0 16 16', `
    <rect x="1" y="2" width="14" height="2" fill="#d9321c"/>
    <rect x="2" y="4" width="12" height="1" fill="#3b160c"/>
    <rect x="3" y="6" width="10" height="2" fill="#c92b18"/>
    <rect x="4" y="4" width="2" height="10" fill="#d9321c"/>
    <rect x="10" y="4" width="2" height="10" fill="#d9321c"/>
    <rect x="3" y="13" width="4" height="2" fill="#2e1610"/>
    <rect x="9" y="13" width="4" height="2" fill="#2e1610"/>
  `),
  rivergod: svgWrap('0 0 16 16', `
    <rect x="6" y="1" width="4" height="2" fill="#d48c1c"/>
    <rect x="4" y="3" width="8" height="10" fill="#46b88e"/>
    <rect x="5" y="4" width="6" height="8" fill="#73e6b8"/>
    <rect x="6" y="5" width="4" height="5" fill="#ffd84d"/>
    <rect x="7" y="6" width="2" height="3" fill="#3a8c6c"/>
  `),
};

// --- Staff & Upgrade Portraits (for Hire Modal) ---
export const STAFF_PORTRAITS = {
  shoes: svgWrap('0 0 16 16', `
    <rect x="2" y="4" width="5" height="9" fill="#d4964c"/>
    <rect x="3" y="5" width="3" height="7" fill="#f0bd73"/>
    <rect x="2" y="6" width="5" height="2" fill="#c9321e"/>
    <rect x="9" y="3" width="5" height="9" fill="#d4964c"/>
    <rect x="10" y="4" width="3" height="7" fill="#f0bd73"/>
    <rect x="9" y="5" width="5" height="2" fill="#c9321e"/>
    <rect x="3" y="13" width="3" height="1" fill="#6b3a16"/>
    <rect x="10" y="12" width="3" height="1" fill="#6b3a16"/>
  `),
  bigBoiler: svgWrap('0 0 16 16', `
    <rect x="5" y="1" width="6" height="2" fill="#9e4c1e"/>
    <rect x="4" y="3" width="8" height="2" fill="#e68a3c"/>
    <rect x="3" y="5" width="10" height="8" fill="#b85b24"/>
    <rect x="4" y="6" width="8" height="6" fill="#e88d42"/>
    <rect x="5" y="6" width="2" height="5" fill="#ffc47a"/>
    <rect x="5" y="13" width="6" height="2" fill="#4a2310"/>
    <rect x="6" y="12" width="4" height="2" fill="#ff7315"/>
    <rect x="7" y="12" width="2" height="1" fill="#ffe156"/>
  `),
  soot: svgWrap('0 0 16 16', `
    <rect x="5" y="2" width="6" height="2" fill="#1a1618"/>
    <rect x="3" y="4" width="10" height="8" fill="#1a1618"/>
    <rect x="2" y="6" width="12" height="4" fill="#262124"/>
    <rect x="5" y="12" width="6" height="2" fill="#1a1618"/>
    <rect x="4" y="6" width="3" height="3" fill="#ffffff"/>
    <rect x="9" y="6" width="3" height="3" fill="#ffffff"/>
    <rect x="5" y="7" width="1" height="1" fill="#111111"/>
    <rect x="10" y="7" width="1" height="1" fill="#111111"/>
    <rect x="5" y="14" width="1" height="1" fill="#3a3236"/>
    <rect x="10" y="14" width="1" height="1" fill="#3a3236"/>
  `),
  frog: svgWrap('0 0 16 16', `
    <rect x="3" y="2" width="3" height="3" fill="#63b837"/>
    <rect x="10" y="2" width="3" height="3" fill="#63b837"/>
    <rect x="4" y="3" width="1" height="1" fill="#1a120a"/>
    <rect x="11" y="3" width="1" height="1" fill="#1a120a"/>
    <rect x="3" y="4" width="10" height="6" fill="#7cd444"/>
    <rect x="4" y="9" width="8" height="5" fill="#c9ed9a"/>
    <rect x="5" y="7" width="6" height="1" fill="#386e1c"/>
    <rect x="12" y="6" width="2" height="8" fill="#b87634"/>
    <rect x="11" y="5" width="4" height="2" fill="#ffe38a"/>
  `),
  foxClerk: YOKAI_PORTRAITS.inari,
  chef: svgWrap('0 0 16 16', `
    <rect x="4" y="1" width="8" height="4" fill="#ffffff"/>
    <rect x="5" y="5" width="6" height="1" fill="#d9d9d9"/>
    <rect x="3" y="6" width="10" height="6" fill="#7cc73c"/>
    <rect x="4" y="7" width="2" height="2" fill="#1e130c"/>
    <rect x="10" y="7" width="2" height="2" fill="#1e130c"/>
    <rect x="6" y="9" width="4" height="2" fill="#f5b82e"/>
    <rect x="4" y="12" width="8" height="3" fill="#ffffff"/>
    <rect x="7" y="12" width="2" height="2" fill="#d9321c"/>
  `),
  waiter: svgWrap('0 0 16 16', `
    <rect x="3" y="2" width="2" height="3" fill="#f5efe6"/>
    <rect x="11" y="2" width="2" height="3" fill="#d97b2b"/>
    <rect x="3" y="4" width="10" height="7" fill="#fff7ed"/>
    <rect x="9" y="4" width="4" height="4" fill="#d97b2b"/>
    <rect x="3" y="4" width="3" height="3" fill="#3b2618"/>
    <rect x="5" y="7" width="2" height="2" fill="#1f130c"/>
    <rect x="9" y="7" width="2" height="2" fill="#1f130c"/>
    <rect x="7" y="9" width="2" height="1" fill="#ff8ca8"/>
    <rect x="4" y="11" width="8" height="4" fill="#d93b26"/>
    <rect x="6" y="12" width="4" height="3" fill="#fff4e0"/>
  `),
  dishRack: svgWrap('0 0 16 16', `
    <rect x="2" y="2" width="2" height="12" fill="#7d431e"/>
    <rect x="12" y="2" width="2" height="12" fill="#7d431e"/>
    <rect x="2" y="7" width="12" height="2" fill="#a86232"/>
    <rect x="2" y="12" width="12" height="2" fill="#a86232"/>
    <rect x="4" y="4" width="3" height="3" fill="#f5f8fc"/>
    <rect x="9" y="4" width="3" height="3" fill="#f5f8fc"/>
    <rect x="5" y="5" width="1" height="1" fill="#52b8e0"/>
    <rect x="10" y="5" width="1" height="1" fill="#52b8e0"/>
    <rect x="4" y="9" width="3" height="3" fill="#fff5e0"/>
    <rect x="9" y="9" width="3" height="3" fill="#fff5e0"/>
  `),
  tanukiPorter: svgWrap('0 0 16 16', `
    <rect x="3" y="2" width="3" height="2" fill="#7a4b26"/>
    <rect x="10" y="2" width="3" height="2" fill="#7a4b26"/>
    <rect x="3" y="4" width="10" height="7" fill="#c78b4e"/>
    <rect x="4" y="6" width="3" height="2" fill="#422614"/>
    <rect x="9" y="6" width="3" height="2" fill="#422614"/>
    <rect x="5" y="6" width="1" height="1" fill="#fff"/>
    <rect x="10" y="6" width="1" height="1" fill="#fff"/>
    <rect x="7" y="8" width="2" height="2" fill="#2b180e"/>
    <rect x="4" y="11" width="8" height="4" fill="#3a7d38"/>
    <rect x="6" y="12" width="4" height="3" fill="#f5ecd8"/>
  `),
  yukiAttendant: svgWrap('0 0 16 16', `
    <rect x="3" y="2" width="10" height="3" fill="#2a3b59"/>
    <rect x="2" y="4" width="2" height="7" fill="#2a3b59"/>
    <rect x="12" y="4" width="2" height="7" fill="#2a3b59"/>
    <rect x="4" y="4" width="8" height="7" fill="#eef9ff"/>
    <rect x="5" y="6" width="2" height="2" fill="#3a8ee6"/>
    <rect x="9" y="6" width="2" height="2" fill="#3a8ee6"/>
    <rect x="7" y="9" width="2" height="1" fill="#ff9eb8"/>
    <rect x="4" y="11" width="8" height="4" fill="#8ad8ff"/>
    <rect x="6" y="11" width="4" height="4" fill="#ffffff"/>
  `),
  darumaBouncer: svgWrap('0 0 16 16', `
    <rect x="4" y="2" width="8" height="2" fill="#c9241b"/>
    <rect x="2" y="4" width="12" height="9" fill="#d92b21"/>
    <rect x="4" y="13" width="8" height="2" fill="#a81b14"/>
    <rect x="4" y="5" width="8" height="5" fill="#fff0d4"/>
    <rect x="4" y="5" width="3" height="1" fill="#1c120d"/>
    <rect x="9" y="5" width="3" height="1" fill="#1c120d"/>
    <rect x="5" y="7" width="2" height="2" fill="#1c120d"/>
    <rect x="9" y="7" width="2" height="2" fill="#1c120d"/>
    <rect x="5" y="11" width="6" height="2" fill="#ffd23f"/>
  `),
  shibaGrill: svgWrap('0 0 16 16', `
    <rect x="3" y="2" width="2" height="3" fill="#d97524"/>
    <rect x="11" y="2" width="2" height="3" fill="#d97524"/>
    <rect x="3" y="4" width="10" height="7" fill="#eb8d36"/>
    <rect x="3" y="4" width="10" height="2" fill="#d9291e"/>
    <rect x="5" y="8" width="6" height="3" fill="#fff5e0"/>
    <rect x="5" y="6" width="2" height="2" fill="#1f130c"/>
    <rect x="9" y="6" width="2" height="2" fill="#1f130c"/>
    <rect x="7" y="8" width="2" height="1" fill="#24150e"/>
    <rect x="4" y="11" width="8" height="4" fill="#2e2422"/>
    <rect x="7" y="12" width="2" height="3" fill="#d9291e"/>
  `),
  owlSushi: svgWrap('0 0 16 16', `
    <rect x="3" y="2" width="2" height="2" fill="#3a4566"/>
    <rect x="11" y="2" width="2" height="2" fill="#3a4566"/>
    <rect x="3" y="3" width="10" height="8" fill="#4f5e85"/>
    <rect x="3" y="4" width="10" height="1" fill="#ffffff"/>
    <rect x="4" y="6" width="3" height="3" fill="#ffd659"/>
    <rect x="9" y="6" width="3" height="3" fill="#ffd659"/>
    <rect x="5" y="7" width="1" height="1" fill="#1c130e"/>
    <rect x="10" y="7" width="1" height="1" fill="#1c130e"/>
    <rect x="7" y="8" width="2" height="2" fill="#eb9b2d"/>
    <rect x="4" y="11" width="8" height="4" fill="#222a40"/>
    <rect x="6" y="11" width="4" height="4" fill="#e6e9f2"/>
  `),
  blackCatWasher: svgWrap('0 0 16 16', `
    <rect x="3" y="2" width="2" height="3" fill="#242026"/>
    <rect x="11" y="2" width="2" height="3" fill="#242026"/>
    <rect x="3" y="4" width="10" height="7" fill="#2d2930"/>
    <rect x="5" y="6" width="2" height="2" fill="#78f0d8"/>
    <rect x="9" y="6" width="2" height="2" fill="#78f0d8"/>
    <rect x="7" y="8" width="2" height="1" fill="#ff9eb5"/>
    <rect x="4" y="11" width="8" height="4" fill="#2f7db8"/>
    <rect x="6" y="12" width="4" height="3" fill="#9ee8ff"/>
  `),
  manekiHost: svgWrap('0 0 16 16', `
    <rect x="3" y="2" width="2" height="3" fill="#f09536"/>
    <rect x="11" y="2" width="2" height="3" fill="#f09536"/>
    <rect x="3" y="4" width="10" height="7" fill="#ffb04f"/>
    <rect x="5" y="8" width="6" height="3" fill="#fff7e6"/>
    <rect x="5" y="6" width="2" height="2" fill="#24150e"/>
    <rect x="9" y="6" width="2" height="2" fill="#24150e"/>
    <rect x="7" y="8" width="2" height="1" fill="#ff8ca8"/>
    <rect x="4" y="11" width="8" height="2" fill="#d92b21"/>
    <rect x="7" y="11" width="2" height="2" fill="#ffd94a"/>
    <rect x="4" y="13" width="8" height="2" fill="#ffe29e"/>
  `),
};

// --- Held Item Pixel Icons (for Bottom-Left Vermilion Tray) ---
export const HELD_ITEM_ICONS = {
  empty: svgWrap('0 0 16 16', `
    <rect x="4" y="3" width="8" height="4" fill="#d48e44"/>
    <rect x="5" y="4" width="6" height="2" fill="#f0b868"/>
    <rect x="3" y="7" width="10" height="4" fill="#ffe6a3"/>
    <rect x="4" y="9" width="2" height="3" fill="#e6c478"/>
    <rect x="7" y="9" width="2" height="3" fill="#e6c478"/>
    <rect x="10" y="9" width="2" height="3" fill="#e6c478"/>
  `),
  yuzu: svgWrap('0 0 16 16', `
    <rect x="4" y="5" width="8" height="8" fill="#f2b80c"/>
    <rect x="3" y="6" width="10" height="6" fill="#ffd633"/>
    <rect x="5" y="6" width="3" height="2" fill="#fff6a8"/>
    <rect x="8" y="2" width="4" height="3" fill="#46a832"/>
    <rect x="7" y="4" width="2" height="2" fill="#2e7320"/>
  `),
  mugwort: svgWrap('0 0 16 16', `
    <rect x="6" y="2" width="4" height="9" fill="#3da63e"/>
    <rect x="3" y="5" width="10" height="5" fill="#52c44c"/>
    <rect x="5" y="4" width="4" height="4" fill="#82e673"/>
    <rect x="7" y="11" width="2" height="3" fill="#246626"/>
  `),
  sakura: UI_ICONS.sakura,
  elixir: svgWrap('0 0 16 16', `
    <rect x="6" y="2" width="4" height="2" fill="#ffe066"/>
    <rect x="5" y="4" width="6" height="2" fill="#d4a6ff"/>
    <rect x="3" y="6" width="10" height="7" fill="#9c4dff"/>
    <rect x="4" y="7" width="8" height="5" fill="#c885ff"/>
    <rect x="5" y="7" width="2" height="3" fill="#fff0ff"/>
    <rect x="5" y="13" width="6" height="1" fill="#6326b8"/>
  `),
  towel: svgWrap('0 0 16 16', `
    <rect x="2" y="5" width="12" height="7" fill="#f7f0e2"/>
    <rect x="3" y="6" width="10" height="5" fill="#ffffff"/>
    <rect x="2" y="9" width="12" height="2" fill="#5aa8d9"/>
    <rect x="4" y="3" width="2" height="2" fill="#d9eefc"/>
    <rect x="9" y="2" width="2" height="2" fill="#d9eefc"/>
  `),
  milk: svgWrap('0 0 16 16', `
    <rect x="6" y="2" width="4" height="2" fill="#d93822"/>
    <rect x="5" y="4" width="6" height="10" fill="#dff2ff"/>
    <rect x="6" y="6" width="4" height="7" fill="#ffffff"/>
    <rect x="5" y="8" width="6" height="2" fill="#63b8ff"/>
  `),
  dango: svgWrap('0 0 16 16', `
    <rect x="7" y="1" width="2" height="14" fill="#b87634"/>
    <rect x="5" y="2" width="6" height="4" fill="#ff9eb8"/>
    <rect x="5" y="6" width="6" height="4" fill="#fff8e8"/>
    <rect x="5" y="10" width="6" height="4" fill="#6cc452"/>
  `),
  matcha: POLICY_ICONS.tea_ceremony,
  coal: svgWrap('0 0 16 16', `
    <rect x="3" y="4" width="10" height="9" fill="#2e2420"/>
    <rect x="4" y="3" width="8" height="10" fill="#42352f"/>
    <rect x="5" y="6" width="3" height="2" fill="#ff5e1a"/>
    <rect x="8" y="8" width="3" height="2" fill="#ff9e24"/>
    <rect x="6" y="9" width="2" height="2" fill="#ffe156"/>
  `),
  brush: svgWrap('0 0 16 16', `
    <rect x="3" y="3" width="10" height="5" fill="#b86e30"/>
    <rect x="4" y="4" width="8" height="3" fill="#de954e"/>
    <rect x="3" y="8" width="10" height="5" fill="#f5dca3"/>
    <rect x="5" y="9" width="1" height="4" fill="#bd9a59"/>
    <rect x="8" y="9" width="1" height="4" fill="#bd9a59"/>
    <rect x="11" y="9" width="1" height="4" fill="#bd9a59"/>
  `),
  eel: svgWrap('0 0 16 16', `
    <rect x="2" y="6" width="12" height="7" fill="#3a180c"/>
    <rect x="3" y="7" width="10" height="5" fill="#fff4e0"/>
    <rect x="3" y="5" width="10" height="4" fill="#9c4216"/>
    <rect x="4" y="6" width="8" height="2" fill="#c96024"/>
    <rect x="6" y="6" width="1" height="2" fill="#ffd978"/>
    <rect x="9" y="6" width="1" height="2" fill="#ffd978"/>
  `),
  fish: svgWrap('0 0 16 16', `
    <rect x="2" y="7" width="10" height="4" fill="#8fb3d4"/>
    <rect x="3" y="6" width="8" height="4" fill="#c7dff2"/>
    <rect x="12" y="6" width="2" height="6" fill="#6387ab"/>
    <rect x="4" y="7" width="1" height="1" fill="#1a120a"/>
    <rect x="6" y="7" width="4" height="1" fill="#d98736"/>
  `),
  ramen: svgWrap('0 0 16 16', `
    <rect x="2" y="7" width="12" height="6" fill="#c92e1c"/>
    <rect x="3" y="6" width="10" height="3" fill="#ffe178"/>
    <rect x="4" y="5" width="4" height="3" fill="#fff5e0"/>
    <rect x="9" y="5" width="3" height="2" fill="#52b846"/>
    <rect x="4" y="13" width="8" height="1" fill="#7d1c10"/>
  `),
  oden: svgWrap('0 0 16 16', `
    <rect x="2" y="6" width="12" height="7" fill="#6e4427"/>
    <rect x="3" y="5" width="4" height="4" fill="#fff0c8"/>
    <rect x="8" y="4" width="4" height="5" fill="#d48c46"/>
    <rect x="6" y="7" width="4" height="3" fill="#9e6238"/>
  `),
  sushi: svgWrap('0 0 16 16', `
    <rect x="2" y="6" width="12" height="6" fill="#243822"/>
    <rect x="3" y="7" width="4" height="4" fill="#ffffff"/>
    <rect x="4" y="8" width="2" height="2" fill="#52c43a"/>
    <rect x="9" y="7" width="4" height="4" fill="#ffffff"/>
    <rect x="10" y="8" width="2" height="2" fill="#ff7a45"/>
  `),
  sake: SOUVENIR_ICONS.tanuki,
};

// --- Furniture & Decor Thumbnails (for Decor Dock) ---
export const DECOR_ICONS = {
  carpet: svgWrap('0 0 20 16', `
    <rect x="2" y="4" width="16" height="9" fill="#8f1c14"/>
    <rect x="3" y="5" width="14" height="7" fill="#c92e1e"/>
    <rect x="4" y="6" width="12" height="5" fill="#e03f26"/>
    <rect x="4" y="5" width="12" height="1" fill="#ffd859"/>
    <rect x="4" y="11" width="12" height="1" fill="#ffd859"/>
    <rect x="1" y="5" width="1" height="7" fill="#ffe178"/>
    <rect x="18" y="5" width="1" height="7" fill="#ffe178"/>
  `),
  stoolSet: svgWrap('0 0 20 16', `
    <rect x="2" y="7" width="7" height="2" fill="#d9964e"/>
    <rect x="3" y="9" width="2" height="5" fill="#9e5e26"/>
    <rect x="6" y="9" width="2" height="5" fill="#9e5e26"/>
    <rect x="11" y="5" width="7" height="8" fill="#c9803c"/>
    <rect x="11" y="7" width="7" height="1" fill="#ffe066"/>
    <rect x="11" y="11" width="7" height="1" fill="#ffe066"/>
    <rect x="12" y="5" width="5" height="2" fill="#63d8e6"/>
  `),
  daruma: svgWrap('0 0 16 16', `
    <rect x="4" y="2" width="8" height="12" fill="#c92418"/>
    <rect x="3" y="4" width="10" height="8" fill="#e03624"/>
    <rect x="5" y="4" width="6" height="4" fill="#ffe6c4"/>
    <rect x="6" y="5" width="1" height="2" fill="#1c100a"/>
    <rect x="9" y="5" width="1" height="2" fill="#1c100a"/>
    <rect x="5" y="9" width="6" height="3" fill="#ffd54a"/>
    <rect x="6" y="10" width="4" height="1" fill="#a82616"/>
  `),
  bench: svgWrap('0 0 20 16', `
    <rect x="2" y="5" width="16" height="3" fill="#c92e1e"/>
    <rect x="3" y="5" width="14" height="1" fill="#f05a42"/>
    <rect x="1" y="8" width="18" height="2" fill="#7d431e"/>
    <rect x="3" y="10" width="2" height="4" fill="#4f2610"/>
    <rect x="15" y="10" width="2" height="4" fill="#4f2610"/>
    <rect x="2" y="6" width="1" height="2" fill="#ffd859"/>
    <rect x="17" y="6" width="1" height="2" fill="#ffd859"/>
  `),
  floorLamp: svgWrap('0 0 16 18', `
    <rect x="4" y="1" width="8" height="2" fill="#45200e"/>
    <rect x="5" y="3" width="6" height="6" fill="#ffdf7d"/>
    <rect x="6" y="4" width="4" height="4" fill="#fff6bd"/>
    <rect x="4" y="3" width="1" height="6" fill="#5e2e16"/>
    <rect x="11" y="3" width="1" height="6" fill="#5e2e16"/>
    <rect x="7" y="9" width="2" height="6" fill="#7d431e"/>
    <rect x="4" y="15" width="8" height="2" fill="#45200e"/>
  `),
  stoneLantern: svgWrap('0 0 16 18', `
    <rect x="3" y="2" width="10" height="2" fill="#8f8982"/>
    <rect x="5" y="1" width="6" height="2" fill="#aba49b"/>
    <rect x="5" y="4" width="6" height="4" fill="#ffe078"/>
    <rect x="4" y="4" width="1" height="4" fill="#6b655e"/>
    <rect x="11" y="4" width="1" height="4" fill="#6b655e"/>
    <rect x="6" y="8" width="4" height="6" fill="#8c867e"/>
    <rect x="3" y="14" width="10" height="2" fill="#6e6861"/>
    <rect x="4" y="3" width="2" height="1" fill="#5ea342"/>
  `),
  screen: svgWrap('0 0 20 16', `
    <rect x="1" y="2" width="6" height="12" fill="#4a2310"/>
    <rect x="7" y="3" width="6" height="11" fill="#3a1b0c"/>
    <rect x="13" y="2" width="6" height="12" fill="#4a2310"/>
    <rect x="2" y="3" width="4" height="10" fill="#f0c84b"/>
    <rect x="8" y="4" width="4" height="9" fill="#ffd966"/>
    <rect x="14" y="3" width="4" height="10" fill="#f0c84b"/>
    <rect x="3" y="6" width="2" height="3" fill="#b86b24"/>
    <rect x="15" y="5" width="2" height="4" fill="#b86b24"/>
  `),
  tatamiTable: svgWrap('0 0 20 16', `
    <rect x="2" y="8" width="16" height="6" fill="#a8b863"/>
    <rect x="4" y="5" width="12" height="4" fill="#7d431e"/>
    <rect x="5" y="4" width="3" height="2" fill="#63b846"/>
    <rect x="12" y="4" width="3" height="2" fill="#f5e6cc"/>
    <rect x="2" y="9" width="3" height="3" fill="#c9321e"/>
    <rect x="15" y="9" width="3" height="3" fill="#c9321e"/>
  `),
  foxStatue: svgWrap('0 0 16 16', `
    <rect x="4" y="1" width="2" height="3" fill="#c9c2b8"/>
    <rect x="10" y="1" width="2" height="3" fill="#c9c2b8"/>
    <rect x="4" y="3" width="8" height="5" fill="#ded7cc"/>
    <rect x="5" y="8" width="6" height="2" fill="#d9321c"/>
    <rect x="4" y="10" width="8" height="4" fill="#b8b0a5"/>
    <rect x="2" y="14" width="12" height="2" fill="#787169"/>
  `),
  bambooBasin: svgWrap('0 0 18 16', `
    <rect x="11" y="2" width="3" height="10" fill="#4fa838"/>
    <rect x="7" y="4" width="5" height="2" fill="#68c94d"/>
    <rect x="6" y="6" width="2" height="4" fill="#78e8ff"/>
    <rect x="2" y="9" width="10" height="5" fill="#827b73"/>
    <rect x="3" y="9" width="8" height="2" fill="#54d4e6"/>
  `),
  bonsai: svgWrap('0 0 18 16', `
    <rect x="4" y="1" width="10" height="4" fill="#ff8eb8"/>
    <rect x="2" y="3" width="14" height="4" fill="#ffb5d0"/>
    <rect x="6" y="2" width="6" height="3" fill="#ffd9e8"/>
    <rect x="8" y="7" width="3" height="4" fill="#6e3c1e"/>
    <rect x="5" y="11" width="8" height="4" fill="#4f3d59"/>
    <rect x="4" y="11" width="10" height="1" fill="#70597d"/>
  `),
  miniNeko: svgWrap('0 0 16 16', `
    <rect x="3" y="2" width="3" height="3" fill="#fff7ed"/>
    <rect x="10" y="2" width="3" height="3" fill="#e67e22"/>
    <rect x="3" y="4" width="10" height="10" fill="#fff7ed"/>
    <rect x="5" y="6" width="2" height="1" fill="#1c100a"/>
    <rect x="9" y="6" width="2" height="1" fill="#1c100a"/>
    <rect x="4" y="9" width="8" height="2" fill="#d9321c"/>
    <rect x="6" y="10" width="4" height="3" fill="#ffd84d"/>
    <rect x="12" y="3" width="2" height="4" fill="#fff7ed"/>
  `),
  herbTub: svgWrap('0 0 20 16', `
    <rect x="2" y="4" width="16" height="10" fill="#a86228"/>
    <rect x="3" y="5" width="14" height="8" fill="#c9803c"/>
    <rect x="4" y="5" width="12" height="4" fill="#52d4dc"/>
    <rect x="6" y="6" width="3" height="2" fill="#ffd633"/>
    <rect x="11" y="6" width="3" height="2" fill="#7ae05c"/>
    <rect x="2" y="11" width="16" height="1" fill="#733d14"/>
  `),
  luxuryTub: svgWrap('0 0 20 16', `
    <rect x="2" y="4" width="16" height="10" fill="#8f2418"/>
    <rect x="2" y="4" width="16" height="1" fill="#ffd859"/>
    <rect x="2" y="13" width="16" height="1" fill="#ffd859"/>
    <rect x="4" y="5" width="12" height="4" fill="#ff9ec2"/>
    <rect x="7" y="6" width="6" height="2" fill="#fff0a6"/>
    <rect x="4" y="10" width="12" height="2" fill="#b83220"/>
  `),
  diningTable: svgWrap('0 0 20 16', `
    <rect x="2" y="5" width="16" height="3" fill="#8f4a20"/>
    <rect x="3" y="5" width="14" height="1" fill="#c4753b"/>
    <rect x="8" y="2" width="4" height="3" fill="#ffe282"/>
    <rect x="4" y="8" width="2" height="6" fill="#542810"/>
    <rect x="14" y="8" width="2" height="6" fill="#542810"/>
  `),
  vipTable: svgWrap('0 0 20 16', `
    <rect x="1" y="9" width="18" height="5" fill="#9eb058"/>
    <rect x="3" y="5" width="14" height="4" fill="#9e2418"/>
    <rect x="3" y="5" width="14" height="1" fill="#ffd859"/>
    <rect x="8" y="2" width="4" height="3" fill="#fff0a6"/>
    <rect x="1" y="10" width="3" height="3" fill="#c92e1e"/>
    <rect x="16" y="10" width="3" height="3" fill="#c92e1e"/>
  `),
  floorSkin: svgWrap('0 0 18 14', `
    <rect x="1" y="1" width="16" height="12" fill="#5e2e14"/>
    <rect x="2" y="2" width="14" height="3" fill="#a85d2c"/>
    <rect x="2" y="6" width="14" height="3" fill="#8c4920"/>
    <rect x="2" y="10" width="14" height="2" fill="#b86b38"/>
  `),
  wallSkin: svgWrap('0 0 18 14', `
    <rect x="1" y="1" width="16" height="12" fill="#4f2612"/>
    <rect x="2" y="2" width="4" height="4" fill="#ffe7a3"/>
    <rect x="7" y="2" width="4" height="4" fill="#ffe7a3"/>
    <rect x="12" y="2" width="4" height="4" fill="#ffe7a3"/>
    <rect x="2" y="7" width="4" height="5" fill="#ffd578"/>
    <rect x="7" y="7" width="4" height="5" fill="#ffd578"/>
    <rect x="12" y="7" width="4" height="5" fill="#ffd578"/>
  `),
  expand: svgWrap('0 0 18 16', `
    <rect x="2" y="5" width="14" height="2" fill="#3a2e4a"/>
    <rect x="4" y="3" width="10" height="2" fill="#524369"/>
    <rect x="7" y="1" width="4" height="2" fill="#ffd859"/>
    <rect x="3" y="7" width="12" height="7" fill="#c9321e"/>
    <rect x="5" y="8" width="8" height="5" fill="#ffe299"/>
    <rect x="8" y="8" width="2" height="5" fill="#5e2a14"/>
  `),
};

export function getHeldItemIcon(itemId) {
  return HELD_ITEM_ICONS[itemId] || HELD_ITEM_ICONS.empty;
}

export function getDecorIcon(defId, fallback = 'chair') {
  return DECOR_ICONS[defId] || UI_ICONS[fallback] || UI_ICONS.chair;
}

export function getYokaiPortrait(kind, hidden = false) {
  if (kind === 'rivergod' && hidden) return YOKAI_PORTRAITS.rivergodHidden;
  return YOKAI_PORTRAITS[kind] || YOKAI_PORTRAITS.kappa;
}

export function getReviewPortrait(who) {
  if (who.includes('河神')) return YOKAI_PORTRAITS.rivergod;
  if (who.includes('雪女')) return YOKAI_PORTRAITS.yukionna;
  if (who.includes('狸猫')) return YOKAI_PORTRAITS.tanuki;
  if (who.includes('狐神')) return YOKAI_PORTRAITS.inari;
  if (who.includes('提灯')) return YOKAI_PORTRAITS.lantern;
  return YOKAI_PORTRAITS.kappa;
}

export function renderPixelStars(count = 5) {
  let html = '';
  for (let i = 0; i < 5; i++) {
    html += i < count ? UI_ICONS.star : UI_ICONS.starEmpty;
  }
  return html;
}
