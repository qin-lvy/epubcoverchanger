import type { ReactNode } from "react";

/** A lazy-loaded guide image with a caption; width and height prevent layout shift. */
export function BlogFigure({
  src,
  width,
  height,
  alt,
  children,
}: {
  src: string;
  width: number;
  height: number;
  alt: string;
  children: ReactNode;
}) {
  return (
    <figure className="mt-6">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        width={width}
        height={height}
        loading="lazy"
        alt={alt}
        className="h-auto w-full rounded-3xl border border-gray-200"
      />
      <figcaption className="mt-3 text-center text-sm text-gray-500">{children}</figcaption>
    </figure>
  );
}
