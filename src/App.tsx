import { useState } from 'react';
import { Store } from './components/Store.tsx';

export default function App() {
  // Fase 2: una compra libre de punta a punta. Al terminar, empieza otra.
  const [round, setRound] = useState(1);
  const restart = () => setRound((value) => value + 1);

  return (
    <Store
      key={round}
      goal={null}
      targetProductId={null}
      orderNumber={`TE-${10000 + round}`}
      continueLabel="Hacer otra compra de práctica"
      onFinish={restart}
      onExit={restart}
    />
  );
}
