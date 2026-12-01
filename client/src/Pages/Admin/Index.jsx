import { useEffect, useState, useCallback } from 'react';
import { Layout, Menu, Avatar, Button, Badge, Popover, List, Tag, Empty, Card, Table, Row, Col, Statistic, notification } from 'antd';
import { Column } from '@ant-design/plots';
import {
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    DashboardOutlined,
    UserOutlined,
    TeamOutlined,
    HomeOutlined,
    DollarOutlined,
    ArrowLeftOutlined,
    AuditOutlined,
    BellOutlined,
    CrownOutlined,
    CheckCircleOutlined,
    SearchOutlined,
    LogoutOutlined,
    ShopOutlined,
    FlagOutlined,
    TagsOutlined,
    DownloadOutlined,
    CustomerServiceOutlined,
    SettingOutlined,
    HistoryOutlined,
    SafetyCertificateOutlined,
} from '@ant-design/icons';
import { exportToCsv } from '../../utils/exportCsv';
import { Link, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import dayjs from 'dayjs';
import logo from '../../assets/images/logo.png';
import {
    requestAdminGetReports,
    requestGetAdmin,
    requestGetAllPosts,
    requestGetHotSearch,
    requestLogout,
    requestToggleAdmin2FA,
} from '../../config/request';
import { useStore } from '../../hooks/useStore';
import Dashboard from './Components/Dashborad/Dashborad';
import classNames from 'classnames/bind';
import styles from './Index.module.scss';

import ManagerUser from './Components/ManagerUser/ManagerUser';
import ManagerPost from './Components/ManagerPost/ManagerPost';
import ManagerRechange from './Components/ManagerRechange/ManagerRechange';
import ManagerReport from './Components/ManagerReport/ManagerReport';
import ManagerPricing from './Components/ManagerPricing/ManagerPricing';
import ManagerSupport from './Components/ManagerSupport/ManagerSupport';
import ManagerSiteConfig from './Components/ManagerSiteConfig/ManagerSiteConfig';
import ManagerAuditLogs from './Components/ManagerAuditLogs/ManagerAuditLogs';

const { Header, Sider, Content } = Layout;
const cx = classNames.bind(styles);

const PAGE_TITLES = {
    dashboard: 'Tổng quan hệ thống',
    users: 'Tất cả người dùng',
    landlords: 'Quản lý Chủ trọ',
    tenants: 'Quản lý Người thuê trọ',
    posts: 'Tất cả bài viết',
    approve: 'Duyệt bài đăng chờ duyệt',
    'active-posts': 'Bài viết đã duyệt',
    'vip-posts': 'Danh sách tin VIP',
    reports: 'Báo cáo vi phạm',
    pricing: 'Quản lý bảng giá dịch vụ',
    transactions: 'Quản lý giao dịch & Đối soát',
    support: 'Hỗ trợ giao dịch & Hoàn tiền',
    'site-config': 'Cấu hình Website & Chính sách',
    'audit-logs': 'Nhật ký & Lịch sử quản trị',
    keywords: 'Từ khóa tìm kiếm phổ biến',
};

function Admin() {
    const { dataUser, fetchAuth } = useStore();
    const [collapsed, setCollapsed] = useState(false);
    const [type, setType] = useState('dashboard');
    const [pendingPosts, setPendingPosts] = useState([]);
    const [pendingReportsCount, setPendingReportsCount] = useState(0);
    const [hotKeywords, setHotKeywords] = useState([]);
    const [bellOpen, setBellOpen] = useState(false);
    const navigate = useNavigate();

    const fetchPendingReports = useCallback(async () => {
        try {
            const res = await requestAdminGetReports({ status: 'pending' });
            setPendingReportsCount(res?.metadata?.length || 0);
        } catch {
            // ignore
        }
    }, []);

    const fetchPendingPosts = useCallback(async () => {
        try {
            const res = await requestGetAllPosts({ status: 'inactive' });
            if (res && res.metadata) {
                setPendingPosts(res.metadata);
            }
        } catch (error) {
            console.error('Error fetching pending posts:', error);
        }
    }, []);

    useEffect(() => {
        document.title = 'Quản trị - Phòng Trọ XH';
        const fetchData = async () => {
            try {
                await requestGetAdmin();
                fetchPendingPosts();
                fetchPendingReports();
                const kwRes = await requestGetHotSearch().catch(() => null);
                if (kwRes?.metadata) {
                    setHotKeywords(kwRes.metadata);
                }
            } catch (error) {
                navigate('/');
            }
        };
        fetchData();
    }, [navigate, fetchPendingPosts, fetchPendingReports]);

    useEffect(() => {
        const socketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || 'http://localhost:3000';
        const socket = io(socketUrl, {
            transports: ['websocket'],
            withCredentials: true,
        });

        socket.on('newPostPending', (newPost) => {
            setPendingPosts((prev) => {
                if (prev.some((p) => p._id === newPost._id)) return prev;
                return [newPost, ...prev];
            });

            notification.info({
                message: 'Có bài đăng mới chờ duyệt!',
                description: `${newPost.username || 'Chủ trọ'} vừa đăng "${newPost.title}"`,
                placement: 'topRight',
                duration: 6,
                onClick: () => setType('approve'),
                style: { cursor: 'pointer' },
            });
        });

        socket.on('newLandlordRequest', (reqInfo) => {
            notification.info({
                message: 'Có yêu cầu đăng ký Chủ trọ mới!',
                description: `${reqInfo.fullName} (${reqInfo.phone}) tại ${reqInfo.address}`,
                placement: 'topRight',
                duration: 6,
                onClick: () => setType('users'),
                style: { cursor: 'pointer' },
            });
        });

        socket.on('newReportPending', (rep) => {
            setPendingReportsCount((prev) => prev + 1);
            notification.warning({
                message: 'Có báo cáo vi phạm mới!',
                description: `"${rep.postTitle}" — ${rep.reason}`,
                placement: 'topRight',
                duration: 6,
                onClick: () => setType('reports'),
                style: { cursor: 'pointer' },
            });
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    const handleLogout = async () => {
        try {
            await requestLogout();
            navigate('/login');
            window.location.reload();
        } catch (error) {
            console.error(error);
        }
    };

    const notificationContent = (
        <div className={cx('notif-popover')}>
            <div className={cx('notif-header')}>
                <span>Bài đăng chờ duyệt ({pendingPosts.length})</span>
                {pendingPosts.length > 0 && (
                    <Button
                        type="link"
                        size="small"
                        onClick={() => {
                            setType('approve');
                            setBellOpen(false);
                        }}
                    >
                        Xem tất cả
                    </Button>
                )}
            </div>
            {pendingPosts.length > 0 ? (
                <List
                    className={cx('notif-list')}
                    dataSource={pendingPosts.slice(0, 6)}
                    renderItem={(item) => (
                        <List.Item
                            className={cx('notif-item')}
                            onClick={() => {
                                setType('approve');
                                setBellOpen(false);
                            }}
                        >
                            <div className={cx('notif-item-body')}>
                                <div className={cx('notif-title')}>{item.title}</div>
                                <div className={cx('notif-meta')}>
                                    <span>Chủ trọ: {item.username}</span>
                                    <Tag color="orange" style={{ margin: 0 }}>
                                        {dayjs(item.createdAt).format('HH:mm DD/MM')}
                                    </Tag>
                                </div>
                            </div>
                        </List.Item>
                    )}
                />
            ) : (
                <div style={{ padding: '20px 0' }}>
                    <Empty description="Không có bài đăng chờ duyệt" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                </div>
            )}
        </div>
    );

    const menuItems = [
        {
            key: 'dashboard',
            icon: <DashboardOutlined />,
            label: 'Tổng quan',
            onClick: () => setType('dashboard'),
        },
        {
            key: 'user-group',
            icon: <TeamOutlined />,
            label: 'Quản lý người dùng',
            children: [
                {
                    key: 'users',
                    icon: <UserOutlined />,
                    label: 'Tất cả tài khoản',
                    onClick: () => setType('users'),
                },
                {
                    key: 'landlords',
                    icon: <ShopOutlined />,
                    label: 'Chủ trọ',
                    onClick: () => setType('landlords'),
                },
                {
                    key: 'tenants',
                    icon: <UserOutlined />,
                    label: 'Người thuê trọ',
                    onClick: () => setType('tenants'),
                },
            ],
        },
        {
            key: 'post-group',
            icon: <HomeOutlined />,
            label: 'Quản lý bài viết',
            children: [
                {
                    key: 'posts',
                    icon: <HomeOutlined />,
                    label: 'Tất cả bài viết',
                    onClick: () => setType('posts'),
                },
                {
                    key: 'approve',
                    icon: <AuditOutlined />,
                    label: (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span>Duyệt bài đăng</span>
                            {pendingPosts.length > 0 && (
                                <Badge count={pendingPosts.length} size="small" style={{ backgroundColor: '#ff6b00' }} />
                            )}
                        </div>
                    ),
                    onClick: () => setType('approve'),
                },
                {
                    key: 'active-posts',
                    icon: <CheckCircleOutlined />,
                    label: 'Tin đã duyệt',
                    onClick: () => setType('active-posts'),
                },
                {
                    key: 'vip-posts',
                    icon: <CrownOutlined />,
                    label: 'Tin VIP nổi bật',
                    onClick: () => setType('vip-posts'),
                },
                {
                    key: 'reports',
                    icon: <FlagOutlined />,
                    label: (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span>Báo cáo vi phạm</span>
                            {pendingReportsCount > 0 && (
                                <Badge count={pendingReportsCount} size="small" style={{ backgroundColor: '#ef4444' }} />
                            )}
                        </div>
                    ),
                    onClick: () => setType('reports'),
                },
            ],
        },
        {
            key: 'pricing',
            icon: <TagsOutlined />,
            label: 'Bảng giá dịch vụ',
            onClick: () => setType('pricing'),
        },
        {
            key: 'transactions',
            icon: <DollarOutlined />,
            label: 'Giao dịch & Đối soát',
            onClick: () => setType('transactions'),
        },
        {
            key: 'support',
            icon: <CustomerServiceOutlined />,
            label: 'Hỗ trợ & Hoàn tiền',
            onClick: () => setType('support'),
        },
        {
            key: 'site-config',
            icon: <SettingOutlined />,
            label: 'Cấu hình & Chính sách',
            onClick: () => setType('site-config'),
        },
        {
            key: 'audit-logs',
            icon: <HistoryOutlined />,
            label: 'Nhật ký hoạt động',
            onClick: () => setType('audit-logs'),
        },
        {
            key: 'keywords',
            icon: <SearchOutlined />,
            label: 'Từ khóa tìm kiếm',
            onClick: () => setType('keywords'),
        },
        { type: 'divider' },
        {
            key: 'go-home',
            icon: <ArrowLeftOutlined />,
            label: 'Về trang chủ',
            onClick: () => navigate('/'),
        },
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: 'Đăng xuất',
            danger: true,
            onClick: handleLogout,
        },
    ];

    return (
        <Layout className={cx('admin-layout')}>
            <Sider trigger={null} collapsible collapsed={collapsed} className={cx('sider')} width={250} theme="light">
                <Link to="/" className={cx('logo')}>
                    <img src={logo} alt="PhongTroXH" className={cx('logo-img', { collapsed })} />
                    {!collapsed && <span className={cx('logo-badge')}>Admin</span>}
                </Link>
                <Menu
                    theme="light"
                    mode="inline"
                    selectedKeys={[type]}
                    defaultOpenKeys={['user-group', 'post-group']}
                    items={menuItems}
                    className={cx('menu')}
                />
            </Sider>
            <Layout className={cx('main-area')}>
                <Header className={cx('header')}>
                    <div className={cx('header-left')}>
                        {collapsed ? (
                            <MenuUnfoldOutlined className={cx('trigger')} onClick={() => setCollapsed(!collapsed)} />
                        ) : (
                            <MenuFoldOutlined className={cx('trigger')} onClick={() => setCollapsed(!collapsed)} />
                        )}
                        <h2 className={cx('page-title')}>{PAGE_TITLES[type]}</h2>
                    </div>
                    <div className={cx('header-right')}>
                        <Button
                            size="small"
                            type={dataUser?.twoFactorEnabled ? 'primary' : 'default'}
                            icon={<SafetyCertificateOutlined />}
                            onClick={async () => {
                                try {
                                    const res = await requestToggleAdmin2FA({ enabled: !dataUser?.twoFactorEnabled });
                                    notification.success({ message: res.message });
                                    fetchAuth();
                                } catch (err) {
                                    notification.error({ message: err?.response?.data?.message || 'Không thể đổi cài đặt 2FA' });
                                }
                            }}
                        >
                            2FA: {dataUser?.twoFactorEnabled ? 'BẬT' : 'TẮT'}
                        </Button>
                        <Popover
                            content={notificationContent}
                            trigger="click"
                            open={bellOpen}
                            onOpenChange={setBellOpen}
                            placement="bottomRight"
                        >
                            <Badge count={pendingPosts.length} overflowCount={99}>
                                <Button
                                    type="text"
                                    icon={<BellOutlined />}
                                    className={cx('bell-btn')}
                                    aria-label="Thông báo bài đăng mới"
                                />
                            </Badge>
                        </Popover>
                        <Link to="/">
                            <Button icon={<ArrowLeftOutlined />} className={cx('btn-home')}>
                                Về trang chủ
                            </Button>
                        </Link>
                        <div className={cx('user-info')}>
                            <Avatar icon={<UserOutlined />} className={cx('avatar')} />
                            <div className={cx('user-details')}>
                                <span className={cx('username')}>Administrator</span>
                                <span className={cx('role')}>Quản trị viên</span>
                            </div>
                        </div>
                    </div>
                </Header>
                <Content className={cx('content')}>
                    {type === 'dashboard' && <Dashboard />}
                    {type === 'users' && <ManagerUser defaultRoleFilter="all" />}
                    {type === 'landlords' && <ManagerUser defaultRoleFilter="landlord" />}
                    {type === 'tenants' && <ManagerUser defaultRoleFilter="user" />}
                    {type === 'posts' && <ManagerPost defaultFilter="all" defaultTypeNews="all" onPostsChanged={fetchPendingPosts} />}
                    {type === 'approve' && <ManagerPost defaultFilter="inactive" defaultTypeNews="all" onPostsChanged={fetchPendingPosts} />}
                    {type === 'active-posts' && <ManagerPost defaultFilter="active" defaultTypeNews="all" onPostsChanged={fetchPendingPosts} />}
                    {type === 'vip-posts' && <ManagerPost defaultFilter="all" defaultTypeNews="vip" onPostsChanged={fetchPendingPosts} />}
                    {type === 'reports' && <ManagerReport onReportsChanged={fetchPendingReports} />}
                    {type === 'pricing' && <ManagerPricing />}
                    {type === 'transactions' && <ManagerRechange />}
                    {type === 'support' && <ManagerSupport />}
                    {type === 'site-config' && <ManagerSiteConfig />}
                    {type === 'audit-logs' && <ManagerAuditLogs />}
                    {type === 'keywords' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                            <Row gutter={[16, 16]}>
                                <Col xs={24} md={8}>
                                    <Card>
                                        <Statistic title="Tổng từ khóa ghi nhận" value={hotKeywords.length} />
                                    </Card>
                                </Col>
                                <Col xs={24} md={8}>
                                    <Card>
                                        <Statistic
                                            title="Tổng lượt tìm kiếm"
                                            value={hotKeywords.reduce((s, k) => s + Number(k.count || 1), 0)}
                                        />
                                    </Card>
                                </Col>
                                <Col xs={24} md={8}>
                                    <Card>
                                        <Statistic
                                            title="Xu hướng hàng đầu"
                                            value={
                                                [...hotKeywords].sort((a, b) => (b.count || 0) - (a.count || 0))[0]?.title ||
                                                'Chưa có'
                                            }
                                        />
                                    </Card>
                                </Col>
                            </Row>

                            {hotKeywords.length > 0 && (
                                <Card title="Biểu đồ phân tích xu hướng tìm kiếm (Top 10)">
                                    <Column
                                        data={[...hotKeywords]
                                            .sort((a, b) => (b.count || 0) - (a.count || 0))
                                            .slice(0, 10)
                                            .map((k) => ({ title: k.title, count: k.count || 1 }))}
                                        xField="title"
                                        yField="count"
                                        height={260}
                                        style={{ fill: '#e51f40', radiusTopLeft: 6, radiusTopRight: 6 }}
                                    />
                                </Card>
                            )}

                            <Card
                                title="Từ khóa tìm kiếm phổ biến"
                                extra={
                                    <Button
                                        icon={<DownloadOutlined />}
                                        onClick={() =>
                                            exportToCsv(
                                                `xu-huong-tim-kiem-${new Date().toISOString().slice(0, 10)}.csv`,
                                                [
                                                    { key: 'title', label: 'Từ khóa' },
                                                    { key: 'count', label: 'Lượt tìm kiếm' },
                                                ],
                                                hotKeywords.map((k) => ({ title: k.title, count: k.count || 1 })),
                                            )
                                        }
                                    >
                                        Xuất CSV
                                    </Button>
                                }
                            >
                                <Table
                                    dataSource={[...hotKeywords].sort((a, b) => (b.count || 0) - (a.count || 0))}
                                    rowKey={(r) => r._id || r.title}
                                    pagination={{ pageSize: 10 }}
                                    columns={[
                                        { title: 'Từ khóa', dataIndex: 'title', key: 'title' },
                                        {
                                            title: 'Lượt tìm kiếm',
                                            dataIndex: 'count',
                                            key: 'count',
                                            render: (c) => <Tag color="red">{c || 1} lượt</Tag>,
                                        },
                                    ]}
                                />
                            </Card>
                        </div>
                    )}
                </Content>
            </Layout>
        </Layout>
    );
}

export default Admin;
