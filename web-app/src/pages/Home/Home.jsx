import HeroSection from "../../components/home/HeroSection/HeroSection";
import HomeCategoryShowcases from "../../components/home/HomeCategoryShowcases/HomeCategoryShowcases";
import HomeSuggestedSection from "../../components/home/HomeSuggestedSection/HomeSuggestedSection";
import "./Home.css";

export default function Home() {
  return (
    <div className="home-page">
      <HeroSection />
      <HomeSuggestedSection />
      <HomeCategoryShowcases />
    </div>
  );
}
