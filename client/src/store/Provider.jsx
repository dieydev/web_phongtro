import Context from './Context';
import CryptoJS from 'crypto-js';

import cookies from 'js-cookie';

import { useEffect, useState } from 'react';
import { message } from 'antd';
import { requestAuth, requestSearch } from '../config/request';

import useDebounce from '../hooks/useDebounce';

export function Provider({ children }) {
    const [dataUser, setDataUser] = useState({});
    const [dataPayment, setDataPayment] = useState(null);
    const [dataMessages, setDataMessages] = useState([]);
    // State cho các cửa sổ chat đang mở
    const [globalUsersMessage, setGlobalUsersMessage] = useState([]);
    const [comparePosts, setComparePosts] = useState([]);

    const toggleComparePost = (post) => {
        if (!post?._id) return;
        setComparePosts((prev) => {
            const exists = prev.some((p) => p._id === post._id);
            if (exists) {
                return prev.filter((p) => p._id !== post._id);
            }
            if (prev.length >= 3) {
                message.warning('Chỉ có thể so sánh tối đa 3 phòng trọ cùng lúc');
                return prev;
            }
            message.success(`Đã thêm "${post.title}" vào danh sách so sánh`);
            return [...prev, post];
        });
    };

    const clearComparePosts = () => setComparePosts([]);

    const fetchAuth = async () => {
        const res = await requestAuth();
        const bytes = CryptoJS.AES.decrypt(res.metadata.auth, import.meta.env.VITE_SECRET_CRYPTO);
        const originalText = bytes.toString(CryptoJS.enc.Utf8);
        const user = JSON.parse(originalText);
        setDataUser(user);
    };

    useEffect(() => {
        const token = cookies.get('logged');

        if (!token) {
            return;
        }
        fetchAuth();
    }, []);

    const [valueSearch, setValueSearch] = useState('');
    const debouncedSearch = useDebounce(valueSearch, 500);

    const [dataSearch, setDataSearch] = useState([]);
    useEffect(() => {
        const fetchData = async () => {
            const res = await requestSearch(debouncedSearch);
            setDataSearch(res.metadata);
        };
        fetchData();
    }, [debouncedSearch]);

    return (
        <Context.Provider
            value={{
                dataUser,
                dataPayment,
                setDataPayment,
                fetchAuth,
                dataSearch,
                valueSearch,
                setValueSearch,
                dataMessages,
                setDataMessages,
                globalUsersMessage,
                setGlobalUsersMessage,
                comparePosts,
                toggleComparePost,
                clearComparePosts,
            }}
        >
            {children}
        </Context.Provider>
    );
}
