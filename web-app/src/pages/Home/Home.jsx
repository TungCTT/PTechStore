import HeroSection from "../../components/home/HeroSection/HeroSection";
import HomeSuggestedSection from "../../components/home/HomeSuggestedSection/HomeSuggestedSection";
import "./Home.css";

export default function Home() {
  return (
    <div className="home-page">
      <HeroSection />
      <HomeSuggestedSection />
    </div>
  );
}
