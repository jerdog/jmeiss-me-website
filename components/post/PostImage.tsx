import Image from "next/image";
import { cn } from "@/lib/cn";
import { ZoomImage } from "@/components/post/ZoomImage";
import {
  DEFAULT_IMAGE_HEIGHT,
  DEFAULT_IMAGE_WIDTH,
  IMAGE_SIZES,
} from "@/components/post/image-defaults";

interface PostImageProps {
  src: string;
  alt?: string;
  caption?: string;
  width?: number;
  height?: number;
  className?: string;
}

export function PostImage({ src, alt = "", caption, width, height, className }: PostImageProps) {
  const isRemote = /^https?:\/\//.test(src);
  const isAnimated = /\.gif($|\?)/i.test(src);
  const w = width ?? DEFAULT_IMAGE_WIDTH;
  const h = height ?? DEFAULT_IMAGE_HEIGHT;

  return (
    <figure className={cn("content-figure", className)}>
      <ZoomImage src={src} alt={alt}>
        {isRemote ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            width={w}
            loading="lazy"
            decoding="async"
            className="content-figure__image"
          />
        ) : (
          <Image
            src={src}
            alt={alt}
            width={w}
            height={h}
            className="content-figure__image"
            sizes={IMAGE_SIZES}
            unoptimized={isAnimated}
          />
        )}
      </ZoomImage>
      {caption ? <figcaption className="content-figure__caption">{caption}</figcaption> : null}
    </figure>
  );
}
