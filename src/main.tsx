import { createRoot } from 'react-dom/client';
import '@fontsource/baloo-thambi-2/500.css';
import '@fontsource/baloo-thambi-2/700.css';
import '@fontsource/baloo-thambi-2/800.css';
import '@fontsource/noto-sans-tamil/400.css';
import '@fontsource/noto-sans-tamil/700.css';
import './ui/styles.css';
import App from './ui/App';
import { initNative } from './platform/native';
import { initPWA } from './platform/pwa';

initNative();
initPWA();

createRoot(document.getElementById('root')!).render(<App />);
