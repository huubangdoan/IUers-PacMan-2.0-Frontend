import introArt from '../assets/intro-art.webp';


function Introduction() {
  return (
    <div className="page intro-page">
      <div className="intro-left">
        <img
          src={introArt}
          alt="Pac-Man navigating a maze"
          className="intro-art-img"
        />
      </div>
      <div className="intro-right">
        <h1 className="page-heading">IUers&apos; Pac-Man</h1>
        <p className="desc-text">
          Một phiên bản Pac-Man do nhóm IUers phát triển: điều khiển Pac-Man qua
          các mê cung, né Ghost và khám phá những chế độ chơi khác nhau.
        </p>
      </div>
    </div>
  );
}

export default Introduction;