import { useState } from 'react';
import { loginApi } from '../services/api';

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
      <div className="login-card">
        <div className="login-logo-wrapper">
          <div className="login-logo-circle">
            <span>P</span>
          </div>
        </div>

        {error && <p className="form-feedback form-feedback--error" role="alert">{error}</p>}

        <form onSubmit={handleLogin} className="login-form">
          <div className="input-group">
            <label htmlFor="login-username">Tên đăng nhập</label>
            <input
              type="text"
              id="login-username"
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
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              required
            />
          </div>

          <button
            type="submit"
            id="btn-login-submit"
            className="btn-facebook-style"
            disabled={loading}
          >
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="login-divider"></div>

        <button
          type="button"
          id="btn-register-open"
          className="btn-register-style"
          onClick={() => setCurrentPage('register')}
        >
          Tạo tài khoản mới
        </button>

        <div className="login-footer">
          <button
            type="button"
            className="btn-back-home"
            onClick={() => setCurrentPage('home')}
          >
            ← Quay lại Trang chủ
          </button>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
