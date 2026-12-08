const REPOSITORY_ISSUES_URL = 'https://github.com/huubangdoan/IUers-PacMan-2.0-Frontend/issues';

function ContactUs() {
  return (
    <div className="page contact-page">
      <div className="contact-details">
        <h1 className="page-heading">Contact Us</h1>
        <div className="contact-card">
          <p>Gửi câu hỏi, góp ý hoặc báo lỗi cho nhóm qua repository của dự án.</p>
          <a href={REPOSITORY_ISSUES_URL} target="_blank" rel="noreferrer">
            Mở trang Issues trên GitHub
          </a>
        </div>
      </div>
    </div>
  );
}

export default ContactUs;