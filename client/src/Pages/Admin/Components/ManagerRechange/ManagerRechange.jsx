import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Table, Space, Tag, Button, Modal, Select, Input, message } from 'antd';
import { AuditOutlined } from '@ant-design/icons';
import moment from 'moment';
import { requestAdminReconcilePayment, requestGetRechargeStats } from '../../../../config/request';

function ManagerRechange() {
    const [rechargeStats, setRechargeStats] = useState({
        totalTransactions: 0,
        totalRevenue: 0,
    });
    const [rechargeData, setRechargeData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [reconcileModal, setReconcileModal] = useState(null);
    const [reconcileStatus, setReconcileStatus] = useState('matched');
    const [reconcileNote, setReconcileNote] = useState('');

    const fetchRechargeData = async () => {
        try {
            setLoading(true);
            const response = await requestGetRechargeStats();
            const { metadata } = response;
            setRechargeStats({
                totalTransactions: metadata.totalTransactions,
                totalRevenue: metadata.totalRevenue,
            });
            setRechargeData(metadata.transactions || []);
        } catch (error) {
            console.error('Error fetching recharge data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRechargeData();
    }, []);

    const handleReconcile = async () => {
        try {
            const res = await requestAdminReconcilePayment({
                rechargeId: reconcileModal._id,
                reconcileStatus,
                reconcileNote,
            });
            message.success(res.message);
            setReconcileModal(null);
            fetchRechargeData();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Đối soát thất bại');
        }
    };

    const columns = [
        {
            title: 'Người dùng',
            dataIndex: 'username',
            key: 'username',
        },
        {
            title: 'Mã tham chiếu cổng TT',
            dataIndex: 'transactionRef',
            key: 'transactionRef',
            render: (ref, r) => ref || r.key,
        },
        {
            title: 'Số tiền',
            dataIndex: 'amount',
            key: 'amount',
            render: (amount) => `${Number(amount || 0).toLocaleString('vi-VN')} VNĐ`,
        },
        {
            title: 'Phương thức',
            dataIndex: 'typePayment',
            key: 'typePayment',
            render: (t) => <Tag color={t === 'MOMO' ? 'pink' : 'blue'}>{t}</Tag>,
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (status, r) => (
                <Space direction="vertical" size={2}>
                    <Tag color={status === 'success' ? 'green' : 'red'}>
                        {status === 'success' ? 'Thành công' : 'Thất bại'}
                    </Tag>
                    {r.gatewayVerified && <Tag color="cyan">Đã xác thực chữ ký</Tag>}
                </Space>
            ),
        },
        {
            title: 'Đối soát',
            dataIndex: 'reconcileStatus',
            key: 'reconcileStatus',
            render: (rs, r) => (
                <div>
                    <Tag color={rs === 'matched' ? 'green' : rs === 'mismatch' ? 'red' : 'orange'}>
                        {rs === 'matched' ? 'Khớp số liệu' : rs === 'mismatch' ? 'Sai lệch' : 'Chờ đối soát'}
                    </Tag>
                    {r.reconcileNote && <div style={{ fontSize: 11, color: '#64748b' }}>{r.reconcileNote}</div>}
                </div>
            ),
        },
        {
            title: 'Ngày tạo',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: (date) => moment(date).format('DD/MM/YYYY HH:mm'),
        },
        {
            title: 'Thao tác',
            key: 'action',
            render: (_, r) => (
                <Button
                    size="small"
                    icon={<AuditOutlined />}
                    onClick={() => {
                        setReconcileModal(r);
                        setReconcileStatus(r.reconcileStatus || 'matched');
                        setReconcileNote(r.reconcileNote || '');
                    }}
                >
                    Đối soát
                </Button>
            ),
        },
    ];

    return (
        <div style={{ padding: '12px' }}>
            <Space direction="vertical" size="large" style={{ width: '100%' }}>
                <Row gutter={16}>
                    <Col xs={24} md={12}>
                        <Card>
                            <Statistic title="Tổng số giao dịch nạp tiền" value={rechargeStats.totalTransactions} loading={loading} />
                        </Card>
                    </Col>
                    <Col xs={24} md={12}>
                        <Card>
                            <Statistic
                                title="Tổng tiền đã nạp vào ví"
                                value={rechargeStats.totalRevenue}
                                loading={loading}
                                formatter={(value) => `${Number(value || 0).toLocaleString('vi-VN')} VNĐ`}
                            />
                        </Card>
                    </Col>
                </Row>

                <Card title="Danh sách giao dịch & Đối soát thanh toán">
                    <Table
                        columns={columns}
                        dataSource={rechargeData}
                        loading={loading}
                        rowKey="key"
                        pagination={{ pageSize: 10 }}
                        scroll={{ x: 'max-content' }}
                    />
                </Card>
            </Space>

            <Modal
                title="Đối soát giao dịch thanh toán"
                open={Boolean(reconcileModal)}
                onCancel={() => setReconcileModal(null)}
                onOk={handleReconcile}
                okText="Lưu kết quả đối soát"
                cancelText="Hủy"
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <Select
                        value={reconcileStatus}
                        onChange={setReconcileStatus}
                        options={[
                            { value: 'matched', label: 'Khớp số liệu cổng thanh toán' },
                            { value: 'mismatch', label: 'Phát hiện sai lệch cần xử lý' },
                            { value: 'pending', label: 'Chờ đối soát lại' },
                        ]}
                    />
                    <Input.TextArea
                        rows={3}
                        value={reconcileNote}
                        onChange={(e) => setReconcileNote(e.target.value)}
                        placeholder="Ghi chú đối soát (mã sao kê ngân hàng/cổng TT)..."
                    />
                </div>
            </Modal>
        </div>
    );
}

export default ManagerRechange;
