import { useState, useRef, useEffect } from 'react';
import { io } from 'socket.io-client';
import cookies from 'js-cookie';
import { requestGetMessagesByUserId } from '../config/request';
import { useStore } from './useStore';

export const useSocket = () => {
    const [dataPayment, setDataPayment] = useState(null);
    const [dataFavourite, setDataFavourite] = useState(null);
    const [dataMessagersUser, setDataMessagersUser] = useState([]);
    const { globalUsersMessage, setGlobalUsersMessage } = useStore();
    const [newMessage, setNewMessage] = useState(null);
    const [newUserMessage, setNewUserMessage] = useState(null);
    const [messagesRead, setMessagesRead] = useState(null);
    const [latestNotification, setLatestNotification] = useState(null);

    const socketRef = useRef();

    useEffect(() => {
        if (!cookies.get('logged')) {
            return;
        }
        const socketUrl = import.meta.env.VITE_SOCKET_URL || import.meta.env.VITE_API_URL || 'http://localhost:3000';
        socketRef.current = io(socketUrl, {
            transports: ['websocket'],
            withCredentials: true,
        });

        const socket = socketRef.current;

        socket.on('connect', () => {
            console.log('connected to socket');
        });

        socket.on('new-payment', async (data) => {
            setDataPayment(data);
        });

        socket.on('new-favourite', async (data) => {
            setDataFavourite(data?.content);
        });

        socket.on('new-message', async (data) => {
            setNewMessage(data.message);
        });

        socket.on('new-user-message', async (data) => {
            setNewUserMessage(data.message);
        });

        socket.on('messages-read', async (data) => {
            setMessagesRead(data);
        });

        socket.on('newUserNotification', (notif) => {
            setLatestNotification(notif);
        });

        return () => {
            socket.disconnect();
        };
    }, []);

    useEffect(() => {
        if (!cookies.get('logged')) {
            return;
        }
        const fetchMessages = async () => {
            try {
                const res = await requestGetMessagesByUserId();
                setDataMessagersUser(res.metadata || []);
            } catch {
                // ignore unauthenticated
            }
        };
        fetchMessages();
    }, [newUserMessage]);

    // Khi có tin nhắn mới, cập nhật nội dung chat
    useEffect(() => {
        if (newMessage) {
            // Cập nhật tin nhắn vào danh sách usersMessage một cách an toàn
            setGlobalUsersMessage((prevUsers) => {
                const userIndex = prevUsers.findIndex((user) => user.id === newMessage.senderId);
                if (userIndex === -1) {
                    return prevUsers;
                }
                const updatedUsers = [...prevUsers];
                const currentMessages = Array.isArray(updatedUsers[userIndex]?.messages)
                    ? updatedUsers[userIndex].messages
                    : [];
                const updatedMessages = [...currentMessages, newMessage];
                updatedUsers[userIndex] = { ...updatedUsers[userIndex], messages: updatedMessages };
                return updatedUsers;
            });
        }
    }, [newMessage]);

    // Khi có thông báo tin nhắn đã đọc, cập nhật trạng thái tin nhắn
    useEffect(() => {
        if (messagesRead) {
            const { readerId, count } = messagesRead;
            if (count > 0) {
                // Cập nhật trạng thái các tin nhắn gửi cho người đó thành đã đọc
                setGlobalUsersMessage((prevUsers) => {
                    const userIndex = prevUsers.findIndex((user) => user.id === readerId);
                    if (userIndex === -1) {
                        return prevUsers;
                    }
                    const updatedUsers = [...prevUsers];
                    const currentMessages = Array.isArray(updatedUsers[userIndex]?.messages)
                        ? updatedUsers[userIndex].messages
                        : [];
                    const updatedMessages = currentMessages.map((msg) => {
                        if (msg.receiverId === readerId && !msg.isRead) {
                            return { ...msg, isRead: true };
                        }
                        return msg;
                    });
                    updatedUsers[userIndex] = { ...updatedUsers[userIndex], messages: updatedMessages };
                    return updatedUsers;
                });
            }
        }
    }, [messagesRead]);

    // Khi có người dùng mới nhắn tin, thêm vào danh sách
    useEffect(() => {
        if (newUserMessage && dataMessagersUser.length > 0) {
            const senderInfo = dataMessagersUser.find((messager) => messager.sender.id === newUserMessage.senderId);
            if (senderInfo && !globalUsersMessage.find((user) => user.id === senderInfo.sender.id)) {
                const newUser = {
                    id: senderInfo.sender.id,
                    username: senderInfo.sender.username,
                    avatar: senderInfo.sender.avatar,
                    status: senderInfo.sender.status,
                    messages: [newUserMessage],
                };
                setGlobalUsersMessage((prev) => [...prev, newUser]);
            }
        }
    }, [newUserMessage, dataMessagersUser, globalUsersMessage]);

    return {
        dataPayment,
        dataFavourite,
        dataMessagersUser,
        usersMessage: globalUsersMessage,
        setUsersMessage: setGlobalUsersMessage,
        socketRef,
        newMessage,
        messagesRead,
        latestNotification,
    };
};
