function Features() {
  const features = [
    {
      label: 'MAPS',
      title: 'Nhiều mê cung',
      description: 'Chọn Classic, Compact, Fog Maze, Chao Tiles hoặc Map Mix.',
    },
    {
      label: 'GHOST AI',
      title: 'Ghost tìm đường',
      description: 'Ghost sử dụng chiến lược tìm đường BFS kết hợp lựa chọn di chuyển theo cấu hình mode.',
    },
    {
      label: 'FRUITS',
      title: 'Fruit effects',
      description: 'Giao diện hỗ trợ sáu loại fruit và hiển thị hiệu ứng theo dữ liệu Backend.',
    },
    {
      label: 'SKINS',
      title: 'Gacha & Skin',
      description: 'Coin, lượt quay, quyền sở hữu và skin đang chọn được lấy từ Backend.',
    },
  ];

  return (
    <div className="page features-page">
      <header className="features-heading">
        <h1 className="page-heading">Tính năng</h1>
        <p className="desc-text">Mê cung, Ghost AI, fruit effects và bộ sưu tập skin.</p>
      </header>
      <div className="feature-grid">
        {features.map((feature) => (
          <article className="feature-card" key={feature.label}>
            <span className="feature-card-label">{feature.label}</span>
            <h2>{feature.title}</h2>
            <p>{feature.description}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

export default Features;