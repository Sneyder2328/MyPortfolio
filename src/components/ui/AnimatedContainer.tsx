import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { clsx } from "clsx";
import { useOnScreen } from "../../hooks/useOnScreen";

type AnimationType =
  | "fade-in-up"
  | "fade-in"
  | "slide-in-left"
  | "slide-in-right"
  | "scale-in";

type ContainerTag =
  | "div"
  | "li"
  | "section"
  | "article"
  | "header"
  | "footer"
  | "main"
  | "aside";

interface AnimatedContainerProps {
  children: ReactNode;
  animation?: AnimationType;
  delay?: number;
  className?: string;
  as?: ContainerTag;
  threshold?: number;
}

export function AnimatedContainer({
  children,
  animation = "fade-in-up",
  delay = 0,
  className,
  as: Component = "div",
  threshold = 0.1,
}: AnimatedContainerProps) {
  const ref = useRef<HTMLElement>(null);
  const isVisible = useOnScreen(ref, { threshold });
  // Prerendered content starts visible; only what is still below the fold is
  // hidden for the scroll animation, so nothing on screen waits for JavaScript.
  const [isArmed, setIsArmed] = useState(false);

  useLayoutEffect(() => {
    const top = ref.current?.getBoundingClientRect().top ?? 0;
    if (top > window.innerHeight) setIsArmed(true);
  }, []);

  const animationClasses: Record<AnimationType, string> = {
    "fade-in-up": "animate-fade-in-up",
    "fade-in": "animate-fade-in",
    "slide-in-left": "animate-slide-in-left",
    "slide-in-right": "animate-slide-in-right",
    "scale-in": "animate-scale-in",
  };

  const delayClasses: Record<number, string> = {
    0: "",
    100: "animation-delay-100",
    200: "animation-delay-200",
    300: "animation-delay-300",
    400: "animation-delay-400",
    500: "animation-delay-500",
    600: "animation-delay-600",
    700: "animation-delay-700",
  };

  return (
    <Component
      ref={ref as RefObject<never>}
      className={clsx(
        isArmed && "opacity-0",
        isArmed && isVisible && animationClasses[animation],
        delayClasses[delay],
        className
      )}
      style={{ animationFillMode: "forwards" }}
    >
      {children}
    </Component>
  );
}

