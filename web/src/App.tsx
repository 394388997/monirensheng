import { HashRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import CosmicBackground from './components/CosmicBackground/CosmicBackground';
import Toast from './components/Toast/Toast';
import LoadingOverlay from './components/LoadingOverlay/LoadingOverlay';
import Tutorial, { isTutorialDone } from './components/Tutorial/Tutorial';
import SensoryProvider from './sensory/SensoryProvider';
import AudioToggle from './components/AudioToggle/AudioToggle';
import Splash from './pages/Splash/Splash';
import Home from './pages/Home/Home';
import Init from './pages/Init/Init';
import Gaokao from './pages/Gaokao/Gaokao';
import Game from './pages/Game/Game';
import Replay from './pages/Replay/Replay';
import Ending from './pages/Ending/Ending';

// v2: expanded tutorial pages
const TUTORIAL_PAGES = ['/init', '/game', '/gaokao', '/ending'];

function TutorialManager() {
  const location = useLocation();
  const [showTutorial, setShowTutorial] = useState(false);

  useEffect(() => {
    const page = location.pathname;
    if (TUTORIAL_PAGES.includes(page) && !isTutorialDone()) {
      setShowTutorial(true);
    }
  }, [location.pathname]);

  if (!showTutorial) return null;

  return (
    <Tutorial
      page={location.pathname}
      onDone={() => setShowTutorial(false)}
    />
  );
}

export default function App() {
  return (
    <HashRouter>
      {/* v3: 宇宙背景 — 固定全屏，pointer-events: none 不阻塞 UI */}
      <CosmicBackground />
      {/* v2: 感官底座 — 默认开启，全程生效 */}
      <SensoryProvider enabled={true}>
        <Toast />
        <LoadingOverlay />
        <TutorialManager />
        <AudioToggle />
        <Routes>
          <Route path="/splash" element={<Splash />} />
          <Route path="/" element={<Home />} />
          <Route path="/init" element={<Init />} />
          <Route path="/gaokao" element={<Gaokao />} />
          <Route path="/game" element={<Game />} />
          <Route path="/replay" element={<Replay />} />
          <Route path="/ending" element={<Ending />} />
          <Route path="*" element={<Navigate to="/splash" replace />} />
        </Routes>
      </SensoryProvider>
    </HashRouter>
  );
}
