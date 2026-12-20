import { useState } from 'react';
import UiverseButton from '../../components/common/UiverseButton';
import { registerApi } from '../../services/api';
import './AuthForm.css';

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
        className="login-uiverse-input"
        placeholder={label}
        autoComplete={autoComplete}
        value={formData[name]}
        onChange={handleChange}
        required
      />
    </div>
  );

  return (
    <div className="login-page-container">
      <div className="login-card login-uiverse-card">
        <h2 className="login-uiverse-heading">
          Tạo tài khoản mới
        </h2>

        {error && <p className="form-feedback form-feedback--error" role="alert">{error}</p>}

        <form onSubmit={handleRegister} className="login-form login-uiverse-form">
          {renderInput('username', 'text', 'Tên đăng nhập', 'username')}
          {renderInput('password', 'password', 'Mật khẩu', 'new-password')}
          {renderInput('confirmPassword', 'password', 'Xác nhận mật khẩu', 'new-password')}

          <UiverseButton
            type="submit"
            id="btn-register-submit"
            className="login-uiverse-submit"
            disabled={loading}
          >
            {loading ? 'Đang đăng ký...' : 'Đăng ký'}
          </UiverseButton>
        </form>

        <div className="login-divider"></div>

        <UiverseButton
          type="button"
          className="login-uiverse-secondary"
          onClick={() => setCurrentPage('login')}
        >
          Bạn đã có tài khoản?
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

export default RegisterPage;