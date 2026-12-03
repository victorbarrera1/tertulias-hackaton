import type { ReactNode } from 'react';

// Íconos dibujados, todos con el mismo trazo (2 px, puntas redondas, cuadrícula de 24).
// Se ven igual en todos los aparatos, a diferencia de los emoji. Siempre van junto a un texto:
// son decorativos para el lector de pantalla (aria-hidden).

function Icon({ size, children }: { size: number; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function PencilIcon({ size = 32 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M4 20h4L19.5 8.5a2.8 2.8 0 0 0-4-4L4 16v4Z" />
      <path d="m13.5 6.5 4 4" />
    </Icon>
  );
}

export function BagIcon({ size = 32 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M5.5 8h13l-1 12.5h-11L5.5 8Z" />
      <path d="M9 10.5V6.5a3 3 0 0 1 6 0v4" />
    </Icon>
  );
}

export function ToasterIcon({ size = 32 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M8 9V5.5a1.5 1.5 0 0 1 3 0V9" />
      <path d="M13 9V5.5a1.5 1.5 0 0 1 3 0V9" />
      <path d="M3.5 13A4 4 0 0 1 7.5 9h9a4 4 0 0 1 4 4v5.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V13Z" />
      <path d="M17 13.5v2" />
    </Icon>
  );
}

export function KettleIcon({ size = 32 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M6.5 20h10l-1-8.5A3 3 0 0 0 12.5 9h-2a3 3 0 0 0-3 2.5L6.5 20Z" />
      <path d="M10 9V7h3v2" />
      <path d="M16 11.5c2.5 0 3.5 1.4 3.5 3.3S18.3 18 16.7 18" />
      <path d="M7.5 13 4.5 10" />
    </Icon>
  );
}

export function FlameIcon({ size = 32 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M12 21a6 6 0 0 0 6-6c0-4.2-3.2-6.5-4.6-10.5-1 3-3.4 4.3-3.4 7.3-1-.8-1.5-1.9-1.6-2.9C7.2 10.6 6 12.6 6 15a6 6 0 0 0 6 6Z" />
      <path d="M12 21a2.5 2.5 0 0 0 2.5-2.5c0-1.8-1.5-2.6-2.5-4.5-1 1.9-2.5 2.7-2.5 4.5A2.5 2.5 0 0 0 12 21Z" />
    </Icon>
  );
}

export function BlanketIcon({ size = 32 }: { size?: number }) {
  // Una cama con su frazada: no debe parecerse a una tarjeta de pago.
  return (
    <Icon size={size}>
      <path d="M3 19.5V7" />
      <path d="M3 16.5h18v3" />
      <path d="M21 16.5V13a3 3 0 0 0-3-3h-7v6.5" />
      <path d="M5.5 11.5a1.8 1.8 0 0 1 1.8-1.8h1.4a1.8 1.8 0 0 1 1.8 1.8v1.2H5.5v-1.2Z" />
    </Icon>
  );
}

export function HeadphonesIcon({ size = 32 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="M4 15v-2.5a8 8 0 0 1 16 0V15" />
      <path d="M4 15h3.5v5.5H5a1 1 0 0 1-1-1V15Z" />
      <path d="M20 15h-3.5v5.5H19a1 1 0 0 0 1-1V15Z" />
    </Icon>
  );
}

export function CheckIcon({ size = 24 }: { size?: number }) {
  return (
    <Icon size={size}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Icon>
  );
}

/** Marca de Nieto App: un globo de conversación con un visto adentro. */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <path
        d="M20 4C10.6 4 3 10.4 3 18.3c0 4.4 2.4 8.4 6.1 11L8 36l7.6-4c1.4.3 2.9.5 4.4.5 9.4 0 17-6.4 17-14.2S29.4 4 20 4Z"
        fill="currentColor"
      />
      <path
        d="m12.5 18.5 5 5L28 13"
        fill="none"
        stroke="var(--c-on-brand)"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const PRODUCT_ICONS: Record<string, (props: { size?: number }) => ReactNode> = {
  tostador: ToasterIcon,
  hervidor: KettleIcon,
  estufa: FlameIcon,
  frazada: BlanketIcon,
  audifonos: HeadphonesIcon,
};

/** Ícono de un producto del catálogo. Un producto nuevo sin dibujo propio usa la bolsa. */
export function ProductIcon({ productId, size = 40 }: { productId: string; size?: number }) {
  const Drawn = PRODUCT_ICONS[productId] ?? BagIcon;
  return <Drawn size={size} />;
}
