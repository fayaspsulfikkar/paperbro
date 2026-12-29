import type {
  ExamRules,
  ModulesSummary,
  PaperEvaluationResult,
  RequiredPaperResult,
  StudentCategory,
  ThemeMode,
} from './types';
import { formatClean, formatRequiredMark } from './precision';
import { getActiveRequirementSentence, getCategoryFullLabel } from './rules';

export interface ExportReportPayload {
  title?: string;
  profile: string;
  category: StudentCategory;
  rules: ExamRules;
  summary: ModulesSummary;
  result: RequiredPaperResult;
  paperEval: PaperEvaluationResult;
  theme: ThemeMode;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function generateReportPngDataUrl(payload: ExportReportPayload): string {
  const { profile, category, rules, result, paperEval, theme } = payload;
  const isDark = theme === 'dark';

  const width = 1080;
  const subjectRows = paperEval.subjects.length;
  const height = Math.max(980, 740 + subjectRows * 50 + 120);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  const bg = isDark ? '#000000' : '#FAFAFA';
  const surface = isDark ? '#0B0B0C' : '#FFFFFF';
  const border = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.09)';
  const fg = isDark ? '#F5F5F5' : '#0A0A0A';
  const muted = isDark ? '#A1A1AA' : '#52525B';
  const accent = '#DC143C';
  const emerald = isDark ? '#34D399' : '#059669';
  const softRed = isDark ? '#F87171' : '#DC2626';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const pad = 72;
  ctx.fillStyle = isDark ? 'rgba(245,245,245,0.35)' : 'rgba(10,10,10,0.28)';
  drawRoundedRect(ctx, pad, pad + 18, 10, 14, 2);
  ctx.fill();
  ctx.fillStyle = isDark ? 'rgba(245,245,245,0.72)' : 'rgba(10,10,10,0.62)';
  drawRoundedRect(ctx, pad + 15, pad + 10, 10, 22, 2);
  ctx.fill();
  ctx.fillStyle = accent;
  drawRoundedRect(ctx, pad + 30, pad, 10, 32, 2);
  ctx.fill();

  ctx.font = '600 28px "Geist Variable", "Geist", Inter, system-ui, sans-serif';
  ctx.fillStyle = fg;
  ctx.fillText('PaperBro', pad + 56, pad + 26);

  ctx.font = '400 17px "Geist Variable", "Geist", Inter, system-ui, sans-serif';
  ctx.fillStyle = muted;
  ctx.fillText('Semester Exam Calculator', pad + 56, pad + 50);

  ctx.textAlign = 'right';
  ctx.font = '500 16px "Geist Mono Variable", "Geist Mono", ui-monospace, monospace';
  ctx.fillStyle = muted;
  ctx.fillText(profile, width - pad, pad + 24);
  ctx.font = '400 14px "Geist Variable", "Geist", Inter, system-ui, sans-serif';
  ctx.fillText(new Date().toLocaleDateString(undefined, { dateStyle: 'medium' }), width - pad, pad + 48);
  ctx.textAlign = 'left';

  // Hero Result Card
  let y = 166;
  drawRoundedRect(ctx, pad, y, width - pad * 2, 260, 20);
  ctx.fillStyle = surface;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '400 18px "Geist Variable", "Geist", Inter, system-ui, sans-serif';
  ctx.fillStyle = muted;
  ctx.fillText('You need to score', width / 2, y + 54);

  const heroValue = !result.hasSufficientData
    ? '—'
    : result.isImpossible
      ? 'Impossible'
      : `${formatRequiredMark(result.roundedRequiredPaper ?? 0, rules.markingIncrement)} / ${result.maxPaperMarks}`;

  ctx.font = result.isImpossible
    ? '600 66px "Geist Variable", "Geist", Inter, system-ui, sans-serif'
    : '600 80px "Geist Mono Variable", "Geist Mono", ui-monospace, monospace';
  ctx.fillStyle = result.isImpossible ? softRed : fg;
  ctx.fillText(heroValue, width / 2, y + 142);

  ctx.font = '400 19px "Geist Variable", "Geist", Inter, system-ui, sans-serif';
  ctx.fillStyle = muted;
  const sub = !result.hasSufficientData
    ? 'Enter your module marks first'
    : result.isImpossible
      ? `Maximum achievable: ${formatClean(result.maximumAggregate ?? 0, 1)} / ${result.totalScale}`
      : `in your paper examination to reach ${formatClean(result.targetAggregate, 1)}%`;
  ctx.fillText(sub, width / 2, y + 184);

  ctx.font = '400 15px "Geist Variable", "Geist", Inter, system-ui, sans-serif';
  ctx.fillStyle = result.isImpossible ? softRed : emerald;
  ctx.fillText(
    getActiveRequirementSentence(category, result.targetAggregate, rules),
    width / 2,
    y + 226
  );
  ctx.textAlign = 'left';

  // Breakdown 3 cards
  y += 290;
  const gap = 20;
  const cardW = (width - pad * 2 - gap * 2) / 3;
  const metrics = [
    {
      label: `PREVIOUS MODULES (/${result.moduleWeight})`,
      value:
        result.moduleContribution !== null
          ? `${result.moduleContribution.toFixed(1)} / ${result.moduleWeight}`
          : '—',
    },
    {
      label: `PAPER REQUIRED (/${result.maxPaperMarks})`,
      value:
        result.hasSufficientData && !result.isImpossible && result.roundedRequiredPaper !== null
          ? `${result.roundedRequiredPaper.toFixed(1)} / ${result.maxPaperMarks}`
          : '—',
    },
    {
      label: `FINAL TARGET (/${result.totalScale})`,
      value: `${result.targetAggregate.toFixed(1)} / ${result.totalScale}`,
    },
  ];

  metrics.forEach((m, i) => {
    const x = pad + i * (cardW + gap);
    drawRoundedRect(ctx, x, y, cardW, 108, 14);
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.font = '500 12.5px "Geist Variable", "Geist", Inter, system-ui, sans-serif';
    ctx.fillStyle = muted;
    ctx.fillText(m.label, x + 22, y + 38);

    ctx.font = '600 28px "Geist Mono Variable", "Geist Mono", ui-monospace, monospace';
    ctx.fillStyle = fg;
    ctx.fillText(m.value, x + 22, y + 80);
  });

  // Subjects distribution table
  y += 142;
  const tableH = 74 + subjectRows * 50;
  drawRoundedRect(ctx, pad, y, width - pad * 2, tableH, 16);
  ctx.fillStyle = surface;
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.stroke();

  ctx.font = '500 13px "Geist Variable", "Geist", Inter, system-ui, sans-serif';
  ctx.fillStyle = muted;
  ctx.fillText('PAPER SUBJECT', pad + 28, y + 38);
  ctx.fillText('THEORY', pad + 490, y + 38);
  ctx.fillText('PRACTICAL', pad + 640, y + 38);
  ctx.textAlign = 'right';
  ctx.fillText('TOTAL', width - pad - 28, y + 38);
  ctx.textAlign = 'left';

  ctx.strokeStyle = border;
  ctx.beginPath();
  ctx.moveTo(pad, y + 54);
  ctx.lineTo(width - pad, y + 54);
  ctx.stroke();

  const useEntered = paperEval.completedCount > 0;
  paperEval.subjects.forEach((subRow, idx) => {
    const ry = y + 90 + idx * 50;
    const suggested = result.suggestedDistribution[idx];
    const tVal = useEntered ? subRow.theory : suggested?.theory ?? null;
    const pVal = useEntered ? subRow.practical : suggested?.practical ?? null;
    const tot =
      tVal !== null && pVal !== null ? Number((tVal + pVal).toFixed(2)) : null;

    ctx.font = '500 17px "Geist Variable", "Geist", Inter, system-ui, sans-serif';
    ctx.fillStyle = fg;
    ctx.fillText(subRow.name.slice(0, 32), pad + 28, ry);

    ctx.font = '400 17px "Geist Mono Variable", "Geist Mono", ui-monospace, monospace';
    ctx.fillStyle = muted;
    ctx.fillText(tVal !== null ? `${formatClean(tVal, 1)} / 10` : '—', pad + 490, ry);
    ctx.fillStyle =
      useEntered && !subRow.practicalPassed ? softRed : muted;
    ctx.fillText(pVal !== null ? `${formatClean(pVal, 1)} / 10` : '—', pad + 640, ry);

    ctx.textAlign = 'right';
    ctx.fillStyle = fg;
    ctx.fillText(tot !== null ? `${formatClean(tot, 1)} / 20` : '—', width - pad - 28, ry);
    ctx.textAlign = 'left';
  });

  if (useEntered) {
    ctx.font = '500 16px "Geist Variable", "Geist", Inter, system-ui, sans-serif';
    ctx.fillStyle = paperEval.passed ? emerald : softRed;
    ctx.fillText(
      `${paperEval.passed ? 'PASSED' : 'FAILED'} — ${paperEval.reason}`,
      pad,
      y + tableH + 38
    );
  } else {
    ctx.font = '400 15px "Geist Variable", "Geist", Inter, system-ui, sans-serif';
    ctx.fillStyle = muted;
    ctx.fillText(
      `${getCategoryFullLabel(category)} · Suggested distribution shown above · Stored locally on your device`,
      pad,
      y + tableH + 38
    );
  }

  return canvas.toDataURL('image/png');
}

export function downloadReportPng(payload: ExportReportPayload): void {
  const dataUrl = generateReportPngDataUrl(payload);
  const link = document.createElement('a');
  const slug = (payload.title || payload.profile || 'report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  link.download = `paperbro-${slug || 'exam-report'}.png`;
  link.href = dataUrl;
  link.click();
}

export function triggerPrintPdf(): void {
  window.print();
}
