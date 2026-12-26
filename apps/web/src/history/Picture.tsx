import { useState, type ReactNode } from 'react';
import { IMAGES, type ImageId } from './images';

/** A historical picture, with where it comes from. */
export function Picture(props: {
  id: ImageId;
  alt: string;
  caption: string;
  /** What is on top of the picture. */
  children?: ReactNode;
}) {
  const { id, alt, caption, children } = props;
  const { src, width, height, credit, url } = IMAGES[id];
  const [missing, setMissing] = useState(false);
  return (
    <figure className="picture">
      {/* On the website, pictures are loaded when they are needed, so there may be none offline. */}
      {missing ? (
        <p className="sky picture-missing">{alt}</p>
      ) : (
        <div className="picture-frame">
          <img
            src={src}
            width={width}
            height={height}
            alt={alt}
            loading="lazy"
            decoding="async"
            onError={() => setMissing(true)}
          />
          {children}
        </div>
      )}
      <figcaption>
        {caption}{' '}
        <a href={url} target="_blank" rel="noreferrer" dir="ltr" lang="en">
          {credit}
        </a>
      </figcaption>
    </figure>
  );
}
