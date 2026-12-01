import { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Table, Progress, Avatar, Tag, Empty, Button } from 'antd';
import { Column, Area, Pie } from '@ant-design/plots';
import {
    UserOutlined,
    HomeOutlined,
    DollarOutlined,
    ShoppingOutlined,
    ArrowUpOutlined,
    ArrowDownOutlined,
    CheckCircleOutlined,
    ClockCircleOutlined,
    CloseCircleOutlined,
    CrownOutlined,
    DownloadOutlined,
} from '@ant-design/icons';
import classNames from 'classnames/bind';
import styles from './Dashborad.module.scss';
import { requestGetAdminStats } from '../../../../config/request';
import { exportToCsv } from '../../../../utils/exportCsv';

const cx = classNames.bind(styles);

const CHART_COLORS = ['#e51f40', '#f97316', '#0ea5e9', '#10b981', '#8b5cf6'];

function Dashboard() {
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalUsers: 0,
        totalPosts: 0,
        totalTransactions: 0,
        totalRevenue: 0,
        userGrowth: 0,
        postGrowth: 0,
        transactionGrowth: 0,
        revenueGrowth: 0,
    });
    const [postsData, setPostsData] = useState([]);
    const [revenueData, setRevenueData] = useState([]);
    const [postsByCategory, setPostsByCategory] = useState([]);
    const [paymentMethods, setPaymentMethods] = useState([]);
    const [recentTransactions, setRecentTransactions] = useState([]);
    const [topUsers, setTopUsers] = useState([]);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const res = await requestGetAdminStats();
                if (res && res.metadata) {
                    setStats({
                        totalUsers: res.metadata.totalUsers || 0,
                        totalPosts: res.metadata.totalPosts || 0,
                        totalTransactions: res.metadata.totalTransactions || 0,
                        totalRevenue: res.metadata.totalRevenue || 0,
                        totalRecharged: res.metadata.totalRecharged || 0,
                        totalUnusedBalance: res.metadata.totalUnusedBalance || 0,
                        totalHeldBalance: res.metadata.totalHeldBalance || 0,
                        totalServiceFee: res.metadata.totalServiceFee || 0,
                        totalRefunded: res.metadata.totalRefunded || 0,
                        userGrowth: res.metadata.userGrowth || 0,
                        postGrowth: res.metadata.postGrowth || 0,
                        transactionGrowth: res.metadata.transactionGrowth || 0,
                        revenueGrowth: res.metadata.revenueGrowth || 0,
                    });

                    setPostsData(res.metadata.postsData || []);
                    setRevenueData(res.metadata.revenueData || []);
                    setPostsByCategory(res.metadata.postsByCategory || []);
                    setPaymentMethods(res.metadata.paymentMethods || []);
                    setRecentTransactions(res.metadata.recentTransactions || []);
                    setTopUsers(res.metadata.topUsers || []);
                }
            } catch (error) {
                console.error('Error fetching admin stats:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // 1. Column chart: Posts last 7 days
    const columnConfig = {
        data: postsData,
        xField: 'date',
        yField: 'posts',
        height: 300,
        style: {
            fill: '#e51f40',
            radiusTopLeft: 6,
            radiusTopRight: 6,
        },
        label: {
            text: 'posts',
            position: 'inside',
            style: {
                fill: '#fff',
                fontWeight: 600,
            },
        },
        axis: {
            x: { title: 'Ngày' },
            y: { title: 'Số tin đăng' },
        },
    };

    // 2. Area chart: Revenue last 7 days
    const areaConfig = {
        data: revenueData,
        xField: 'date',
        yField: 'revenue',
        height: 300,
        style: {
            fill: 'linear-gradient(-90deg, rgba(14,165,233,0.05) 0%, rgba(14,165,233,0.3) 100%)',
        },
        line: {
            style: {
                stroke: '#0ea5e9',
                lineWidth: 2.5,
            },
        },
        point: {
            sizeField: 4,
            style: {
                fill: '#0ea5e9',
                stroke: '#fff',
                lineWidth: 1.5,
            },
        },
        axis: {
            x: { title: 'Ngày' },
            y: {
                title: 'Doanh thu (VNĐ)',
                labelFormatter: (v) => `${(v / 1000).toLocaleString()}k`,
            },
        },
    };

    // 3. Pie (Donut) chart: Posts by Category
    const categoryPieConfig = {
        data: postsByCategory,
        angleField: 'value',
        colorField: 'type',
        height: 300,
        innerRadius: 0.6,
        scale: {
            color: { range: CHART_COLORS },
        },
        label: {
            text: 'value',
            style: { fontWeight: 'bold' },
        },
        legend: {
            color: {
                position: 'bottom',
                layout: { justifyContent: 'center' },
            },
        },
    };

    // 4. Pie (Donut) chart: Payment Methods
    const paymentPieConfig = {
        data: paymentMethods,
        angleField: 'value',
        colorField: 'type',
        height: 300,
        innerRadius: 0.6,
        scale: {
            color: { range: ['#ff6b4a', '#991b2e', '#f59e0b', '#e51f40'] },
        },
        label: {
            text: 'value',
            style: { fontWeight: 'bold' },
        },
        legend: {
            color: {
                position: 'bottom',
                layout: { justifyContent: 'center' },
            },
        },
    };

    const transactionColumns = [
        {
            title: 'Người dùng',
            dataIndex: 'username',
            key: 'username',
            render: (text) => (
                <div className={cx('user-cell')}>
                    <Avatar icon={<UserOutlined />} className={cx('user-avatar')} />
                    <div className={cx('user-name')}>{text}</div>
                </div>
            ),
        },
        {
            title: 'Số tiền',
            dataIndex: 'amount',
            key: 'amount',
            render: (amount) => (
                <div className={cx('amount-cell')}>
                    <DollarOutlined className={cx('amount-icon')} />
                    <span>{Number(amount || 0).toLocaleString('vi-VN')} đ</span>
                </div>
            ),
        },
        {
            title: 'Phương thức',
            dataIndex: 'typePayment',
            key: 'typePayment',
            render: (type) => (
                <Tag color="volcano" className={cx('payment-tag')}>
                    {(type || '').toUpperCase()}
                </Tag>
            ),
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (status) => {
                const statusConfig = {
                    completed: { color: 'success', icon: <CheckCircleOutlined />, text: 'Thành công' },
                    success: { color: 'success', icon: <CheckCircleOutlined />, text: 'Thành công' },
                    pending: { color: 'warning', icon: <ClockCircleOutlined />, text: 'Đang xử lý' },
                    failed: { color: 'error', icon: <CloseCircleOutlined />, text: 'Thất bại' },
                };

                const config = statusConfig[status] || {
                    color: 'default',
                    icon: <ClockCircleOutlined />,
                    text: status,
                };

                return (
                    <Tag icon={config.icon} color={config.color} className={cx('status-tag')}>
                        {config.text}
                    </Tag>
                );
            },
        },
        {
            title: 'Ngày',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: (date) => (
                <div className={cx('date-cell')}>
                    {new Date(date).toLocaleDateString('vi-VN', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                    })}
                </div>
            ),
        },
    ];

    const handleExportReport = () => {
        const headers = [
            { key: 'date', label: 'Ngày' },
            { key: 'posts', label: 'Số tin đăng' },
            { key: 'revenue', label: 'Doanh thu nạp tiền (VNĐ)' },
        ];
        const merged = postsData.map((p, idx) => ({
            date: p.date,
            posts: p.posts || 0,
            revenue: revenueData[idx]?.revenue || 0,
        }));
        merged.push({
            date: 'TỔNG HỆ THỐNG',
            posts: stats.totalPosts,
            revenue: stats.totalRevenue,
        });
        exportToCsv(`bao-cao-he-thong-${new Date().toISOString().slice(0, 10)}.csv`, headers, merged);
    };

    return (
        <div className={cx('wrapper')}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
                <Button type="primary" icon={<DownloadOutlined />} onClick={handleExportReport}>
                    Xuất báo cáo thống kê (CSV / Excel)
                </Button>
            </div>
            {/* Top 4 KPI Stat Cards */}
            <Row gutter={[16, 16]}>
                <Col xs={24} sm={12} lg={6}>
                    <Card className={cx('stat-card')} bordered={false}>
                        <div className={cx('stat-icon', 'users')}>
                            <UserOutlined />
                        </div>
                        <Statistic
                            title="Tổng người dùng"
                            value={stats.totalUsers}
                            loading={loading}
                            suffix={
                                <span className={cx('growth', stats.userGrowth >= 0 ? 'positive' : 'negative')}>
                                    {stats.userGrowth >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                                    {Math.abs(stats.userGrowth)}%
                                </span>
                            }
                        />
                        <Progress percent={75} showInfo={false} strokeColor="#e51f40" />
                    </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <Card className={cx('stat-card')} bordered={false}>
                        <div className={cx('stat-icon', 'posts')}>
                            <HomeOutlined />
                        </div>
                        <Statistic
                            title="Tổng tin đăng"
                            value={stats.totalPosts}
                            loading={loading}
                            suffix={
                                <span className={cx('growth', stats.postGrowth >= 0 ? 'positive' : 'negative')}>
                                    {stats.postGrowth >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                                    {Math.abs(stats.postGrowth)}%
                                </span>
                            }
                        />
                        <Progress percent={65} showInfo={false} strokeColor="#f97316" />
                    </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <Card className={cx('stat-card')} bordered={false}>
                        <div className={cx('stat-icon', 'transactions')}>
                            <ShoppingOutlined />
                        </div>
                        <Statistic
                            title="Tổng giao dịch nạp"
                            value={stats.totalTransactions}
                            loading={loading}
                            suffix={
                                <span className={cx('growth', stats.transactionGrowth >= 0 ? 'positive' : 'negative')}>
                                    {stats.transactionGrowth >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                                    {Math.abs(stats.transactionGrowth)}%
                                </span>
                            }
                        />
                        <Progress percent={55} showInfo={false} strokeColor="#0ea5e9" />
                    </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <Card className={cx('stat-card')} bordered={false}>
                        <div className={cx('stat-icon', 'revenue')}>
                            <DollarOutlined />
                        </div>
                        <Statistic
                            title="Tổng tiền nạp hệ thống"
                            value={stats.totalRecharged ?? stats.totalRevenue}
                            loading={loading}
                            formatter={(value) => `${Number(value || 0).toLocaleString('vi-VN')} đ`}
                            suffix={
                                <span className={cx('growth', stats.revenueGrowth >= 0 ? 'positive' : 'negative')}>
                                    {stats.revenueGrowth >= 0 ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                                    {Math.abs(stats.revenueGrowth)}%
                                </span>
                            }
                        />
                        <Progress percent={90} showInfo={false} strokeColor="#10b981" />
                    </Card>
                </Col>
            </Row>

            {/* Phân tách chỉ số tài chính theo Mục 5 */}
            <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
                <Col xs={24} sm={12} lg={6}>
                    <Card bordered={false}>
                        <Statistic
                            title="Doanh thu phí dịch vụ thực thu"
                            value={stats.totalServiceFee || 0}
                            formatter={(v) => `${Number(v).toLocaleString('vi-VN')} đ`}
                            valueStyle={{ color: '#16a34a', fontWeight: 700 }}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <Card bordered={false}>
                        <Statistic
                            title="Số dư khả dụng chưa sử dụng"
                            value={stats.totalUnusedBalance || 0}
                            formatter={(v) => `${Number(v).toLocaleString('vi-VN')} đ`}
                            valueStyle={{ color: '#0284c7', fontWeight: 700 }}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <Card bordered={false}>
                        <Statistic
                            title="Số dư đang tạm giữ (chờ duyệt)"
                            value={stats.totalHeldBalance || 0}
                            formatter={(v) => `${Number(v).toLocaleString('vi-VN')} đ`}
                            valueStyle={{ color: '#d97706', fontWeight: 700 }}
                        />
                    </Card>
                </Col>
                <Col xs={24} sm={12} lg={6}>
                    <Card bordered={false}>
                        <Statistic
                            title="Tổng tiền đã hoàn trả"
                            value={stats.totalRefunded || 0}
                            formatter={(v) => `${Number(v).toLocaleString('vi-VN')} đ`}
                            valueStyle={{ color: '#7c3aed', fontWeight: 700 }}
                        />
                    </Card>
                </Col>
            </Row>

            {/* Row 1 of Charts: Column (Posts) + Area (Revenue) */}
            <Row gutter={[16, 16]} className={cx('content-row')}>
                <Col xs={24} lg={12}>
                    <Card
                        title="Tin đăng 7 ngày gần đây"
                        className={cx('chart-card')}
                        loading={loading}
                        bordered={false}
                    >
                        <Column {...columnConfig} />
                    </Card>
                </Col>
                <Col xs={24} lg={12}>
                    <Card
                        title="Doanh thu 7 ngày gần đây"
                        className={cx('chart-card')}
                        loading={loading}
                        bordered={false}
                    >
                        <Area {...areaConfig} />
                    </Card>
                </Col>
            </Row>

            {/* Row 2 of Charts: Donut (Categories) + Donut (Payment Methods) */}
            <Row gutter={[16, 16]} className={cx('content-row')}>
                <Col xs={24} lg={12}>
                    <Card
                        title="Phân bố tin theo loại phòng"
                        className={cx('chart-card')}
                        loading={loading}
                        bordered={false}
                    >
                        {postsByCategory.length > 0 ? (
                            <Pie {...categoryPieConfig} />
                        ) : (
                            <Empty description="Chưa có dữ liệu loại phòng" />
                        )}
                    </Card>
                </Col>
                <Col xs={24} lg={12}>
                    <Card
                        title="Tỉ lệ phương thức nạp tiền"
                        className={cx('chart-card')}
                        loading={loading}
                        bordered={false}
                    >
                        {paymentMethods.length > 0 ? (
                            <Pie {...paymentPieConfig} />
                        ) : (
                            <Empty description="Chưa có dữ liệu giao dịch" />
                        )}
                    </Card>
                </Col>
            </Row>

            {/* Recent Transactions + Top Users */}
            <Row gutter={[16, 16]} className={cx('content-row')}>
                <Col xs={24} lg={16}>
                    <Card title="Lịch sử nạp tiền gần đây" className={cx('table-card')} loading={loading} bordered={false}>
                        <Table
                            dataSource={recentTransactions}
                            columns={transactionColumns}
                            rowKey="_id"
                            pagination={{ pageSize: 5 }}
                            className={cx('transactions-table')}
                        />
                    </Card>
                </Col>
                <Col xs={24} lg={8}>
                    <Card title="Top người đăng tin" className={cx('users-card')} loading={loading} bordered={false}>
                        <div className={cx('top-users')}>
                            {topUsers.map((user, index) => (
                                <div key={user.id} className={cx('user-item')}>
                                    <div className={cx('user-rank', { top1: index === 0 })}>
                                        {index === 0 ? <CrownOutlined /> : index + 1}
                                    </div>
                                    <Avatar
                                        src={user.avatar}
                                        icon={!user.avatar && <UserOutlined />}
                                        className={cx('user-avatar')}
                                    />
                                    <div className={cx('user-info')}>
                                        <div className={cx('user-name')}>{user.name}</div>
                                        <div className={cx('user-posts')}>{user.posts} tin đăng</div>
                                    </div>
                                    <Tag color="red">{user.posts} tin</Tag>
                                </div>
                            ))}
                        </div>
                    </Card>
                </Col>
            </Row>
        </div>
    );
}

export default Dashboard;
