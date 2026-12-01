import classNames from 'classnames/bind';
import styles from './LoginUser.module.scss';
import Header from '../../Components/Header/Header';
import { Form, Input, Button, Tabs, Typography, Modal, message } from 'antd';
import { UserOutlined, LockOutlined, SafetyCertificateOutlined } from '@ant-design/icons';

import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

const cx = classNames.bind(styles);
const { TabPane } = Tabs;
const { Text } = Typography;

import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { requestLogin, requestLoginGoogle, requestVerifyAdmin2FA } from '../../config/request';

function LoginUser() {
    const [form] = Form.useForm();

    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const redirectPath = searchParams.get('redirect');
    const [twoFactorState, setTwoFactorState] = useState(null);
    const [otp2fa, setOtp2fa] = useState('');
    const [verifying2fa, setVerifying2fa] = useState(false);

    const onFinish = async (values) => {
        try {
            const payload = {
                ...values,
                email: values.email?.trim(),
            };
            const res = await requestLogin(payload);
            if (res?.metadata?.requires2FA) {
                setTwoFactorState({ twoFactorToken: res.metadata.twoFactorToken });
                message.info(res.message);
                return;
            }
            message.success(res.message);
            const targetPath = redirectPath || (res.metadata?.isAdmin ? '/admin' : '/');
            navigate(targetPath);
            setTimeout(() => {
                window.location.reload();
            }, 600);
        } catch (error) {
            console.error('Login error:', error);
            message.error(error?.response?.data?.message || error?.message || 'Đăng nhập thất bại, vui lòng thử lại');
        }
    };

    const handleVerify2FA = async () => {
        if (!otp2fa.trim()) return message.warning('Vui lòng nhập mã OTP 2FA');
        try {
            setVerifying2fa(true);
            const res = await requestVerifyAdmin2FA({
                twoFactorToken: twoFactorState.twoFactorToken,
                otp: otp2fa.trim(),
            });
            message.success(res.message);
            setTwoFactorState(null);
            navigate(redirectPath || '/admin');
            setTimeout(() => {
                window.location.reload();
            }, 600);
        } catch (error) {
            message.error(error?.response?.data?.message || 'Xác thực 2FA thất bại');
        } finally {
            setVerifying2fa(false);
        }
    };

    const handleSuccess = async (response) => {
        const { credential } = response; // Nhận ID Token từ Google
        try {
            const res = await requestLoginGoogle({ credential });
            message.success(res.message);
            setTimeout(() => {
                window.location.reload();
            }, 1000);
            navigate(redirectPath || '/');
        } catch (error) {
            message.error(error?.response?.data?.message || 'Đăng nhập Google thất bại');
        }
    };

    useEffect(() => {
        document.title = 'Đăng nhập';
    }, []);

    return (
        <div className={cx('wrapper')}>
            <header>
                <Header />
            </header>

            <main className={cx('main')}>
                <div className={cx('login-container')}>
                    <Tabs defaultActiveKey="1" centered className={cx('login-tabs')}>
                        <TabPane tab="Đăng nhập" key="1">
                            <Form form={form} name="login" className={cx('login-form')} onFinish={onFinish}>
                                <Form.Item
                                    name="email"
                                    rules={[{ required: true, message: 'Vui lòng nhập email hoặc tài khoản!' }]}
                                >
                                    <Input prefix={<UserOutlined />} placeholder="Email hoặc tài khoản" size="large" />
                                </Form.Item>
                                <Form.Item
                                    name="password"
                                    rules={[{ required: true, message: 'Vui lòng nhập mật khẩu!' }]}
                                >
                                    <Input.Password prefix={<LockOutlined />} placeholder="Mật khẩu" size="large" />
                                </Form.Item>
                                <div className={cx('footer')}>
                                    <Form.Item>
                                        <Link className={cx('forgot-password')} to="/register">
                                            Bạn chưa có tài khoản
                                        </Link>
                                    </Form.Item>

                                    <Form.Item>
                                        <Link className={cx('forgot-password')} to="/forgot-password">
                                            Bạn quên mật khẩu?
                                        </Link>
                                    </Form.Item>
                                </div>

                                <Form.Item>
                                    <GoogleOAuthProvider clientId={import.meta.env.VITE_CLIENT_ID}>
                                        <GoogleLogin
                                            onSuccess={handleSuccess}
                                            onError={() => console.log('Login Failed')}
                                        />
                                    </GoogleOAuthProvider>
                                </Form.Item>

                                <Form.Item>
                                    <Button
                                        type="primary"
                                        htmlType="submit"
                                        className={cx('login-button')}
                                        block
                                        size="large"
                                    >
                                        Đăng nhập
                                    </Button>
                                </Form.Item>

                                <div className={cx('terms')}>
                                    <Text>
                                        Qua việc đăng nhập hoặc tạo tài khoản, bạn đồng ý với các{' '}
                                        <Link to="#">quy định sử dụng</Link> cũng như{' '}
                                        <Link to="#">chính sách bảo mật</Link> của chúng tôi
                                    </Text>
                                </div>
                            </Form>
                        </TabPane>
                    </Tabs>
                </div>
            </main>

            <Modal
                title={
                    <span>
                        <SafetyCertificateOutlined style={{ color: '#e51f40', marginRight: 8 }} />
                        Xác thực hai lớp (Admin 2FA)
                    </span>
                }
                open={Boolean(twoFactorState)}
                onCancel={() => {
                    setTwoFactorState(null);
                    setOtp2fa('');
                }}
                onOk={handleVerify2FA}
                okText="Xác thực & Đăng nhập"
                cancelText="Hủy"
                confirmLoading={verifying2fa}
            >
                <p>Vui lòng nhập mã OTP 6 chữ số đã được gửi tới email quản trị của bạn:</p>
                <Input
                    size="large"
                    maxLength={6}
                    value={otp2fa}
                    onChange={(e) => setOtp2fa(e.target.value)}
                    placeholder="Nhập mã OTP 6 số"
                />
            </Modal>
        </div>
    );
}

export default LoginUser;
