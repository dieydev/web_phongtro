import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Header from '../Header/Header';
import Footer from '../Footer/Footer';
import { useSocket } from '../../hooks/useSocket';
import { message } from 'antd';
import GlobalMessaging from '../../utils/GlobalMessaging/GlobalMessaging';
import Chatbot from '../../utils/Chatbot/Chatbot';

function Layout() {
    const { dataFavourite } = useSocket();

    useEffect(() => {
        if (dataFavourite !== null) {
            return message.success(dataFavourite);
        }
    }, [dataFavourite]);

    return (
        <div className="wrapper">
            <header>
                <Header />
            </header>

            <main className="main">
                <Outlet />
            </main>

            <Footer />

            <Chatbot />
            <GlobalMessaging />
        </div>
    );
}

export default Layout;
