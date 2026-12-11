import { CarouselDots } from "@freenary/ui/components/carousel-dots";
import { useState } from "react";

import preview from "#.storybook/preview";

const Slides = ({ autoplay, count }: { autoplay?: boolean; count: number }) => {
  const [slide, setSlide] = useState(0);

  return (
    <CarouselDots
      autoplay={autoplay}
      count={count}
      onValueChange={setSlide}
      value={slide}
    />
  );
};

const meta = preview.meta({
  args: { count: 4 },
  component: Slides,
  title: "Atoms/Carousel dots",
});

export const Default = meta.story({});

export const Autoplay = meta.story({ args: { autoplay: true } });
