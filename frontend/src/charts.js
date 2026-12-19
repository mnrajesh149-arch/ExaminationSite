import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement,
  RadialLinearScale, ArcElement, Filler, Tooltip, Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement,
  RadialLinearScale, ArcElement, Filler, Tooltip, Legend);

ChartJS.defaults.font.family = "'Instrument Sans', system-ui, sans-serif";
ChartJS.defaults.font.size = 12;
ChartJS.defaults.color = '#5B6676';
ChartJS.defaults.plugins.legend.labels.usePointStyle = true;
ChartJS.defaults.plugins.legend.labels.boxWidth = 8;
ChartJS.defaults.plugins.tooltip.backgroundColor = '#0F1B2D';
ChartJS.defaults.plugins.tooltip.padding = 10;
ChartJS.defaults.plugins.tooltip.cornerRadius = 6;

export const COLORS = {
  cobalt: '#2747E8', ink: '#0F1B2D', green: '#12805C', red: '#D6334B', amber: '#E8A500', grid: '#E3E8F0',
};

export const percentScale = {
  y: { min: 0, max: 100, grid: { color: COLORS.grid }, ticks: { callback: (v) => v + '%' }, border: { display: false } },
  x: { grid: { display: false }, border: { color: COLORS.grid } },
};

export const baseOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom' } },
  scales: percentScale,
};
