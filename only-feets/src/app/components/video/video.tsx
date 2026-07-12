import { useState } from 'react';

type Video = {
  file: string;
  thumbnail: string;
  title: string;
};

export default function VideoGallery({videos}: {videos: Video[]}) {
  const [currentVideo, setCurrentVideo] = useState(videos[0]);

  return (
    <section className="section">
      <div className="section-heading">
        <h2>Videos</h2>
        <p>Watch the latest clips.</p>
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="rounded-2xl border border-border bg-surface p-3 shadow-2xl shadow-black/40">
          <video
            key={currentVideo.file}
            controls
            playsInline
            preload="metadata"
            className="w-full rounded-xl"
            poster={currentVideo.thumbnail}
          >
            <source src={currentVideo.file} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        </div>
        <h3 className="text-center text-lg mt-4 font-medium text-foreground">{currentVideo.title}</h3>

        <div className="mt-6 overflow-x-auto">
          <div className="flex gap-4 pb-2">
            {videos.map((video, index) => (
              <div
                key={index}
                className={`flex-shrink-0 w-40 cursor-pointer transition-transform duration-200 hover:scale-105 rounded-xl overflow-hidden border ${
                  video.file === currentVideo.file ? 'border-accent ring-2 ring-accent' : 'border-border'
                }`}
                onClick={() => setCurrentVideo(video)}
              >
                <img
                  src={video.thumbnail}
                  alt={video.title}
                  className="w-full h-24 object-cover"
                />
                <p className="text-sm py-1.5 text-center bg-surface text-foreground">{video.title}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
