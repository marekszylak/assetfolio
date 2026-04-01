'use client';

import { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { Box, useTheme } from '@mui/material';
import { useTranslation } from '@/hooks/useTranslation';
import {
  buildMetalGradients,
  buildTooltipHtml,
  positionTooltip,
  TOOLTIP_SX,
  type ChartDatum,
} from './chartConstants';

interface PieChartViewProps {
  data: ChartDatum[];
  currencySymbol: string;
  isDark: boolean;
  formatDate: (date: string | Date) => string;
  onAssetClick?: (datum: ChartDatum) => void;
}

export function PieChartView({ data, currencySymbol, isDark, formatDate, onAssetClick }: PieChartViewProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const { t } = useTranslation();

  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    const width = 400;
    const height = 400;
    const radius = Math.min(width, height) / 2 - 10;

    const svg = d3
      .select(svgRef.current)
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', '100%');

    svg.selectAll('*').remove();

    buildMetalGradients(svg.append('defs'), 'metal', 'diagonal');

    const g = svg.append('g').attr('transform', `translate(${width / 2},${height / 2})`);
    const pie = d3.pie<ChartDatum>().value((d) => d.value).sort(null);
    const arc = d3.arc<d3.PieArcDatum<ChartDatum>>().innerRadius(70).outerRadius(radius);
    const arcHover = d3.arc<d3.PieArcDatum<ChartDatum>>().innerRadius(70).outerRadius(radius + 10);
    const tooltip = d3.select(tooltipRef.current);
    const total = data.reduce((sum, d) => sum + d.value, 0);

    const slices = g
      .selectAll('path')
      .data(pie(data))
      .enter()
      .append('path')
      .attr('d', arc)
      .attr('fill', (d) => {
        const idx = data.filter((c) => c.type === d.data.type).indexOf(d.data);
        return `url(#metal-${d.data.type}-${Math.min(idx, 4)})`;
      })
      .attr('stroke', 'rgba(30,30,30,0.6)')
      .attr('stroke-width', 1.5)
      .style('cursor', 'pointer');

    slices
      .on('mouseover', function (_event, d) {
        d3.select(this)
          .transition()
          .duration(150)
          .attr('d', () => arcHover(d) ?? '');
        tooltip.style('opacity', '1').html(buildTooltipHtml(d.data, total, t, formatDate, currencySymbol));
      })
      .on('mousemove', function (event) {
        positionTooltip(tooltipRef.current, tooltip, event);
      })
      .on('mouseout', function (_event, d) {
        d3.select(this).transition().duration(150).attr('d', () => arc(d) ?? '');
        tooltip.style('opacity', '0');
      })
      .on('click', function (_event, d) {
        onAssetClick?.(d.data);
      });

    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '-0.2em')
      .style('font-size', '18px')
      .style('fill', theme.palette.text.secondary)
      .text(t('chartTotal'));
    g.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '1.2em')
      .style('font-size', '18px')
      .style('font-weight', 'bold')
      .style('fill', theme.palette.text.secondary)
      .text(`${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currencySymbol}`);
  }, [data, t, currencySymbol, theme, formatDate, onAssetClick]);

  return (
    <Box position="relative" sx={{ width: 300, height: 300 }}>
      <svg ref={svgRef} />
      <Box ref={tooltipRef} sx={TOOLTIP_SX(isDark)} />
    </Box>
  );
}
