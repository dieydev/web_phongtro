import classNames from 'classnames/bind';
import styles from './RechargeUser.module.scss';
import {
    Form,
    Input,
    Radio,
    Button,
    Row,
    Col,
    InputNumber,
    Modal,
    Result,
    Table,
    Tag,
    Typography,
    Tabs,
    Card,
    Statistic,
    Select,
    message,
} from 'antd';
import { CustomerServiceOutlined } from '@ant-design/icons';
import { useState, useEffect } from 'react';
import {
    requestCreateSupportRequest,
    requestGetBalanceTransactions,
    requestGetMySupportRequests,
    requestGetRechargeUser,
    requestPayments,
} from '../../../../config/request';
import { useStore } from '../../../../hooks/useStore';
import dayjs from 'dayjs';

const { Title } = Typography;
const cx = classNames.bind(styles);

const TX_TYPE_LABELS = {
    recharge: { color: 'green', text: 'Nạp tiền' },
    hold: { color: 'orange', text: 'Tạm giữ chờ duyệt' },
    release_hold: { color: 'cyan', text: 'Hoàn trả tạm giữ' },
    post_fee: { color: 'blue', text: 'Phí duyệt bài đăng' },
    renew_fee: { color: 'geekblue', text: 'Phí gia hạn tin' },
    vip_fee: { color: 'gold', text: 'Phí nâng cấp VIP' },
    refund: { color: 'purple', text: 'Hoàn tiền' },
};

function RechargeUser() {
    const [form] = Form.useForm();
    const [paymentMethod, setPaymentMethod] = useState(null);
    const [isSuccessModalVisible, setIsSuccessModalVisible] = useState(false);
    const [paymentData, setPaymentData] = useState(null);
    const [paymentHistory, setPaymentHistory] = useState([]);
    const [balanceLogs, setBalanceLogs] = useState([]);
    const [supportList, setSupportList] = useState([]);
    const [loading, setLoading] = useState(false);
    const [supportModal, setSupportModal] = useState(null);
    const [supportForm] = Form.useForm();
    const [submittingSupport, setSubmittingSupport] = useState(false);

    const { dataUser, dataPayment, setDataPayment } = useStore();

    const fetchAllFinance = async () => {
        setLoading(true);
        try {
            const [resRecharge, resBalance, resSupport] = await Promise.all([
                requestGetRechargeUser().catch(() => null),
                requestGetBalanceTransactions().catch(() => null),
                requestGetMySupportRequests().catch(() => null),
            ]);
            setPaymentHistory(resRecharge?.metadata || []);
            setBalanceLogs(resBalance?.metadata || []);
            setSupportList(resSupport?.metadata || []);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllFinance();
    }, []);

    useEffect(() => {
        if (dataPayment) {
            setPaymentData(dataPayment);
            setIsSuccessModalVisible(true);
            setTimeout(() => {
                setDataPayment(null);
            }, 3000);
            fetchAllFinance();
        }
    }, [dataPayment]);

    const handleSubmit = async (values) => {
        try {
            const data = { typePayment: paymentMethod, amountUser: values.amount };
            const res = await requestPayments(data);
            if (paymentMethod === 'MOMO') {
                window.open(res.metadata.payUrl, '_blank');
            } else if (paymentMethod === 'VNPAY') {
                window.open(res.metadata, '_blank');
            }
        } catch (error) {
            message.error(error?.response?.data?.message || 'Không thể tạo giao dịch thanh toán');
        }
    };

    const handleOpenSupport = (rechargeRecord = null) => {
        setSupportModal(rechargeRecord || {});
        supportForm.setFieldsValue({
            type: 'payment_support',
            amount: rechargeRecord?.amount || 0,
            subject: rechargeRecord?._id ? `Hỗ trợ giao dịch ${rechargeRecord.transactionRef || rechargeRecord._id}` : '',
            description: '',
        });
    };

    const handleSubmitSupport = async () => {
        try {
            const values = await supportForm.validateFields();
            setSubmittingSupport(true);
            const res = await requestCreateSupportRequest({
                ...values,
                rechargeId: supportModal?._id || null,
            });
            message.success(res.message);
            setSupportModal(null);
            fetchAllFinance();
        } catch (error) {
            if (!error?.errorFields) {
                message.error(error?.response?.data?.message || 'Gửi yêu cầu thất bại');
            }
        } finally {
            setSubmittingSupport(false);
        }
    };

    const formatCurrency = (amount) => `${Number(amount || 0).toLocaleString('vi-VN')} VNĐ`;

    const rechargeColumns = [
        {
            title: 'Mã giao dịch',
            dataIndex: 'transactionRef',
            key: 'transactionRef',
            render: (ref, r) => ref || r._id,
        },
        {
            title: 'Số tiền',
            dataIndex: 'amount',
            key: 'amount',
            render: (amount) => formatCurrency(amount),
        },
        {
            title: 'Phương thức',
            dataIndex: 'typePayment',
            key: 'typePayment',
            render: (type) => <Tag color={type === 'MOMO' ? 'pink' : 'blue'}>{type}</Tag>,
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (status) => <Tag color={status === 'success' ? 'green' : status === 'pending' ? 'orange' : 'red'}>{status}</Tag>,
        },
        {
            title: 'Ngày giao dịch',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: (d) => dayjs(d).format('DD/MM/YYYY HH:mm'),
        },
        {
            title: 'Hỗ trợ',
            key: 'action',
            render: (_, record) => (
                <Button size="small" icon={<CustomerServiceOutlined />} onClick={() => handleOpenSupport(record)}>
                    Hỗ trợ / Hoàn tiền
                </Button>
            ),
        },
    ];

    const balanceColumns = [
        {
            title: 'Loại biến động',
            dataIndex: 'type',
            key: 'type',
            render: (t) => {
                const cfg = TX_TYPE_LABELS[t] || { color: 'default', text: t };
                return <Tag color={cfg.color}>{cfg.text}</Tag>;
            },
        },
        {
            title: 'Số tiền',
            dataIndex: 'amount',
            key: 'amount',
            render: (amount, r) => (
                <span style={{ fontWeight: 700, color: ['recharge', 'release_hold', 'refund'].includes(r.type) ? '#16a34a' : '#e51f40' }}>
                    {['recharge', 'release_hold', 'refund'].includes(r.type) ? '+' : '-'}
                    {formatCurrency(amount)}
                </span>
            ),
        },
        {
            title: 'Số dư sau GD',
            dataIndex: 'balanceAfter',
            key: 'balanceAfter',
            render: (val) => formatCurrency(val),
        },
        {
            title: 'Mô tả',
            dataIndex: 'description',
            key: 'description',
        },
        {
            title: 'Thời gian',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: (d) => dayjs(d).format('DD/MM/YYYY HH:mm'),
        },
    ];

    const supportColumns = [
        {
            title: 'Loại',
            dataIndex: 'type',
            key: 'type',
            render: (t) => <Tag color={t === 'refund' ? 'purple' : 'blue'}>{t === 'refund' ? 'Hoàn tiền' : 'Hỗ trợ GD'}</Tag>,
        },
        { title: 'Tiêu đề', dataIndex: 'subject', key: 'subject' },
        {
            title: 'Số tiền',
            dataIndex: 'amount',
            key: 'amount',
            render: (a) => (a > 0 ? formatCurrency(a) : '-'),
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            render: (s, r) => (
                <div>
                    <Tag color={s === 'approved' || s === 'resolved' ? 'green' : s === 'rejected' ? 'red' : 'orange'}>
                        {s === 'approved' ? 'Đã duyệt' : s === 'resolved' ? 'Đã xử lý' : s === 'rejected' ? 'Từ chối' : 'Chờ xử lý'}
                    </Tag>
                    {r.adminNote && <div style={{ fontSize: 12, color: '#64748b' }}>{r.adminNote}</div>}
                </div>
            ),
        },
        {
            title: 'Ngày gửi',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: (d) => dayjs(d).format('DD/MM/YYYY HH:mm'),
        },
    ];

    return (
        <div className={cx('wrapper')}>
            <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
                <Col xs={24} md={12}>
                    <Card>
                        <Statistic
                            title="Số dư khả dụng (chỉ dùng cho dịch vụ đăng tin)"
                            value={Number(dataUser?.balance || 0)}
                            formatter={(v) => formatCurrency(v)}
                            valueStyle={{ color: '#16a34a' }}
                        />
                    </Card>
                </Col>
                <Col xs={24} md={12}>
                    <Card>
                        <Statistic
                            title="Số dư đang tạm giữ (bài chờ duyệt)"
                            value={Number(dataUser?.heldBalance || 0)}
                            formatter={(v) => formatCurrency(v)}
                            valueStyle={{ color: '#d97706' }}
                        />
                    </Card>
                </Col>
            </Row>

            <Tabs
                items={[
                    {
                        key: 'recharge',
                        label: 'Nạp tiền & Lịch sử nạp',
                        children: (
                            <Row gutter={[0, 24]}>
                                <Col span={24}>
                                    <div className={cx('recharge-form')}>
                                        <h2>Nạp tiền dịch vụ đăng tin</h2>
                                        <p style={{ color: '#64748b', marginBottom: 16 }}>
                                            Số dư ví chỉ dùng để thanh toán phí đăng tin, gia hạn và nâng cấp VIP (không dùng thu tiền thuê hoặc tiền cọc phòng).
                                        </p>
                                        <Form form={form} layout="vertical" onFinish={handleSubmit}>
                                            <Form.Item
                                                label="Số tiền cần nạp (tối thiểu 10.000 VNĐ)"
                                                name="amount"
                                                rules={[{ required: true, message: 'Vui lòng nhập số tiền cần nạp' }]}
                                            >
                                                <InputNumber
                                                    className={cx('amount-input')}
                                                    min={10000}
                                                    step={10000}
                                                    formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                                    parser={(value) => value.replace(/\$\s?|(,*)/g, '')}
                                                    addonAfter="VND"
                                                    style={{ width: '100%' }}
                                                />
                                            </Form.Item>

                                            <Form.Item
                                                label="Phương thức thanh toán"
                                                name="paymentMethod"
                                                rules={[{ required: true, message: 'Vui lòng chọn phương thức thanh toán' }]}
                                            >
                                                <Radio.Group onChange={(e) => setPaymentMethod(e.target.value)}>
                                                    <Radio.Button value="VNPAY">VNPay</Radio.Button>
                                                    <Radio.Button value="MOMO">MoMo</Radio.Button>
                                                </Radio.Group>
                                            </Form.Item>

                                            <Form.Item>
                                                <Button type="primary" htmlType="submit" className={cx('recharge-button')} block>
                                                    Nạp tiền
                                                </Button>
                                            </Form.Item>
                                        </Form>
                                    </div>
                                </Col>

                                <Col span={24}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                        <Title level={4} style={{ margin: 0 }}>Lịch sử nạp tiền</Title>
                                        <Button icon={<CustomerServiceOutlined />} onClick={() => handleOpenSupport(null)}>
                                            Gửi yêu cầu hỗ trợ / hoàn tiền
                                        </Button>
                                    </div>
                                    <Table
                                        dataSource={paymentHistory}
                                        columns={rechargeColumns}
                                        rowKey="_id"
                                        loading={loading}
                                        pagination={{ pageSize: 5 }}
                                        scroll={{ x: 'max-content' }}
                                    />
                                </Col>
                            </Row>
                        ),
                    },
                    {
                        key: 'balance-logs',
                        label: `Biến động số dư (${balanceLogs.length})`,
                        children: (
                            <Table
                                dataSource={balanceLogs}
                                columns={balanceColumns}
                                rowKey="_id"
                                loading={loading}
                                pagination={{ pageSize: 10 }}
                                scroll={{ x: 'max-content' }}
                            />
                        ),
                    },
                    {
                        key: 'support',
                        label: `Yêu cầu hỗ trợ & hoàn tiền (${supportList.length})`,
                        children: (
                            <Table
                                dataSource={supportList}
                                columns={supportColumns}
                                rowKey="_id"
                                loading={loading}
                                pagination={{ pageSize: 8 }}
                                scroll={{ x: 'max-content' }}
                            />
                        ),
                    },
                ]}
            />

            <Modal
                title="Gửi yêu cầu hỗ trợ giao dịch / hoàn tiền"
                open={Boolean(supportModal)}
                onCancel={() => setSupportModal(null)}
                onOk={handleSubmitSupport}
                okText="Gửi yêu cầu"
                cancelText="Hủy"
                confirmLoading={submittingSupport}
            >
                <Form form={supportForm} layout="vertical">
                    <Form.Item label="Loại yêu cầu" name="type" rules={[{ required: true }]}>
                        <Select
                            options={[
                                { value: 'payment_support', label: 'Hỗ trợ kiểm tra / đối soát giao dịch' },
                                { value: 'refund', label: 'Yêu cầu hoàn tiền theo chính sách' },
                            ]}
                        />
                    </Form.Item>
                    <Form.Item label="Số tiền liên quan (VNĐ)" name="amount">
                        <InputNumber min={0} style={{ width: '100%' }} />
                    </Form.Item>
                    <Form.Item label="Tiêu đề" name="subject" rules={[{ required: true, message: 'Vui lòng nhập tiêu đề' }]}>
                        <Input placeholder="VD: Hỗ trợ giao dịch VNPay bị trừ tiền nhưng chưa cộng ví" />
                    </Form.Item>
                    <Form.Item label="Mô tả chi tiết" name="description" rules={[{ required: true, message: 'Vui lòng nhập mô tả' }]}>
                        <Input.TextArea rows={3} placeholder="Cung cấp thời gian, mã giao dịch và chi tiết vấn đề..." />
                    </Form.Item>
                </Form>
            </Modal>

            <Modal open={isSuccessModalVisible} footer={null} onCancel={() => { setIsSuccessModalVisible(false); form.resetFields(); }} centered>
                <Result
                    status="success"
                    title="Nạp tiền thành công!"
                    subTitle={
                        paymentData && (
                            <div>
                                <p>Số tiền đã nạp: <strong>{formatCurrency(paymentData?.amount)}</strong></p>
                                <p>Ngày nạp: {dayjs(paymentData?.date).format('DD/MM/YYYY')}</p>
                                <p>Phương thức: {paymentData?.typePayment}</p>
                            </div>
                        )
                    }
                    extra={<Button type="primary" onClick={() => setIsSuccessModalVisible(false)}>Đóng</Button>}
                />
            </Modal>
        </div>
    );
}

export default RechargeUser;
