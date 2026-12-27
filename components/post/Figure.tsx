import Image from "next/image";
import { cn } from "@/lib/cn";
import { ZoomImage } from "@/components/post/ZoomImage";
import {
  DEFAULT_IMAGE_HEIGHT,
  DEFAULT_IMAGE_WIDTH,
  IMAGE_SIZES,
} from "@/components/post/image-defaults";
import { NewTabHint } from "@/components/a11y/NewTabHint";
import { isOffSiteHref, offSiteAnchorProps } from "@/lib/off-site-href";

interface FigureProps {
  src: string;
  alt?: string;
  caption?: string;
  attr?: string;
  attrLink?: string;
  /** Number or numeric string. MDX strips `{600}` expression props, so posts use `width="600"`. */
  width?: number | string;
  height?: number | string;
  className?: string;
}

export function Figure({
  src,
  alt = "",
  caption,
  attr,
  attrLink,
  width: widthProp,
  height: heightProp,
  className,
}: FigureProps) {
  const width = Number(widthProp) || DEFAULT_IMAGE_WIDTH;
  const height = Number(heightProp) || DEFAULT_IMAGE_HEIGHT;
  const isRemote = /^https?:\/\//.test(src);
  const isAnimated = /\.gif($|\?)/i.test(src);

  return (
    <figure className={cn("content-figure", className)}>
      <ZoomImage src={src} alt={alt}>
        {isRemote ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={alt}
            width={width}
            loading="lazy"
            decoding="async"
            className="content-figure__image"
          />
        ) : (
          <Image
            src={src}
            alt={alt}
            width={width}
            height={height}
            className="content-figure__image"
            sizes={IMAGE_SIZES}
            unoptimized={isAnimated}
          />
        )}
      </ZoomImage>
      {(caption || attr) && (
        <figcaption className="content-figure__caption">
          {caption}
          {caption && attr ? " · " : null}
          {attr ? (
            attrLink ? (
              <a
                href={attrLink}
                className="content-figure__caption-link"
                {...offSiteAnchorProps(attrLink)}
              >
                {attr}
                {isOffSiteHref(attrLink) ? <NewTabHint /> : null}
              </a>
            ) : (
              <span>{attr}</span>
            )
          ) : null}
        </figcaption>
      )}
    </figure>
  );
}
