// Line art as inline SVG, in a technical-drawing style: object lines (.d),
// dimension/guide lines (.g), an accent mark (.a) and mono labels (.t).
// Every stroked shape gets pathLength="1" so CSS can draw it in on scroll.
// Previews (preview*) also loop small SMIL animations.

const withLen = s => s.replace(/<(path|line|rect|circle|ellipse|polyline|polygon)\b(?![^>]*pathLength)([^>]*class="(?:d|g)[^"]*")/g, '<$1 pathLength="1"$2');
const wrap = (vb, inner, label) => withLen(`<svg class="art" viewBox="${vb}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`);

// Dimension line with end ticks and a label.
const dim = (x1, y1, x2, y2, label, lx, ly) => `<line class="g" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>` +
  (y1 === y2 ? `<line class="g" x1="${x1}" y1="${y1 - 5}" x2="${x1}" y2="${y1 + 5}"/><line class="g" x1="${x2}" y1="${y2 - 5}" x2="${x2}" y2="${y2 + 5}"/>`
    : `<line class="g" x1="${x1 - 5}" y1="${y1}" x2="${x1 + 5}" y2="${y1}"/><line class="g" x1="${x2 - 5}" y1="${y2}" x2="${x2 + 5}" y2="${y2}"/>`) +
  (label ? `<text class="t" x="${lx}" y="${ly}">${label}</text>` : '');

export const preview = {
  'built-by-me-ez': () => wrap('0 0 600 380', `
    ${['Package page', 'Stripe', 'Worker', 'Cal.com', 'Airtable'].map((l, i) => `<rect class="d" x="${20 + i * 116}" y="150" width="96" height="56" rx="8"/><text class="t" x="${30 + i * 116}" y="183">${l}</text>`).join('')}
    ${[0, 1, 2, 3].map(i => `<line class="g" x1="${116 + i * 116}" y1="178" x2="${136 + i * 116}" y2="178"/>`).join('')}
    <text class="t" x="252" y="246">credits: <tspan><animate attributeName="opacity" values="1;1" dur="1s"/>8 → 7</tspan></text>
    <text class="t" x="20" y="120">// pay → book → crm</text>
    <circle class="a" r="6" cy="0"><animateMotion dur="5s" repeatCount="indefinite" path="M68 178 H 532"/></circle>
    <path class="g" d="M68 230 C 68 300, 532 300, 532 230" stroke-dasharray="3 6"/>
    <text class="t" x="232" y="320">lead saved if they’re not ready</text>`, 'Payment to booking to CRM flow'),

  'snooze-lane': () => wrap('0 0 600 380', `
    <path class="g" d="M0 80 H600 M0 160 H600 M0 240 H600 M0 320 H600 M100 0 V380 M220 0 V380 M340 0 V380 M460 0 V380" stroke-dasharray="2 6"/>
    <path class="d" id="sl-route" d="M40 340 C 120 300, 140 220, 230 210 S 330 150, 380 120 S 470 70, 520 70"/>
    <circle class="d" cx="520" cy="70" r="26"/>
    <circle class="g" cx="520" cy="70" r="26"><animate attributeName="r" values="26;60" dur="2.4s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0" dur="2.4s" repeatCount="indefinite"/></circle>
    <text class="t" x="420" y="128">alarm @ 0.50 mi</text>
    <text class="t" x="40" y="40">MTA · NJ Transit · PATH</text>
    <circle class="a" r="7"><animateMotion dur="7s" repeatCount="indefinite" path="M40 340 C 120 300, 140 220, 230 210 S 330 150, 380 120 S 470 70, 520 70"/></circle>`, 'Route with a geofenced destination'),

  'only-at-the-kiosk': () => {
    let dots = '';
    for (let lat = -70; lat <= 70; lat += 14) for (let lon = -180; lon < 180; lon += 14) {
      const x = 300 + 140 * Math.cos(lat * Math.PI / 180) * Math.sin(lon * Math.PI / 180);
      const z = Math.cos(lat * Math.PI / 180) * Math.cos(lon * Math.PI / 180);
      if (z > 0) dots += `<circle cx="${x.toFixed(1)}" cy="${(190 - 140 * Math.sin(lat * Math.PI / 180)).toFixed(1)}" r="${(1 + z * 1.6).toFixed(2)}" class="dotf" opacity="${(0.25 + z * 0.75).toFixed(2)}"/>`;
    }
    return wrap('0 0 600 380', `
    <circle class="d" cx="300" cy="190" r="140"/>
    <ellipse class="g" cx="300" cy="190" rx="140" ry="40"/>
    <ellipse class="g" cx="300" cy="190" rx="70" ry="140"><animate attributeName="rx" values="140;0;140" dur="10s" repeatCount="indefinite"/></ellipse>
    <g>${dots}</g>
    <circle class="a" cx="356" cy="150" r="6"/>
    <circle class="g" cx="356" cy="150" r="6"><animate attributeName="r" values="6;30" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="2s" repeatCount="indefinite"/></circle>
    <text class="t" x="380" y="140">you are here</text>`, 'Dotted globe with a visitor beacon');
  },

  'learn-lingala': () => wrap('0 0 600 380', `
    <rect class="d" x="60" y="60" width="220" height="140" rx="12"/>
    <text class="t" x="84" y="122" style="font-size:22px;letter-spacing:0">Nalingi lipa.</text>
    <text class="t" x="84" y="160">na · ling · i · lipa</text>
    <rect class="d" x="320" y="70" width="210" height="40" rx="20"/><text class="t" x="340" y="95">Mbote! Ozali malamu?</text>
    <g opacity="0"><rect class="d" x="360" y="130" width="170" height="40" rx="20"/><text class="t" x="380" y="155">Nazali malamu.</text><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.3;.4;.9;1" dur="6s" repeatCount="indefinite"/></g>
    <g opacity="0"><rect class="d" x="320" y="190" width="150" height="40" rx="20"/><text class="t" x="340" y="215">Malamu mingi!</text><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;.55;.65;.9;1" dur="6s" repeatCount="indefinite"/></g>
    ${dim(60, 240, 280, 240, '227 phrases · 5 levels', 92, 262)}
    <circle class="a" cx="94" cy="300" r="6"/><text class="t" x="110" y="305">12-day streak</text>`, 'Study card and chat practice'),

  'finish-library': () => wrap('0 0 600 380', `
    <path class="d" d="M230 120 L300 80 L370 120 L370 220 L300 260 L230 220 Z"/>
    <path class="d" d="M230 120 L300 160 L370 120 M300 160 L300 260"/>
    <path class="g" d="M200 120 L300 62 L400 120 M200 232 L300 290 L400 232" stroke-dasharray="3 5"/>
    ${['ceramic', 'glass', 's. steel', 'plastic'].map((l, i) => `<rect class="d" x="${60 + i * 130}" y="20" width="110" height="28" rx="14"/><text class="t" x="${78 + i * 130}" y="39">${l}</text>`).join('')}
    ${[0, 1, 2, 3].map(i => `<circle cx="470" cy="${150 + i * 40}" r="14" class="sw"><animate attributeName="fill" values="${['#7fb069;#5b8bd6;#c97b5b;#d9c36a;#7fb069', '#5b8bd6;#c97b5b;#d9c36a;#7fb069;#5b8bd6', '#c97b5b;#d9c36a;#7fb069;#5b8bd6;#c97b5b', '#d9c36a;#7fb069;#5b8bd6;#c97b5b;#d9c36a'][i]}" dur="8s" repeatCount="indefinite"/></circle>`).join('')}
    <text class="t" x="430" y="330">108 finishes</text>
    <circle class="a" cx="300" cy="160" r="6"/>`, 'Wireframe product with finish swatches'),

  fizz: () => wrap('0 0 600 380', `
    <path class="d" d="M268 40 h64 v26 h-64 z"/>
    <path class="d" d="M262 66 h76 c10 0 16 8 16 18 v250 c0 14 -10 22 -22 22 h-64 c-12 0 -22 -8 -22 -22 v-250 c0 -10 6 -18 16 -18 z"/>
    <line class="g" x1="254" y1="110" x2="346" y2="110" stroke-dasharray="3 4"/>
    ${[[280, 0], [300, 1.2], [318, 2.1], [290, 3], [312, .6], [296, 2.6]].map(([x, d]) => `<circle class="bub" cx="${x}" cy="330" r="4"><animate attributeName="cy" values="330;120" dur="3.4s" begin="${d}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="3.4s" begin="${d}s" repeatCount="indefinite"/></circle>`).join('')}
    ${dim(380, 40, 380, 356, '', 0, 0)}<text class="t" x="392" y="200">20 oz · no cans</text>
    <text class="t" x="120" y="200">co₂ refill</text><path class="g" d="M190 196 H 250" stroke-dasharray="3 4"/>
    <circle class="a" cx="300" cy="53" r="5"/>`, 'Bottle with rising bubbles')
};
