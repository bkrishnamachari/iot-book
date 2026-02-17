/* ============================================================
   IoT Web Book - SVG Diagram Library
   "Digital Atelier" style: warm palette, Inter labels,
   2px strokes, 8px corners, CSS-variable-aware colors
   ============================================================ */

const BookDiagrams = (function() {
  'use strict';

  // --- Style constants (use CSS custom properties for theme awareness) ---
  const S = {
    cardinal:   'var(--accent-cardinal)',
    teal:       'var(--accent-teal)',
    gold:       'var(--accent-gold)',
    textPrimary:'var(--text-primary)',
    textMuted:  'var(--text-muted)',
    bgSecondary:'var(--bg-secondary)',
    bgPrimary:  'var(--bg-primary)',
    borderLight:'var(--border-light)',
    font:       'Inter, sans-serif',
    fontSize:   13,
    stroke:     2,
    radius:     8,
    pad:        16,
    arrowSize:  8,
  };

  // Palette for multi-item diagrams (cycles through these)
  const PALETTE = [
    'var(--accent-cardinal)',
    'var(--accent-teal)',
    'var(--accent-gold)',
    '#7C3AED',
    '#2563EB',
    '#059669',
    '#D97706',
  ];

  function esc(str) {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function color(i) { return PALETTE[i % PALETTE.length]; }

  // --- Arrow marker definition ---
  function arrowMarker(id, fill) {
    return `<marker id="${id}" viewBox="0 0 10 7" refX="10" refY="3.5"
      markerWidth="${S.arrowSize}" markerHeight="${S.arrowSize}" orient="auto-start-reverse">
      <polygon points="0 0, 10 3.5, 0 7" fill="${fill}" />
    </marker>`;
  }

  // --- Drop shadow filter ---
  function shadowFilter(id) {
    return `<filter id="${id}" x="-4%" y="-4%" width="108%" height="116%">
      <feDropShadow dx="0" dy="2" stdDeviation="3" flood-opacity="0.08" />
    </filter>`;
  }

  // ============================================================
  // createLayerDiagram(layers)
  // layers: [{ label, description?, color? }] — bottom-up
  // ============================================================
  function createLayerDiagram(layers, opts = {}) {
    const w = opts.width || 520;
    const layerH = opts.layerHeight || 48;
    const gap = 4;
    const totalH = layers.length * (layerH + gap) - gap + S.pad * 2;
    const barW = w - S.pad * 2;

    let rects = '';
    const reversed = [...layers].reverse(); // draw bottom-up
    reversed.forEach((layer, i) => {
      const y = S.pad + i * (layerH + gap);
      const fill = layer.color || color(reversed.length - 1 - i);
      const detailId = opts.id ? `${opts.id}-detail-${i}` : `layer-detail-${i}`;
      rects += `
      <g class="diagram-layer" data-detail-id="${detailId}" style="cursor:pointer">
        <rect x="${S.pad}" y="${y}" width="${barW}" height="${layerH}"
          rx="${S.radius}" fill="${fill}" stroke="none" />
        <text x="${w/2}" y="${y + layerH/2 + 1}" text-anchor="middle"
          dominant-baseline="middle" fill="white"
          font-family="${S.font}" font-size="${S.fontSize}" font-weight="600">
          ${esc(layer.label)}
        </text>
        ${layer.description ? `<title>${esc(layer.description)}</title>` : ''}
      </g>`;
    });

    return `<svg viewBox="0 0 ${w} ${totalH}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-layer-diagram" role="img"
      aria-label="${esc(opts.title || 'Layer diagram')}"
      style="width:100%;max-width:${w}px;display:block;margin:0 auto">
      ${rects}
    </svg>`;
  }

  // ============================================================
  // createTreeDiagram(root)
  // root: { label, children?: [node...], color? }
  // ============================================================
  function createTreeDiagram(root, opts = {}) {
    // Lay out the tree using a simple recursive algorithm
    const nodeW = opts.nodeWidth || 130;
    const nodeH = opts.nodeHeight || 36;
    const hGap = opts.hGap || 20;
    const vGap = opts.vGap || 50;

    // First pass: calculate subtree widths
    function calcWidth(node) {
      if (!node.children || node.children.length === 0) {
        node._w = nodeW;
        return nodeW;
      }
      let total = 0;
      node.children.forEach(c => { total += calcWidth(c); });
      total += (node.children.length - 1) * hGap;
      node._w = Math.max(total, nodeW);
      return node._w;
    }

    // Second pass: assign positions
    function layout(node, x, y, depth) {
      node._x = x + node._w / 2;
      node._y = y;
      node._depth = depth;
      if (node.children && node.children.length > 0) {
        let childX = x + (node._w - node.children.reduce((s,c) => s + c._w, 0) - (node.children.length-1)*hGap) / 2;
        node.children.forEach(c => {
          layout(c, childX, y + nodeH + vGap, depth + 1);
          childX += c._w + hGap;
        });
      }
    }

    calcWidth(root);
    layout(root, 0, S.pad, 0);

    // Find bounds
    let maxX = 0, maxY = 0;
    function bounds(node) {
      maxX = Math.max(maxX, node._x + nodeW/2);
      maxY = Math.max(maxY, node._y + nodeH);
      if (node.children) node.children.forEach(bounds);
    }
    bounds(root);
    const w = maxX + S.pad;
    const h = maxY + S.pad;

    // Render
    let lines = '';
    let nodes = '';
    function render(node) {
      const fill = node.color || color(node._depth);
      const rx = node._x - nodeW/2;

      nodes += `
      <g class="diagram-node" style="cursor:pointer">
        <rect x="${rx}" y="${node._y}" width="${nodeW}" height="${nodeH}"
          rx="${S.radius}" fill="${fill}" stroke="none" />
        <text x="${node._x}" y="${node._y + nodeH/2 + 1}" text-anchor="middle"
          dominant-baseline="middle" fill="white"
          font-family="${S.font}" font-size="${Math.min(S.fontSize, nodeW / (node.label.length * 0.65))}" font-weight="500">
          ${esc(node.label)}
        </text>
      </g>`;

      if (node.children) {
        node.children.forEach(c => {
          lines += `<line x1="${node._x}" y1="${node._y + nodeH}"
            x2="${c._x}" y2="${c._y}"
            stroke="${S.borderLight}" stroke-width="${S.stroke}" />`;
          render(c);
        });
      }
    }
    render(root);

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-tree-diagram" role="img"
      aria-label="${esc(opts.title || 'Tree diagram')}"
      style="width:100%;max-width:${Math.min(w, 800)}px;display:block;margin:0 auto">
      ${lines}${nodes}
    </svg>`;
  }

  // ============================================================
  // createFlowDiagram(steps, opts)
  // steps: [{ label, description? }]
  // opts.direction: 'horizontal' (default) | 'vertical'
  // ============================================================
  function createFlowDiagram(steps, opts = {}) {
    const dir = opts.direction || 'horizontal';
    const boxW = opts.boxWidth || 130;
    const boxH = opts.boxHeight || 44;
    const arrowLen = opts.arrowLen || 40;
    const markerId = 'flow-arrow-' + Math.random().toString(36).substr(2, 6);

    let w, h;
    if (dir === 'horizontal') {
      w = steps.length * boxW + (steps.length - 1) * arrowLen + S.pad * 2;
      h = boxH + S.pad * 2;
    } else {
      w = boxW + S.pad * 2;
      h = steps.length * boxH + (steps.length - 1) * arrowLen + S.pad * 2;
    }

    let defs = `<defs>${arrowMarker(markerId, S.teal)}${shadowFilter('flow-shadow')}</defs>`;
    let content = '';

    steps.forEach((step, i) => {
      let x, y;
      if (dir === 'horizontal') {
        x = S.pad + i * (boxW + arrowLen);
        y = S.pad;
      } else {
        x = S.pad;
        y = S.pad + i * (boxH + arrowLen);
      }

      const fill = step.color || color(i);
      content += `
      <g class="diagram-node" filter="url(#flow-shadow)" style="cursor:pointer">
        <rect x="${x}" y="${y}" width="${boxW}" height="${boxH}"
          rx="${S.radius}" fill="${fill}" stroke="none" />
        <text x="${x + boxW/2}" y="${y + boxH/2 + 1}" text-anchor="middle"
          dominant-baseline="middle" fill="white"
          font-family="${S.font}" font-size="${Math.min(S.fontSize, boxW / (step.label.length * 0.62))}" font-weight="500">
          ${esc(step.label)}
        </text>
      </g>`;

      // Arrow to next
      if (i < steps.length - 1) {
        if (dir === 'horizontal') {
          const ax1 = x + boxW + 4;
          const ax2 = ax1 + arrowLen - 8;
          const ay = y + boxH / 2;
          content += `<line x1="${ax1}" y1="${ay}" x2="${ax2}" y2="${ay}"
            stroke="${S.teal}" stroke-width="${S.stroke}" marker-end="url(#${markerId})"
            stroke-linecap="round" />`;
        } else {
          const ax = x + boxW / 2;
          const ay1 = y + boxH + 4;
          const ay2 = ay1 + arrowLen - 8;
          content += `<line x1="${ax}" y1="${ay1}" x2="${ax}" y2="${ay2}"
            stroke="${S.teal}" stroke-width="${S.stroke}" marker-end="url(#${markerId})"
            stroke-linecap="round" />`;
        }
      }
    });

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-flow-diagram" role="img"
      aria-label="${esc(opts.title || 'Flow diagram')}"
      style="width:100%;max-width:${Math.min(w, 900)}px;display:block;margin:0 auto">
      ${defs}${content}
    </svg>`;
  }

  // ============================================================
  // createSequenceDiagram(actors, messages)
  // actors: [{ label }]
  // messages: [{ from, to, label, dashed? }]
  //   from/to are 0-based actor indices
  // ============================================================
  function createSequenceDiagram(actors, messages, opts = {}) {
    const actorW = opts.actorWidth || 100;
    const actorGap = opts.actorGap || 60;
    const msgH = opts.messageHeight || 44;
    const headH = 36;
    const topPad = S.pad;
    const markerId = 'seq-arrow-' + Math.random().toString(36).substr(2, 6);

    const totalW = actors.length * actorW + (actors.length - 1) * actorGap + S.pad * 2;
    const totalH = topPad + headH + messages.length * msgH + S.pad + 20;

    function actorX(i) {
      return S.pad + i * (actorW + actorGap) + actorW / 2;
    }

    let defs = `<defs>${arrowMarker(markerId, S.cardinal)}</defs>`;

    // Actor headers
    let content = '';
    actors.forEach((a, i) => {
      const cx = actorX(i);
      content += `
      <rect x="${cx - actorW/2}" y="${topPad}" width="${actorW}" height="${headH}"
        rx="${S.radius}" fill="${S.bgSecondary}" stroke="${S.borderLight}" stroke-width="1" />
      <text x="${cx}" y="${topPad + headH/2 + 1}" text-anchor="middle"
        dominant-baseline="middle" font-family="${S.font}"
        font-size="${S.fontSize}" font-weight="600" fill="${S.textPrimary}">
        ${esc(a.label)}
      </text>`;
      // Lifeline
      const lineTop = topPad + headH;
      const lineBot = totalH - S.pad;
      content += `<line x1="${cx}" y1="${lineTop}" x2="${cx}" y2="${lineBot}"
        stroke="${S.borderLight}" stroke-width="1" stroke-dasharray="4 3" />`;
    });

    // Messages
    messages.forEach((msg, i) => {
      const y = topPad + headH + (i + 0.5) * msgH + 10;
      const x1 = actorX(msg.from);
      const x2 = actorX(msg.to);
      const leftToRight = x2 > x1;
      const dash = msg.dashed ? ' stroke-dasharray="6 3"' : '';

      content += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"
        stroke="${S.cardinal}" stroke-width="${S.stroke}"${dash}
        marker-end="url(#${markerId})" stroke-linecap="round" />`;

      const textX = (x1 + x2) / 2;
      content += `<text x="${textX}" y="${y - 8}" text-anchor="middle"
        font-family="${S.font}" font-size="11" font-weight="500"
        fill="${S.textPrimary}">${esc(msg.label)}</text>`;
    });

    return `<svg viewBox="0 0 ${totalW} ${totalH}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-sequence-diagram" role="img"
      aria-label="${esc(opts.title || 'Sequence diagram')}"
      style="width:100%;max-width:${Math.min(totalW, 700)}px;display:block;margin:0 auto">
      ${defs}${content}
    </svg>`;
  }

  // ============================================================
  // createComparisonDiagram(left, right)
  // left/right: { title, items: [string] }
  // ============================================================
  function createComparisonDiagram(left, right, opts = {}) {
    const panelW = opts.panelWidth || 240;
    const gap = opts.gap || 30;
    const itemH = 28;
    const headH = 38;
    const maxItems = Math.max(left.items.length, right.items.length);
    const totalH = headH + maxItems * itemH + S.pad * 2 + 10;
    const totalW = panelW * 2 + gap + S.pad * 2;
    const vsLabel = opts.vsLabel || 'vs';

    function panel(data, px, fillColor) {
      let out = '';
      out += `<rect x="${px}" y="${S.pad}" width="${panelW}" height="${headH}"
        rx="${S.radius}" fill="${fillColor}" stroke="none" />
      <text x="${px + panelW/2}" y="${S.pad + headH/2 + 1}" text-anchor="middle"
        dominant-baseline="middle" fill="white"
        font-family="${S.font}" font-size="${S.fontSize}" font-weight="600">
        ${esc(data.title)}
      </text>`;
      data.items.forEach((item, i) => {
        const iy = S.pad + headH + 8 + i * itemH;
        out += `<text x="${px + 12}" y="${iy + itemH/2}" dominant-baseline="middle"
          font-family="${S.font}" font-size="12" fill="${S.textPrimary}">
          ${esc(item)}
        </text>`;
      });
      // Side border
      out += `<rect x="${px}" y="${S.pad + headH}" width="${panelW}"
        height="${maxItems * itemH + 16}" rx="0 0 ${S.radius} ${S.radius}"
        fill="${S.bgSecondary}" stroke="${S.borderLight}" stroke-width="1" />`;
      // Re-render items on top
      data.items.forEach((item, i) => {
        const iy = S.pad + headH + 8 + i * itemH;
        out += `<text x="${px + 14}" y="${iy + itemH/2 + 2}" dominant-baseline="middle"
          font-family="${S.font}" font-size="12" fill="${S.textPrimary}">
          ${esc(item)}
        </text>`;
      });
      return out;
    }

    const lx = S.pad;
    const rx = S.pad + panelW + gap;

    let content = panel(left, lx, opts.leftColor || S.cardinal);
    content += panel(right, rx, opts.rightColor || S.teal);

    // VS label
    const cx = S.pad + panelW + gap / 2;
    const cy = S.pad + headH / 2;
    content += `<text x="${cx}" y="${cy + 1}" text-anchor="middle"
      dominant-baseline="middle" font-family="${S.font}" font-size="14"
      font-weight="700" fill="${S.gold}">${esc(vsLabel)}</text>`;

    return `<svg viewBox="0 0 ${totalW} ${totalH}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-comparison-diagram" role="img"
      aria-label="${esc(opts.title || 'Comparison diagram')}"
      style="width:100%;max-width:${Math.min(totalW, 600)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createTimelineDiagram(events)
  // events: [{ year, label, description? }]
  // ============================================================
  function createTimelineDiagram(events, opts = {}) {
    const dotR = 7;
    const eventGap = opts.eventGap || 130;
    const lineY = 50;
    const totalW = events.length * eventGap + S.pad * 2;
    const totalH = opts.height || 140;

    let defs = `<defs>${shadowFilter('tl-shadow')}</defs>`;
    let content = '';

    // Horizontal line
    const lx1 = S.pad;
    const lx2 = totalW - S.pad;
    content += `<line x1="${lx1}" y1="${lineY}" x2="${lx2}" y2="${lineY}"
      stroke="${S.borderLight}" stroke-width="${S.stroke}" stroke-linecap="round" />`;

    events.forEach((ev, i) => {
      const cx = S.pad + (i + 0.5) * eventGap;
      const fill = ev.color || color(i);

      // Dot
      content += `<circle cx="${cx}" cy="${lineY}" r="${dotR}"
        fill="${fill}" stroke="white" stroke-width="2" filter="url(#tl-shadow)" />`;

      // Year above
      content += `<text x="${cx}" y="${lineY - 18}" text-anchor="middle"
        font-family="${S.font}" font-size="12" font-weight="700"
        fill="${fill}">${esc(ev.year)}</text>`;

      // Label below
      const lines = ev.label.length > 18 ? wrapText(ev.label, 18) : [ev.label];
      lines.forEach((line, li) => {
        content += `<text x="${cx}" y="${lineY + 28 + li * 15}" text-anchor="middle"
          font-family="${S.font}" font-size="11" fill="${S.textPrimary}">
          ${esc(line)}
        </text>`;
      });
    });

    return `<svg viewBox="0 0 ${totalW} ${totalH}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-timeline-diagram" role="img"
      aria-label="${esc(opts.title || 'Timeline diagram')}"
      style="width:100%;max-width:${Math.min(totalW, 900)}px;display:block;margin:0 auto;overflow:visible">
      ${defs}${content}
    </svg>`;
  }

  function wrapText(text, maxLen) {
    const words = text.split(' ');
    const lines = [];
    let cur = '';
    words.forEach(w => {
      if ((cur + ' ' + w).trim().length > maxLen && cur.length > 0) {
        lines.push(cur.trim());
        cur = w;
      } else {
        cur = cur ? cur + ' ' + w : w;
      }
    });
    if (cur) lines.push(cur.trim());
    return lines;
  }

  // ============================================================
  // createMatrixDiagram(rows, cols, cells)
  // rows: [string], cols: [string]
  // cells: [[string]] — row-major
  // ============================================================
  function createMatrixDiagram(rows, cols, cells, opts = {}) {
    const cellW = opts.cellWidth || 100;
    const cellH = opts.cellHeight || 36;
    const headerH = 36;
    const labelW = opts.labelWidth || 110;

    const totalW = labelW + cols.length * cellW + S.pad;
    const totalH = S.pad + headerH + rows.length * cellH + S.pad;

    let content = '';

    // Column headers
    cols.forEach((col, j) => {
      const x = labelW + j * cellW;
      content += `<rect x="${x}" y="${S.pad}" width="${cellW}" height="${headerH}"
        fill="${S.teal}" stroke="white" stroke-width="1" />
      <text x="${x + cellW/2}" y="${S.pad + headerH/2 + 1}" text-anchor="middle"
        dominant-baseline="middle" fill="white"
        font-family="${S.font}" font-size="12" font-weight="600">
        ${esc(col)}
      </text>`;
    });

    // Rows
    rows.forEach((row, i) => {
      const y = S.pad + headerH + i * cellH;
      // Row label
      content += `<rect x="0" y="${y}" width="${labelW}" height="${cellH}"
        fill="${S.cardinal}" stroke="white" stroke-width="1" />
      <text x="${labelW/2}" y="${y + cellH/2 + 1}" text-anchor="middle"
        dominant-baseline="middle" fill="white"
        font-family="${S.font}" font-size="12" font-weight="600">
        ${esc(row)}
      </text>`;

      // Cells
      cols.forEach((_, j) => {
        const x = labelW + j * cellW;
        const val = cells[i] && cells[i][j] ? cells[i][j] : '';
        content += `<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}"
          fill="${S.bgSecondary}" stroke="${S.borderLight}" stroke-width="1" />
        <text x="${x + cellW/2}" y="${y + cellH/2 + 1}" text-anchor="middle"
          dominant-baseline="middle"
          font-family="${S.font}" font-size="11" fill="${S.textPrimary}">
          ${esc(val)}
        </text>`;
      });
    });

    return `<svg viewBox="0 0 ${totalW} ${totalH}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-matrix-diagram" role="img"
      aria-label="${esc(opts.title || 'Matrix diagram')}"
      style="width:100%;max-width:${Math.min(totalW, 700)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createWaveformDiagram(waves, opts)
  // waves: [{ label, frequency?, amplitude?, phase?, color? }]
  // Draws sinusoidal signals on an axis grid with legend.
  // ============================================================
  function createWaveformDiagram(waves, opts = {}) {
    const w = opts.width || 560;
    const h = opts.height || 280;
    const plotL = 60;                       // left margin for y-axis
    const plotR = w - S.pad;
    const plotT = opts.title ? 40 : S.pad;
    const plotB = h - 40;                   // bottom margin for x-axis
    const plotW = plotR - plotL;
    const plotH = plotB - plotT;
    const midY = plotT + plotH / 2;
    const showGrid = opts.showGrid !== false;

    let content = '';

    // Title
    if (opts.title) {
      content += `<text x="${w / 2}" y="24" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    // Grid lines
    if (showGrid) {
      for (let i = 0; i <= 4; i++) {
        const gy = plotT + (plotH / 4) * i;
        content += `<line x1="${plotL}" y1="${gy}" x2="${plotR}" y2="${gy}"
          stroke="${S.borderLight}" stroke-width="1" stroke-dasharray="3 3" />`;
      }
      for (let i = 0; i <= 8; i++) {
        const gx = plotL + (plotW / 8) * i;
        content += `<line x1="${gx}" y1="${plotT}" x2="${gx}" y2="${plotB}"
          stroke="${S.borderLight}" stroke-width="1" stroke-dasharray="3 3" />`;
      }
    }

    // Axes
    content += `<line x1="${plotL}" y1="${plotT}" x2="${plotL}" y2="${plotB}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" />`;
    content += `<line x1="${plotL}" y1="${plotB}" x2="${plotR}" y2="${plotB}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" />`;

    // Y-axis labels
    content += `<text x="${plotL - 8}" y="${plotT + 4}" text-anchor="end"
      font-family="${S.font}" font-size="10" fill="${S.textMuted}">1</text>`;
    content += `<text x="${plotL - 8}" y="${midY + 4}" text-anchor="end"
      font-family="${S.font}" font-size="10" fill="${S.textMuted}">0</text>`;
    content += `<text x="${plotL - 8}" y="${plotB + 4}" text-anchor="end"
      font-family="${S.font}" font-size="10" fill="${S.textMuted}">-1</text>`;

    // X-axis label
    content += `<text x="${plotL + plotW / 2}" y="${h - 6}" text-anchor="middle"
      font-family="${S.font}" font-size="11" fill="${S.textMuted}">Time</text>`;

    // Sine waves — sample 100 points each and build SVG path
    const samples = 100;
    waves.forEach((wave, wi) => {
      const freq = wave.frequency || 2;
      const amp = wave.amplitude != null ? wave.amplitude : 1;
      const phase = wave.phase || 0;
      const c = wave.color || color(wi);
      let d = '';
      for (let s = 0; s <= samples; s++) {
        const t = s / samples;
        const x = plotL + t * plotW;
        const val = amp * Math.sin(2 * Math.PI * freq * t + phase);
        const y = midY - val * (plotH / 2);
        d += s === 0 ? `M${x},${y}` : ` L${x},${y}`;
      }
      content += `<path d="${d}" fill="none" stroke="${c}"
        stroke-width="${S.stroke}" stroke-linecap="round" stroke-linejoin="round" />`;
    });

    // Legend
    waves.forEach((wave, wi) => {
      const lx = plotL + 10 + wi * 120;
      const ly = plotB + 22;
      const c = wave.color || color(wi);
      content += `<rect x="${lx}" y="${ly}" width="14" height="4" rx="2" fill="${c}" />`;
      content += `<text x="${lx + 20}" y="${ly + 5}" font-family="${S.font}"
        font-size="10" fill="${S.textPrimary}">${esc(wave.label)}</text>`;
    });

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-waveform-diagram" role="img"
      aria-label="${esc(opts.title || 'Waveform diagram')}"
      style="width:100%;max-width:${Math.min(w, 700)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createEcgWaveformDiagram(opts)
  // Stylized single-cycle ECG waveform with annotated P, QRS, T.
  // ============================================================
  function createEcgWaveformDiagram(opts = {}) {
    const w = opts.width || 620;
    const h = opts.height || 280;
    const plotL = 60;
    const plotR = w - S.pad;
    const plotT = opts.title ? 40 : S.pad;
    const plotB = h - 44;
    const plotW = plotR - plotL;
    const plotH = plotB - plotT;
    const baselineY = plotT + plotH * 0.65;
    const c = opts.color || S.cardinal;

    function xMap(t) { return plotL + t * plotW; }
    function yMap(v) { return baselineY - v * (plotH * 0.42); }

    function gauss(t, mu, sigma, amp) {
      const z = (t - mu) / sigma;
      return amp * Math.exp(-(z * z));
    }

    let content = '';

    if (opts.title) {
      content += `<text x="${w / 2}" y="24" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    // Grid.
    for (let i = 0; i <= 8; i++) {
      const gx = plotL + (plotW / 8) * i;
      content += `<line x1="${gx}" y1="${plotT}" x2="${gx}" y2="${plotB}"
        stroke="${S.borderLight}" stroke-width="1" stroke-dasharray="3 3" />`;
    }
    for (let i = 0; i <= 4; i++) {
      const gy = plotT + (plotH / 4) * i;
      content += `<line x1="${plotL}" y1="${gy}" x2="${plotR}" y2="${gy}"
        stroke="${S.borderLight}" stroke-width="1" stroke-dasharray="3 3" />`;
    }

    // Axes.
    content += `<line x1="${plotL}" y1="${plotT}" x2="${plotL}" y2="${plotB}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" />`;
    content += `<line x1="${plotL}" y1="${plotB}" x2="${plotR}" y2="${plotB}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" />`;
    content += `<text x="${plotL + plotW / 2}" y="${h - 8}" text-anchor="middle"
      font-family="${S.font}" font-size="11" fill="${S.textMuted}">Time (s)</text>`;
    content += `<text x="14" y="${plotT + plotH / 2}" text-anchor="middle"
      font-family="${S.font}" font-size="11" fill="${S.textMuted}"
      transform="rotate(-90,14,${plotT + plotH / 2})">Voltage (mV)</text>`;

    // ECG path (single beat template).
    const samples = 280;
    let d = '';
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const v =
        gauss(t, 0.20, 0.030,  0.18) +   // P
        gauss(t, 0.43, 0.010, -0.12) +   // Q
        gauss(t, 0.45, 0.007,  1.05) +   // R
        gauss(t, 0.48, 0.012, -0.30) +   // S
        gauss(t, 0.70, 0.060,  0.34);    // T
      const x = xMap(t);
      const y = yMap(v);
      d += i === 0 ? `M${x},${y}` : ` L${x},${y}`;
    }

    content += `<path d="${d}" fill="none" stroke="${c}"
      stroke-width="${S.stroke}" stroke-linecap="round" stroke-linejoin="round" />`;

    // Annotations.
    const labels = [
      { t: 0.20, text: 'P' },
      { t: 0.45, text: 'QRS' },
      { t: 0.70, text: 'T' }
    ];
    labels.forEach(lbl => {
      const lx = xMap(lbl.t);
      // Use same template value for anchor point.
      const v =
        gauss(lbl.t, 0.20, 0.030,  0.18) +
        gauss(lbl.t, 0.43, 0.010, -0.12) +
        gauss(lbl.t, 0.45, 0.007,  1.05) +
        gauss(lbl.t, 0.48, 0.012, -0.30) +
        gauss(lbl.t, 0.70, 0.060,  0.34);
      const ly = yMap(v);
      const textY = ly - 14;
      content += `<line x1="${lx}" y1="${ly - 2}" x2="${lx}" y2="${textY + 4}"
        stroke="${S.textMuted}" stroke-width="1.5" />`;
      content += `<text x="${lx}" y="${textY}" text-anchor="middle"
        font-family="${S.font}" font-size="11" font-weight="700" fill="${S.textPrimary}">
        ${esc(lbl.text)}
      </text>`;
    });

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-ecg-waveform-diagram" role="img"
      aria-label="${esc(opts.title || 'ECG waveform diagram')}"
      style="width:100%;max-width:${Math.min(w, 760)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createControlLoopBlockDiagram(opts)
  // Classical closed-loop block diagram with explicit feedback path.
  // ============================================================
  function createControlLoopBlockDiagram(opts = {}) {
    const w = opts.width || 760;
    const h = opts.height || 300;
    const markerId = 'clb-arrow-' + Math.random().toString(36).substr(2, 6);

    const yMid = 138;
    const setpointW = 92;
    const blockW = 120;
    const blockH = 52;

    const xSet = 24;
    const xSum = 170;
    const xCtrl = 222;
    const xAct = 372;
    const xProc = 522;
    const xOut = 678;
    const yTop = yMid - blockH / 2;

    let content = `<defs>${arrowMarker(markerId, S.cardinal)}</defs>`;

    if (opts.title) {
      content += `<text x="${w / 2}" y="24" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    // Setpoint source.
    content += `<rect x="${xSet}" y="${yTop}" width="${setpointW}" height="${blockH}"
      rx="${S.radius}" fill="${S.teal}" />
      <text x="${xSet + setpointW / 2}" y="${yMid + 1}" text-anchor="middle"
      dominant-baseline="middle" fill="white" font-family="${S.font}"
      font-size="12" font-weight="600">Setpoint</text>`;

    // Summing junction.
    content += `<circle cx="${xSum}" cy="${yMid}" r="20" fill="${S.bgSecondary}"
      stroke="${S.cardinal}" stroke-width="${S.stroke}" />
      <text x="${xSum - 6}" y="${yMid - 7}" text-anchor="middle"
      font-family="${S.font}" font-size="12" font-weight="700" fill="${S.textPrimary}">+</text>
      <text x="${xSum - 6}" y="${yMid + 13}" text-anchor="middle"
      font-family="${S.font}" font-size="14" font-weight="700" fill="${S.textPrimary}">-</text>`;

    // Blocks.
    const blocks = [
      { x: xCtrl, label: 'Controller', fill: S.cardinal },
      { x: xAct, label: 'Actuator / Plant', fill: S.gold },
      { x: xProc, label: 'Process', fill: '#2563EB' }
    ];
    blocks.forEach(b => {
      content += `<rect x="${b.x}" y="${yTop}" width="${blockW}" height="${blockH}"
        rx="${S.radius}" fill="${b.fill}" />
        <text x="${b.x + blockW / 2}" y="${yMid + 1}" text-anchor="middle"
        dominant-baseline="middle" fill="white" font-family="${S.font}"
        font-size="12" font-weight="600">${esc(b.label)}</text>`;
    });

    // Main path arrows.
    const arrows = [
      [xSet + setpointW + 2, xSum - 22, yMid],
      [xSum + 22, xCtrl - 4, yMid],
      [xCtrl + blockW + 4, xAct - 4, yMid],
      [xAct + blockW + 4, xProc - 4, yMid],
      [xProc + blockW + 4, xOut - 4, yMid]
    ];
    arrows.forEach(a => {
      content += `<line x1="${a[0]}" y1="${a[2]}" x2="${a[1]}" y2="${a[2]}"
        stroke="${S.cardinal}" stroke-width="${S.stroke}" marker-end="url(#${markerId})"
        stroke-linecap="round" />`;
    });

    // Output label.
    content += `<text x="${xOut}" y="${yMid - 8}" text-anchor="middle"
      font-family="${S.font}" font-size="11" fill="${S.textPrimary}" font-weight="600">
      Output y(t)
    </text>`;

    // Sensor in feedback path.
    const sensorX = 540;
    const sensorY = 228;
    const sensorW = 110;
    const sensorH = 40;
    content += `<rect x="${sensorX}" y="${sensorY - sensorH / 2}" width="${sensorW}" height="${sensorH}"
      rx="${S.radius}" fill="#059669" />
      <text x="${sensorX + sensorW / 2}" y="${sensorY + 1}" text-anchor="middle"
      dominant-baseline="middle" fill="white" font-family="${S.font}" font-size="12" font-weight="600">
      Sensor
    </text>`;

    // Feedback loop lines.
    content += `<line x1="${xOut - 4}" y1="${yMid}" x2="${xOut - 4}" y2="${sensorY}"
      stroke="${S.cardinal}" stroke-width="${S.stroke}" />`;
    content += `<line x1="${xOut - 4}" y1="${sensorY}" x2="${sensorX + sensorW + 2}" y2="${sensorY}"
      stroke="${S.cardinal}" stroke-width="${S.stroke}" marker-end="url(#${markerId})" />`;
    content += `<line x1="${sensorX - 2}" y1="${sensorY}" x2="${xSum - 2}" y2="${sensorY}"
      stroke="${S.cardinal}" stroke-width="${S.stroke}" marker-end="url(#${markerId})" />`;
    content += `<line x1="${xSum}" y1="${sensorY}" x2="${xSum}" y2="${yMid + 20}"
      stroke="${S.cardinal}" stroke-width="${S.stroke}" />`;

    content += `<text x="${(sensorX + xSum) / 2}" y="${sensorY - 10}" text-anchor="middle"
      font-family="${S.font}" font-size="11" fill="${S.textMuted}">
      Feedback path
    </text>`;
    content += `<text x="${xSum + 14}" y="${yMid - 30}" text-anchor="middle"
      font-family="${S.font}" font-size="11" fill="${S.textMuted}">
      e(t)
    </text>`;

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-control-loop-block-diagram" role="img"
      aria-label="${esc(opts.title || 'Closed-loop control block diagram')}"
      style="width:100%;max-width:${Math.min(w, 900)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createPidTermsDiagram(opts)
  // Illustrates P, I, D term paths and final summation.
  // ============================================================
  function createPidTermsDiagram(opts = {}) {
    const w = opts.width || 700;
    const h = opts.height || 300;
    const markerId = 'pid-arrow-' + Math.random().toString(36).substr(2, 6);

    const xIn = 34;
    const xSplit = 120;
    const xTerm = 210;
    const termW = 220;
    const termH = 44;
    const yP = 72;
    const yI = 142;
    const yD = 212;
    const xSum = 500;
    const ySum = 142;
    const xOut = 656;

    let content = `<defs>${arrowMarker(markerId, S.teal)}</defs>`;

    if (opts.title) {
      content += `<text x="${w / 2}" y="24" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    // Input and splitter.
    content += `<text x="${xIn}" y="${ySum - 8}" font-family="${S.font}" font-size="12"
      font-weight="700" fill="${S.textPrimary}">e(t)</text>`;
    content += `<line x1="${xIn + 26}" y1="${ySum}" x2="${xSplit}" y2="${ySum}"
      stroke="${S.teal}" stroke-width="${S.stroke}" marker-end="url(#${markerId})" />`;
    content += `<circle cx="${xSplit}" cy="${ySum}" r="4" fill="${S.teal}" />`;

    // Branch lines.
    content += `<line x1="${xSplit}" y1="${ySum}" x2="${xSplit}" y2="${yP}" stroke="${S.teal}" stroke-width="${S.stroke}" />`;
    content += `<line x1="${xSplit}" y1="${ySum}" x2="${xSplit}" y2="${yD}" stroke="${S.teal}" stroke-width="${S.stroke}" />`;
    content += `<line x1="${xSplit}" y1="${yP}" x2="${xTerm}" y2="${yP}" stroke="${S.teal}" stroke-width="${S.stroke}" marker-end="url(#${markerId})" />`;
    content += `<line x1="${xSplit}" y1="${yI}" x2="${xTerm}" y2="${yI}" stroke="${S.teal}" stroke-width="${S.stroke}" marker-end="url(#${markerId})" />`;
    content += `<line x1="${xSplit}" y1="${yD}" x2="${xTerm}" y2="${yD}" stroke="${S.teal}" stroke-width="${S.stroke}" marker-end="url(#${markerId})" />`;

    const terms = [
      { y: yP, fill: S.cardinal, label: 'P term: Kp * e(t)', note: 'responds to present error' },
      { y: yI, fill: S.gold, label: 'I term: Ki * integral e(t) dt', note: 'responds to accumulated error' },
      { y: yD, fill: S.teal, label: 'D term: Kd * de(t)/dt', note: 'responds to error slope' }
    ];
    terms.forEach(t => {
      content += `<rect x="${xTerm}" y="${t.y - termH / 2}" width="${termW}" height="${termH}"
        rx="${S.radius}" fill="${t.fill}" />
        <text x="${xTerm + termW / 2}" y="${t.y - 4}" text-anchor="middle"
        font-family="${S.font}" font-size="12" font-weight="700" fill="white">${esc(t.label)}</text>
        <text x="${xTerm + termW / 2}" y="${t.y + 12}" text-anchor="middle"
        font-family="${S.font}" font-size="10" fill="white">${esc(t.note)}</text>`;
      content += `<line x1="${xTerm + termW + 4}" y1="${t.y}" x2="${xSum - 22}" y2="${ySum}"
        stroke="${S.teal}" stroke-width="${S.stroke}" marker-end="url(#${markerId})" />`;
    });

    // Summing node + output.
    content += `<circle cx="${xSum}" cy="${ySum}" r="20" fill="${S.bgSecondary}"
      stroke="${S.cardinal}" stroke-width="${S.stroke}" />
      <text x="${xSum}" y="${ySum + 1}" text-anchor="middle"
      dominant-baseline="middle" font-family="${S.font}" font-size="15" font-weight="700"
      fill="${S.textPrimary}">sum</text>`;
    content += `<line x1="${xSum + 22}" y1="${ySum}" x2="${xOut - 8}" y2="${ySum}"
      stroke="${S.teal}" stroke-width="${S.stroke}" marker-end="url(#${markerId})" />`;
    content += `<text x="${xOut - 4}" y="${ySum - 8}" text-anchor="end"
      font-family="${S.font}" font-size="12" font-weight="700" fill="${S.textPrimary}">
      u(t)
    </text>`;

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-pid-terms-diagram" role="img"
      aria-label="${esc(opts.title || 'PID term decomposition diagram')}"
      style="width:100%;max-width:${Math.min(w, 900)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createDampingResponseDiagram(opts)
  // Step responses for underdamped, critically damped, overdamped cases.
  // ============================================================
  function createDampingResponseDiagram(opts = {}) {
    const w = opts.width || 640;
    const h = opts.height || 320;
    const plotL = 64;
    const plotR = w - S.pad;
    const plotT = opts.title ? 42 : S.pad;
    const plotB = h - 48;
    const plotW = plotR - plotL;
    const plotH = plotB - plotT;
    const markerId = 'damp-arrow-' + Math.random().toString(36).substr(2, 6);

    function xMap(t) { return plotL + (t / 1.2) * plotW; }
    function yMap(v) { return plotB - v * plotH; }

    function under(t) {
      return 1 - Math.exp(-4.0 * t) * (Math.cos(10.0 * t) + 0.35 * Math.sin(10.0 * t));
    }
    function critical(t) {
      return 1 - Math.exp(-6.0 * t) * (1 + 6.0 * t);
    }
    function over(t) {
      return 1 - 0.55 * Math.exp(-2.0 * t) - 0.45 * Math.exp(-0.8 * t);
    }

    function curvePath(fn) {
      const samples = 220;
      let d = '';
      for (let i = 0; i <= samples; i++) {
        const t = (1.2 * i) / samples;
        const x = xMap(t);
        const y = yMap(fn(t));
        d += i === 0 ? `M${x},${y}` : ` L${x},${y}`;
      }
      return d;
    }

    let content = `<defs>${arrowMarker(markerId, S.textMuted)}</defs>`;

    if (opts.title) {
      content += `<text x="${w / 2}" y="24" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    // Grid.
    for (let i = 0; i <= 6; i++) {
      const gx = plotL + (plotW / 6) * i;
      content += `<line x1="${gx}" y1="${plotT}" x2="${gx}" y2="${plotB}"
        stroke="${S.borderLight}" stroke-width="1" stroke-dasharray="3 3" />`;
    }
    for (let i = 0; i <= 5; i++) {
      const gy = plotT + (plotH / 5) * i;
      content += `<line x1="${plotL}" y1="${gy}" x2="${plotR}" y2="${gy}"
        stroke="${S.borderLight}" stroke-width="1" stroke-dasharray="3 3" />`;
    }

    // Axes.
    content += `<line x1="${plotL}" y1="${plotT}" x2="${plotL}" y2="${plotB}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" marker-end="url(#${markerId})" />`;
    content += `<line x1="${plotL}" y1="${plotB}" x2="${plotR}" y2="${plotB}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" marker-end="url(#${markerId})" />`;

    // Setpoint line y=1.
    const ySet = yMap(1.0);
    content += `<line x1="${plotL}" y1="${ySet}" x2="${plotR}" y2="${ySet}"
      stroke="${S.gold}" stroke-width="1.5" stroke-dasharray="6 4" />`;
    content += `<text x="${plotR - 4}" y="${ySet - 6}" text-anchor="end"
      font-family="${S.font}" font-size="10" fill="${S.gold}" font-weight="700">setpoint</text>`;

    // Curves.
    const cUnder = S.cardinal;
    const cCrit = '#059669';
    const cOver = '#2563EB';
    content += `<path d="${curvePath(under)}" fill="none" stroke="${cUnder}" stroke-width="${S.stroke}" />`;
    content += `<path d="${curvePath(critical)}" fill="none" stroke="${cCrit}" stroke-width="${S.stroke}" />`;
    content += `<path d="${curvePath(over)}" fill="none" stroke="${cOver}" stroke-width="${S.stroke}" />`;

    // Axis labels.
    content += `<text x="${plotL + plotW / 2}" y="${h - 8}" text-anchor="middle"
      font-family="${S.font}" font-size="11" fill="${S.textMuted}">Time</text>`;
    content += `<text x="14" y="${plotT + plotH / 2}" text-anchor="middle"
      font-family="${S.font}" font-size="11" fill="${S.textMuted}"
      transform="rotate(-90,14,${plotT + plotH / 2})">Normalized output</text>`;

    // Legend.
    const legendY = plotT + 10;
    const legendItems = [
      { label: 'Underdamped', c: cUnder, x: plotL + 10 },
      { label: 'Critically damped', c: cCrit, x: plotL + 160 },
      { label: 'Overdamped', c: cOver, x: plotL + 350 }
    ];
    legendItems.forEach(item => {
      content += `<rect x="${item.x}" y="${legendY}" width="14" height="4" rx="2" fill="${item.c}" />`;
      content += `<text x="${item.x + 20}" y="${legendY + 5}" font-family="${S.font}"
        font-size="10" fill="${S.textPrimary}">${esc(item.label)}</text>`;
    });

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-damping-response-diagram" role="img"
      aria-label="${esc(opts.title || 'Damping response comparison diagram')}"
      style="width:100%;max-width:${Math.min(w, 800)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createConstellationDiagram(points, opts)
  // points: [{ i, q, label?, color? }]
  // Draws modulation constellation plots (I/Q diagram).
  // ============================================================
  function createConstellationDiagram(points, opts = {}) {
    const w = opts.width || 400;
    const h = opts.height || 400;
    const plotPad = 50;
    const plotSize = Math.min(w, h) - plotPad * 2;
    const cx = w / 2;
    const cy = h / 2;
    const range = 3;                        // axis range: -3 to +3
    const scale = plotSize / (2 * range);   // pixels per unit
    const markerId = 'const-arrow-' + Math.random().toString(36).substr(2, 6);

    let content = `<defs>${arrowMarker(markerId, S.textMuted)}</defs>`;

    // Title
    if (opts.title) {
      content += `<text x="${cx}" y="22" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    // Grid dots at integer intersections
    for (let gi = -range; gi <= range; gi++) {
      for (let gq = -range; gq <= range; gq++) {
        if (gi === 0 && gq === 0) continue;
        content += `<circle cx="${cx + gi * scale}" cy="${cy - gq * scale}" r="1.5"
          fill="${S.borderLight}" />`;
      }
    }

    // Crosshair axes (I horizontal, Q vertical)
    content += `<line x1="${cx - range * scale - 10}" y1="${cy}" x2="${cx + range * scale + 10}" y2="${cy}"
      stroke="${S.textMuted}" stroke-width="1" marker-end="url(#${markerId})" />`;
    content += `<line x1="${cx}" y1="${cy + range * scale + 10}" x2="${cx}" y2="${cy - range * scale - 10}"
      stroke="${S.textMuted}" stroke-width="1" marker-end="url(#${markerId})" />`;

    // Axis labels
    content += `<text x="${cx + range * scale + 16}" y="${cy + 4}" font-family="${S.font}"
      font-size="12" font-weight="600" fill="${S.textMuted}">I</text>`;
    content += `<text x="${cx + 4}" y="${cy - range * scale - 14}" font-family="${S.font}"
      font-size="12" font-weight="600" fill="${S.textMuted}">Q</text>`;

    // Constellation points
    points.forEach((pt, pi) => {
      const px = cx + pt.i * scale;
      const py = cy - pt.q * scale;
      const fill = pt.color || color(pi);
      content += `<circle cx="${px}" cy="${py}" r="8" fill="${fill}" stroke="white"
        stroke-width="2" />`;
      if (pt.label) {
        content += `<text x="${px}" y="${py - 14}" text-anchor="middle"
          font-family="${S.font}" font-size="10" font-weight="500"
          fill="${S.textPrimary}">${esc(pt.label)}</text>`;
      }
    });

    // Modulation label in top-right
    if (opts.modulation) {
      content += `<text x="${w - S.pad}" y="${plotPad - 8}" text-anchor="end"
        font-family="${S.font}" font-size="12" font-weight="600"
        fill="${S.gold}">${esc(opts.modulation)}</text>`;
    }

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-constellation-diagram" role="img"
      aria-label="${esc(opts.title || 'Constellation diagram')}"
      style="width:100%;max-width:${Math.min(w, 500)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createArchitectureTierDiagram(tiers, opts)
  // tiers: [{ label, items: [string], color? }] — top tier first
  // Stacked horizontal bands for cloud/edge/fog architecture.
  // ============================================================
  function createArchitectureTierDiagram(tiers, opts = {}) {
    const w = opts.width || 620;
    const tierH = opts.tierHeight || 80;
    const gap = opts.gap || 24;
    const itemBoxW = 100;
    const itemBoxH = 28;
    const titleH = opts.title ? 34 : 0;
    const totalH = titleH + tiers.length * tierH + (tiers.length - 1) * gap + S.pad * 2;
    const bandL = S.pad;
    const bandW = w - S.pad * 2;
    const markerId = 'tier-arrow-' + Math.random().toString(36).substr(2, 6);

    let content = `<defs>${arrowMarker(markerId, S.textMuted)}</defs>`;

    // Title
    if (opts.title) {
      content += `<text x="${w / 2}" y="24" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    tiers.forEach((tier, ti) => {
      const y = titleH + S.pad + ti * (tierH + gap);
      const fill = tier.color || color(ti);

      // Tier band (rounded rect)
      content += `<rect x="${bandL}" y="${y}" width="${bandW}" height="${tierH}"
        rx="${S.radius}" fill="${fill}" opacity="0.12" stroke="${fill}"
        stroke-width="${S.stroke}" />`;

      // Tier label on the left
      content += `<text x="${bandL + 14}" y="${y + 18}" font-family="${S.font}"
        font-size="12" font-weight="700" fill="${fill}">${esc(tier.label)}</text>`;

      // Item boxes inside the tier, evenly distributed
      const items = tier.items || [];
      const totalItemW = items.length * itemBoxW + (items.length - 1) * 12;
      const startX = bandL + (bandW - totalItemW) / 2;
      const itemY = y + tierH - itemBoxH - 10;
      items.forEach((item, ii) => {
        const ix = startX + ii * (itemBoxW + 12);
        content += `<rect x="${ix}" y="${itemY}" width="${itemBoxW}" height="${itemBoxH}"
          rx="6" fill="${fill}" stroke="none" />`;
        content += `<text x="${ix + itemBoxW / 2}" y="${itemY + itemBoxH / 2 + 1}"
          text-anchor="middle" dominant-baseline="middle" fill="white"
          font-family="${S.font}" font-size="${Math.min(11, itemBoxW / (item.length * 0.65))}" font-weight="500">
          ${esc(item)}
        </text>`;
      });

      // Down-arrow to next tier
      if (ti < tiers.length - 1) {
        const ax = w / 2;
        const ay1 = y + tierH + 4;
        const ay2 = ay1 + gap - 8;
        content += `<line x1="${ax}" y1="${ay1}" x2="${ax}" y2="${ay2}"
          stroke="${S.textMuted}" stroke-width="${S.stroke}"
          marker-end="url(#${markerId})" stroke-linecap="round" />`;
      }
    });

    return `<svg viewBox="0 0 ${w} ${totalH}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-architecture-tier-diagram" role="img"
      aria-label="${esc(opts.title || 'Architecture tier diagram')}"
      style="width:100%;max-width:${Math.min(w, 800)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createScatterPlotDiagram(points, classes, opts)
  // points: [{ x, y, cls }], classes: [{ label, color? }]
  // 2D scatter plot with optional decision boundary.
  // ============================================================
  function createScatterPlotDiagram(points, classes, opts = {}) {
    const w = opts.width || 480;
    const h = opts.height || 400;
    const plotL = 60;
    const plotR = w - 30;
    const plotT = opts.title ? 44 : S.pad;
    const plotB = h - 50;
    const plotW = plotR - plotL;
    const plotH = plotB - plotT;

    // Determine data range
    const xRange = opts.xRange || [
      Math.min(...points.map(p => p.x)),
      Math.max(...points.map(p => p.x))
    ];
    const yRange = opts.yRange || [
      Math.min(...points.map(p => p.y)),
      Math.max(...points.map(p => p.y))
    ];
    const xSpan = xRange[1] - xRange[0] || 1;
    const ySpan = yRange[1] - yRange[0] || 1;

    // Map data to pixel coordinates
    function px(v) { return plotL + ((v - xRange[0]) / xSpan) * plotW; }
    function py(v) { return plotB - ((v - yRange[0]) / ySpan) * plotH; }

    let content = '';

    // Title
    if (opts.title) {
      content += `<text x="${w / 2}" y="26" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    // Grid lines (5 divisions each axis)
    for (let i = 0; i <= 5; i++) {
      const gx = plotL + (plotW / 5) * i;
      const gy = plotT + (plotH / 5) * i;
      content += `<line x1="${gx}" y1="${plotT}" x2="${gx}" y2="${plotB}"
        stroke="${S.borderLight}" stroke-width="1" stroke-dasharray="3 3" />`;
      content += `<line x1="${plotL}" y1="${gy}" x2="${plotR}" y2="${gy}"
        stroke="${S.borderLight}" stroke-width="1" stroke-dasharray="3 3" />`;
      // Axis tick labels
      const xVal = (xRange[0] + (xSpan / 5) * i).toFixed(1);
      const yVal = (yRange[1] - (ySpan / 5) * i).toFixed(1);
      content += `<text x="${gx}" y="${plotB + 16}" text-anchor="middle"
        font-family="${S.font}" font-size="9" fill="${S.textMuted}">${xVal}</text>`;
      content += `<text x="${plotL - 8}" y="${gy + 4}" text-anchor="end"
        font-family="${S.font}" font-size="9" fill="${S.textMuted}">${yVal}</text>`;
    }

    // Axes
    content += `<line x1="${plotL}" y1="${plotT}" x2="${plotL}" y2="${plotB}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" />`;
    content += `<line x1="${plotL}" y1="${plotB}" x2="${plotR}" y2="${plotB}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" />`;

    // Axis labels
    if (opts.xLabel) {
      content += `<text x="${plotL + plotW / 2}" y="${h - 8}" text-anchor="middle"
        font-family="${S.font}" font-size="11" fill="${S.textMuted}">${esc(opts.xLabel)}</text>`;
    }
    if (opts.yLabel) {
      content += `<text x="14" y="${plotT + plotH / 2}" text-anchor="middle"
        font-family="${S.font}" font-size="11" fill="${S.textMuted}"
        transform="rotate(-90,14,${plotT + plotH / 2})">${esc(opts.yLabel)}</text>`;
    }

    // Data points
    points.forEach(pt => {
      const cls = classes[pt.cls] || classes[0];
      const fill = cls.color || color(pt.cls);
      content += `<circle cx="${px(pt.x)}" cy="${py(pt.y)}" r="6"
        fill="${fill}" stroke="white" stroke-width="1.5" opacity="0.85" />`;
    });

    // Legend
    classes.forEach((cls, ci) => {
      const lx = plotL + 8 + ci * 100;
      const ly = plotT - 10;
      const fill = cls.color || color(ci);
      content += `<circle cx="${lx}" cy="${ly}" r="5" fill="${fill}" />`;
      content += `<text x="${lx + 10}" y="${ly + 4}" font-family="${S.font}"
        font-size="10" fill="${S.textPrimary}">${esc(cls.label)}</text>`;
    });

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-scatter-plot-diagram" role="img"
      aria-label="${esc(opts.title || 'Scatter plot diagram')}"
      style="width:100%;max-width:${Math.min(w, 600)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createEncryptionFlowDiagram(steps, opts)
  // steps: [{ label, type: 'data'|'process'|'key', description? }]
  // Security/encryption flow with specialized shapes.
  // ============================================================
  function createEncryptionFlowDiagram(steps, opts = {}) {
    const dir = opts.direction || 'horizontal';
    const boxW = 120;
    const boxH = 50;
    const arrowLen = 44;
    const titleH = opts.title ? 34 : 0;
    const markerId = 'enc-arrow-' + Math.random().toString(36).substr(2, 6);
    const filterId = 'enc-shadow-' + Math.random().toString(36).substr(2, 6);

    let w, h;
    if (dir === 'horizontal') {
      w = S.pad * 2 + steps.length * boxW + (steps.length - 1) * arrowLen;
      h = titleH + boxH + S.pad * 2 + 16;
    } else {
      w = boxW + S.pad * 2 + 40;
      h = titleH + S.pad * 2 + steps.length * boxH + (steps.length - 1) * arrowLen;
    }

    let content = `<defs>${arrowMarker(markerId, S.textMuted)}${shadowFilter(filterId)}</defs>`;

    // Title
    if (opts.title) {
      content += `<text x="${w / 2}" y="24" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    // Shape colors by type: data=teal, process=cardinal, key=gold
    function shapeFill(type) {
      if (type === 'data') return S.teal;
      if (type === 'process') return S.cardinal;
      if (type === 'key') return S.gold;
      return S.teal;
    }

    steps.forEach((step, i) => {
      let sx, sy;
      if (dir === 'horizontal') {
        sx = S.pad + i * (boxW + arrowLen);
        sy = titleH + S.pad + 8;
      } else {
        sx = S.pad + 20;
        sy = titleH + S.pad + i * (boxH + arrowLen);
      }

      const fill = shapeFill(step.type);
      const cx = sx + boxW / 2;
      const cy = sy + boxH / 2;

      // Draw shape based on type
      let shape = '';
      if (step.type === 'key') {
        // Diamond
        shape = `<polygon points="${cx},${sy} ${sx + boxW},${cy} ${cx},${sy + boxH} ${sx},${cy}"
          fill="${fill}" stroke="none" filter="url(#${filterId})" />`;
      } else if (step.type === 'process') {
        // Hexagon
        const inset = 14;
        shape = `<polygon points="${sx + inset},${sy} ${sx + boxW - inset},${sy} ${sx + boxW},${cy} ${sx + boxW - inset},${sy + boxH} ${sx + inset},${sy + boxH} ${sx},${cy}"
          fill="${fill}" stroke="none" filter="url(#${filterId})" />`;
      } else {
        // Rounded rectangle (data)
        shape = `<rect x="${sx}" y="${sy}" width="${boxW}" height="${boxH}"
          rx="${S.radius * 2}" fill="${fill}" stroke="none" filter="url(#${filterId})" />`;
      }
      content += shape;

      // Label (use smaller font for long labels)
      const fs = Math.min(S.fontSize, boxW / (step.label.length * 0.7));
      content += `<text x="${cx}" y="${cy + 1}" text-anchor="middle"
        dominant-baseline="middle" fill="white"
        font-family="${S.font}" font-size="${fs}" font-weight="600">
        ${esc(step.label)}
      </text>`;

      // Description tooltip
      if (step.description) {
        content += `<title>${esc(step.description)}</title>`;
      }

      // Arrow to next step
      if (i < steps.length - 1) {
        if (dir === 'horizontal') {
          const ax1 = sx + boxW + 4;
          const ax2 = ax1 + arrowLen - 8;
          const ay = cy;
          content += `<line x1="${ax1}" y1="${ay}" x2="${ax2}" y2="${ay}"
            stroke="${S.textMuted}" stroke-width="${S.stroke}"
            marker-end="url(#${markerId})" stroke-linecap="round" />`;
        } else {
          const ax = cx;
          const ay1 = sy + boxH + 4;
          const ay2 = ay1 + arrowLen - 8;
          content += `<line x1="${ax}" y1="${ay1}" x2="${ax}" y2="${ay2}"
            stroke="${S.textMuted}" stroke-width="${S.stroke}"
            marker-end="url(#${markerId})" stroke-linecap="round" />`;
        }
      }
    });

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-encryption-flow-diagram" role="img"
      aria-label="${esc(opts.title || 'Encryption flow diagram')}"
      style="width:100%;max-width:${Math.min(w, 900)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createBarChartDiagram(data, opts)
  // data: [{ label, value, color? }]
  // Simple bar chart for spectrum, metrics, comparisons.
  // ============================================================
  function createBarChartDiagram(data, opts = {}) {
    const w = opts.width || 520;
    const h = opts.height || 320;
    const plotL = 60;
    const plotR = w - S.pad;
    const plotT = opts.title ? 44 : S.pad;
    const plotB = h - 56;                   // room for rotated labels
    const plotW = plotR - plotL;
    const plotH = plotB - plotT;
    const maxVal = opts.maxValue || Math.max(...data.map(d => d.value));
    const barGap = 8;
    const barW = Math.max(12, (plotW - (data.length + 1) * barGap) / data.length);

    let content = '';

    // Title
    if (opts.title) {
      content += `<text x="${w / 2}" y="26" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    // Y-axis with scale marks (5 ticks)
    content += `<line x1="${plotL}" y1="${plotT}" x2="${plotL}" y2="${plotB}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" />`;
    content += `<line x1="${plotL}" y1="${plotB}" x2="${plotR}" y2="${plotB}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" />`;
    for (let i = 0; i <= 5; i++) {
      const gy = plotB - (plotH / 5) * i;
      const val = ((maxVal / 5) * i).toFixed(maxVal >= 10 ? 0 : 1);
      content += `<line x1="${plotL - 4}" y1="${gy}" x2="${plotR}" y2="${gy}"
        stroke="${S.borderLight}" stroke-width="1" stroke-dasharray="3 3" />`;
      content += `<text x="${plotL - 8}" y="${gy + 4}" text-anchor="end"
        font-family="${S.font}" font-size="9" fill="${S.textMuted}">${val}</text>`;
    }

    // Y-axis label
    if (opts.yLabel) {
      content += `<text x="14" y="${plotT + plotH / 2}" text-anchor="middle"
        font-family="${S.font}" font-size="11" fill="${S.textMuted}"
        transform="rotate(-90,14,${plotT + plotH / 2})">${esc(opts.yLabel)}</text>`;
    }

    // Bars
    data.forEach((d, i) => {
      const bx = plotL + barGap + i * (barW + barGap);
      const barH = (d.value / maxVal) * plotH;
      const by = plotB - barH;
      const fill = d.color || color(i);

      // Bar with rounded top corners (clip via path)
      const r = Math.min(4, barW / 2);
      content += `<path d="M${bx},${plotB} L${bx},${by + r} Q${bx},${by} ${bx + r},${by}
        L${bx + barW - r},${by} Q${bx + barW},${by} ${bx + barW},${by + r}
        L${bx + barW},${plotB} Z" fill="${fill}" />`;

      // Value label above bar
      if (opts.showValues !== false) {
        content += `<text x="${bx + barW / 2}" y="${by - 6}" text-anchor="middle"
          font-family="${S.font}" font-size="10" font-weight="600"
          fill="${S.textPrimary}">${d.value}</text>`;
      }

      // X-axis label (rotated -45 degrees for long labels)
      const lx = bx + barW / 2;
      const ly = plotB + 14;
      content += `<text x="${lx}" y="${ly}" text-anchor="start"
        font-family="${S.font}" font-size="10" fill="${S.textPrimary}"
        transform="rotate(-40,${lx},${ly})">${esc(d.label)}</text>`;
    });

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-bar-chart-diagram" role="img"
      aria-label="${esc(opts.title || 'Bar chart diagram')}"
      style="width:100%;max-width:${Math.min(w, 700)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createStateDiagram(states, transitions, opts)
  // states: [{ label, x, y, initial?, accepting?, color? }]
  //   x, y as percentage (0-100) of diagram area
  // transitions: [{ from, to, label? }] — indices into states
  // State machine / finite automaton visualization.
  // ============================================================
  function createStateDiagram(states, transitions, opts = {}) {
    const w = opts.width || 560;
    const h = opts.height || 360;
    const titleH = opts.title ? 34 : 0;
    const plotT = titleH + S.pad;
    const plotB = h - S.pad;
    const plotL = S.pad + 30;
    const plotR = w - S.pad - 30;
    const plotW = plotR - plotL;
    const plotH = plotB - plotT;
    const stateR = 30;
    const markerId = 'state-arrow-' + Math.random().toString(36).substr(2, 6);

    let content = `<defs>${arrowMarker(markerId, S.cardinal)}</defs>`;

    // Title
    if (opts.title) {
      content += `<text x="${w / 2}" y="24" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    // Calculate pixel positions for states
    const statePos = states.map(s => ({
      px: plotL + (s.x / 100) * plotW,
      py: plotT + (s.y / 100) * plotH,
    }));

    // Transitions (draw before states so states are on top)
    transitions.forEach(tr => {
      const from = statePos[tr.from];
      const to = statePos[tr.to];

      if (tr.from === tr.to) {
        // Self-loop: draw arc above the state
        const sx = from.px;
        const sy = from.py - stateR;
        const loopR = 20;
        content += `<path d="M${sx - 10},${sy} A${loopR},${loopR} 0 1,1 ${sx + 10},${sy}"
          fill="none" stroke="${S.cardinal}" stroke-width="${S.stroke}"
          marker-end="url(#${markerId})" />`;
        if (tr.label) {
          content += `<text x="${sx}" y="${sy - loopR - 8}" text-anchor="middle"
            font-family="${S.font}" font-size="10" font-weight="500"
            fill="${S.textPrimary}">${esc(tr.label)}</text>`;
        }
      } else {
        // Straight or slightly curved arrow between states
        const dx = to.px - from.px;
        const dy = to.py - from.py;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const ux = dx / dist;
        const uy = dy / dist;

        // Start/end offset by state radius
        const x1 = from.px + ux * (stateR + 2);
        const y1 = from.py + uy * (stateR + 2);
        const x2 = to.px - ux * (stateR + S.arrowSize + 2);
        const y2 = to.py - uy * (stateR + S.arrowSize + 2);

        // Check for reverse transition (to add curve)
        const hasReverse = transitions.some(t => t.from === tr.to && t.to === tr.from);
        if (hasReverse) {
          // Curved path — perpendicular offset
          const perpX = -uy * 20;
          const perpY = ux * 20;
          const cpx = (x1 + x2) / 2 + perpX;
          const cpy = (y1 + y2) / 2 + perpY;
          content += `<path d="M${x1},${y1} Q${cpx},${cpy} ${x2},${y2}"
            fill="none" stroke="${S.cardinal}" stroke-width="${S.stroke}"
            marker-end="url(#${markerId})" />`;
          if (tr.label) {
            const labelX = (x1 + 2 * cpx + x2) / 4;
            const labelY = (y1 + 2 * cpy + y2) / 4 - 6;
            content += `<text x="${labelX}" y="${labelY}" text-anchor="middle"
              font-family="${S.font}" font-size="10" font-weight="500"
              fill="${S.textPrimary}">${esc(tr.label)}</text>`;
          }
        } else {
          content += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
            stroke="${S.cardinal}" stroke-width="${S.stroke}"
            marker-end="url(#${markerId})" stroke-linecap="round" />`;
          if (tr.label) {
            const labelX = (x1 + x2) / 2 - uy * 12;
            const labelY = (y1 + y2) / 2 + ux * 12 - 4;
            content += `<text x="${labelX}" y="${labelY}" text-anchor="middle"
              font-family="${S.font}" font-size="10" font-weight="500"
              fill="${S.textPrimary}">${esc(tr.label)}</text>`;
          }
        }
      }
    });

    // States (circles)
    states.forEach((s, si) => {
      const pos = statePos[si];
      const fill = s.color || color(si);

      // Accepting state: double circle
      if (s.accepting) {
        content += `<circle cx="${pos.px}" cy="${pos.py}" r="${stateR + 5}"
          fill="none" stroke="${fill}" stroke-width="${S.stroke}" />`;
      }

      content += `<circle cx="${pos.px}" cy="${pos.py}" r="${stateR}"
        fill="${fill}" stroke="none" />`;

      // State label
      const fs = Math.min(S.fontSize, stateR * 2 / (s.label.length * 0.65));
      content += `<text x="${pos.px}" y="${pos.py + 1}" text-anchor="middle"
        dominant-baseline="middle" fill="white"
        font-family="${S.font}" font-size="${fs}" font-weight="600">
        ${esc(s.label)}
      </text>`;

      // Initial state: small arrow pointing in from the left
      if (s.initial) {
        content += `<line x1="${pos.px - stateR - 24}" y1="${pos.py}"
          x2="${pos.px - stateR - 4}" y2="${pos.py}"
          stroke="${S.cardinal}" stroke-width="${S.stroke}"
          marker-end="url(#${markerId})" stroke-linecap="round" />`;
      }
    });

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-state-diagram" role="img"
      aria-label="${esc(opts.title || 'State diagram')}"
      style="width:100%;max-width:${Math.min(w, 700)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createPinoutDiagram(pins, opts)
  // pins: { left: [{ label, type? }], right: [{ label, type? }] }
  //   type: 'power'|'ground'|'gpio'|'data'|'other'
  // IC / board pin layout diagram.
  // ============================================================
  function createPinoutDiagram(pins, opts = {}) {
    const maxPins = Math.max(pins.left.length, pins.right.length);
    const pinH = 26;
    const pinW = 50;
    const pinLabelW = 80;
    const chipW = 120;
    const chipPad = 20;
    const titleH = opts.title ? 36 : 0;
    const w = opts.width || (pinW + pinLabelW + chipW + pinLabelW + pinW + S.pad * 2);
    const h = opts.height || (titleH + chipPad * 2 + maxPins * pinH + S.pad * 2);

    // Pin type colors
    function pinColor(type) {
      if (type === 'power') return '#DC2626';
      if (type === 'ground') return '#374151';
      if (type === 'gpio') return S.teal;
      if (type === 'data') return '#2563EB';
      return '#9CA3AF';
    }

    const chipL = S.pad + pinW + pinLabelW;
    const chipR = chipL + chipW;
    const chipT = titleH + S.pad + chipPad;
    const chipB = chipT + maxPins * pinH;
    const chipMidX = chipL + chipW / 2;

    let content = '';

    // Title
    if (opts.title) {
      content += `<text x="${w / 2}" y="26" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    // Chip body
    content += `<rect x="${chipL}" y="${chipT}" width="${chipW}" height="${chipB - chipT}"
      rx="${S.radius}" fill="${S.bgSecondary}" stroke="${S.textMuted}"
      stroke-width="${S.stroke}" />`;

    // Notch at top of chip (half-circle)
    content += `<path d="M${chipMidX - 10},${chipT} A10,10 0 0,1 ${chipMidX + 10},${chipT}"
      fill="${S.bgPrimary}" stroke="${S.textMuted}" stroke-width="1" />`;

    // Chip label
    if (opts.chipLabel) {
      const chipCY = chipT + (chipB - chipT) / 2;
      content += `<text x="${chipMidX}" y="${chipCY}" text-anchor="middle"
        dominant-baseline="middle" font-family="${S.font}" font-size="13"
        font-weight="700" fill="${S.textPrimary}">${esc(opts.chipLabel)}</text>`;
    }

    // Left pins
    pins.left.forEach((pin, i) => {
      const py = chipT + i * pinH + pinH / 2;
      const pinNum = i + 1;
      const fill = pinColor(pin.type);

      // Pin stub extending from chip left edge
      content += `<rect x="${chipL - pinW}" y="${py - 5}" width="${pinW}" height="10"
        fill="${fill}" rx="2" />`;
      // Pin number inside stub
      content += `<text x="${chipL - pinW / 2}" y="${py + 1}" text-anchor="middle"
        dominant-baseline="middle" font-family="${S.font}" font-size="9"
        font-weight="600" fill="white">${pinNum}</text>`;
      // Pin label to the left of the stub
      content += `<text x="${chipL - pinW - 6}" y="${py + 1}" text-anchor="end"
        dominant-baseline="middle" font-family="${S.font}" font-size="10"
        fill="${S.textPrimary}">${esc(pin.label)}</text>`;
    });

    // Right pins (numbered continuing from left, bottom-up for DIP convention)
    pins.right.forEach((pin, i) => {
      const py = chipT + i * pinH + pinH / 2;
      const pinNum = pins.left.length + pins.right.length - i;
      const fill = pinColor(pin.type);

      // Pin stub extending from chip right edge
      content += `<rect x="${chipR}" y="${py - 5}" width="${pinW}" height="10"
        fill="${fill}" rx="2" />`;
      // Pin number inside stub
      content += `<text x="${chipR + pinW / 2}" y="${py + 1}" text-anchor="middle"
        dominant-baseline="middle" font-family="${S.font}" font-size="9"
        font-weight="600" fill="white">${pinNum}</text>`;
      // Pin label to the right of the stub
      content += `<text x="${chipR + pinW + 6}" y="${py + 1}" text-anchor="start"
        dominant-baseline="middle" font-family="${S.font}" font-size="10"
        fill="${S.textPrimary}">${esc(pin.label)}</text>`;
    });

    // Legend for pin types
    const types = ['power', 'ground', 'gpio', 'data', 'other'];
    const typeLabels = ['Power', 'Ground', 'GPIO', 'Data', 'Other'];
    const legendY = chipB + 18;
    types.forEach((t, ti) => {
      const lx = S.pad + ti * 80;
      content += `<rect x="${lx}" y="${legendY}" width="10" height="10" rx="2"
        fill="${pinColor(t)}" />`;
      content += `<text x="${lx + 14}" y="${legendY + 9}" font-family="${S.font}"
        font-size="9" fill="${S.textMuted}">${typeLabels[ti]}</text>`;
    });

    const totalH = legendY + 28;

    return `<svg viewBox="0 0 ${w} ${totalH}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-pinout-diagram" role="img"
      aria-label="${esc(opts.title || 'Pinout diagram')}"
      style="width:100%;max-width:${Math.min(w, 600)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // createHeftSchedulingDiagram(opts)
  // Combined HEFT visualization:
  // 1) Task DAG with instruction counts + upward ranks
  // 2) Compute network used for communication costs
  // 3) Processor assignment timeline (EST/EFT result)
  // ============================================================
  function createHeftSchedulingDiagram(opts = {}) {
    const w = opts.width || 760;
    const h = opts.height || 560;
    const titleH = opts.title ? 34 : 0;
    const panelX = S.pad;
    const panelW = w - S.pad * 2;
    const dagY = titleH + S.pad;
    const dagH = 188;
    const netY = dagY + dagH + 12;
    const netH = 124;
    const timelineY = netY + netH + 12;
    const timelineH = h - timelineY - S.pad;
    const markerId = 'heft-arrow-' + Math.random().toString(36).substr(2, 6);

    const tasks = [
      { id: 'A', instr: '5M instr', rank: 19.0, x: 0.18, y: 0.52, color: S.cardinal },
      { id: 'B', instr: '20M instr', rank: 14.3, x: 0.47, y: 0.27, color: S.teal },
      { id: 'C', instr: '10M instr', rank: 8.2, x: 0.47, y: 0.77, color: S.gold },
      { id: 'D', instr: '5M instr', rank: 2.7, x: 0.76, y: 0.52, color: '#7C3AED' },
    ];
    const edges = [
      { from: 'A', to: 'B', label: '2.0 MB' },
      { from: 'A', to: 'C', label: '0.5 MB' },
      { from: 'B', to: 'D', label: '1.0 MB' },
      { from: 'C', to: 'D', label: '0.2 MB' },
    ];
    const processors = ['Edge Device', 'Cloud CPU', 'Cloud GPU'];
    const schedule = [
      { task: 'A', processor: 0, start: 0, end: 5 },
      { task: 'B', processor: 2, start: 6, end: 10 },
      { task: 'C', processor: 1, start: 6, end: 10 },
      { task: 'D', processor: 2, start: 11, end: 12 },
    ];
    const maxTime = opts.maxTime || 12;

    function taskById(id) {
      return tasks.find(t => t.id === id);
    }
    function tx(frac) {
      return panelX + frac * panelW;
    }
    function ty(frac) {
      return dagY + frac * dagH;
    }
    function timelineX(time, axisL, axisW) {
      return axisL + (time / maxTime) * axisW;
    }

    let content = `<defs>${arrowMarker(markerId, S.textMuted)}${shadowFilter('heft-shadow')}</defs>`;

    if (opts.title) {
      content += `<text x="${w / 2}" y="24" text-anchor="middle"
        font-family="${S.font}" font-size="15" font-weight="700"
        fill="${S.textPrimary}">${esc(opts.title)}</text>`;
    }

    // Panel 1: DAG and upward ranks.
    content += `<rect x="${panelX}" y="${dagY}" width="${panelW}" height="${dagH}"
      rx="${S.radius}" fill="${S.bgSecondary}" stroke="${S.borderLight}" stroke-width="1" />`;
    content += `<text x="${panelX + 12}" y="${dagY + 18}"
      font-family="${S.font}" font-size="12" font-weight="700"
      fill="${S.textPrimary}">Task DAG (data edges) + Upward Ranks</text>`;

    const taskW = 118;
    const taskH = 52;

    edges.forEach(edge => {
      const a = taskById(edge.from);
      const b = taskById(edge.to);
      const ax = tx(a.x);
      const ay = ty(a.y);
      const bx = tx(b.x);
      const by = ty(b.y);
      const dx = bx - ax;
      const dy = by - ay;
      const dist = Math.max(Math.sqrt(dx * dx + dy * dy), 0.001);
      const ux = dx / dist;
      const uy = dy / dist;

      const startX = ax + ux * (taskW * 0.48);
      const startY = ay + uy * (taskH * 0.42);
      const endX = bx - ux * (taskW * 0.48 + S.arrowSize);
      const endY = by - uy * (taskH * 0.42 + S.arrowSize);

      content += `<line x1="${startX}" y1="${startY}" x2="${endX}" y2="${endY}"
        stroke="${S.textMuted}" stroke-width="${S.stroke}"
        marker-end="url(#${markerId})" stroke-linecap="round" />`;

      const mx = (startX + endX) / 2 - uy * 10;
      const my = (startY + endY) / 2 + ux * 10 - 4;
      content += `<text x="${mx}" y="${my}" text-anchor="middle"
        font-family="${S.font}" font-size="10" fill="${S.textMuted}">${esc(edge.label)}</text>`;
    });

    tasks.forEach(task => {
      const cx = tx(task.x);
      const cy = ty(task.y);
      const x = cx - taskW / 2;
      const y = cy - taskH / 2;

      content += `<g filter="url(#heft-shadow)">
        <rect x="${x}" y="${y}" width="${taskW}" height="${taskH}" rx="${S.radius}"
          fill="${task.color}" stroke="none" />
      </g>`;
      content += `<text x="${cx}" y="${y - 8}" text-anchor="middle"
        font-family="${S.font}" font-size="10" font-weight="600" fill="${S.textMuted}">
        ${esc(task.instr)}
      </text>`;
      content += `<text x="${cx}" y="${y + 21}" text-anchor="middle"
        font-family="${S.font}" font-size="13" font-weight="700" fill="white">Task ${task.id}</text>`;
      content += `<text x="${cx}" y="${y + 38}" text-anchor="middle"
        font-family="${S.font}" font-size="10" font-weight="500" fill="rgba(255,255,255,0.9)">
        rank\u2191 = ${task.rank.toFixed(1)}
      </text>`;
    });

    content += `<text x="${panelX + 12}" y="${dagY + dagH - 10}"
      font-family="${S.font}" font-size="10" fill="${S.textMuted}">
      Higher upward rank means higher scheduling priority in HEFT.
    </text>`;

    // Panel 2: compute network (for communication costs).
    content += `<rect x="${panelX}" y="${netY}" width="${panelW}" height="${netH}"
      rx="${S.radius}" fill="${S.bgSecondary}" stroke="${S.borderLight}" stroke-width="1" />`;
    content += `<text x="${panelX + 12}" y="${netY + 18}"
      font-family="${S.font}" font-size="12" font-weight="700"
      fill="${S.textPrimary}">Compute Network Used in the Worked Example</text>`;

    const nx1 = panelX + 140;
    const nx2 = panelX + panelW / 2;
    const nx3 = panelX + panelW - 140;
    const nyTop = netY + 52;
    const nyBottom = netY + 92;
    const nodeW = 140;
    const nodeH = 30;

    // Links.
    content += `<line x1="${nx1 + nodeW / 2}" y1="${nyTop + nodeH / 2}" x2="${nx2 - nodeW / 2}" y2="${nyTop + nodeH / 2}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" />`;
    content += `<line x1="${nx2 + nodeW / 2}" y1="${nyTop + nodeH / 2}" x2="${nx3 - nodeW / 2}" y2="${nyTop + nodeH / 2}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" />`;
    content += `<line x1="${nx2}" y1="${nyTop + nodeH / 2 + 2}" x2="${nx2}" y2="${nyBottom - nodeH / 2 - 2}"
      stroke="${S.textMuted}" stroke-width="${S.stroke}" />`;

    content += `<text x="${(nx1 + nx2) / 2}" y="${nyTop + 11}" text-anchor="middle"
      font-family="${S.font}" font-size="10" fill="${S.textMuted}">2.0 MB/s</text>`;
    content += `<text x="${(nx2 + nx3) / 2}" y="${nyTop + 11}" text-anchor="middle"
      font-family="${S.font}" font-size="10" fill="${S.textMuted}">0.2 MB/s</text>`;
    content += `<text x="${nx2 + 8}" y="${(nyTop + nyBottom) / 2 + 4}" text-anchor="start"
      font-family="${S.font}" font-size="10" fill="${S.textMuted}">0.5 MB/s</text>`;

    function node(x, y, fill, title, subtitle) {
      return `<rect x="${x - nodeW / 2}" y="${y - nodeH / 2}" width="${nodeW}" height="${nodeH}"
        rx="${S.radius}" fill="${fill}" />
        <text x="${x}" y="${y - 3}" text-anchor="middle" font-family="${S.font}" font-size="11" font-weight="700" fill="white">${esc(title)}</text>
        <text x="${x}" y="${y + 10}" text-anchor="middle" font-family="${S.font}" font-size="10" fill="rgba(255,255,255,0.9)">${esc(subtitle)}</text>`;
    }

    content += node(nx1, nyTop + nodeH / 2, S.cardinal, 'Edge Device', '1 MIPS');
    content += node(nx2, nyBottom, S.gold, 'Cloud CPU', '2.5 MIPS');
    content += node(nx3, nyTop + nodeH / 2, S.teal, 'Cloud GPU', '5 MIPS');

    // Panel 3: timeline.
    content += `<rect x="${panelX}" y="${timelineY}" width="${panelW}" height="${timelineH}"
      rx="${S.radius}" fill="${S.bgSecondary}" stroke="${S.borderLight}" stroke-width="1" />`;
    content += `<text x="${panelX + 12}" y="${timelineY + 18}"
      font-family="${S.font}" font-size="12" font-weight="700"
      fill="${S.textPrimary}">Processor Assignment Timeline (Earliest Finish Time)</text>`;

    const axisL = panelX + 120;
    const axisR = panelX + panelW - 28;
    const axisW = axisR - axisL;
    const rowTop = timelineY + 50;
    const rowGap = 34;
    const barH = 20;

    processors.forEach((label, i) => {
      const y = rowTop + i * rowGap;
      content += `<text x="${axisL - 12}" y="${y + 4}" text-anchor="end"
        font-family="${S.font}" font-size="11" fill="${S.textPrimary}">${esc(label)}</text>`;
      content += `<line x1="${axisL}" y1="${y}" x2="${axisR}" y2="${y}"
        stroke="${S.borderLight}" stroke-width="1" />`;
    });

    const tickStep = maxTime <= 12 ? 3 : 4;
    for (let t = 0; t <= maxTime; t += tickStep) {
      const x = timelineX(t, axisL, axisW);
      const y1 = rowTop - 16;
      const y2 = rowTop + rowGap * (processors.length - 1) + 14;
      content += `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}"
        stroke="${S.borderLight}" stroke-width="1" stroke-dasharray="3 3" />`;
      content += `<text x="${x}" y="${y2 + 14}" text-anchor="middle"
        font-family="${S.font}" font-size="10" fill="${S.textMuted}">${t}</text>`;
    }
    content += `<text x="${axisR}" y="${rowTop + rowGap * (processors.length - 1) + 28}"
      text-anchor="end" font-family="${S.font}" font-size="10" fill="${S.textMuted}">
      Time (seconds)
    </text>`;

    schedule.forEach(item => {
      const task = taskById(item.task);
      const x = timelineX(item.start, axisL, axisW);
      const x2 = timelineX(item.end, axisL, axisW);
      const y = rowTop + item.processor * rowGap - barH / 2;

      content += `<rect x="${x}" y="${y}" width="${Math.max(2, x2 - x)}" height="${barH}"
        rx="4" fill="${task.color}" stroke="none" />`;
      content += `<text x="${(x + x2) / 2}" y="${y + barH / 2 + 1}" text-anchor="middle"
        dominant-baseline="middle" font-family="${S.font}" font-size="10" font-weight="600"
        fill="white">${item.task}</text>`;
    });

    const makespanX = timelineX(maxTime, axisL, axisW);
    content += `<line x1="${makespanX}" y1="${rowTop - 16}" x2="${makespanX}"
      y2="${rowTop + rowGap * (processors.length - 1) + 14}"
      stroke="${S.cardinal}" stroke-width="${S.stroke}" stroke-dasharray="5 4" />`;
    content += `<text x="${makespanX - 6}" y="${rowTop - 20}" text-anchor="end"
      font-family="${S.font}" font-size="10" font-weight="600" fill="${S.cardinal}">
      Makespan = ${maxTime}
    </text>`;

    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      class="book-diagram book-heft-diagram" role="img"
      aria-label="${esc(opts.title || 'HEFT scheduling diagram')}"
      style="width:100%;max-width:${Math.min(w, 900)}px;display:block;margin:0 auto">
      ${content}
    </svg>`;
  }

  // ============================================================
  // Public API
  // ============================================================
  return {
    createLayerDiagram,
    createTreeDiagram,
    createFlowDiagram,
    createSequenceDiagram,
    createComparisonDiagram,
    createTimelineDiagram,
    createMatrixDiagram,
    createWaveformDiagram,
    createEcgWaveformDiagram,
    createControlLoopBlockDiagram,
    createPidTermsDiagram,
    createDampingResponseDiagram,
    createConstellationDiagram,
    createArchitectureTierDiagram,
    createScatterPlotDiagram,
    createEncryptionFlowDiagram,
    createBarChartDiagram,
    createStateDiagram,
    createPinoutDiagram,
    createHeftSchedulingDiagram,
  };

})();
