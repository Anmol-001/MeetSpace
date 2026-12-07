import ReactDOM from 'react-dom/client';
import Modal from 'react-modal';
import '@fontsource-variable/instrument-sans';
import '@fontsource-variable/jetbrains-mono';
import 'react-contexify/dist/ReactContexify.css';
import './index.css';
import App from './App.tsx';
import { ThemeProvider } from './contexts/ThemeProvider';
import { ToastProvider } from './contexts/ToastProvider';

Modal.setAppElement('#root');
ReactDOM.createRoot(document.getElementById('root')!).render(
    <ThemeProvider>
        <ToastProvider>
            <App />
        </ToastProvider>
    </ThemeProvider>,
);
