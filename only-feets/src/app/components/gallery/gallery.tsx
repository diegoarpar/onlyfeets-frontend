import "./css.css";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

type GalleryProps = {
  images: string[];
  title?: string;
  subtitle?: string;
};

const Gallery = ({ images, title, subtitle }: GalleryProps) => {
   const settings = {
    dots: true,
    infinite: true,
    speed: 500,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    vertical: true,
    autoplaySpeed: 3000,
    verticalSwiping: true,
  };

  return (
    <section className="section">
      {(title || subtitle) && (
        <div className="section-heading">
          {title && <h2>{title}</h2>}
          {subtitle && <p>{subtitle}</p>}
        </div>
      )}
      <div className="w-90 max-w-full mx-auto gallery-frame">
      <Slider {...settings}>
        {images.map((img, index) => (
          <div key={index}>
            <img src={`${img}`} alt={`Slide ${index}`} className="w-full h-auto rounded-2xl" />
          </div>
        ))}
      </Slider>
    </div>
    </section>
  );
};

export default Gallery;
