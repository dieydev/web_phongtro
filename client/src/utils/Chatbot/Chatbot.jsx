import React, { useState, useRef, useEffect } from 'react';
import styles from './Chatbot.module.scss';
import { requestChatbot } from '../../config/request';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faComments, faTimes } from '@fortawesome/free-solid-svg-icons';

const Chatbot = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([
        { text: 'Xin chào! Tôi là trợ lý tư vấn. Tôi có thể giúp gì cho bạn?', sender: 'bot' },
    ]);
    const [inputMessage, setInputMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (inputMessage.trim() && !isLoading) {
            const userMessage = inputMessage.trim();
            setMessages((prev) => [...prev, { text: userMessage, sender: 'user' }]);
            setInputMessage('');
            setIsLoading(true);

            try {
                const response = await requestChatbot({ question: userMessage });
                setMessages((prev) => [...prev, { text: response, sender: 'bot' }]);
            } catch (error) {
                console.error('Lỗi khi chat:', error);
                setMessages((prev) => [
                    ...prev,
                    {
                        text: 'Xin lỗi, tôi đang gặp sự cố. Vui lòng thử lại sau.',
                        sender: 'bot',
                    },
                ]);
            } finally {
                setIsLoading(false);
            }
        }
    };

    const renderMessage = (text) => {
        if (!text) return null;

        const lines = text.split('\n');
        const urlRegex = /(https?:\/\/[^\s]+)/g;

        return lines.map((line, lineIdx) => {
            const parts = line.split(urlRegex);

            return (
                <React.Fragment key={lineIdx}>
                    {parts.map((part, partIdx) => {
                        if (part.match(urlRegex)) {
                            // Link ảnh
                            if (part.match(/\.(jpeg|jpg|gif|png|webp)($|\?)/i) || part.includes('/uploads/images/')) {
                                return (
                                    <span key={partIdx} style={{ display: 'block', margin: '6px 0' }}>
                                        <img
                                            src={part}
                                            alt="Hình ảnh phòng trọ"
                                            className={styles.chatImage}
                                            onError={(e) => {
                                                e.target.style.display = 'none';
                                            }}
                                        />
                                    </span>
                                );
                            }

                            // Link bài đăng hoặc URL thông thường
                            const isDetailPost = part.includes('/chi-tiet-tin-dang/');
                            return (
                                <a
                                    key={partIdx}
                                    href={part}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    {isDetailPost ? '👉 Xem chi tiết bài đăng' : part}
                                </a>
                            );
                        }
                        return part;
                    })}
                    {lineIdx < lines.length - 1 && '\n'}
                </React.Fragment>
            );
        });
    };

    return (
        <>
            <button className={styles.chatButton} onClick={() => setIsOpen(true)} aria-label="Mở chat">
                <FontAwesomeIcon icon={faComments} />
            </button>

            {isOpen && (
                <div className={styles.chatbotContainer}>
                    <div className={styles.chatHeader}>
                        <h2>Hỗ trợ người dùng</h2>
                        <button className={styles.closeButton} onClick={() => setIsOpen(false)} aria-label="Đóng chat">
                            <FontAwesomeIcon icon={faTimes} />
                        </button>
                    </div>
                    <div className={styles.messageList}>
                        {messages.map((message, index) => (
                            <div
                                key={index}
                                className={`${styles.message} ${
                                    message.sender === 'user' ? styles.userMessage : styles.botMessage
                                }`}
                            >
                                <div className={styles.messageContent}>{renderMessage(message.text)}</div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className={`${styles.message} ${styles.botMessage}`}>
                                <div className={styles.messageContent}>
                                    <span className={styles.typingIndicator}>Đang nhập...</span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>
                    <form onSubmit={handleSubmit} className={styles.inputForm}>
                        <input
                            type="text"
                            value={inputMessage}
                            onChange={(e) => setInputMessage(e.target.value)}
                            placeholder="Nhập tin nhắn của bạn..."
                            className={styles.input}
                            disabled={isLoading}
                        />
                        <button type="submit" className={styles.sendButton} disabled={isLoading}>
                            Gửi
                        </button>
                    </form>
                </div>
            )}
        </>
    );
};

export default Chatbot;
