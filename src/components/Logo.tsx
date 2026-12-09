import logo from "@/assets/axiogen-mark.png";
import { cn } from "@/lib/utils";

/**
 * The Axiogen brand mark, rendered monochrome. The source PNG is teal/blue;
 * `brightness(0) invert(1)` turns every opaque pixel white without redrawing
 * the brand. Width/height are set so the image never shifts layout.
 */
const Logo = ({ className }: { className?: string }) => (
  <img
    src={logo}
    alt="Axiogen"
    width={400}
    height={106}
    decoding="async"
    className={cn("h-7 w-auto [filter:brightness(0)_invert(1)]", className)}
  />
);

export default Logo;
