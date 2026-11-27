// charts.js — hand-drawn SVG charts: grouped bars, a donut, and a trend line.
// No library, no canvas: plain SVG strings the views drop into the page.

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function niceCeil(v) {
  if (v <= 0) return 100;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * pow;
}

export function groupedBars({ labels, seriesA, seriesB, nameA, nameB, colorA, colorB, format }) {
  const W = 640, H = 260, padL = 8, padR = 56, padT = 14, padB = 30;
  const max = niceCeil(Math.max(...seriesA, ...seriesB, 1));
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const groupW = plotW / labels.length;
  const barW = Math.min(26, (groupW - 14) / 2);
  let bars = '';
  labels.forEach((label, i) => {
    const cx = padL + groupW * i + groupW / 2;
    const hA = (seriesA[i] / max) * plotH;
    const hB = (seriesB[i] / max) * plotH;
    bars += `<rect x="${(cx - barW - 2).toFixed(1)}" y="${(padT + plotH - hA).toFixed(1)}" width="${barW}" height="${hA.toFixed(1)}" rx="3" fill="${colorA}"><title>${esc(label)} ${esc(nameA)}: ${esc(format(seriesA[i]))}</title></rect>`;
    bars += `<rect x="${(cx + 2).toFixed(1)}" y="${(padT + plotH - hB).toFixed(1)}" width="${barW}" height="${hB.toFixed(1)}" rx="3" fill="${colorB}"><title>${esc(label)} ${esc(nameB)}: ${esc(format(seriesB[i]))}</title></rect>`;
    bars += `<text x="${cx.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="11" fill="#7a8b84">${esc(label)}</text>`;
  });
  let grid = '';
  for (let g = 0; g <= 4; g++) {
    const y = padT + plotH - (plotH * g) / 4;
    grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#e3dac6" stroke-width="1"/>`;
    grid += `<text x="${W - padR + 6}" y="${y + 3}" font-size="10" fill="#a39a83">${esc(format((max * g) / 4))}</text>`;
  }
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(nameA)} versus ${esc(nameB)} by month">${grid}${bars}</svg>` +
    `<div class="legend"><span><span class="swatch" style="background:${colorA}"></span>${esc(nameA)}</span>` +
    `<span><span class="swatch" style="background:${colorB}"></span>${esc(nameB)}</span></div>`;
}

export function donutChart({ slices, centerLabel, centerValue, format }) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const cx = 110, cy = 110, r = 82, inner = 52;
  let angle = -Math.PI / 2;
  let paths = '';
  for (const s of slices) {
    const frac = s.value / total;
    const sweep = frac * Math.PI * 2;
    if (sweep <= 0) continue;
    const a0 = angle, a1 = angle + sweep;
    const large = sweep > Math.PI ? 1 : 0;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const ix1 = cx + inner * Math.cos(a1), iy1 = cy + inner * Math.sin(a1);
    const ix0 = cx + inner * Math.cos(a0), iy0 = cy + inner * Math.sin(a0);
    paths += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} L${ix1.toFixed(1)} ${iy1.toFixed(1)} A${inner} ${inner} 0 ${large} 0 ${ix0.toFixed(1)} ${iy0.toFixed(1)} Z" fill="${s.color}"><title>${esc(s.name)}: ${esc(format(s.value))}</title></path>`;
    angle = a1;
  }
  const legend = slices.map((s) =>
    `<li><span class="dot" style="background:${s.color}"></span><span class="grow"><span class="title">${esc(s.name)}</span></span><b>${esc(format(s.value))}</b></li>`).join('');
  return `<div style="display:flex;gap:18px;flex-wrap:wrap;align-items:center">` +
    `<svg viewBox="0 0 220 220" width="190" height="190" role="img" aria-label="Spending by category">${paths}` +
    `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="12" fill="#7a8b84">${esc(centerLabel)}</text>` +
    `<text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="19" font-weight="700" fill="#16302c">${esc(centerValue)}</text></svg>` +
    `<ul class="list" style="flex:1;min-width:190px">${legend}</ul></div>`;
}

export function trendLine({ labels, values, color, format, label }) {
  const W = 640, H = 240, padL = 8, padR = 56, padT = 16, padB = 30;
  const max = niceCeil(Math.max(...values, 1));
  const min = Math.min(0, ...values);
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const x = (i) => padL + (plotW * i) / Math.max(1, values.length - 1);
  const y = (v) => padT + plotH - ((v - min) / (max - min)) * plotH;
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const area = `${padL},${(padT + plotH).toFixed(1)} ${pts} ${(padL + plotW).toFixed(1)},${(padT + plotH).toFixed(1)}`;
  let dots = '';
  values.forEach((v, i) => {
    dots += `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="4" fill="${color}"><title>${esc(labels[i])}: ${esc(format(v))}</title></circle>`;
    dots += `<text x="${x(i).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="11" fill="#7a8b84">${esc(labels[i])}</text>`;
  });
  let grid = '';
  for (let g = 0; g <= 4; g++) {
    const gy = padT + plotH - (plotH * g) / 4;
    const gv = min + ((max - min) * g) / 4;
    grid += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="#e3dac6"/>`;
    grid += `<text x="${W - padR + 6}" y="${gy + 3}" font-size="10" fill="#a39a83">${esc(format(gv))}</text>`;
  }
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${grid}` +
    `<polygon points="${area}" fill="${color}" opacity="0.14"/>` +
    `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round"/>${dots}</svg>`;
}

export function progressBar(ratio, tone = '') {
  const w = Math.max(0, Math.min(100, ratio * 100));
  return `<div class="bar ${tone}"><span style="width:${w.toFixed(1)}%"></span></div>`;
}
