import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter as Router, useRoutes } from 'react-router-dom';
import { Spin } from 'antd';
import './App.css';
import { publicRoutes } from './routes/index.jsx';

import { Provider } from './store/Provider';

const AppRoutes = () => {
    return (
        <Suspense
            fallback={
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
                    <Spin size="large" />
                </div>
            }
        >
            {useRoutes(publicRoutes)}
        </Suspense>
    );
};

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <Router>
            <Provider>
                <AppRoutes />
            </Provider>
        </Router>
    </StrictMode>,
);
