/* ============================================================
   Seed data — past proposals (history)
   These are example proposals so the dashboard feels populated
   from the start. Tomás can open any of them to copy structure.
   ============================================================ */

const PENDING = '<span class="pending">Pendiente por confirmar</span>';

window.NIURO_PROPOSALS = [
  {
    id: 'p-localshop-may26',
    mode: 'staff-aug',
    status: 'sent',
    client: {
      name: 'LocalShop',
      industry: 'Retail & Data',
      country: 'Chile',
      initial: 'L',
      logoColor: '#0ea5e9',
    },
    title: 'Senior Full Stack Developer · Django + Flutter',
    date: 'Mayo 2026',
    createdAt: '2026-05-08',
    updatedAt: '2026-05-11',
    owner: 'Niuro · Ejemplo',
    pricing: {
      currency: 'CLP',
      monthlyMin: 4200000,
      monthlyMax: 4500000,
      iva: true,
    },
    displayValue: 'CLP 4.2M – 4.5M / mes',
    summary: 'Perfil senior que conecte LocalShop y LocalData con visión de data e IA aplicada.',
  },
  {
    id: 'p-empowerup-apr26',
    mode: 'sprint',
    status: 'signed',
    client: {
      name: 'EmpowerUp',
      industry: 'HealthTech / IA',
      country: 'Chile',
      initial: 'E',
      logoColor: '#16a34a',
    },
    title: 'EmpowerUp MVP1 + Plataforma USE™',
    date: 'Abril 2026',
    createdAt: '2026-04-02',
    updatedAt: '2026-04-12',
    owner: 'Niuro · Ejemplo',
    pricing: {
      currency: 'USD',
      total: 13500,
      iva: false,
      startDate: '2026-04-20',
      milestones: [
        { date: '2026-04-20', amount: 2700, note: 'Setup fee · 20%' },
        { date: '2026-05-20', amount: 3600, note: 'Cuota 1' },
        { date: '2026-06-20', amount: 3600, note: 'Cuota 2' },
        { date: '2026-07-20', amount: 3600, note: 'Cuota final · entrega' },
      ],
    },
    displayValue: 'USD $13,500',
    summary: 'MVP1 HealthTech + plataforma de formación certificada USE™ en sprint de 3 meses.',
  },
  {
    id: 'p-finu-mar26',
    mode: 'staff-aug',
    status: 'signed',
    client: {
      name: 'Finu',
      industry: 'Fintech',
      country: 'México',
      initial: 'F',
      logoColor: '#7c3aed',
    },
    title: 'Backend Engineer Senior · Node + Postgres',
    date: 'Marzo 2026',
    createdAt: '2026-03-14',
    updatedAt: '2026-03-21',
    owner: 'Niuro · Ejemplo',
    pricing: { currency: 'USD', monthlyMin: 6500, monthlyMax: 7200, iva: false },
    displayValue: 'USD $6,500–7,200 / mes',
    summary: 'Senior backend para el core de pagos en LATAM. Stack Node + Postgres + AWS.',
  },
  {
    id: 'p-osom-mar26',
    mode: 'sprint',
    status: 'draft',
    client: {
      name: 'Osom Studios',
      industry: 'AdTech',
      country: 'Colombia',
      initial: 'O',
      logoColor: '#dc2626',
    },
    title: 'Rediseño del pipeline de attribution',
    date: 'Marzo 2026',
    createdAt: '2026-03-20',
    updatedAt: '2026-03-26',
    owner: 'Niuro · Ejemplo',
    pricing: {
      currency: 'USD',
      total: 22000,
      iva: false,
      startDate: '2026-04-10',
      milestones: [
        { date: '2026-04-10', amount: 4400, note: 'Setup fee · 20%' },
        { date: '2026-05-10', amount: 5867, note: 'Cuota 1' },
        { date: '2026-06-10', amount: 5867, note: 'Cuota 2' },
        { date: '2026-07-10', amount: 5866, note: 'Cuota final' },
      ],
    },
    displayValue: 'USD $22,000',
    summary: 'Pipeline de attribution multi-touch con foco en click fraud y modelo de Markov.',
  },
  {
    id: 'p-pulse-feb26',
    mode: 'staff-aug',
    status: 'lost',
    client: {
      name: 'Pulse',
      industry: 'SaaS B2B',
      country: 'México',
      initial: 'P',
      logoColor: '#f59e0b',
    },
    title: 'Tech Lead · React + TypeScript',
    date: 'Febrero 2026',
    createdAt: '2026-02-04',
    updatedAt: '2026-02-22',
    owner: 'Niuro · Ejemplo',
    pricing: { currency: 'MXN', monthlyMin: 145000, monthlyMax: 165000, iva: true },
    displayValue: 'MXN 145K–165K / mes',
    summary: 'Tech Lead frontend. Cliente cerró ronda y decidió contratar interno.',
  },
  {
    id: 'p-cuik-jan26',
    mode: 'sprint',
    status: 'signed',
    client: {
      name: 'Cuik',
      industry: 'Logistics',
      country: 'México',
      initial: 'C',
      logoColor: '#0891b2',
    },
    title: 'Migración de monolito Rails a microservicios',
    date: 'Enero 2026',
    createdAt: '2026-01-12',
    updatedAt: '2026-01-19',
    owner: 'Niuro · Ejemplo',
    pricing: {
      currency: 'USD',
      total: 38000,
      iva: false,
      startDate: '2026-02-01',
      milestones: [
        { date: '2026-02-01', amount: 7600, note: 'Setup fee · 20%' },
        { date: '2026-03-01', amount: 10133, note: 'Cuota 1' },
        { date: '2026-04-01', amount: 10133, note: 'Cuota 2' },
        { date: '2026-05-01', amount: 10134, note: 'Cuota final' },
      ],
    },
    displayValue: 'USD $38,000',
    summary:
      'Sprint de 4 meses para migrar el core de fulfillment a una arquitectura por dominios.',
  },
];

window.STATUS_LABELS = {
  draft: 'Borrador',
  sent: 'Enviada',
  'in-review': 'En revisión',
  negotiation: 'Negociación',
  signed: 'Firmada',
  lost: 'Perdida',
  archived: 'Archivada',
};

window.MODE_LABELS = {
  'staff-aug': 'Staff Augmentation',
  sprint: 'Project Sprint',
};

window.formatCurrency = function (amount, currency) {
  const fmt = new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });
  return fmt.format(amount).replace(/\s/g, ' ');
};

window.formatDateES = function (iso) {
  if (!iso) return PENDING;
  const d = new Date(iso + 'T00:00:00');
  const months = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ];
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

window.PENDING_HTML = PENDING;
