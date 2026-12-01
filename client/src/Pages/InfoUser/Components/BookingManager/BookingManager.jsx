import { useEffect, useState } from 'react';
import { Table, Tag, Space, Button, Popconfirm, Empty, Card, Modal, Input, DatePicker, Select, message } from 'antd';
import {
    CheckOutlined,
    CloseOutlined,
    CheckCircleOutlined,
    EyeOutlined,
    CalendarOutlined,
    WarningOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import {
    requestGetLandlordBookings,
    requestGetMyBookings,
    requestRescheduleMyBooking,
    requestUpdateBookingStatus,
} from '../../../../config/request';

const STATUS_MAP = {
    pending: { color: 'orange', text: 'Chờ xác nhận' },
    confirmed: { color: 'blue', text: 'Đã xác nhận' },
    rejected: { color: 'red', text: 'Đã từ chối' },
    reschedule_proposed: { color: 'purple', text: 'Chủ trọ đề xuất giờ mới' },
    completed: { color: 'green', text: 'Đã xem phòng' },
    cancelled: { color: 'default', text: 'Đã hủy' },
};

const TIME_SLOTS = [
    { value: '08:00 - 10:00', label: '08:00 - 10:00 (Sáng sớm)' },
    { value: '09:00 - 11:00', label: '09:00 - 11:00 (Buổi sáng)' },
    { value: '14:00 - 16:00', label: '14:00 - 16:00 (Buổi chiều)' },
    { value: '16:00 - 18:00', label: '16:00 - 18:00 (Chiều muộn)' },
    { value: '18:00 - 20:00', label: '18:00 - 20:00 (Buổi tối)' },
];

function BookingManager({ mode = 'tenant' }) {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(false);
    const [rejectModal, setRejectModal] = useState(null);
    const [landlordNote, setLandlordNote] = useState('');
    const [rescheduleModal, setRescheduleModal] = useState(null);
    const [newDate, setNewDate] = useState(null);
    const [newSlot, setNewSlot] = useState('09:00 - 11:00');
    const [rescheduleNote, setRescheduleNote] = useState('');
    const navigate = useNavigate();

    const fetchBookings = async () => {
        setLoading(true);
        try {
            const res = mode === 'landlord' ? await requestGetLandlordBookings() : await requestGetMyBookings();
            setBookings(res?.metadata || []);
        } catch {
            message.error('Không thể tải danh sách lịch hẹn');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBookings();
    }, [mode]);

    const handleStatus = async (bookingId, status, note = '') => {
        try {
            const res = await requestUpdateBookingStatus({ bookingId, status, landlordNote: note });
            message.success(res.message);
            setRejectModal(null);
            setLandlordNote('');
            fetchBookings();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Cập nhật lịch hẹn thất bại');
        }
    };

    const handleSubmitReschedule = async () => {
        if (!newDate || !newSlot) {
            return message.warning('Vui lòng chọn ngày và khung giờ mới');
        }
        try {
            if (mode === 'landlord') {
                const res = await requestUpdateBookingStatus({
                    bookingId: rescheduleModal._id,
                    status: 'reschedule_proposed',
                    proposedDate: newDate.toISOString(),
                    proposedTimeSlot: newSlot,
                    landlordNote: rescheduleNote,
                });
                message.success(res.message);
            } else {
                const res = await requestRescheduleMyBooking({
                    bookingId: rescheduleModal._id,
                    visitDate: newDate.toISOString(),
                    timeSlot: newSlot,
                    note: rescheduleNote,
                });
                message.success(res.message);
            }
            setRescheduleModal(null);
            fetchBookings();
        } catch (error) {
            message.error(error?.response?.data?.message || 'Đổi lịch thất bại');
        }
    };

    const openReschedule = (record) => {
        setRescheduleModal(record);
        setNewDate(dayjs(record.visitDate));
        setNewSlot(record.timeSlot);
        setRescheduleNote('');
    };

    const columns = [
        {
            title: 'Phòng trọ',
            key: 'post',
            width: 230,
            render: (_, record) =>
                record.postId ? (
                    <div>
                        <div style={{ fontWeight: 600 }}>{record.postId.title}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{record.postId.location}</div>
                    </div>
                ) : (
                    <Tag>Tin đã xóa</Tag>
                ),
        },
        {
            title: mode === 'landlord' ? 'Người đặt lịch' : 'Chủ trọ',
            key: 'person',
            width: 165,
            render: (_, record) => {
                const person = mode === 'landlord' ? record.tenantId : record.landlordId;
                return (
                    <div>
                        <div style={{ fontWeight: 500 }}>{person?.fullName || 'Người dùng'}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{record.phone || person?.phone}</div>
                    </div>
                );
            },
        },
        {
            title: 'Thời gian xem phòng',
            key: 'time',
            width: 195,
            render: (_, record) => (
                <div>
                    <div style={{ fontWeight: 600 }}>{dayjs(record.visitDate).format('DD/MM/YYYY')}</div>
                    <Tag color="cyan">{record.timeSlot}</Tag>
                    {mode === 'landlord' && record.hasConflict && (
                        <div style={{ marginTop: 4 }}>
                            <Tag color="volcano" icon={<WarningOutlined />}>
                                Trùng lịch ({record.conflictCount})
                            </Tag>
                        </div>
                    )}
                    {record.status === 'reschedule_proposed' && record.proposedDate && (
                        <div style={{ fontSize: 12, color: '#7c3aed', marginTop: 4 }}>
                            Đề xuất mới: {dayjs(record.proposedDate).format('DD/MM/YYYY')} ({record.proposedTimeSlot})
                        </div>
                    )}
                </div>
            ),
        },
        {
            title: 'Ghi chú',
            key: 'note',
            width: 190,
            render: (_, record) => (
                <div style={{ fontSize: 13 }}>
                    <div>{record.note || '-'}</div>
                    {record.landlordNote && (
                        <div style={{ fontSize: 12, color: '#e51f40', marginTop: 4 }}>Phản hồi: {record.landlordNote}</div>
                    )}
                </div>
            ),
        },
        {
            title: 'Trạng thái',
            dataIndex: 'status',
            key: 'status',
            width: 150,
            render: (status) => {
                const cfg = STATUS_MAP[status] || { color: 'default', text: status };
                return <Tag color={cfg.color}>{cfg.text}</Tag>;
            },
        },
        {
            title: 'Thao tác',
            key: 'actions',
            width: 260,
            render: (_, record) => (
                <Space wrap size="small">
                    {record.postId?._id && (
                        <Button size="small" icon={<EyeOutlined />} onClick={() => navigate(`/chi-tiet-tin-dang/${record.postId._id}`)}>
                            Xem tin
                        </Button>
                    )}
                    {mode === 'landlord' && ['pending', 'confirmed'].includes(record.status) && (
                        <>
                            {record.status === 'pending' && (
                                <Button
                                    size="small"
                                    type="primary"
                                    style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                                    icon={<CheckOutlined />}
                                    onClick={() => handleStatus(record._id, 'confirmed')}
                                >
                                    Xác nhận
                                </Button>
                            )}
                            <Button size="small" icon={<CalendarOutlined />} onClick={() => openReschedule(record)}>
                                Đề xuất đổi giờ
                            </Button>
                            {record.status === 'pending' && (
                                <Button size="small" danger icon={<CloseOutlined />} onClick={() => setRejectModal(record._id)}>
                                    Từ chối
                                </Button>
                            )}
                        </>
                    )}
                    {mode === 'landlord' && record.status === 'confirmed' && (
                        <Button
                            size="small"
                            type="primary"
                            icon={<CheckCircleOutlined />}
                            onClick={() => handleStatus(record._id, 'completed')}
                        >
                            Đã xem xong
                        </Button>
                    )}
                    {mode === 'tenant' && record.status === 'reschedule_proposed' && (
                        <Button
                            size="small"
                            type="primary"
                            style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}
                            icon={<CheckOutlined />}
                            onClick={() => handleStatus(record._id, 'confirmed')}
                        >
                            Đồng ý lịch mới
                        </Button>
                    )}
                    {mode === 'tenant' && ['pending', 'confirmed', 'reschedule_proposed'].includes(record.status) && (
                        <>
                            <Button size="small" icon={<CalendarOutlined />} onClick={() => openReschedule(record)}>
                                Đổi lịch
                            </Button>
                            <Popconfirm title="Hủy lịch hẹn này?" onConfirm={() => handleStatus(record._id, 'cancelled')} okText="Hủy lịch" cancelText="Đóng">
                                <Button size="small" danger>
                                    Hủy lịch
                                </Button>
                            </Popconfirm>
                        </>
                    )}
                </Space>
            ),
        },
    ];

    return bookings.length > 0 || loading ? (
        <>
            <Table columns={columns} dataSource={bookings} rowKey="_id" loading={loading} pagination={{ pageSize: 8 }} scroll={{ x: 'max-content' }} />
            <Modal
                title="Từ chối lịch hẹn xem phòng"
                open={Boolean(rejectModal)}
                onCancel={() => {
                    setRejectModal(null);
                    setLandlordNote('');
                }}
                onOk={() => handleStatus(rejectModal, 'rejected', landlordNote)}
                okText="Xác nhận từ chối"
                cancelText="Hủy"
            >
                <Input.TextArea
                    rows={3}
                    placeholder="Lý do hoặc đề xuất khung giờ khác cho khách..."
                    value={landlordNote}
                    onChange={(e) => setLandlordNote(e.target.value)}
                />
            </Modal>

            <Modal
                title={mode === 'landlord' ? 'Đề xuất đổi lịch hẹn xem phòng' : 'Thay đổi ngày giờ xem phòng'}
                open={Boolean(rescheduleModal)}
                onCancel={() => setRescheduleModal(null)}
                onOk={handleSubmitReschedule}
                okText="Xác nhận"
                cancelText="Hủy"
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div>
                        <div style={{ marginBottom: 4, fontWeight: 500 }}>Ngày xem phòng mới</div>
                        <DatePicker
                            value={newDate}
                            onChange={setNewDate}
                            format="DD/MM/YYYY"
                            style={{ width: '100%' }}
                            disabledDate={(cur) => cur && cur < dayjs().startOf('day')}
                        />
                    </div>
                    <div>
                        <div style={{ marginBottom: 4, fontWeight: 500 }}>Khung giờ mới</div>
                        <Select value={newSlot} onChange={setNewSlot} options={TIME_SLOTS} style={{ width: '100%' }} />
                    </div>
                    <div>
                        <div style={{ marginBottom: 4, fontWeight: 500 }}>Ghi chú</div>
                        <Input.TextArea
                            rows={2}
                            value={rescheduleNote}
                            onChange={(e) => setRescheduleNote(e.target.value)}
                            placeholder="Lý do đề xuất đổi lịch..."
                        />
                    </div>
                </div>
            </Modal>
        </>
    ) : (
        <Card>
            <Empty description={mode === 'landlord' ? 'Chưa có khách nào đặt lịch xem phòng' : 'Bạn chưa có lịch hẹn xem phòng nào'} />
        </Card>
    );
}

export default BookingManager;
