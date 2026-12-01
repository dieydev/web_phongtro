import { lazy } from 'react';
import Layout from '../Components/Layout/Layout';
import HomePage from '../Components/HomePage/HomePage';

const DetailPost = lazy(() => import('../Pages/DetailPost/DetailPost'));
const LoginUser = lazy(() => import('../Pages/LoginUser/LoginUser'));
const RegisterUser = lazy(() => import('../Pages/RegisterUser/RegisterUser'));
const Admin = lazy(() => import('../Pages/Admin/Index'));
const InfoUser = lazy(() => import('../Pages/InfoUser/InfoUser'));
const ForgotPassword = lazy(() => import('../Pages/ForgotPassword/ForgotPassword'));
const AISearch = lazy(() => import('../Pages/AISearch/AISearch'));

export const publicRoutes = [
    {
        path: '/',
        element: <Layout />,
        children: [
            { path: '', element: <HomePage /> },
            { path: 'chi-tiet-tin-dang/:id', element: <DetailPost /> },
            { path: 'trang-ca-nhan', element: <InfoUser /> },
            { path: 'search/:value', element: <AISearch /> },
        ],
    },
    { path: '/login', element: <LoginUser /> },
    { path: '/register', element: <RegisterUser /> },
    { path: '/admin', element: <Admin /> },
    { path: '/forgot-password', element: <ForgotPassword /> },
];
