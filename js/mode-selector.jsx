/* global React */

function ModeSelector({ onPick, onClose }) {
  const { Ico } = window.NiuroUI;
  return (
    <div
      className="mode-overlay"
      onClick={(e) => {
        if (e.target.classList.contains('mode-overlay')) onClose();
      }}
    >
      <div className="mode-modal">
        <button className="close-x" onClick={onClose}>
          <Ico.X />
        </button>
        <div className="eyebrow">nueva propuesta</div>
        <h2>¿Qué tipo de propuesta armamos?</h2>
        <p className="sub">
          Dos modelos distintos. Estructura, precio y narrativa cambian desde la primera línea.
          Elige uno para arrancar.
        </p>

        <div className="mode-cards">
          <button className="mode-card staff" onClick={() => onPick('staff-aug')}>
            <div className="mode-icon">
              <Ico.UserPlus />
            </div>
            <h3>Staff Augmentation</h3>
            <div className="tag">perfil · por mes · renovable</div>
            <p>
              El cliente suma uno o más ingenieros a su equipo. Cobramos mensual, en la moneda del
              cliente. Cláusula de absorción aplica.
            </p>
            <ul>
              <li>Inversión mensual + IVA</li>
              <li>Shortlist en 6–10 días</li>
              <li>12 meses renovables · absorción 17%</li>
              <li>Plan 30 / 60 / 90 días aterrizado</li>
            </ul>
            <div className="arrow">
              empezar staff aug <Ico.ArrowRight />
            </div>
          </button>

          <button className="mode-card sprint" onClick={() => onPick('sprint')}>
            <div className="mode-icon">
              <Ico.Bolt />
            </div>
            <h3>Project Sprint</h3>
            <div className="tag">consultoría · precio cerrado · fechas</div>
            <p>
              El cliente paga por un resultado entregado, no por horas ni perfiles. Precio total +
              hitos de pago. NDA obligatorio.
            </p>
            <ul>
              <li>Inversión total · precio cerrado</li>
              <li>Hitos de pago con fechas exactas</li>
              <li>Equipo dedicado al sprint</li>
              <li>Continuidad opcional a Staff Aug</li>
            </ul>
            <div className="arrow">
              empezar sprint <Ico.ArrowRight />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}

window.NiuroModeSelector = ModeSelector;
