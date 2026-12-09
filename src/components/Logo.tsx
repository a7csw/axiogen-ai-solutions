import logo from "@/assets/axiogen-mark.webp";
import { cn } from "@/lib/utils";

/**
 * The Axiogen brand mark, rendered monochrome. The source mark is teal/blue (a 2x WebP of src/assets/axiogen.png);
 * `brightness(0) invert(1)` turns every opaque pixel white without redrawing
 * the brand. Width/height are set so the image never shifts layout.
 */
const Logo = ({ className }: { className?: string }) => (
  <img
    src={logo}
    alt="Axiogen"
    width={212}
    height={56}
    decoding="async"
    className={cn("h-7 w-auto [filter:brightness(0)_invert(1)]", className)}
  />
);

export default Logo;
