import { useGameStore } from '../../stores/gameStore';
import { useShallow } from 'zustand/shallow';
import './LoadingOverlay.css';

export default function LoadingOverlay() {
  const { loading, loadingText } = useGameStore(
    useShallow((s) => ({ loading: s.loading, loadingText: s.loadingText })),
  );

  if (!loading) return null;

  return (
    <div className="loading-overlay">
      <div className="loading-box">
        <div className="loading-spinner" />
        <span className="loading-text">{loadingText}</span>
      </div>
    </div>
  );
}
