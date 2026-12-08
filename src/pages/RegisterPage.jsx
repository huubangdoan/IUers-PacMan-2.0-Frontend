import { useState } from 'react';
import { registerApi } from '../services/api';

function RegisterPage({ setCurrentPage }) {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      // Backend chỉ cần username và password
      await registerApi({
        username: formData.username,
        password: formData.password
      });
      setCurrentPage('login');
    } catch {
      setError('Không thể tạo tài khoản. Kiểm tra thông tin và thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const renderInput = (name, type, label, autoComplete) => (
    <div className="input-group">
      <label htmlFor={`register-${name}`}>{label}</label>
      <input
        type={type}
        name={name}
        id={`register-${name}`}
        autoComplete={autoComplete}
        value={formData[name]}
        onChange={handleChange}
        required
      />
    </div>
  );

  return (
    <div className="login-page-container">
      <div className="login-card">
        <div className="login-logo-wrapper">
          <div className="login-logo-circle">
            <span>P</span>
          </div>
        </div>

        <h2 style={{ color: '#FDCB02', margin: '0 0 20px 0', fontSize: '1.5rem', textAlign: 'center' }}>
          Tạo tài khoản mới
        </h2>

        {error && <p className="form-feedback form-feedback--error" role="alert">{error}</p>}

        <form onSubmit={handleRegister} className="login-form">
          {renderInput('username', 'text', 'Tên đăng nhập', 'username')}
          {renderInput('password', 'password', 'Mật khẩu', 'new-password')}
          {renderInput('confirmPassword', 'password', 'Xác nhận mật khẩu', 'new-password')}

          <button
            type="submit"
            id="btn-register-submit"
            className="btn-facebook-style"
            disabled={loading}
          >
            {loading ? 'Đang đăng ký...' : 'Đăng ký'}
          </button>
        </form>

        <div className="login-divider"></div>

        <button
          type="button"
          className="btn-register-style"
          onClick={() => setCurrentPage('login')}
        >
          Bạn đã có tài khoản?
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

export default RegisterPage;