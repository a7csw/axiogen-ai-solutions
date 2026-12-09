import CTABlock from "@/components/CTABlock";
import HowItWorks from "@/components/home/HowItWorks";
import { DemoBlock, FAQ, HowWeWork, Languages, Problem, UseCases } from "@/components/home/Sections";

/** Everything on Home after the hero. Split into its own chunk so first paint only waits for the hero. */
const BelowFold = () => (
  <>
    <Problem />
    <HowItWorks />
    <Languages />
    <UseCases />
    <DemoBlock />
    <HowWeWork />
    <FAQ />
    <CTABlock />
  </>
);

export default BelowFold;
