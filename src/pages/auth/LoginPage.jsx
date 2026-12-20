/* From Uiverse.io by Smit-Prajapati - https://uiverse.io/Smit-Prajapati/swift-liger-76
   MIT License, Copyright (c) Smit-Prajapati (Smit Prajapati) */
import { useState } from 'react';
import UiverseButton from '../../components/common/UiverseButton';
import { loginApi } from '../../services/api';
import './AuthForm.css';

function LoginPage({ onAuthenticated, setCurrentPage }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError('');
    try {
      // Interceptor đã trả về data, nên res = { token, username, role }
      const res = await loginApi({ username, password });
      if (typeof res?.token !== 'string' || !res.token.trim()) {
        throw new Error('Backend không trả về access token.');
      }

      localStorage.setItem('token', res.token);
      localStorage.setItem(
        'user',
        JSON.stringify({ username: res.username, role: res.role })
      );

      onAuthenticated();
      setCurrentPage('game-menu');
    } catch {
      setError('Không thể đăng nhập. Kiểm tra thông tin và thử lại.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-container">
      <div className="login-card login-uiverse-card">
        <h1 className="login-uiverse-heading">Đăng nhập</h1>

        {error && <p className="form-feedback form-feedback--error" role="alert">{error}</p>}

        <form onSubmit={handleLogin} className="login-form login-uiverse-form">
          <div className="input-group">
            <label htmlFor="login-username">Tên đăng nhập</label>
            <input
              type="text"
              id="login-username"
              className="login-uiverse-input"
              placeholder="Tên đăng nhập"
              autoComplete="username"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError('');
              }}
              required
            />
          </div>

          <div className="input-group">
            <label htmlFor="login-password">Mật khẩu</label>
            <input
              type="password"
              id="login-password"
              className="login-uiverse-input"
              placeholder="Mật khẩu"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              required
            />
          </div>

          <UiverseButton
            type="submit"
            id="btn-login-submit"
            className="login-uiverse-submit"
            disabled={loading}
          >
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </UiverseButton>
        </form>

        <div className="login-divider"></div>

        <UiverseButton
          type="button"
          id="btn-register-open"
          className="login-uiverse-secondary"
          onClick={() => setCurrentPage('register')}
        >
          Tạo tài khoản mới
        </UiverseButton>

        <div className="login-footer">
          <button
            type="button"
            className="login-uiverse-back"
            onClick={() => setCurrentPage('home')}
          >
            <span aria-hidden="true">←</span> Về trang chủ
          </button>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
