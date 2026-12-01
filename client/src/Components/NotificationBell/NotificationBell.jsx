import { useEffect, useState } from 'react';
import { Badge, Button, Empty, List, Popover, Tag, notification } from 'antd';
import { BellOutlined, CheckOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import {
    requestGetNotifications,
    requestMarkAllNotificationsRead,
    requestMarkNotificationRead,
} from '../../config/request';
import { useSocket } from '../../hooks/useSocket';

function NotificationBell() {
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const { latestNotification } = useSocket();
    const navigate = useNavigate();

    const fetchNotifications = async () => {
        try {
            const res = await requestGetNotifications();
            if (res?.metadata) {
                setItems(res.metadata.notifications || []);
                setUnreadCount(res.metadata.unreadCount || 0);
            }
        } catch {
            // ignore
        }
    };

    useEffect(() => {
        fetchNotifications();
    }, []);

    useEffect(() => {
        if (!latestNotification) return;
        setItems((prev) => {
            if (prev.some((n) => n._id === latestNotification._id)) return prev;
            return [latestNotification, ...prev];
        });
        setUnreadCount((prev) => prev + 1);
        notification.info({
            message: latestNotification.title,
            description: latestNotification.content,
            placement: 'topRight',
            duration: 5,
            onClick: () => {
                if (latestNotification.link) navigate(latestNotification.link);
            },
            style: { cursor: 'pointer' },
        });
    }, [latestNotification, navigate]);

    const handleClickItem = async (item) => {
        if (!item.isRead) {
            try {
                await requestMarkNotificationRead({ notificationId: item._id });
                setItems((prev) => prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n)));
                setUnreadCount((prev) => Math.max(0, prev - 1));
            } catch {
                // ignore
            }
        }
        setOpen(false);
        if (item.link) {
            navigate(item.link);
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await requestMarkAllNotificationsRead();
            setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
            setUnreadCount(0);
        } catch {
            // ignore
        }
    };

    const content = (
        <div style={{ width: 340 }}>
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingBottom: 10,
                    borderBottom: '1px solid #f0f0f0',
                }}
            >
                <span style={{ fontWeight: 700, fontSize: 14 }}>Thông báo ({unreadCount} mới)</span>
                {unreadCount > 0 && (
                    <Button type="link" size="small" icon={<CheckOutlined />} onClick={handleMarkAllRead}>
                        Đọc tất cả
                    </Button>
                )}
            </div>
            {items.length > 0 ? (
                <List
                    style={{ maxHeight: 340, overflowY: 'auto' }}
                    dataSource={items}
                    renderItem={(item) => (
                        <List.Item
                            onClick={() => handleClickItem(item)}
                            style={{
                                cursor: 'pointer',
                                padding: '10px 8px',
                                borderRadius: 6,
                                background: item.isRead ? '#fff' : '#fff7ed',
                                transition: 'background 0.2s',
                            }}
                        >
                            <div style={{ width: '100%' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                                    <span style={{ fontWeight: item.isRead ? 500 : 700, fontSize: 13 }}>{item.title}</span>
                                    {!item.isRead && <Tag color="red" style={{ margin: 0, fontSize: 10 }}>Mới</Tag>}
                                </div>
                                <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{item.content}</div>
                                <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                                    {dayjs(item.createdAt).format('HH:mm DD/MM/YYYY')}
                                </div>
                            </div>
                        </List.Item>
                    )}
                />
            ) : (
                <div style={{ padding: '20px 0' }}>
                    <Empty description="Chưa có thông báo nào" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                </div>
            )}
        </div>
    );

    return (
        <Popover content={content} trigger="click" open={open} onOpenChange={setOpen} placement="bottomRight">
            <Badge count={unreadCount} size="small" overflowCount={99}>
                <span
                    style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        cursor: 'pointer',
                        color: 'inherit',
                        fontSize: 15,
                        padding: '4px 6px',
                    }}
                    title="Thông báo"
                >
                    <BellOutlined />
                </span>
            </Badge>
        </Popover>
    );
}

export default NotificationBell;

