import { useState, type FormEvent } from 'react';
import { chain } from '../data/index.ts';
import { examplePlan, parseAmount, PAYMENT_LABELS, spentThisMonth, type FamilyPlan, type Order, type PermissionRequest } from '../lib/family.ts';
import { formatPrice } from '../lib/format.ts';
import type { StoreInfo } from '../types.ts';
import { ViewTitle } from './ViewTitle.tsx';

interface FamilyScreenProps {
  plan: FamilyPlan | null;
  orders: Order[];
  requests: PermissionRequest[];
  stores: Record<string, StoreInfo>;
  onSave: (plan: FamilyPlan) => void;
  onPause: (paused: boolean) => void;
  onClear: () => void;
  onAnswer: (requestId: string, approve: boolean) => void;
  /** Consultar un pago sin confirmar. Nunca paga de nuevo. */
  onRecheck: (orderId: string) => void;
  /** Ir a la página de la persona mayor. */
  onOpenPerson: () => void;
}

/** Qué es esta pantalla hoy. Se dice antes de configurar y antes de aprobar una compra. */
const EXAMPLE_NOTE =
  'Familia de ejemplo en este aparato. Las reglas y las operaciones se guardan solo en este navegador: funcionan entre dos pestañas del mismo navegador, no entre dos teléfonos.';

/**
 * Compras en familia: la pantalla de quien pone las reglas (una hija, un nieto).
 * Es para una persona que ya usa internet: puede tener más texto que las pantallas de la persona mayor.
 */
export function FamilyScreen({ plan, orders, requests, stores, onSave, onPause, onClear, onAnswer, onRecheck, onOpenPerson }: FamilyScreenProps) {
  const [editing, setEditing] = useState(plan === null);
  const base = plan ?? examplePlan(Object.keys(stores));
  const [personName, setPersonName] = useState(base.personName);
  const [familyName, setFamilyName] = useState(base.familyName);
  const [relation, setRelation] = useState(base.relation);
  const [monthly, setMonthly] = useState(String(base.monthlyBudget));
  const [cap, setCap] = useState(String(base.perPurchaseCap));
  const [allowed, setAllowed] = useState<string[]>(base.stores);
  const [error, setError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const monthlyBudget = parseAmount(monthly);
    const perPurchaseCap = parseAmount(cap);
    if (personName.trim() === '' || familyName.trim() === '') return setError('Escriba los dos nombres.');
    if (monthlyBudget === null) return setError('Escriba cuánto se puede gastar en el mes, por ejemplo 60000.');
    if (perPurchaseCap === null) return setError('Escriba el máximo por compra, por ejemplo 30000.');
    if (perPurchaseCap > monthlyBudget) return setError('El máximo por compra no puede pasar del total del mes.');
    if (allowed.length === 0) return setError('Elija al menos una tienda.');
    setError(null);
    onSave({
      personName: personName.trim().slice(0, 40),
      familyName: familyName.trim().slice(0, 40),
      relation: relation.trim().slice(0, 40),
      monthlyBudget,
      perPurchaseCap,
      stores: allowed,
      paused: plan?.paused ?? false,
    });
    setEditing(false);
  };

  if (editing || !plan) {
    return (
      <div className="page family">
        <ViewTitle docTitle="Compras en familia" className="family__title">
          {plan ? 'Cambiar las reglas' : 'Compras en familia'}
        </ViewTitle>
        <p className="notice example-note" role="note">
          <strong>Demostración.</strong> {EXAMPLE_NOTE}
        </p>
        {!plan && (
          <p className="lead">
            Usted pone las reglas. Su familiar solo conversa con Javiera, elige y dice «sí». La compra de prueba se hace en la página,
            sin salir a otra, y usted la ve aquí.
          </p>
        )}
        <form className="stack" onSubmit={submit} noValidate>
          <div className="field-pair">
            <div className="field">
              <label htmlFor="f-persona">Nombre de ejemplo de su familiar</label>
              <input id="f-persona" className="input" value={personName} onChange={(e) => setPersonName(e.target.value)} maxLength={40} />
            </div>
            <div className="field">
              <label htmlFor="f-familia">Su nombre de ejemplo</label>
              <input id="f-familia" className="input" value={familyName} onChange={(e) => setFamilyName(e.target.value)} maxLength={40} />
            </div>
          </div>
          <div className="field-pair">
            <div className="field">
              <label htmlFor="f-relacion">Usted es</label>
              <select id="f-relacion" className="input" value={relation} onChange={(e) => setRelation(e.target.value)}>
                {['su hija', 'su hijo', 'su nieta', 'su nieto', 'su sobrina', 'su sobrino', 'su pareja', 'su cuidadora', 'su cuidador'].map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="field-pair">
            <div className="field">
              <label htmlFor="f-mes">Puede gastar en el mes</label>
              <input id="f-mes" className="input" inputMode="numeric" value={monthly} onChange={(e) => setMonthly(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="f-tope">Máximo por compra</label>
              <input id="f-tope" className="input" inputMode="numeric" value={cap} onChange={(e) => setCap(e.target.value)} />
            </div>
          </div>
          <fieldset className="choices">
            <legend>Tiendas permitidas</legend>
            {Object.entries(stores).map(([id, store]) => (
              <label key={id} className="choice">
                <input
                  type="checkbox"
                  checked={allowed.includes(id)}
                  onChange={(e) => setAllowed((list) => (e.target.checked ? [...list, id] : list.filter((item) => item !== id)))}
                />
                <span>{store.name}</span>
              </label>
            ))}
          </fieldset>
          <div className="notice">
            <p>
              <strong>Qué protegen estas reglas hoy:</strong> las revisa esta página, en este aparato, antes de cada compra de prueba. No
              están guardadas en un servidor ni en la cadena de bloques.
            </p>
            <p className="soft">
              No se mueve dinero real. El pago de prueba en Solana (red de prueba) está apagado; cuando el equipo lo enciende, usa un
              permiso de demostración compartido, con sus propios topes, y no lleva ningún dato personal.
            </p>
          </div>
          {error && (
            <p className="chip chip--warn" role="alert">
              {error}
            </p>
          )}
          <div className="btn-stack">
            <button type="submit" className="btn btn--wide">
              {plan ? 'Guardar las reglas' : 'Crear el permiso de compras'}
            </button>
            {plan && (
              <button type="button" className="btn btn--secondary btn--wide" onClick={() => setEditing(false)}>
                Volver sin cambiar
              </button>
            )}
            {!plan && (
              <button type="button" className="btn btn--secondary btn--wide" onClick={onOpenPerson}>
                Volver
              </button>
            )}
          </div>
          <p className="soft">
            Use nombres inventados, no nombres reales. Se guardan solo en este aparato. No pedimos teléfono, correo, RUT ni dirección.
          </p>
        </form>
      </div>
    );
  }

  const spent = spentThisMonth(orders, new Date());
  const percent = Math.min(100, Math.round((spent / plan.monthlyBudget) * 100));
  const recent = [...orders].reverse().slice(0, 8);

  return (
    <div className="page family">
      <ViewTitle docTitle="Compras en familia" className="family__title">
        Compras de {plan.personName}
      </ViewTitle>
      <p className="notice example-note" role="note">
        <strong>Demostración.</strong> {EXAMPLE_NOTE}
      </p>

      <section className="card stack" aria-label="Gasto del mes">
        <p className="family__spent">
          <strong>{formatPrice(spent)}</strong> de {formatPrice(plan.monthlyBudget)} este mes
        </p>
        <div
          className="meter"
          role="meter"
          aria-valuemin={0}
          aria-valuemax={plan.monthlyBudget}
          aria-valuenow={spent}
          aria-label="Gastado este mes"
        >
          <span className="meter__fill" style={{ width: `${percent}%` }} />
        </div>
        <p className="soft">
          Máximo por compra: {formatPrice(plan.perPurchaseCap)}. Tiendas: {plan.stores.map((id) => stores[id]?.name ?? id).join(', ')}.
        </p>
        {plan.paused ? (
          <p className="chip chip--warn" role="status">
            Compras en pausa: Javiera no puede comprar.
          </p>
        ) : (
          <p className="chip" role="status">
            Activo: {plan.personName} puede comprar con Javiera.
          </p>
        )}
      </section>

      {requests.some((request) => request.status === 'pendiente') && (
        <section className="section" aria-label="Pedidos de permiso">
          <h2>Pedidos de permiso</h2>
          <ul className="family__orders">
            {requests
              .filter((request) => request.status === 'pendiente')
              .map((request) => (
                <li key={request.id} className="family__request">
                  <span>
                    <strong>
                      {plan.personName} quiere comprar {request.product}
                    </strong>{' '}
                    en {request.storeName} por {formatPrice(request.total)}. <span className="soft">{request.reason}</span>
                  </span>
                  <span className="btn-row">
                    <button type="button" className="btn" onClick={() => onAnswer(request.id, true)}>
                      Aprobar
                    </button>
                    <button type="button" className="btn btn--secondary" onClick={() => onAnswer(request.id, false)}>
                      No aprobar
                    </button>
                  </span>
                </li>
              ))}
          </ul>
        </section>
      )}

      <section className="section" aria-label="Operaciones de prueba">
        <h2>Operaciones de prueba</h2>
        {recent.length === 0 ? (
          <p className="soft">Todavía no hay operaciones.</p>
        ) : (
          <ul className="family__orders">
            {recent.map((order) => (
              <li key={order.id}>
                <span>
                  <strong>{order.product}</strong> · {order.storeName} · {new Date(order.at).toLocaleDateString('es-CL', { day: 'numeric', month: 'short' })}
                  <span className="soft"> · Referencia {order.id}</span>
                  <span className="soft"> · </span>
                  <span className="soft pay-state">{PAYMENT_LABELS[order.payment]}</span>
                  {order.payment === 'confirmado' && order.receipt && (
                    <>
                      {' · '}
                      <a href={order.receipt.explorer} target="_blank" rel="noopener noreferrer">
                        Ver el comprobante (Solana, red de prueba)
                        <span className="sr-only"> (se abre en una pestaña nueva)</span>
                      </a>
                    </>
                  )}
                  {order.payment === 'sin-confirmar' && (
                    <>
                      {' · '}
                      <button type="button" className="link-inline" onClick={() => onRecheck(order.id)}>
                        Consultar
                      </button>
                    </>
                  )}
                </span>
                <strong>{formatPrice(order.total)}</strong>
              </li>
            ))}
          </ul>
        )}
        <p className="soft">
          Son operaciones de prueba: no se cobró dinero real ni se envió ningún pedido a una tienda. «Pago por confirmar» quiere decir que
          todavía no llegó la respuesta: no hace falta repetirlo.
        </p>
        {chain.policy && (
          <p className="soft">
            Permiso de demostración en Solana (red de prueba), compartido por quienes prueban y apagado por defecto:{' '}
            <a href={`https://explorer.solana.com/address/${chain.policy}?cluster=devnet`} target="_blank" rel="noopener noreferrer">
              ver el permiso
              <span className="sr-only"> (se abre en una pestaña nueva)</span>
            </a>
            .
          </p>
        )}
      </section>

      <div className="btn-stack">
        <button type="button" className="btn btn--wide" onClick={onOpenPerson}>
          Abrir la página de {plan.personName}
        </button>
        <button type="button" className="btn btn--secondary btn--wide" onClick={() => onPause(!plan.paused)}>
          {plan.paused ? 'Reanudar las compras' : 'Pausar las compras'}
        </button>
        <button type="button" className="btn btn--secondary btn--wide" onClick={() => setEditing(true)}>
          Cambiar las reglas
        </button>
        {confirmClear ? (
          <div className="notice" role="alert">
            <p>Se borran el permiso y las operaciones de prueba de este aparato. ¿Seguro?</p>
            <div className="btn-row">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setConfirmClear(false);
                  onClear();
                }}
              >
                Sí, borrar
              </button>
              <button type="button" className="btn btn--secondary" onClick={() => setConfirmClear(false)}>
                No
              </button>
            </div>
          </div>
        ) : (
          <button type="button" className="link-quiet" onClick={() => setConfirmClear(true)}>
            Borrar el permiso de compras
          </button>
        )}
      </div>
    </div>
  );
}
