import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import sharp from 'sharp';

const root = process.cwd();
const FPS = 30;
const DURATION = 7;
const W = 1280;
const H = 720;

const C = {
  paper: '#F6F6F4',
  smoke: '#E9E9E6',
  smokeDeep: '#DADAD6',
  ink: '#141414',
  graphite: '#55554F',
  stone: '#66665F',
  stoneSoft: '#9A9A95',
  charcoal: '#1B1B1A',
  charcoal2: '#262625',
  chalk: '#EDEDEA',
  chalkDim: '#A8A8A3',
  white: '#FFFFFF',
};

const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const range = (t, start, end) => clamp((t - start) / (end - start));

const cursorAt = (t, points) => {
  const scaled = t * (points.length - 1);
  const index = Math.min(points.length - 2, Math.floor(scaled));
  const local = ease(clamp(scaled - index));
  const [x1, y1] = points[index];
  const [x2, y2] = points[index + 1];
  return [lerp(x1, x2, local), lerp(y1, y2, local)];
};

const clickPulse = (t, at, duration = 0.14) => {
  const local = (t - at) / duration;
  if (local < 0 || local > 1) return '';
  const r = lerp(8, 30, local);
  const opacity = (1 - local) * 0.75;
  return `<circle cx="0" cy="0" r="${r}" fill="none" stroke="${C.ink}" stroke-width="1.5" opacity="${opacity.toFixed(3)}"/>`;
};

const cursor = (x, y, pulse = '') => `
  <g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">
    <g transform="translate(3 5)" opacity="0.18">
      <path d="M0 0 L17 13 L9 15 L5 24 Z" fill="${C.ink}"/>
    </g>
    <path d="M0 0 L17 13 L9 15 L5 24 Z" fill="${C.white}" stroke="${C.ink}" stroke-width="1.4" stroke-linejoin="round"/>
    ${pulse}
  </g>`;

const browserChrome = (url, dark = false) => {
  const line = dark ? '#353533' : C.smokeDeep;
  return `
    <rect x="40" y="32" width="1200" height="656" rx="6" fill="${dark ? C.charcoal : C.paper}"/>
    <rect x="40" y="32" width="1200" height="656" rx="6" fill="none" stroke="${line}" stroke-width="1"/>
    <path d="M40 78 H1240" stroke="${line}" stroke-width="1"/>
    <circle cx="64" cy="55" r="4" fill="${dark ? '#4A4A47' : C.smokeDeep}"/>
    <circle cx="80" cy="55" r="4" fill="${dark ? '#4A4A47' : C.smokeDeep}"/>
    <circle cx="96" cy="55" r="4" fill="${dark ? '#4A4A47' : C.smokeDeep}"/>
    <rect x="500" y="45" width="280" height="20" rx="3" fill="${dark ? '#20201F' : '#F1F1EE'}" stroke="${line}" stroke-width="1"/>
    <text x="512" y="59" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${dark ? C.chalkDim : C.stone}" letter-spacing="0.4">${esc(url)}</text>
    <circle cx="1214" cy="55" r="4" fill="none" stroke="${dark ? '#4A4A47' : C.stoneSoft}" stroke-width="1"/>
  `;
};

const cli = (args, options = {}) =>
  spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'inherit'], ...options });

async function writeFrames(path, renderFrame) {
  const ff = cli([
    '-y',
    '-loglevel',
    'error',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    `${W}x${H}`,
    '-r',
    String(FPS),
    '-i',
    'pipe:0',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '24',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    path,
  ]);

  const frames = FPS * DURATION;
  for (let frame = 0; frame < frames; frame += 1) {
    const t = frame / (frames - 1);
    const svg = renderFrame(t);
    const buffer = await sharp(Buffer.from(svg)).resize(W, H).ensureAlpha().raw().toBuffer();
    if (!ff.stdin.write(buffer)) {
      await new Promise((resolve) => ff.stdin.once('drain', resolve));
    }
  }

  ff.stdin.end();
  await new Promise((resolve, reject) => {
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
    ff.on('error', reject);
  });
}

async function posterFromSvg(path, svg) {
  await sharp(Buffer.from(svg))
    .resize(W, H)
    .resize({ width: 960 })
    .jpeg({ quality: 78, mozjpeg: true })
    .toFile(path);
}

function citafacilFrame(t) {
  const panel = ease(range(t, 0.34, 0.52));
  const confirm = t > 0.63;
  const toast = ease(range(t, 0.66, 0.76));
  const [cx, cy] = cursorAt(t, [
    [780, 600],
    [660, 330],
    [660, 330],
    [1025, 602],
    [1100, 620],
  ]);
  const pulse =
    t < 0.44 ? clickPulse(t, 0.34) : t < 0.74 ? clickPulse(t, 0.64) : '';

  const days = ['MON 16', 'TUE 17', 'WED 18', 'THU 19', 'FRI 20'];
  const appts = [
    { x: 286, y: 198, w: 104, h: 70, fill: C.ink, title: '09:00', sub: 'A. Rojas', light: true },
    { x: 396, y: 300, w: 104, h: 54, fill: C.smoke, title: '10:30', sub: 'M. León' },
    { x: 506, y: 240, w: 104, h: 70, fill: C.ink, title: '11:00', sub: 'J. Paredes', light: true },
    { x: 616, y: 198, w: 104, h: 54, fill: C.smoke, title: '09:40', sub: 'L. Vega' },
    { x: 726, y: 360, w: 104, h: 70, fill: C.smoke, title: '13:20', sub: 'C. Ríos' },
    { x: 616, y: 360, w: 104, h: 54, fill: C.ink, title: '13:00', sub: 'S. Mora', light: true },
    { x: 286, y: 420, w: 104, h: 70, fill: C.smoke, title: '14:30', sub: 'T. Cruz' },
  ];

  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <filter id="shadow" x="-20%" y="-20%" width="160%" height="160%">
        <feDropShadow dx="0" dy="16" stdDeviation="18" flood-color="#000" flood-opacity="0.12"/>
      </filter>
      <pattern id="dots" width="18" height="18" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="1" fill="${C.smokeDeep}"/>
      </pattern>
    </defs>
    <rect width="${W}" height="${H}" fill="${C.smoke}"/>
    <g filter="url(#shadow)">
      ${browserChrome('citafacil.app/calendar')}
      <rect x="40" y="79" width="210" height="608" fill="${C.smoke}"/>
      <path d="M250 79 V687" stroke="${C.smokeDeep}" stroke-width="1"/>
      <text x="64" y="116" font-family="Georgia, serif" font-style="italic" font-size="25" fill="${C.ink}">CitaFacil</text>
      <text x="64" y="134" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.6" fill="${C.stone}">CLINIC SCHEDULING</text>
      <g font-family="Arial, Helvetica, sans-serif" font-size="11" fill="${C.graphite}">
        <text x="64" y="184">Today</text>
        <text x="64" y="222">Calendar</text>
        <text x="64" y="260">Patients</text>
        <text x="64" y="298">Staff</text>
        <text x="64" y="336">Reminders</text>
      </g>
      <rect x="54" y="208" width="182" height="26" fill="${C.paper}"/>
      <rect x="54" y="208" width="2" height="26" fill="${C.ink}"/>
      <text x="64" y="225" font-family="Arial, Helvetica, sans-serif" font-size="11" fill="${C.ink}">Calendar</text>
      <path d="M64 636 H226" stroke="${C.smokeDeep}" stroke-width="1"/>
      <circle cx="76" cy="659" r="12" fill="${C.ink}"/>
      <text x="72" y="663" font-family="Georgia, serif" font-size="9" fill="${C.paper}">SB</text>
      <text x="96" y="656" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${C.ink}">Dr. Salas</text>
      <text x="96" y="670" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="${C.stone}">Administrator</text>

      <text x="282" y="120" font-family="Georgia, serif" font-size="32" fill="${C.ink}">Calendar</text>
      <text x="282" y="142" font-family="Arial, Helvetica, sans-serif" font-size="10" letter-spacing="0.6" fill="${C.stone}">March 16 — 20, 2026</text>
      <g font-family="Arial, Helvetica, sans-serif" font-size="9" fill="${C.graphite}">
        <rect x="282" y="158" width="54" height="24" fill="${C.paper}" stroke="${C.smokeDeep}"/>
        <text x="296" y="174">Day</text>
        <rect x="338" y="158" width="54" height="24" fill="${C.ink}"/>
        <text x="351" y="174" fill="${C.paper}">Week</text>
        <rect x="394" y="158" width="54" height="24" fill="${C.paper}" stroke="${C.smokeDeep}"/>
        <text x="407" y="174">Month</text>
      </g>
      <rect x="1010" y="150" width="196" height="36" fill="${C.ink}"/>
      <text x="1026" y="172" font-family="Arial, Helvetica, sans-serif" font-size="10" letter-spacing="0.8" fill="${C.paper}">+  NEW APPOINTMENT</text>

      ${days
        .map(
          (day, i) => `
        <text x="${291 + i * 110}" y="214" font-family="Arial, Helvetica, sans-serif" font-size="9" letter-spacing="0.8" fill="${C.stone}">${day}</text>
        <path d="M${286 + i * 110} 226 V668" stroke="${C.smokeDeep}" stroke-width="1"/>
      `,
        )
        .join('')}
      <path d="M282 226 H844" stroke="${C.smokeDeep}" stroke-width="1"/>
      ${[286, 368, 450, 532, 614]
        .map(
          (y) => `
        <path d="M282 ${y} H844" stroke="${C.smokeDeep}" stroke-width="1" opacity="0.72"/>
        <text x="263" y="${y + 4}" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="${C.stoneSoft}">${String(9 + (y - 286) / 82).padStart(2, '0')}:00</text>
      `,
        )
        .join('')}
      ${appts
        .map(
          (a) => `
        <rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" fill="${a.fill}" stroke="${a.light ? C.ink : C.smokeDeep}"/>
        <text x="${a.x + 10}" y="${a.y + 20}" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${a.light ? C.paper : C.ink}">${a.title}</text>
        <text x="${a.x + 10}" y="${a.y + 36}" font-family="Georgia, serif" font-size="12" fill="${a.light ? C.chalk : C.graphite}">${a.sub}</text>
        ${a.light ? `<circle cx="${a.x + a.w - 12}" cy="${a.y + 14}" r="3" fill="${C.chalk}"/>` : ''}
      `,
        )
        .join('')}

      <g transform="translate(${lerp(330, 0, panel).toFixed(1)} 0)" opacity="${panel.toFixed(3)}">
        <rect x="890" y="150" width="318" height="504" fill="${C.paper}" stroke="${C.smokeDeep}"/>
        <text x="914" y="180" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.6" fill="${C.stone}">APPOINTMENT / 04</text>
        <text x="914" y="218" font-family="Georgia, serif" font-size="27" fill="${C.ink}">10:30 — 11:15</text>
        <text x="914" y="242" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${C.stone}">Wednesday, March 18</text>
        <path d="M914 260 H1184" stroke="${C.smokeDeep}" stroke-width="1"/>
        <text x="914" y="286" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.2" fill="${C.stone}">PATIENT</text>
        <text x="914" y="310" font-family="Georgia, serif" font-size="20" fill="${C.ink}">María León</text>
        <text x="914" y="328" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${C.graphite}">+51 987 224 118</text>
        <text x="914" y="362" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.2" fill="${C.stone}">SERVICE</text>
        <text x="914" y="386" font-family="Georgia, serif" font-size="18" fill="${C.ink}">General consultation</text>
        <text x="914" y="422" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.2" fill="${C.stone}">REMINDER</text>
        <rect x="914" y="436" width="288" height="44" fill="${C.paper}" stroke="${C.smokeDeep}"/>
        <circle cx="932" cy="458" r="4" fill="${C.ink}"/>
        <text x="944" y="462" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${C.ink}">24 h before, by WhatsApp</text>
        <rect x="914" y="566" width="288" height="44" fill="${confirm ? C.ink : C.smoke}" stroke="${confirm ? C.ink : C.smokeDeep}"/>
        <text x="934" y="593" font-family="Arial, Helvetica, sans-serif" font-size="10" letter-spacing="0.8" fill="${confirm ? C.paper : C.ink}">${confirm ? 'CONFIRMED  ✓' : 'CONFIRM APPOINTMENT'}</text>
      </g>

      <g opacity="${toast.toFixed(3)}" transform="translate(0 ${(1 - toast) * -12})">
        <rect x="458" y="96" width="364" height="44" fill="${C.ink}" stroke="${C.ink}"/>
        <circle cx="480" cy="118" r="5" fill="${C.chalk}"/>
        <text x="496" y="122" font-family="Arial, Helvetica, sans-serif" font-size="10" letter-spacing="0.4" fill="${C.paper}">Appointment confirmed · reminder scheduled</text>
      </g>
      ${cursor(cx, cy, pulse)}
    </g>
  </svg>`;
}

function novashopFrame(t) {
  const bars = [0.32, 0.5, 0.42, 0.68, 0.58, 0.82, 0.74].map(
    (base, i) => base * (0.24 + 0.76 * ease(clamp((t - 0.06 - i * 0.035) / 0.5))),
  );
  const fulfilled = t > 0.57;
  const toast = ease(range(t, 0.6, 0.7));
  const [cx, cy] = cursorAt(t, [
    [820, 590],
    [1054, 528],
    [1054, 528],
    [690, 420],
    [1100, 640],
  ]);
  const pulse =
    t < 0.48 ? clickPulse(t, 0.38) : t < 0.68 ? clickPulse(t, 0.58) : '';

  const maxH = 132;
  const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <filter id="shadow" x="-20%" y="-20%" width="160%" height="160%">
        <feDropShadow dx="0" dy="16" stdDeviation="18" flood-color="#000" flood-opacity="0.16"/>
      </filter>
    </defs>
    <rect width="${W}" height="${H}" fill="${C.smokeDeep}"/>
    <g filter="url(#shadow)">
      ${browserChrome('novashop.app/admin/orders')}
      <rect x="40" y="79" width="214" height="608" fill="${C.charcoal}"/>
      <text x="64" y="118" font-family="Georgia, serif" font-style="italic" font-size="24" fill="${C.chalk}">NovaShop</text>
      <text x="64" y="136" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.6" fill="${C.chalkDim}">COMMERCE / BACK OFFICE</text>
      <g font-family="Arial, Helvetica, sans-serif" font-size="11" fill="${C.chalkDim}">
        <text x="64" y="190">Overview</text>
        <text x="64" y="228" fill="${C.chalk}">Orders</text>
        <text x="64" y="266">Products</text>
        <text x="64" y="304">Customers</text>
        <text x="64" y="342">Settings</text>
      </g>
      <rect x="54" y="214" width="186" height="26" fill="${C.charcoal2}"/>
      <rect x="54" y="214" width="2" height="26" fill="${C.chalk}"/>
      <path d="M64 630 H234" stroke="#353533" stroke-width="1"/>
      <circle cx="76" cy="654" r="12" fill="${C.chalk}"/>
      <text x="71" y="658" font-family="Georgia, serif" font-size="9" fill="${C.ink}">SB</text>
      <text x="96" y="651" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${C.chalk}">Sebastian B.</text>
      <text x="96" y="665" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="${C.chalkDim}">Operator</text>

      <text x="282" y="120" font-family="Georgia, serif" font-size="32" fill="${C.ink}">Orders</text>
      <text x="282" y="142" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${C.stone}">Saturday, 14 March 2026</text>
      <rect x="1060" y="108" width="146" height="36" fill="${C.ink}"/>
      <text x="1077" y="130" font-family="Arial, Helvetica, sans-serif" font-size="9" letter-spacing="0.8" fill="${C.paper}">+  NEW ORDER</text>

      <g font-family="Arial, Helvetica, sans-serif">
        <rect x="282" y="166" width="284" height="88" fill="${C.paper}" stroke="${C.smokeDeep}"/>
        <text x="302" y="190" font-size="8" letter-spacing="1.2" fill="${C.stone}">REVENUE / 30D</text>
        <text x="302" y="222" font-family="Georgia, serif" font-size="26" fill="${C.ink}">$24,860</text>
        <text x="302" y="240" font-size="9" fill="${C.graphite}">+12.4% vs previous period</text>

        <rect x="580" y="166" width="284" height="88" fill="${C.paper}" stroke="${C.smokeDeep}"/>
        <text x="600" y="190" font-size="8" letter-spacing="1.2" fill="${C.stone}">OPEN ORDERS</text>
        <text x="600" y="222" font-family="Georgia, serif" font-size="26" fill="${C.ink}">38</text>
        <text x="600" y="240" font-size="9" fill="${C.graphite}">6 need attention today</text>

        <rect x="878" y="166" width="328" height="88" fill="${C.paper}" stroke="${C.smokeDeep}"/>
        <text x="898" y="190" font-size="8" letter-spacing="1.2" fill="${C.stone}">FULFILMENT RATE</text>
        <text x="898" y="222" font-family="Georgia, serif" font-size="26" fill="${C.ink}">94.2%</text>
        <rect x="1014" y="196" width="164" height="3" fill="${C.smoke}"/>
        <rect x="1014" y="196" width="${164 * (0.5 + 0.442 * ease(t))}" height="3" fill="${C.ink}"/>
        <text x="898" y="240" font-size="9" fill="${C.graphite}">On-time dispatch, rolling 7 days</text>
      </g>

      <rect x="282" y="276" width="520" height="240" fill="${C.paper}" stroke="${C.smokeDeep}"/>
      <text x="302" y="302" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.2" fill="${C.stone}">SALES / LAST 7 DAYS</text>
      ${bars
        .map((bar, i) => {
          const h = Math.max(2, maxH * bar);
          return `
          <rect x="${314 + i * 66}" y="${486 - h}" width="34" height="${h}" fill="${i === 5 ? C.ink : C.smokeDeep}"/>
          <text x="${331 + i * 66}" y="505" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="${C.stone}">${labels[i]}</text>
        `;
        })
        .join('')}
      <path d="M302 486 H780" stroke="${C.smokeDeep}" stroke-width="1"/>

      <rect x="824" y="276" width="382" height="368" fill="${C.paper}" stroke="${C.smokeDeep}"/>
      <text x="844" y="302" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.2" fill="${C.stone}">RECENT ORDERS</text>
      <g font-family="Arial, Helvetica, sans-serif">
        ${[
          ['#1044', 'A. Rojas', '$128.00', 'Paid'],
          ['#1043', 'M. León', '$86.50', 'Paid'],
          ['#1042', 'J. Paredes', '$214.00', fulfilled ? 'Fulfilled' : 'Pending'],
          ['#1041', 'L. Vega', '$52.00', 'Paid'],
          ['#1040', 'C. Ríos', '$146.00', 'Paid'],
        ]
          .map((r, i) => {
            const y = 330 + i * 58;
            const active = i === 2;
            return `
            <rect x="838" y="${y - 20}" width="354" height="48" fill="${active ? C.smoke : 'none'}"/>
            <text x="850" y="${y + 3}" font-size="10" fill="${C.ink}">${r[0]}</text>
            <text x="914" y="${y + 3}" font-size="10" fill="${C.graphite}">${r[1]}</text>
            <text x="1044" y="${y + 3}" font-size="10" fill="${C.ink}">${r[2]}</text>
            <rect x="1090" y="${y - 12}" width="76" height="20" fill="${active && fulfilled ? C.ink : C.smoke}" stroke="${active && fulfilled ? C.ink : C.smokeDeep}"/>
            <text x="1102" y="${y + 2}" font-size="8" fill="${active && fulfilled ? C.paper : C.graphite}">${r[3]}</text>
          `;
          })
          .join('')}
      </g>
      <path d="M282 540 H1206" stroke="${C.smokeDeep}" stroke-width="1" opacity="0"/>
      <g opacity="${toast.toFixed(3)}" transform="translate(0 ${(1 - toast) * -12})">
        <rect x="472" y="96" width="336" height="44" fill="${C.ink}"/>
        <circle cx="494" cy="118" r="5" fill="${C.chalk}"/>
        <text x="510" y="122" font-family="Arial, Helvetica, sans-serif" font-size="10" letter-spacing="0.4" fill="${C.paper}">Order #1042 marked as fulfilled</text>
      </g>
      ${cursor(cx, cy, pulse)}
    </g>
  </svg>`;
}

function hydro3dFrame(t) {
  const scrub = ease(range(t, 0.18, 0.66));
  const phase = 0.6 + scrub * 5.6;
  const [cx, cy] = cursorAt(t, [
    [1080, 600],
    [512, 620],
    [790, 620],
    [1100, 660],
  ]);
  const pulse = t < 0.7 ? clickPulse(t, 0.32) : '';
  const level = (18.42 + Math.sin(phase) * 0.62 + scrub * 0.2).toFixed(2);

  const contourLines = Array.from({ length: 13 }, (_, row) => {
    const yBase = 200 + row * 22;
    const points = Array.from({ length: 25 }, (_, col) => {
      const x = 272 + col * 35;
      const wave =
        Math.sin(col * 0.52 + row * 0.3 + phase) * (10 + row * 1.2) +
        Math.cos(col * 0.22 - row * 0.4 + phase * 0.7) * 8;
      return `${x.toFixed(1)},${(yBase + wave).toFixed(1)}`;
    });
    return `<polyline points="${points.join(' ')}" fill="none" stroke="${C.chalk}" stroke-width="${row % 4 === 0 ? 1.1 : 0.55}" opacity="${(0.12 + (row / 13) * 0.4).toFixed(2)}"/>`;
  }).join('');

  const elevationBar = Array.from({ length: 16 }, (_, i) => {
    const h = 26 + Math.abs(Math.sin(i * 0.6 + phase)) * 50;
    return `<rect x="${1112 + i * 8}" y="${520 - h}" width="4" height="${h}" fill="${i < 9 ? C.chalk : C.chalkDim}" opacity="${0.35 + i * 0.035}"/>`;
  }).join('');

  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <filter id="shadow" x="-20%" y="-20%" width="160%" height="160%">
        <feDropShadow dx="0" dy="18" stdDeviation="22" flood-color="#000" flood-opacity="0.4"/>
      </filter>
      <radialGradient id="glow" cx="52%" cy="48%" r="58%">
        <stop offset="0%" stop-color="#333330"/>
        <stop offset="100%" stop-color="${C.charcoal}"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="#222220"/>
    <g filter="url(#shadow)">
      ${browserChrome('hydro3d.app/terrain', true)}
      <rect x="40" y="79" width="1200" height="608" fill="url(#glow)"/>
      <rect x="40" y="79" width="196" height="608" fill="${C.charcoal2}" opacity="0.72"/>
      <text x="64" y="118" font-family="Georgia, serif" font-style="italic" font-size="24" fill="${C.chalk}">Hydro3D</text>
      <text x="64" y="136" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.6" fill="${C.chalkDim}">FIELD DATA / TERRAIN</text>
      <g font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${C.chalkDim}">
        <text x="64" y="184">Layers</text>
        <text x="64" y="212" fill="${C.chalk}">Water table</text>
        <text x="64" y="238">Soil profile</text>
        <text x="64" y="264">Rainfall</text>
        <text x="64" y="290">Survey points</text>
      </g>
      <g>
        <rect x="64" y="208" width="9" height="9" fill="${C.chalk}"/>
        <text x="80" y="216" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${C.chalk}">Water table</text>
        <rect x="64" y="234" width="9" height="9" fill="none" stroke="${C.chalkDim}"/>
        <text x="80" y="242" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${C.chalkDim}">Soil profile</text>
        <rect x="64" y="260" width="9" height="9" fill="none" stroke="${C.chalkDim}"/>
        <text x="80" y="268" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${C.chalkDim}">Rainfall</text>
        <rect x="64" y="286" width="9" height="9" fill="none" stroke="${C.chalkDim}"/>
        <text x="80" y="294" font-family="Arial, Helvetica, sans-serif" font-size="10" fill="${C.chalkDim}">Survey points</text>
      </g>
      <path d="M64 334 H212" stroke="#3A3A37" stroke-width="1"/>
      <text x="64" y="358" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.2" fill="${C.chalkDim}">DATASET</text>
      <text x="64" y="380" font-family="Georgia, serif" font-size="17" fill="${C.chalk}">Rímac basin</text>
      <text x="64" y="398" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="${C.chalkDim}">1,284 points · 2021—2026</text>
      <text x="64" y="430" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.2" fill="${C.chalkDim}">WATER TABLE</text>
      <text x="64" y="470" font-family="Georgia, serif" font-size="38" fill="${C.chalk}">${level}<tspan font-family="Arial, Helvetica, sans-serif" font-size="11" fill="${C.chalkDim}"> m</tspan></text>
      <text x="64" y="492" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="${C.chalkDim}">+0.34 m vs. last survey</text>
      <path d="M64 588 H212" stroke="#3A3A37" stroke-width="1"/>
      <text x="64" y="612" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1.2" fill="${C.chalkDim}">LAST SYNC</text>
      <text x="64" y="632" font-family="Arial, Helvetica, sans-serif" font-size="9" fill="${C.chalk}">Today, 08:42</text>

      <g opacity="0.85">${contourLines}</g>
      <g opacity="0.9">
        <rect x="272" y="112" width="74" height="24" fill="${C.charcoal2}"/>
        <text x="286" y="128" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="0.8" fill="${C.chalk}">TERRAIN</text>
        <text x="362" y="128" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="0.8" fill="${C.chalkDim}">SECTION</text>
        <text x="426" y="128" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="0.8" fill="${C.chalkDim}">FLOW</text>
      </g>
      <g>
        <circle cx="772" cy="310" r="7" fill="none" stroke="${C.chalk}" stroke-width="1.2"/>
        <circle cx="772" cy="310" r="2" fill="${C.chalk}"/>
        <path d="M780 302 L830 270" stroke="${C.chalk}" stroke-width="0.8"/>
        <text x="838" y="266" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1" fill="${C.chalk}">P-042</text>
        <text x="838" y="280" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="${C.chalkDim}">water table · 18.6 m</text>
      </g>
      <g>
        <path d="M272 548 H1188" stroke="#3A3A37" stroke-width="1"/>
        <text x="272" y="534" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1" fill="${C.chalkDim}">MAR 2021</text>
        <text x="704" y="534" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1" fill="${C.chalk}">${scrub > 0.55 ? 'FEB 2024' : 'AUG 2022'}</text>
        <text x="1140" y="534" font-family="Arial, Helvetica, sans-serif" font-size="8" letter-spacing="1" fill="${C.chalkDim}">2026</text>
        <rect x="272" y="548" width="${(168 + scrub * 916).toFixed(1)}" height="2" fill="${C.chalk}"/>
        <circle cx="${(168 + scrub * 916).toFixed(1)}" cy="549" r="7" fill="${C.charcoal}" stroke="${C.chalk}" stroke-width="1.4"/>
      </g>
      ${elevationBar}
      <g opacity="0.55">
        <text x="1112" y="548" font-family="Arial, Helvetica, sans-serif" font-size="7" letter-spacing="1" fill="${C.chalkDim}">ELEV.</text>
        <path d="M1108 560 V640" stroke="#3A3A37" stroke-width="1"/>
        <text x="1112" y="614" font-family="Arial, Helvetica, sans-serif" font-size="8" fill="${C.chalkDim}">18 m</text>
      </g>
      ${cursor(cx, cy, pulse)}
    </g>
  </svg>`;
}

function ogSvg() {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect width="1200" height="630" fill="${C.paper}"/>
    <rect x="26" y="26" width="1148" height="578" fill="none" stroke="${C.smokeDeep}" stroke-width="1"/>
    <text x="76" y="94" font-family="Georgia, serif" font-size="27" fill="${C.ink}">S · B</text>
    <text x="1124" y="94" text-anchor="end" font-family="Arial, Helvetica, sans-serif" font-size="11" letter-spacing="4" fill="${C.stone}">PORTFOLIO / 2026</text>
    <text x="76" y="186" font-family="Arial, Helvetica, sans-serif" font-size="11" letter-spacing="5" fill="${C.stone}">SOFTWARE ENGINEER — LIMA, PERU</text>
    <text x="72" y="330" font-family="Georgia, serif" font-size="132" letter-spacing="-4" fill="${C.ink}">Sebastian</text>
    <text x="72" y="448" font-family="Georgia, serif" font-size="132" letter-spacing="-4" fill="${C.ink}">Bismarck</text>
    <path d="M76 500 H132" stroke="${C.ink}" stroke-width="1"/>
    <text x="76" y="548" font-family="Arial, Helvetica, sans-serif" font-size="13" letter-spacing="2.4" fill="${C.stone}">FULL-STACK PRODUCTS · CAREFUL SYSTEMS · CALM INTERFACES</text>
    <g transform="translate(906 222)">
      <rect x="0" y="0" width="188" height="64" fill="none" stroke="${C.ink}" stroke-width="1"/>
      <text x="16" y="27" font-family="Arial, Helvetica, sans-serif" font-size="9" letter-spacing="1.6" fill="${C.stone}">CLIENT</text>
      <text x="16" y="46" font-family="Georgia, serif" font-size="17" fill="${C.ink}">Booking flow</text>
      <path d="M188 32 H236" stroke="${C.ink}" stroke-width="1"/>
      <path d="M229 28 L236 32 L229 36" fill="none" stroke="${C.ink}" stroke-width="1"/>
      <rect x="236" y="0" width="188" height="64" fill="${C.ink}"/>
      <text x="252" y="27" font-family="Arial, Helvetica, sans-serif" font-size="9" letter-spacing="1.6" fill="${C.chalkDim}">API</text>
      <text x="252" y="46" font-family="Georgia, serif" font-size="17" fill="${C.chalk}">Scheduling</text>
      <path d="M518 32 H566" stroke="${C.ink}" stroke-width="1"/>
      <path d="M559 28 L566 32 L559 36" fill="none" stroke="${C.ink}" stroke-width="1"/>
      <rect x="566" y="0" width="188" height="64" fill="none" stroke="${C.ink}" stroke-width="1"/>
      <text x="582" y="27" font-family="Arial, Helvetica, sans-serif" font-size="9" letter-spacing="1.6" fill="${C.stone}">DATA</text>
      <text x="582" y="46" font-family="Georgia, serif" font-size="17" fill="${C.ink}">PostgreSQL</text>
      <path d="M94 64 V112" stroke="${C.smokeDeep}" stroke-width="1"/>
      <path d="M330 64 V112" stroke="${C.smokeDeep}" stroke-width="1"/>
      <path d="M94 112 H660 V64" stroke="${C.smokeDeep}" stroke-width="1" fill="none"/>
      <circle cx="94" cy="64" r="2.5" fill="${C.ink}"/>
      <circle cx="330" cy="64" r="2.5" fill="${C.ink}"/>
      <circle cx="660" cy="64" r="2.5" fill="${C.ink}"/>
      <text x="94" y="138" font-family="Arial, Helvetica, sans-serif" font-size="9" letter-spacing="1.4" fill="${C.stone}">FIG. 01 — SYSTEM MAP</text>
    </g>
  </svg>`;
}

function aboutSvg() {
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1080" viewBox="0 0 1440 1080">
    <defs>
      <linearGradient id="desk" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E4E4DF"/>
        <stop offset="48%" stop-color="#D6D6D0"/>
        <stop offset="100%" stop-color="#C9C9C3"/>
      </linearGradient>
      <linearGradient id="paper" x1="0" y1="0" x2="0.7" y2="1">
        <stop offset="0%" stop-color="#FCFCFA"/>
        <stop offset="100%" stop-color="#EDEDE8"/>
      </linearGradient>
      <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#B8B8B2"/>
        <stop offset="45%" stop-color="#E8E8E3"/>
        <stop offset="100%" stop-color="#A8A8A2"/>
      </linearGradient>
      <radialGradient id="light" cx="42%" cy="36%" r="62%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.55"/>
        <stop offset="65%" stop-color="#FFFFFF" stop-opacity="0"/>
        <stop offset="100%" stop-color="#5A5A55" stop-opacity="0.18"/>
      </radialGradient>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="16" dy="26" stdDeviation="26" flood-color="#3B3B37" flood-opacity="0.26"/>
      </filter>
      <filter id="soft2" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="8" dy="14" stdDeviation="12" flood-color="#3B3B37" flood-opacity="0.22"/>
      </filter>
      <filter id="noise">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
    </defs>
    <rect width="1440" height="1080" fill="url(#desk)"/>
    <g transform="rotate(-3 720 540)" filter="url(#soft)">
      <rect x="286" y="164" width="850" height="700" fill="url(#paper)"/>
      <rect x="286" y="164" width="850" height="700" fill="none" stroke="#C2C2BC" stroke-width="1"/>
      <text x="338" y="228" font-family="Arial, Helvetica, sans-serif" font-size="11" letter-spacing="5" fill="#7C7C75">SYSTEM STUDY / 01</text>
      <path d="M338 250 H1074" stroke="#D2D2CC" stroke-width="1"/>
      <text x="338" y="326" font-family="Georgia, serif" font-size="58" fill="#1B1B1A">A working method</text>
      <text x="338" y="372" font-family="Georgia, serif" font-size="58" font-style="italic" fill="#55554F">for quiet software.</text>
      <g transform="translate(338 438)" fill="none" stroke="#3A3A37" stroke-width="1">
        <rect x="0" y="0" width="168" height="58"/>
        <rect x="300" y="0" width="168" height="58"/>
        <rect x="600" y="0" width="168" height="58"/>
        <rect x="150" y="124" width="168" height="58"/>
        <rect x="450" y="124" width="168" height="58"/>
        <path d="M168 29 H300"/>
        <path d="M468 29 H600"/>
        <path d="M84 58 V95 H234 V124"/>
        <path d="M384 58 V95 H534 V124"/>
        <path d="M618 58 V95 H534"/>
        <circle cx="84" cy="29" r="2" fill="#3A3A37"/>
        <circle cx="534" cy="153" r="2" fill="#3A3A37"/>
      </g>
      <g font-family="Arial, Helvetica, sans-serif" font-size="10" letter-spacing="1.6" fill="#6B6B64">
        <text x="354" y="474">INPUT</text>
        <text x="654" y="474">MODEL</text>
        <text x="954" y="474">OUTPUT</text>
        <text x="504" y="598">REVIEW</text>
        <text x="804" y="598">SHIP</text>
      </g>
      <path d="M338 690 H1074" stroke="#D2D2CC" stroke-width="1"/>
      <g font-family="Arial, Helvetica, sans-serif" font-size="11" fill="#77776F">
        <text x="338" y="724">Fewer moving parts.</text>
        <text x="338" y="746">More deliberate decisions.</text>
        <text x="338" y="768">Measured at every step.</text>
      </g>
      <g transform="translate(870 704)">
        <circle cx="54" cy="54" r="53" fill="none" stroke="#3A3A37" stroke-width="1"/>
        <path d="M54 10 V98 M10 54 H98" stroke="#B9B9B2" stroke-width="1"/>
        <circle cx="54" cy="54" r="2" fill="#1B1B1A"/>
      </g>
    </g>
    <g filter="url(#soft2)" transform="rotate(16 1170 760)">
      <rect x="1010" y="640" width="380" height="16" fill="url(#metal)"/>
      <rect x="1010" y="640" width="380" height="1" fill="#F2F2EE"/>
      ${Array.from({ length: 31 }, (_, i) => `<path d="M${1022 + i * 12} 640 V${i % 5 === 0 ? 654 : 648}" stroke="#6D6D67" stroke-width="0.8"/>`).join('')}
    </g>
    <g filter="url(#soft2)" transform="rotate(-28 1050 840)">
      <rect x="990" y="828" width="250" height="17" fill="#2A2A28"/>
      <path d="M1240 828 L1274 836.5 L1240 845 Z" fill="#D9D9D3"/>
      <path d="M1266 834 L1274 836.5 L1266 839 Z" fill="#1B1B1A"/>
    </g>
    <g opacity="0.85" filter="url(#soft2)" transform="rotate(8 330 880)">
      <rect x="250" y="832" width="150" height="150" fill="none" stroke="#2A2A28" stroke-width="2"/>
      <path d="M250 982 L400 832" stroke="#2A2A28" stroke-width="1.4"/>
      <circle cx="267" cy="849" r="2" fill="#2A2A28"/>
    </g>
    <rect width="1440" height="1080" fill="url(#light)"/>
    <rect width="1440" height="1080" filter="url(#noise)" opacity="0.055"/>
  </svg>`;
}

function makePdf() {
  const content = `BT
/F1 20 Tf
72 760 Td
(Sebastian Bismarck) Tj
/F1 10 Tf
0 -18 Td
(Software Engineer) Tj
0 -12 Td
(Lima, Peru) Tj
0 -28 Td
(This is a placeholder CV.) Tj
0 -14 Td
(Replace public/cv/cv.pdf with the final document.) Tj
0 -14 Td
(hello@sebastianbismarck.dev  ·  sebastianbismarck.dev) Tj
ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf);
}

const projects = [
  { slug: 'citafacil', render: citafacilFrame },
  { slug: 'novashop', render: novashopFrame },
  { slug: 'hydro3d', render: hydro3dFrame },
];

await mkdir(join(root, 'public', 'projects'), { recursive: true });
await mkdir(join(root, 'public', 'cv'), { recursive: true });
await mkdir(join(root, 'src', 'assets', 'profile'), { recursive: true });

for (const project of projects) {
  const dir = join(root, 'public', 'projects', project.slug);
  await mkdir(dir, { recursive: true });
  console.log(`Rendering ${project.slug} poster…`);
  await posterFromSvg(join(dir, 'poster.jpg'), project.render(0.72));
  console.log(`Rendering ${project.slug} video…`);
  await writeFrames(join(dir, 'demo.mp4'), project.render);
  console.log(`Encoding ${project.slug} webm…`);
  await new Promise((resolve, reject) => {
    const ff = spawn(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-i',
        join(dir, 'demo.mp4'),
        '-c:v',
        'libvpx-vp9',
        '-b:v',
        '0',
        '-crf',
        '40',
        '-row-mt',
        '1',
        '-cpu-used',
        '5',
        '-an',
        join(dir, 'demo.webm'),
      ],
      { stdio: 'inherit' },
    );
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
    ff.on('error', reject);
  });
}

console.log('Rendering about photo…');
await sharp(Buffer.from(aboutSvg())).jpeg({ quality: 88, mozjpeg: true }).toFile(join(root, 'src', 'assets', 'profile', 'about.jpg'));

console.log('Rendering OG image…');
await sharp(Buffer.from(ogSvg())).jpeg({ quality: 90, mozjpeg: true }).toFile(join(root, 'public', 'og-image.jpg'));

await writeFile(join(root, 'public', 'cv', 'cv.pdf'), makePdf());
console.log('Media complete.');
