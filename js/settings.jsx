/* global React */

function Settings() {
  const { Ico } = window.NiuroUI;
  const [tab, setTab] = React.useState('templates');

  return (
    <>
      <div className="topbar">
        <div>
          <div className="crumb">workspace · ajustes</div>
          <h1>Ajustes</h1>
        </div>
      </div>

      <div className="settings-tabs">
        {[
          { id: 'templates', label: 'Plantillas' },
          { id: 'team', label: 'Equipo Niuro' },
          { id: 'entities', label: 'Razones sociales' },
          { id: 'voice', label: 'Voz y tono' },
          { id: 'ai', label: 'IA' },
        ].map(t => (
          <button key={t.id} className={`settings-tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="content">
        {tab === 'templates' && (
          <div className="settings-section">
            <h3>Plantillas embebidas</h3>
            <div className="sub">El CSS y la estructura de cada propuesta vive dentro del cotizador. No dependes de adjuntos externos: si actualizas una plantilla acá, todas las futuras propuestas heredan los cambios.</div>

            <div className="settings-card">
              <div className="ico"><Ico.UserPlus /></div>
              <div className="body">
                <strong>Staff Augmentation · v3.0</strong>
                <span>4 páginas · blue-box · roadmap 30/60/90 · cláusula de absorción 17% · CSS print-ready. Última actualización: <code>2026-05-08</code></span>
              </div>
              <button className="btn btn-ghost btn-sm"><Ico.Edit /> Ver HTML</button>
            </div>
            <div className="settings-card">
              <div className="ico" style={{ color: '#8A6500', background: 'var(--niuro-gold-subtle)' }}><Ico.Bolt /></div>
              <div className="body">
                <strong>Project Sprint · v3.0</strong>
                <span>4 páginas · entregables con timeline · roadmap por tramos · pricing-box con hitos · NDA. Última actualización: <code>2026-04-12</code></span>
              </div>
              <button className="btn btn-ghost btn-sm"><Ico.Edit /> Ver HTML</button>
            </div>

            <div style={{ marginTop: 28 }}>
              <div className="field-label">Variables globales</div>
              <div className="row-grid">
                <div>
                  <label className="field-label">Color primario</label>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div style={{ width: 30, height: 30, borderRadius: 6, background: '#1e1b4b' }}></div>
                    <input className="field-input" defaultValue="#1e1b4b" style={{ fontFamily: 'var(--font-mono)' }} />
                  </div>
                </div>
                <div>
                  <label className="field-label">Color de acento (cards)</label>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div style={{ width: 30, height: 30, borderRadius: 6, background: '#4f46e5' }}></div>
                    <input className="field-input" defaultValue="#4f46e5" style={{ fontFamily: 'var(--font-mono)' }} />
                  </div>
                </div>
              </div>
              <div className="row-grid">
                <div>
                  <label className="field-label">Logo Niuro (default)</label>
                  <select className="field-select" defaultValue="primary">
                    <option value="primary">Lockup Navy · primario</option>
                    <option value="white">Lockup blanco · sobre navy</option>
                    <option value="mark">Solo isotipo</option>
                  </select>
                </div>
                <div>
                  <label className="field-label">Familia tipográfica</label>
                  <select className="field-select" defaultValue="inter">
                    <option value="inter">Inter (default)</option>
                    <option value="host">Host Grotesk</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'team' && (
          <div className="settings-section">
            <h3>Equipo Niuro</h3>
            <div className="sub">Los perfiles internos que pueden aparecer en la tabla de "Equipo del Sprint" o como KAM en cualquier propuesta.</div>

            {[
              { name: 'Tomás Ffrench-Davis', email: 'tomas@niuro.io', role: 'Managing Director MX · KAM', init: 'T', color: '#FFD166' },
              { name: 'Carlos Lazo', email: 'carlos@niuro.io', role: 'Senior Engineer · Implementador principal', init: 'C', color: '#3B5FE5' },
              { name: 'David Contreras', email: 'david@niuro.io', role: 'Tech Lead', init: 'D', color: '#16A34A' },
              { name: 'Daniel Pino', email: 'daniel@niuro.io', role: 'Founder · CEO', init: 'D', color: '#dc2626' },
            ].map(m => (
              <div className="settings-card" key={m.email}>
                <div className="avatar" style={{ background: m.color, color: '#050F41' }}>{m.init}</div>
                <div className="body">
                  <strong>{m.name}</strong>
                  <span>{m.role} · <code>{m.email}</code></span>
                </div>
                <button className="btn btn-ghost btn-sm"><Ico.Edit /> Editar</button>
              </div>
            ))}
            <button className="btn btn-ghost" style={{ marginTop: 8 }}><Ico.Plus /> Agregar miembro</button>
          </div>
        )}

        {tab === 'entities' && (
          <div className="settings-section">
            <h3>Razones sociales para facturar</h3>
            <div className="sub">Niuro factura desde Chile o México según el cliente. Esto se autoselecciona en cada propuesta y aparece en las condiciones comerciales.</div>

            <div className="settings-card">
              <div className="ico"><Ico.FileText /></div>
              <div className="body">
                <strong>Niuro Chile SpA</strong>
                <span>Default para clientes CLP / Chile · <code>RUT 77.123.456-7</code> · Av. Apoquindo 4501, Las Condes</span>
              </div>
              <button className="btn btn-ghost btn-sm"><Ico.Edit /></button>
            </div>
            <div className="settings-card">
              <div className="ico"><Ico.FileText /></div>
              <div className="body">
                <strong>Niuro México S.A. de C.V.</strong>
                <span>Default para clientes MXN / México · <code>RFC NIU240310-XX</code> · Av. Insurgentes Sur 1602, Benito Juárez, CDMX</span>
              </div>
              <button className="btn btn-ghost btn-sm"><Ico.Edit /></button>
            </div>
          </div>
        )}

        {tab === 'voice' && (
          <div className="settings-section">
            <h3>Voz y tono</h3>
            <div className="sub">Reglas que el cotizador respeta al generar narrativa. Editables, pero recomendamos no tocar las prohibiciones — son las que evitan que la propuesta suene a IA.</div>

            <div style={{ marginTop: 16 }}>
              <label className="field-label">Voz</label>
              <textarea className="field-textarea" rows={3} defaultValue="Tomás Ffrench-Davis, MD Niuro México. Founder chileno en CDMX, 15 años emprendiendo. Habla founder a founder, no consultora. Primera persona plural ('nosotros', 'proponemos'). Cercano, cálido, con onda. Vulnerable cuando cabe."></textarea>
            </div>
            <div style={{ marginTop: 16 }}>
              <label className="field-label">Palabras prohibidas</label>
              <textarea className="field-textarea" rows={3} defaultValue="potenciar, robusto, transformador, seamless, sinergias, crucial, llevar al siguiente nivel, adicionalmente, leverage, empower, en resumen, profundamente, sin lugar a dudas, soluciones innovadoras"></textarea>
              <div style={{ fontSize: 11, color: 'var(--niuro-slate)', marginTop: 6 }}>El cotizador rechaza estas palabras antes de mostrarte el borrador.</div>
            </div>
            <div style={{ marginTop: 16 }}>
              <label className="field-label">Reglas no negociables</label>
              <textarea className="field-textarea" rows={4} defaultValue="• Nada de guion largo (—). Usa puntos, comas, dos puntos, paréntesis.&#10;• Tuteo siempre. Nombre de pila.&#10;• Cards máximo 35 palabras y 2 frases.&#10;• Si falta un dato, escribe 'Pendiente por confirmar', nunca inventes."></textarea>
            </div>
          </div>
        )}

        {tab === 'ai' && (
          <div className="settings-section">
            <h3>IA</h3>
            <div className="sub">Cómo se conecta el cotizador con el modelo que redacta la narrativa de cada propuesta.</div>

            <div className="settings-card">
              <div className="ico"><Ico.Sparkles /></div>
              <div className="body">
                <strong>Modelo · claude-haiku-4-5</strong>
                <span>Lee la transcripción y genera el contexto, las cards, el roadmap y los riesgos. Output con cap de 1024 tokens. Rate limit por usuario aplicado por el host.</span>
              </div>
              <span className="prop-status signed"><span className="dot"></span>Conectado</span>
            </div>
            <div style={{ marginTop: 16 }}>
              <label className="field-label">Estrategia de generación</label>
              <select className="field-select" defaultValue="auto">
                <option value="auto">Auto · Niuro decide el balance entre velocidad y profundidad</option>
                <option value="fast">Rápido · 1 sola pasada</option>
                <option value="deep">Profundo · genera por bloques + revisa voz</option>
              </select>
            </div>
            <div style={{ marginTop: 16 }}>
              <label className="field-label">Fallback sin IA</label>
              <div style={{ fontSize: 13, color: 'var(--niuro-gray)' }}>Si el modelo no responde, el cotizador rellena con narrativa por defecto y marca todos los bloques sensibles como <code>Pendiente por confirmar</code>. Nunca inventa datos del cliente.</div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function Team() {
  const { Ico } = window.NiuroUI;
  return (
    <>
      <div className="topbar">
        <div>
          <div className="crumb">workspace · equipo</div>
          <h1>Equipo</h1>
        </div>
      </div>
      <div className="settings-section">
        <h3>Equipo comercial Niuro</h3>
        <div className="sub">Quién está armando propuestas hoy. Cada AE tiene su propio workspace pero comparten plantillas, voz y razones sociales.</div>
        {[
          { name: 'Tomás Ffrench-Davis', email: 'tomas@niuro.io', role: 'MD México · KAM', open: 6, signed: 4, init: 'T', color: '#FFD166' },
          { name: 'Daniel Pino', email: 'daniel@niuro.io', role: 'Founder · CEO', open: 2, signed: 11, init: 'D', color: '#dc2626' },
          { name: 'María Schwarz', email: 'maria@niuro.io', role: 'AE · LATAM Norte', open: 4, signed: 3, init: 'M', color: '#16A34A' },
          { name: 'Pablo Vidal', email: 'pablo@niuro.io', role: 'AE · Chile', open: 3, signed: 5, init: 'P', color: '#3B5FE5' },
        ].map(m => (
          <div className="settings-card" key={m.email}>
            <div className="avatar" style={{ background: m.color, color: '#050F41' }}>{m.init}</div>
            <div className="body">
              <strong>{m.name}</strong>
              <span>{m.role} · <code>{m.email}</code></span>
            </div>
            <div style={{ display: 'flex', gap: 18, fontSize: 12, color: 'var(--niuro-gray)' }}>
              <div><strong style={{ color: 'var(--niuro-navy)', fontSize: 16, display: 'block' }}>{m.open}</strong>abiertas</div>
              <div><strong style={{ color: 'var(--niuro-green)', fontSize: 16, display: 'block' }}>{m.signed}</strong>firmadas</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

window.NiuroSettings = Settings;
window.NiuroTeam = Team;
