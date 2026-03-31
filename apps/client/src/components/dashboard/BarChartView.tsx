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

interface BarChartViewProps {
  data: ChartDatum[];
  currencySymbol: string;
  isDark: boolean;
  formatDate: (date: string | Date) => string;
  onAssetClick?: (datum: ChartDatum) => void;
}

export function BarChartView({ data, currencySymbol, isDark, formatDate, onAssetClick }: BarChartViewProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const theme = useTheme();
  const { t } = useTranslation();

  useEffect(() => {
    if (!svgRef.current || data.length === 0) return;

    const sorted = [...data].sort((a, b) => b.value - a.value);
    const total = sorted.reduce((sum, d) => sum + d.value, 0);

    const margin = { top: 20, right: 65, bottom: 50, left: 70 };
    const width = 520;
    const barHeight = 32;
    const gap = 6;
    const innerHeight = sorted.length * (barHeight + gap) - gap;
    const height = innerHeight + margin.top + margin.bottom;

    const svg = d3
      .select(svgRef.current)
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', '100%');

    svg.selectAll('*').remove();

    buildMetalGradients(svg.append('defs'), 'bar-metal', 'horizontal');

    const x = d3.scaleLinear()
      .domain([0, d3.max(sorted, (d) => d.value) ?? 0])
      .range([0, width - margin.left - margin.right]);

    const y = d3.scaleBand()
      .domain(sorted.map((d) => d.symbol))
      .range([0, innerHeight])
      .padding(gap / (barHeight + gap));

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    g.append('g')
      .call(d3.axisLeft(y).tickSize(0))
      .call((sel) => sel.select('.domain').remove())
      .selectAll('text')
      .style('font-size', '12px')
      .style('font-weight', '600')
      .style('fill', theme.palette.text.primary);

    const xAxisTicks = x.ticks(5);
    const innerWidth = width - margin.left - margin.right;
    const axisColor = isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)';

    g.selectAll('line.grid')
      .data(xAxisTicks)
      .enter()
      .append('line')
      .attr('class', 'grid')
      .attr('x1', (d) => x(d))
      .attr('x2', (d) => x(d))
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .attr('stroke', axisColor)
      .attr('stroke-dasharray', '4 3')
      .attr('stroke-width', 1);

    const xAxis = g.append('g')
      .attr('transform', `translate(0,${innerHeight})`);

    xAxis.append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('stroke', axisColor)
      .attr('stroke-width', 1);

    xAxis.selectAll('text.x-label')
      .data(xAxisTicks)
      .enter()
      .append('text')
      .attr('class', 'x-label')
      .attr('x', (d) => x(d))
      .attr('y', 14)
      .attr('text-anchor', 'middle')
      .style('font-size', '11px')
      .style('font-weight', '700')
      .style('fill', theme.palette.text.primary)
      .text((d) => `${Number(d).toLocaleString()} ${currencySymbol}`);

    const tooltip = d3.select(tooltipRef.current);

    g.selectAll('rect.bar')
      .data(sorted)
      .enter()
      .append('rect')
      .attr('class', 'bar')
      .attr('y', (d) => y(d.symbol)!)
      .attr('height', y.bandwidth())
      .attr('x', 0)
      .attr('width', 0)
      .attr('rx', 4)
      .attr('fill', (d) => {
        const idx = sorted.filter((c) => c.type === d.type).indexOf(d);
        return `url(#bar-metal-${d.type}-${Math.min(idx, 4)})`;
      })
      .attr('stroke', 'rgba(30,30,30,0.4)')
      .attr('stroke-width', 1)
      .style('cursor', 'pointer')
      .transition()
      .duration(500)
      .delay((_d, i) => i * 40)
      .attr('width', (d) => x(d.value));

    g.selectAll('rect.bar-overlay')
      .data(sorted)
      .enter()
      .append('rect')
      .attr('class', 'bar-overlay')
      .attr('y', (d) => y(d.symbol)!)
      .attr('height', y.bandwidth())
      .attr('x', 0)
      .attr('width', innerWidth)
      .attr('fill', 'transparent')
      .style('cursor', 'pointer')
      .on('mouseover', function (_event, d) {
        g.selectAll<SVGRectElement, ChartDatum>('rect.bar')
          .filter((bd) => bd.symbol === d.symbol)
          .transition().duration(100)
          .attr('opacity', 0.85);
        tooltip.style('opacity', '1').html(buildTooltipHtml(d, total, t, formatDate, currencySymbol));
      })
      .on('mousemove', function (event) {
        positionTooltip(tooltipRef.current, tooltip, event);
      })
      .on('mouseout', function (_event, d) {
        g.selectAll<SVGRectElement, ChartDatum>('rect.bar')
          .filter((bd) => bd.symbol === d.symbol)
          .transition().duration(100)
          .attr('opacity', 1);
        tooltip.style('opacity', '0');
      })
      .on('click', function (_event, d) {
        onAssetClick?.(d);
      });

    g.selectAll('text.value-label')
      .data(sorted)
      .enter()
      .append('text')
      .attr('class', 'value-label')
      .attr('x', (d) => x(d.value) + 8)
      .attr('y', (d) => y(d.symbol)! + y.bandwidth() / 2)
      .attr('dy', '0.35em')
      .style('font-size', '12px')
      .style('font-weight', '700')
      .style('fill', theme.palette.text.primary)
      .text((d) => {
        const pct = total > 0 ? ((d.value / total) * 100).toFixed(1) : '0.0';
        return pct + '%';
      });
  }, [data, t, currencySymbol, theme, formatDate, isDark, onAssetClick]);

  return (
    <Box position="relative" sx={{ width: '100%', maxWidth: 550 }}>
      <svg ref={svgRef} />
      <Box ref={tooltipRef} sx={TOOLTIP_SX(isDark)} />
    </Box>
  );
}
