import { Calculator } from './components/Calculator';
import { HistoryPanel } from './components/HistoryPanel';
import { useCalculationHistory } from './hooks/useCalculationHistory';

export function App() {
  const history = useCalculationHistory();

  return (
    <main className="app">
      <h1 className="app__title">Calculadora com histórico</h1>
      <p className="app__subtitle">
        Cada cálculo fica guardado neste dispositivo. Podes remover cálculos antigos quando
        quiseres.
      </p>

      <Calculator onCalculate={history.addCalculation} />

      <HistoryPanel
        entries={history.entries}
        error={history.error}
        statusMessage={history.statusMessage}
        retentionDays={history.retentionDays}
        onDeleteEntry={history.deleteEntry}
        onDeleteOld={history.deleteOldCalculations}
        onDeleteAll={history.deleteAllCalculations}
        onDismissError={history.dismissError}
      />
    </main>
  );
}
